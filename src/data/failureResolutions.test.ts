import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './curriculum';
import { FAILURE_RESOLUTIONS } from './failureResolutions';

describe('FAILURE_RESOLUTIONS integrity', () => {
  it('covers all 20 chapters with concrete worked examples and smooth bridges', () => {
    expect(CHAPTERS.length).toBe(20);
    for (const ch of CHAPTERS) {
      const item = FAILURE_RESOLUTIONS[ch.id];
      expect(item, `Missing failure resolution for ${ch.id}`).toBeDefined();
      expect(item.chapterId).toBe(ch.id);
      expect(item.teaseTitle.trim().length).toBeGreaterThan(8);
      expect(item.whyStuck.trim().length).toBeGreaterThan(10);
      expect(item.workedExampleTitle.trim().length).toBeGreaterThan(6);
      expect(item.workedSteps.length).toBeGreaterThanOrEqual(2);
      item.workedSteps.forEach((s) => expect(s.trim().length).toBeGreaterThan(10));
      expect(item.formulaTex.trim().length).toBeGreaterThan(3);
      expect(item.smoothBridge.trim().length).toBeGreaterThan(10);
    }
  });
});
