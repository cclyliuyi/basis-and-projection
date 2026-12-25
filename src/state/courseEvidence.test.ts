import { describe, expect, it } from 'vitest';
import { blankSheet, METHOD, pocketMethod } from '../data/throughline';
import { BLIND_TEST_CASES as summaries, PLAYBOOK_STEPS } from '../data/playbook';
import { buildBasisMethodologySkillMarkdown } from '../data/aiEraPack';
import { DISCOVERY_STEPS } from '../data/discoveryPath';
import { stepHash } from '../data/questionGuides';
import { BLIND_CASE_KEYS, BLIND_TEST_CASES, exportBlindTestMarkdown } from '../math/u20';
import { KILN_WEIGHTS } from './act2Progress';
import { groupedPathNotes, pathNotes, restoreProgress } from './discoveryProgress';
import { courseEvidence, highlights } from './courseEvidence';

describe('从四格照片到五幕手记', () => {
  it('旧档按已做的实验展示，不能把访问、范例或损坏的记录当成学生的实测', () => {
    expect(highlights(restoreProgress({}))).toEqual([]);
    const old = restoreProgress({ firstPhoto: 0, transferred: 3, calibrated: true, copies: 2, peakPassed: true,
      peakRow: ['4', '4', '4', '4'], probePassed: true, pipePassed: true, flashPassed: true, starPassed: true });
    expect(old.alarmObserved).toBe(true);
    const rows = courseEvidence(old);
    expect(rows.map(x => !!x.story)).toEqual([true, false, false, false, false]);
    expect(rows[0].experiment).toBe('照片');
    expect(restoreProgress({ transferred: 2 }).alarmObserved).toBe(false);
    const returned = restoreProgress({ ...old, transferred: 0 });
    expect(returned.alarmObserved).toBe(true);
    expect(pathNotes(returned).join('')).toContain('不同的报警结果');
  });

  it('接续本人反例和本人布点，五个回看位置都指向有效实验，按幕分组不增加或删掉记录', () => {
    const p = restoreProgress({
      edgeSigns: [1, -1, -1, 1], edgeAnswers: ['5', '2'], edgePassed: true,
      swapBasis: 1, swapAnswers: ['5', '-2'], swapPassed: true,
      peakRow: ['8', '2', '4', '6'], peakPassed: true,
      kilnPassed: true, kilnWeights: KILN_WEIGHTS, kilnOrder: '2', kilnAmounts: ['8', '2'],
      rotatedKiln: 1, aliasM: 14, probeTick: 2, probePassed: true,
      firstShift: '第一次用相加', firstPhoto: 1,
    });
    const chapters = courseEvidence(p);
    expect(chapters[0].story).toContain('8, 2, 4, 6');
    expect(chapters[1].story).toContain('11.25°');
    for (const row of chapters) {
      expect(DISCOVERY_STEPS.some(s => stepHash(s.id) === row.link)).toBe(true);
    }
    const notes = groupedPathNotes(p);
    expect(notes).toHaveLength(5);
    expect(notes[0].join('')).toContain('缩略图');
    expect(notes[4].join('')).toContain('第一次用相加');
    expect(notes.flat()).toEqual(pathNotes(p));
  });

  it('五问在方法页、陌生题、手记和给 AI 的复核指令中保持一致', () => {
    expect(PLAYBOOK_STEPS).toHaveLength(METHOD.length);
    const md = buildBasisMethodologySkillMarkdown();
    const sheet = pocketMethod().join('\n');
    for (const [j, q] of METHOD.entries()) {
      expect(md).toContain(`Step ${j + 1} · ${q.name}`);
      expect(md).toContain(q.question);
      expect(sheet).toContain(q.prompt);
      expect(blankSheet()).toContain(q.prompt);
      expect(blankSheet()).not.toContain(q.photo);
    }
    BLIND_TEST_CASES.forEach((c, i) => {
      expect(summaries[i].id).toBe(c.id);
      expect(summaries[i].summary).toBe(c.prompt);
      const record = exportBlindTestMarkdown(c.title, c.steps);
      BLIND_CASE_KEYS.forEach((k, n) => {
        expect(record).toContain(METHOD[n].name);
        expect(summaries[i].steps[n]).toBe(c.steps[k]);
      });
    });
  });
});
