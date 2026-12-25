import { describe, expect, it } from 'vitest';
import { isBasisCardUnlocked } from './studyStore';
import { chapterRoute, formatHashRoute, parseHashRoute } from './routes';

describe('studyStore hash routing & card unlocking', () => {
  it('parses empty and chapter hashes accurately', () => {
    expect(parseHashRoute('')).toMatchObject({ mode: 'guide', guide: { id: 1 }, anchorId: null });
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
});
