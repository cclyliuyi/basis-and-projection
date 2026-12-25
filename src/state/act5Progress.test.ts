import { describe, expect, it } from 'vitest';
import { DISCOVERY_STEPS, discoverySection, discoveryStep, PROJECT_LINKS } from '../data/discoveryPath';
import { searchTextbook } from '../data/searchIndex';
import { initialAct1 } from './act1Progress';
import { initialAct2 } from './act2Progress';
import { initialAct3 } from './act3Progress';
import { initialAct4 } from './act4Progress';
import { instrument, ROUTES } from '../math/act5Transfer';
import { completedAct5, initialAct5, readyToRead, touchedAct5, validRadii } from './act5Progress';
import { pathNotes, restoreProgress } from './discoveryProgress';

const example = {
  ...initialAct5,
  alarmGuess: 0, alarmFeature: 2, alarmSeen: [true, true], alarmRule: 2,
  liftMode: 2, liftCut: 9, liftFit: true, liftNumbers: ['10', '8'], liftPassed: true,
  kernelPassed: true, kernelParts: ['1', '9', '5'], kernelRule: 1,
  widthGuess: 0, widthChecked: [true, true, true], widthVote: 1,
  hingeT: 2, hingeA: 2, hingeValue: ['5'], hingePassed: true,
  gradNumbers: ['1.3', '.9'], gradPassed: true, trainSeen: [true, true, true], trainRule: 1,
  networkPoint: 1, firstNetwork: 0, networkVotes: ['1', '3'], networkTest: true, networkRule: 2,
  localWeight: 2, localPassed: true, shareTrials: [true, true], shareRule: 0,
  detectorEdgePassed: true, outputKinds: [1, 0, 2], edgeValues: ['4', '3'],
  lookupNumbers: ['4.4', '4.4'], lookupPassed: true, lookupSeen: [true, true], lookupRule: 1,
  sparseBasis: 0, maskRow: [1, -1, -1, 1], maskPassed: true,
  sparseHidden: ['-4'], sparsePassed: true, sparseSeen: [true, true], twinPassed: true, twinNumbers: ['-1', '1'], twinRule: 2,
  lawAmount: 1, lawSite: 1, lawGuess: 1, lawValues: ['1.75', '2.75'], lawChecked: true, lawRule: 1,
  routeVotes: ROUTES.map(v => v.answer), routeFirst: [0, 2, 0, 1, 2],
  blindGuess: 0, blindPair: ['8', '2'], blindPassed: true, blindRule: 1,
  leakSeen: [true, true], leakPick: 1, leakRule: 2,
  starBasisPick: 1, starExample: ['-4', '3', '4', '-3'], starWires: [1, 1, -1, 0, 0, 1, -1, -1],
  starCal: ['1', '1'], starReady: true, starFirst: '先试总和', starAttempts: 2,
  starPredict: ['3', '4', '-2', '1.5', '6.25'], starPredicted: true,
  starCandidate: ['2.9', '3.9'], starSupplement: 2, starRechecked: true,
  starEstimate: ['.02', '.02'], starVerdict: 1, starPassed: true, firstForecast: '先猜另一个方向', starNote: '误差可控时签字',
  binRule: 0, binNumbers: ['0', '.15'], binPassed: true,
  ownWork: ['0', '4'], ownDone: true, ownTried: true,
  myStudy: ['新项目', '', '', '', '', ''],
};

