import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isChapterId } from '../data/curriculum';
import { BASIS_CARDS } from '../data/basisCards';
import { emptyProgress, restoreProgress, type DiscoveryProgress } from './discoveryProgress';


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
  discovery: DiscoveryProgress;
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
  visitedChapters: [],
  discovery: emptyProgress,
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
      discovery: restoreProgress(parsed.discovery),
      visitedChapters: Array.isArray(parsed.visitedChapters) && parsed.visitedChapters.length > 0
        ? Array.from(new Set(parsed.visitedChapters))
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
  updateDiscovery: (change: Partial<DiscoveryProgress>) => void;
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

  const updateDiscovery = useCallback((change: Partial<DiscoveryProgress>) => {
    setState(prev => ({ ...prev, discovery: { ...prev.discovery, ...change } }));
  }, []);

  const markChapterVisited = useCallback((chapterId: string) => {
    const up = chapterId.toUpperCase();
    if (!isChapterId(up)) return;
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
      updateDiscovery,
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
      updateDiscovery,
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
