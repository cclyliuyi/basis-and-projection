import { describe, expect, it } from 'vitest';
import { CHAPTER_GUIDES } from './chapterGuides';

describe('CHAPTER_GUIDES data integrity (U01–U20)', () => {
  it('covers every chapter U01–U20 with 3 tasks, >=3 contrast rows, 3 key details, and valid links', () => {
    const chapters = Array.from({ length: 20 }, (_, i) => `U${String(i + 1).padStart(2, '0')}`);
    // U00 是起点，可以从 U01 回访。原有 20 讲仍需完整的任务与对照表。
    const validIds = new Set(['U00', ...chapters]);
    expect(CHAPTER_GUIDES.U01.bridge.from.chapterId).toBe('U00');
    for (const id of chapters) {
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
