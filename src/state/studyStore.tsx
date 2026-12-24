import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BASIS_CARDS } from '../data/basisCards';

export type ViewMode = 'reader' | 'cards' | 'playbook' | 'graph' | 'theater' | 'ai-lab';

export interface ParsedRoute {
  mode: ViewMode;
  chapterId: string;
  anchorId: string | null;
}

const VALID_MODES: ViewMode[] = ['reader', 'cards', 'playbook', 'graph', 'theater', 'ai-lab'];
const VALID_CHAPTERS = new Set([
  'U00',
  ...Array.from({ length: 20 }, (_, i) => `U${String(i + 1).padStart(2, '0')}`),
]);

/** 解析 GitHub Pages 友好的 URL Hash 深链接，例如 #/U07/u07-atom-radiation 或 #/ai-lab */
export function parseHashRoute(rawHash: string): ParsedRoute {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { mode: 'reader', chapterId: 'U00', anchorId: null };
  }
  const parts = cleaned.split('/').filter(Boolean);
  const first = parts[0] ?? '';

  if (first === 'mode' && parts[1] && (VALID_MODES as string[]).includes(parts[1])) {
    return { mode: parts[1] as ViewMode, chapterId: 'U00', anchorId: null };
  }
  if ((VALID_MODES as string[]).includes(first) && first !== 'reader') {
    return { mode: first as ViewMode, chapterId: 'U00', anchorId: null };
  }
  const upper = first.toUpperCase();
  if (VALID_CHAPTERS.has(upper)) {
    const anchor = parts[1] ? decodeURIComponent(parts[1]) : null;
    return { mode: 'reader', chapterId: upper, anchorId: anchor };
  }
  return { mode: 'reader', chapterId: 'U00', anchorId: null };
}

/** 生成可分享、刷新不丢位置的 Hash 路由 */
export function formatHashRoute(mode: ViewMode, chapterId: string, anchorId?: string | null): string {
  if (mode !== 'reader') {
    return `#/${mode}`;
  }
  const ch = VALID_CHAPTERS.has(chapterId.toUpperCase()) ? chapterId.toUpperCase() : 'U00';
  if (anchorId) {
    return `#/${ch}/${encodeURIComponent(anchorId)}`;
  }
  return `#/${ch}`;
}

/** 根据已访问章节判断某张基函数身份证是否已被学生亲手解锁 */
export function isBasisCardUnlocked(unlockedIn: string, visitedChapters: string[]): boolean {
  const visited = new Set(visitedChapters.map((c) => c.toUpperCase()));
  const rangeMatch = unlockedIn.match(/U(\d{2})\s*[–-]\s*U(\d{2})/i);
  if (rangeMatch) {
    const start = parseInt(rangeMatch[1], 10);
    const end = parseInt(rangeMatch[2], 10);
    for (let n = start; n <= end; n++) {
      if (visited.has(`U${String(n).padStart(2, '0')}`)) return true;
    }
    return false;
  }
  const matches = unlockedIn.match(/U\d{2}/gi) ?? [];
  return matches.some((ch) => visited.has(ch.toUpperCase()));
}

export interface StudyPersistedState {
  visitedChapters: string[];
  contrastTasksDone: Record<string, boolean[]>;
  predictBets: Record<string, number>;
  clinicChoices: Record<string, number>;
  u20GraphJson?: string;
  u20CustomBlind?: {
    title: string;
    step1Space: string;
    step2Symmetry: string;
    step3Boundary: string;
    step4Dof: string;
    step5Switch: string;
  };
}

const STORAGE_KEY = 'bp_textbook_study_v1';

const DEFAULT_STATE: StudyPersistedState = {
  visitedChapters: ['U00', 'U01'],
  contrastTasksDone: {},
  predictBets: {},
  clinicChoices: {},
};

