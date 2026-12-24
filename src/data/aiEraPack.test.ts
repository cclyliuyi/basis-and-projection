import { describe, expect, it } from 'vitest';
import { AI_ERA_PACK, buildBasisMethodologySkillMarkdown } from './aiEraPack';
import { CHAPTERS } from './curriculum';

describe('aiEraPack coverage & skill export', () => {
  it('provides AI clinic, Python code X-ray, and Socratic focus for all 20 chapters', () => {
    for (const ch of CHAPTERS) {
      const pack = AI_ERA_PACK[ch.id];
      expect(pack, `missing AI era pack for ${ch.id}`).toBeDefined();
      expect(pack.clinic.options.length).toBe(3);
      expect(pack.clinic.answerIdx).toBeGreaterThanOrEqual(0);
      expect(pack.clinic.answerIdx).toBeLessThan(3);
      expect(pack.clinic.expertPrompt.length).toBeGreaterThan(20);
      expect(pack.codeXray.code.split('\n').length).toBeGreaterThanOrEqual(6);
    }
  });

  it('generates a complete downloadable Agent SKILL.md methodology file', () => {
    const md = buildBasisMethodologySkillMarkdown();
    expect(md).toContain('name: basis-and-projection-playbook');
    expect(md).toContain('Step 1');
    expect(md).toContain('Step 5');
    expect(md).toContain('Gram');
  });
});