describe('第五幕路径、搜索与恢复', () => {
  it('第四幕接到本幕，保留原独立题和进阶书签，手记收束', () => {
    const i = DISCOVERY_STEPS.findIndex(s => s.id === 'lamps');
    const tail = DISCOVERY_STEPS.slice(i + 1);
    expect(tail.map(s => s.id)).toEqual(['alarm', 'lift', 'kernel', 'width', 'hinge', 'train', 'unseen', 'share', 'boundary', 'query',
      'encode', 'sparse', 'twins', 'law', 'shifts', 'audit', 'diagnose', 'blind', 'leak', 'wire', 'signoff', 'notebook']);
    expect(tail.filter(s => discoverySection(s) === 'project5').map(s => s.id)).toEqual(['blind', 'leak', 'wire', 'signoff']);
    expect(PROJECT_LINKS.project5.anchor).toBe('blind');
    for (const ch of ['U16', 'U17', 'U18', 'U19', 'U20'])
      expect(discoveryStep(ch, 'advanced')).toBeUndefined();
    for (const [word, id] of [['第五幕综合实验', 'blind'], ['核的捷径', 'kernel'], ['稀疏双解', 'twins'], ['星点验收', 'signoff'], ['数据泄漏', 'leak'], ['彩色照片修复', 'act5-capstone']]) {
      expect(searchTextbook(word).some(hit => hit.target.anchorId === id), word).toBe(true);
    }
  });

  it('主线共用存档时，各幕字段独立，尤其是验展柜和检测器接缝', () => {
    const keys = [initialAct1, initialAct2, initialAct3, initialAct4].flatMap(o => Object.keys(o));
    expect(Object.keys(initialAct5).filter(k => keys.includes(k))).toEqual([]);
    const p = restoreProgress({ ...example, edgePassed: false });
    expect(p.detectorEdgePassed).toBe(true);
    expect(p.edgePassed).toBe(false);
  });

  it('旧版手记保留，迁移时不替学生生成作答', () => {
    const old = restoreProgress({ evidenceNote: '旧验灯', reflection: '记得补测', weights: ['-2', '2', '-2', '2'] });
    expect(old.evidenceNote).toBe('旧验灯');
    expect(old.reflection).toBe('记得补测');
    expect(touchedAct5(old)).toBe(false);
    expect(Object.values(completedAct5(old)).some(Boolean)).toBe(false);
  });

  it('完整进度重载可复算，保留首判、个人作答和检验依据', () => {
    const p = restoreProgress(JSON.parse(JSON.stringify(example)));
    expect(Object.keys(completedAct5(p))).toHaveLength(19);
    expect(Object.entries(completedAct5(p)).filter(([, done]) => !done)).toEqual([]);
    expect(p.binPassed && p.ownDone).toBe(true);
    expect(p.myStudy[0]).toBe('新项目');
    expect(instrument(p.starWires).measured).toEqual([10, 11]);
    const notes = pathNotes(p).join('\n');
    for (const text of ['先试总和', '先猜另一个方向', '误差可控时签字', '4 题首次', '自拟检验', '0.15', '保守下界']) expect(notes).toContain(text);
  });

  it('错误开关、空输入、越界索引与伪造通过标记都不能替代证据', () => {
    const p = restoreProgress({ ...example, lawSite: 6, starEstimate: ['0', '0'], blindPair: ['10', ''],
      maskRow: [1, 0, 1, -1], kernelParts: ['1', '9'], outputKinds: [2, 1, 1], liftCut: 4,
      starHints: 2000, binNumbers: ['0', '0'], ownValues: ['坏记录'], ownWork: ['1', '1'], ownBasis: 7, routeVotes: [1, 2, 0, 1, 7] });
    const done = completedAct5(p);
    for (const key of ['lift', 'kernel', 'boundary', 'encode', 'law', 'diagnose', 'blind', 'signoff'] as const) expect(done[key], key).toBe(false);
    expect(p.starHints).toBe(0);
    expect(p.binPassed || p.ownDone).toBe(false);
    expect(p.ownBasis).toBe(initialAct5.ownBasis);
    expect(done.wire).toBe(true);
  });

  it('星点的接线、预报、反例、误差界逐层依赖，仍可保留原有文字记录', () => {
    for (const starWires of [Array(8).fill(2), [0], Array(8).fill(1)]) {
      const p = restoreProgress({ ...example, starWires });
      expect(readyToRead(p) || p.starReady || p.starPredicted || p.starRechecked || p.starPassed).toBe(false);
      expect(p.starNote).toBe(example.starNote);
    }
    expect(restoreProgress({ ...example, starPredict: ['3', '4', '2', '1.5', '6.25'] }).starPassed).toBe(false);
    expect(restoreProgress({ ...example, starCandidate: ['3', '4'] }).starPassed).toBe(false);
    expect(validRadii(['0.0133', '.02'], [.04 / 3, .02])).toBe(true);
    expect(validRadii(['0.013', '.02'], [.04 / 3, .02])).toBe(false);
  });
});