function loadInitialState(): StudyPersistedState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyPersistedState>;
    return {
      visitedChapters: Array.isArray(parsed.visitedChapters) && parsed.visitedChapters.length > 0
        ? Array.from(new Set(['U00', ...parsed.visitedChapters]))
        : DEFAULT_STATE.visitedChapters,
      contrastTasksDone: parsed.contrastTasksDone ?? {},
      predictBets: parsed.predictBets ?? {},
      clinicChoices: parsed.clinicChoices ?? {},
      u20GraphJson: parsed.u20GraphJson,
      u20CustomBlind: parsed.u20CustomBlind,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface StudyContextValue {
  state: StudyPersistedState;
  markChapterVisited: (chapterId: string) => void;
  toggleContrastTask: (chapterId: string, idx: number) => void;
  recordPredictBet: (chapterId: string, optionIdx: number) => void;
  recordClinicChoice: (chapterId: string, optionIdx: number) => void;
  saveU20GraphJson: (json: string) => void;
  saveU20CustomBlind: (data: NonNullable<StudyPersistedState['u20CustomBlind']>) => void;
  resetProgress: () => void;
  unlockedCardIds: Set<string>;
  exploredUnitCount: number;
}

const StudyContext = createContext<StudyContextValue | null>(null);

export const StudyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StudyPersistedState>(() => loadInitialState());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, [state]);

  const markChapterVisited = useCallback((chapterId: string) => {
    const up = chapterId.toUpperCase();
    if (!VALID_CHAPTERS.has(up)) return;
    setState((prev) => {
      if (prev.visitedChapters.includes(up)) return prev;
      return { ...prev, visitedChapters: [...prev.visitedChapters, up] };
    });
  }, []);

  const toggleContrastTask = useCallback((chapterId: string, idx: number) => {
    setState((prev) => {
      const cur = prev.contrastTasksDone[chapterId] ?? [false, false, false];
      const next = cur.map((v, i) => (i === idx ? !v : v));
      return {
        ...prev,
        contrastTasksDone: { ...prev.contrastTasksDone, [chapterId]: next },
      };
    });
  }, []);

  const recordPredictBet = useCallback((chapterId: string, optionIdx: number) => {
    setState((prev) => ({
      ...prev,
      predictBets: { ...prev.predictBets, [chapterId]: optionIdx },
    }));
  }, []);

  const recordClinicChoice = useCallback((chapterId: string, optionIdx: number) => {
    setState((prev) => ({
      ...prev,
      clinicChoices: { ...prev.clinicChoices, [chapterId]: optionIdx },
    }));
  }, []);

  const saveU20GraphJson = useCallback((json: string) => {
    setState((prev) => ({ ...prev, u20GraphJson: json }));
  }, []);

  const saveU20CustomBlind = useCallback((data: NonNullable<StudyPersistedState['u20CustomBlind']>) => {
    setState((prev) => ({ ...prev, u20CustomBlind: data }));
  }, []);

  const resetProgress = useCallback(() => {
    setState(DEFAULT_STATE);
  }, []);

  const unlockedCardIds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of BASIS_CARDS) {
      if (isBasisCardUnlocked(c.unlockedIn, state.visitedChapters)) {
        ids.add(c.id);
      }
    }
    return ids;
  }, [state.visitedChapters]);

  const exploredUnitCount = useMemo(
    () => state.visitedChapters.filter((c) => /^U(0[1-9]|1\d|20)$/.test(c)).length,
    [state.visitedChapters],
  );

  const value = useMemo<StudyContextValue>(
    () => ({
      state,
      markChapterVisited,
      toggleContrastTask,
      recordPredictBet,
      recordClinicChoice,
      saveU20GraphJson,
      saveU20CustomBlind,
      resetProgress,
      unlockedCardIds,
      exploredUnitCount,
    }),
    [
      state,
      markChapterVisited,
      toggleContrastTask,
      recordPredictBet,
      recordClinicChoice,
      saveU20GraphJson,
      saveU20CustomBlind,
      resetProgress,
      unlockedCardIds,
      exploredUnitCount,
    ],
  );

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
};

export function useStudyStore(): StudyContextValue {
  const ctx = useContext(StudyContext);
  if (!ctx) {
    throw new Error('useStudyStore must be used within StudyProvider');
  }
  return ctx;
}
