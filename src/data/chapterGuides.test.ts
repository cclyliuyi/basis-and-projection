import { describe, expect, it } from 'vitest';
import { CHAPTER_GUIDES } from './chapterGuides';

describe('CHAPTER_GUIDES data integrity (U01–U20)', () => {
  it('covers every chapter U01–U20 with 3 tasks, >=3 contrast rows, 3 key details, and valid links', () => {
    const validIds = new Set(Array.from({ length: 20 }, (_, i) => `U${String(i + 1).padStart(2, '0')}`));
    for (const id of validIds) {
      const g = CHAPTER_GUIDES[id];
      expect(g, `missing guide for ${id}`).toBeDefined();
      expect(g.contrastTasks.length).toBe(3);
      expect(g.contrastTable.rows.length).toBeGreaterThanOrEqual(3);
      expect(g.keyDetails.length).toBe(3);
      if (g.bridge.from.chapterId) expect(validIds.has(g.bridge.from.chapterId)).toBe(true);
      if (g.bridge.next.chapterId) expect(validIds.has(g.bridge.next.chapterId)).toBe(true);
    }
  });
});
