import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './curriculum';
import { CHAPTER_GLOSSARY, PREDICT_BETS, SYMBOL_ROSETTA_ROWS } from './pedagogyPack';

describe('pedagogyPack coverage & validity', () => {
  it('provides plain-language glossary and counter-intuitive prediction bets for all 20 chapters', () => {
    for (const ch of CHAPTERS) {
      const terms = CHAPTER_GLOSSARY[ch.id];
      expect(terms, `missing glossary for ${ch.id}`).toBeDefined();
      expect(terms.length).toBeGreaterThanOrEqual(1);

      const bet = PREDICT_BETS[ch.id];
      expect(bet, `missing predict bet for ${ch.id}`).toBeDefined();
      expect(bet.options.length).toBe(3);
      expect(bet.answerIdx).toBeGreaterThanOrEqual(0);
      expect(bet.answerIdx).toBeLessThan(bet.options.length);
      expect(bet.punchline.length).toBeGreaterThan(20);
    }
  });

  it('includes complete 4-domain Rosetta translation rows', () => {
    expect(SYMBOL_ROSETTA_ROWS.length).toBeGreaterThanOrEqual(5);
    for (const r of SYMBOL_ROSETTA_ROWS) {
      expect(r.eeSignal).toBeTruthy();
      expect(r.linearAlg).toBeTruthy();
      expect(r.quantum).toBeTruthy();
      expect(r.modernAi).toBeTruthy();
    }
  });
});
