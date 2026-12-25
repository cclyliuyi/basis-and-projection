import { describe, expect, it } from 'vitest';
import { DISCOVERY_STEPS, discoverySection, discoveryStep } from '../data/discoveryPath';
import { searchTextbook } from '../data/searchIndex';
import { checkLampEvidence, checkLampPrediction, lampTest, sixthLamp } from '../math/act2Retest';
import { realShiftTrial, right } from '../math/shiftDiscovery';
import { completedAct2, initialAct2, KILN_WEIGHTS } from './act2Progress';
import { emptyProgress, pathNotes, restoreProgress } from './discoveryProgress';

describe('第二幕的主线、选读和复测', () => {
  it('16 步按次序衔接，保留原实验的锚点', () => {
    const steps = DISCOVERY_STEPS.filter(s => s.chapter >= 'U04' && s.chapter <= 'U07');
    expect(steps.map(s => s.id)).toEqual(Object.keys(completedAct2(emptyProgress)));
    expect(steps.filter(s => discoverySection(s) === 'project2').map(s => s.id))
      .toEqual(['compare', 'relay', 'independent']);
    for (const ch of ['U04', 'U05', 'U06', 'U07']) {
      expect(discoveryStep(ch, 'advanced')).toBeUndefined();
      expect(discoveryStep(ch, ch.toLowerCase() + '-hook')).toBeUndefined();
    }
    for (const [term, anchor] of [['平移一格', 'translate'], ['设计指针', 'turns'], ['补出循环', 'prefix'],
      ['折出余弦', 'cosine'], ['敲一面鼓', 'disk'], ['第二幕综合实验', 'compare'], ['六路调光器', 'independent']]) {
      expect(searchTextbook(term)[0]?.target.anchorId, term).toBe(anchor);
    }
    expect(searchTextbook('3D 球谐声场').some(x => x.target.anchorId === 'act2-capstone')).toBe(true);
  });
  it('旧进度不受影响，过滤损坏控件和虚假成绩', () => {
    const old = restoreProgress({ photo: 1, shiftDone: false, tank: ['1','2','3','4','5'] });
    expect(old.photo).toBe(1);
    expect(old.tank).toEqual(['1','2','3','4','5']);
    expect(Object.values(completedAct2(old)).every(v => !v)).toBe(true);
    const invalid = restoreProgress({
      lapNow: 4, lapMax: 4, lapWhere: 1, turnDeg: 361, turnsFound: [true], mixPercent: 101,
      sphereL: 1, sphereM: -2, sphereTilt: 17, diskScale: 99, dftK: -1,
      complexSum: ['-4', '4'], complexShare: ['-1', '-1'], coeffPassed: true,
      kilnPassed: true, rotatedKiln: 1, probePassed: true, aliasM: 2, probeTick: 1.5,
      lampPassed: true, lampPredicted: true, lampIndex: 10, lampSeen: [true, true, true, true, true, true],
    });
    expect(invalid).toMatchObject({ lapMax: 0, lapNow: 0, lapWhere: -1, turnDeg: 45,
      turnsFound: initialAct2.turnsFound, sphereL: 1, sphereM: 0, sphereTilt: 0, diskScale: 5.5,
      dftK: 1, coeffPassed: false, kilnPassed: false, rotatedKiln: -1, probePassed: false, probeTick: 0,
      lampIndex: 0, lampPassed: false, lampPredicted: false, lampSeen: initialAct2.lampSeen });
  });
  it('导航返回后，手记里保留首次猜测、实测结果与自选补测点', () => {
    const p = restoreProgress({
      lapGuess: 0, lapMax: 4, lapNow: 1, lapWhere: 1, deviceGuesses: [0, 2, 1], deviceAnswer: 0,
      realFound: [true, true], turnsFound: [true, true, true, true], turnDeg: 270, moveGuess: 1, modeReason: 2, erased: true,
      coeffPassed: true, firstSum: '把共轭写反了', complexSum: ['-4','4'], complexShare: ['-1','1'],
      rebuilt: true, phaseChecked: true, phaseGuess: 2, cpPassed: true, cpTrial: '补了两个零',
      continuation: 1, seamGuess: 2, folded: true, silentFound: true, savings: [1,0],
      circlePassed: true, circleGuess: 1, diskFound: [true,true], diskGuess: 2, splitSeen: true, sphereGuess: 1,
      stripChoices: [1,0], firstStrip: [0,1], relayDone: [true,true,true], relayDiagnosis: 1,
      kilnPassed: true, kilnWeights: KILN_WEIGHTS, kilnOrder: '2', kilnAmounts: ['8','2'],
      rotatedKiln: 1, aliasM: 14, probeTick: 2, probePassed: true, symmetryNote: '先找反例，再补测',
      lampPrediction: sixthLamp.map(String), lampPredicted: true, lampSeen: Array(6).fill(true),
      lampChoice: 0, lampWitness: '4', lampAmounts: ['60','0'], lampPassed: true,
    });
    expect(Object.values(completedAct2(p)).every(Boolean)).toBe(true);
    const notes = pathNotes(p).join(' ');
    for (const part of ['仍是 8', '把共轭写反了', '补了两个零', '14 圈', '11.25°', '先找反例，再补测', '六路调光器复测通过']) {
      expect(notes).toContain(part);
    }
    expect(restoreProgress({ ...p, probeTick: 4 }).probePassed).toBe(false);
    expect(restoreProgress({ ...p, kilnOrder: '6' }).rotatedKiln).toBe(-1);
    expect(restoreProgress({ ...p, lampWitness: '5' }).lampPassed).toBe(false);
  });
  it('固定第一格为正，八种可能中只有全同和交替能整排乘同一实数', () => {
    const trials = Array.from({ length: 8 }, (_, i) => realShiftTrial([1, ...[1, 2, 4].map(bit => i & bit ? -1 : 1)]));
    expect(trials.filter(t => t.common).map(t => t.common)).toEqual([1, -1]);
    expect(trials[5].shifted).toEqual([-1, 1, -1, 1]);
  });
  it('六路单点检测覆盖一组基，改变第 4 路响应而不改变总和', () => {
    const tested = Array.from({ length: 6 }, (_, i) => lampTest(i));
    expect(tested.map(t => t.matches)).toEqual([true, true, true, false, true, true]);
    for (const [i, trial] of tested.entries()) {
      expect(trial.a).toEqual(right(tested[0].a, i));
      expect(trial.b.reduce((s, v) => s + v, 0)).toBe(4);
    }
    expect(checkLampPrediction(['2','0','0','0','0','2'])).toBe('');
    expect(checkLampPrediction(['0','0','0','0','2','2'])).toBeTruthy();
    const seen = Array(6).fill(true);
    expect(checkLampEvidence(seen, 0, '4', ['60','0'])).toBe('');
    expect(checkLampEvidence(seen, 0, '4', ['60','1'])).toBeTruthy();
    seen[2] = false;
    expect(checkLampEvidence(seen, 0, '4', ['60','0'])).toBeTruthy();
  });
});
