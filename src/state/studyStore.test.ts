import { describe, expect, it } from 'vitest';
import { formatHashRoute, isBasisCardUnlocked, parseHashRoute } from './studyStore';

describe('studyStore hash routing & card unlocking', () => {
  it('parses empty and chapter hashes accurately', () => {
    expect(parseHashRoute('')).toEqual({ mode: 'reader', chapterId: 'U00', anchorId: null });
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
    expect(formatHashRoute('reader', 'U18', null)).toBe('#/U18');
    expect(formatHashRoute('reader', 'U03', 'act1-capstone')).toBe('#/U03/act1-capstone');
    expect(formatHashRoute('ai-lab', 'U00')).toBe('#/ai-lab');
  });

  it('evaluates progressive basis card unlocking across single, multi, and range chapters', () => {
    expect(isBasisCardUnlocked('U01', ['U00', 'U01'])).toBe(true);
    expect(isBasisCardUnlocked('U07', ['U00', 'U01'])).toBe(false);
    expect(isBasisCardUnlocked('U14 / U15', ['U01', 'U15'])).toBe(true);
    expect(isBasisCardUnlocked('U16–U19', ['U01', 'U17'])).toBe(true);
    expect(isBasisCardUnlocked('U16–U19', ['U01', 'U10'])).toBe(false);
  });
});
