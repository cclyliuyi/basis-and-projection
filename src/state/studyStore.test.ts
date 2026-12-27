import { describe, expect, it } from 'vitest';
import { emptyProgress } from './discoveryProgress';
import { guideProgress } from './guideProgress';
import { isBasisCardUnlocked, parseStoredStudyState } from './studyStore';
import { chapterRoute, formatHashRoute, parseHashRoute } from './routes';

describe('studyStore hash routing & card unlocking', () => {
  it('parses empty and chapter hashes accurately', () => {
    expect(parseHashRoute('')).toEqual({ mode: 'reader', chapterId: 'U00', anchorId: null });
    expect(parseHashRoute('#/guide/1')).toMatchObject({ mode: 'guide', guide: { id: 1 }, anchorId: null });
    expect(parseHashRoute('#/U07')).toEqual({ mode: 'reader', chapterId: 'U07', anchorId: null });
    expect(parseHashRoute('#/u07/u07-atom-radiation')).toEqual({
      mode: 'reader',
      chapterId: 'U07',
      anchorId: 'u07-atom-radiation',
    });
  });

  it('parses global view modes', () => {
    expect(parseHashRoute('#/ai-lab').mode).toBe('ai-lab');
    expect(parseHashRoute('#/playbook').mode).toBe('playbook');
    expect(parseHashRoute('#/theater').mode).toBe('theater');
    expect(parseHashRoute('#/lab-3d').mode).toBe('lab-3d');
    expect(parseHashRoute('#/mode/cards').mode).toBe('cards');
  });

  it('formats hash routes deterministically for GitHub Pages sharing', () => {
    expect(formatHashRoute(chapterRoute('U18'))).toBe('#/U18');
    expect(formatHashRoute(chapterRoute('U03', 'act1-capstone'))).toBe('#/U03/act1-capstone');
    expect(formatHashRoute({ mode: 'ai-lab' })).toBe('#/ai-lab');
  });

  it('evaluates progressive basis card unlocking across single, multi, and range chapters', () => {
    expect(isBasisCardUnlocked('U01', ['U00', 'U01'])).toBe(true);
    expect(isBasisCardUnlocked('U07', ['U00', 'U01'])).toBe(false);
    expect(isBasisCardUnlocked('U14 / U15', ['U01', 'U15'])).toBe(true);
    expect(isBasisCardUnlocked('U16–U19', ['U01', 'U17'])).toBe(true);
    expect(isBasisCardUnlocked('U16–U19', ['U01', 'U10'])).toBe(false);
  });

  it('sanitizes malformed persisted study state without throwing', () => {
    const parsed = parseStoredStudyState({
      visitedChapters: ['u01', 42, null, 'U99', 'U01'],
      contrastTasksDone: { U01: [true, 'bad'], U02: [true, false], U03: 'oops' },
      predictBets: { U01: 1, U02: NaN, U03: '2' },
      clinicChoices: ['not-a-record'],
      u20GraphJson: 123,
      u20CustomBlind: { title: 'x', step1Space: 1 },
    });
    expect(parsed.visitedChapters).toEqual(['U01']);
    expect(parsed.contrastTasksDone).toEqual({ U02: [true, false] });
    expect(parsed.predictBets).toEqual({ U01: 1 });
    expect(parsed.clinicChoices).toEqual({});
    expect(parsed.u20GraphJson).toBeUndefined();
    expect(parsed.u20CustomBlind).toBeUndefined();
    expect(parseStoredStudyState(null).visitedChapters).toEqual([]);
  });

  it('reports guideProgress accurately for empty and completed steps', () => {
    const initial = guideProgress(emptyProgress);
    expect(Object.values(initial).every((done) => done === false)).toBe(true);
    const updated = guideProgress({ ...emptyProgress, photo: 0, alarmObserved: true, reflection: 'note' });
    expect(updated.photos).toBe(true);
    expect(updated.notebook).toBe(true);
    expect(updated.measure).toBe(false);
  });
});
