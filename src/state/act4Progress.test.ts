import { describe, expect, it } from 'vitest';
import { DISCOVERY_STEPS, discoverySection, discoveryStep, PROJECT_LINKS } from '../data/discoveryPath';
import { searchTextbook } from '../data/searchIndex';
import { initialAct1 } from './act1Progress';
import { initialAct2 } from './act2Progress';
import { initialAct3 } from './act3Progress';
import { completedAct4, initialAct4 } from './act4Progress';
import { emptyProgress, pathNotes, restoreProgress } from './discoveryProgress';

const result = {
  thirdGuess: 0, micSwap: 2, middleTried: true, clearSite: 1, countRule: 1,
  wallPassed: true, modeSums: ['1', '4'], splitPassed: true, modeSplit: ['3', '1', '-1'],
  clockFound: [true, true, true], clockRate: 7, clockSafe: true, firstClock: 6,
  gapAnswers: ['3', '2'], gapPassed: true, gapFound: true, gapRule: 2,
  joinGuess: 3, joinVotes: [true, true], joinRule: 1, knotHeights: [3, 4, 3], knotPassed: true, knotRule: 0,
  meshSeen: [true, true], meshLevel: 2, meshPassed: true, meshRule: 2,
  lightTrials: [true, true, true], lightBound: ['.2', '2'], boundPassed: true,
  trainingDone: true, heldDone: true, damping: 0, dampingRule: 1, bandGuess: 2, bandFound: [true, true, true, true], bandRule: 2,
  sliceFound: [true, true, true], sliceRule: 1, pulseFound: [true, true], pulseGuess: 0, pulseRule: 0,
  pairWeight: -1, pairAmount: ['4', '4'], pairPassed: true, pairDecoded: ['5', '9'], decoded: true,
  stamps: [true, true, false, false, false, false, false, true], stampPassed: true, stampRule: 2,
  offsetFound: [true, true], offsetRule: 1, radarGrids: [true, true], radarRate: 1, radarWidth: 2, radarPassed: true,
  ringValues: ['8', '2', '8', '2'], ringPassed: true, ringProbe: 1, ringMissing: ['9', '1'], ringSolved: true,
  impactPlan: 1, impactFirst: 0, impactChecked: true, impactPassed: true, impactRule: 2, lampPair: 2,
  flashWitness: ['5', '5', '8', '2'], lampChannel: 1, lampConfirmed: true, lampLimits: ['7', '9'], lampAction: 2,
  lampSign: 1, lampNarrow: ['8.25', '8.75'], lampExposed: true, flashPassed: true, firstFlash: '第一次只存平均',
  lampAttempts: 2, lampHints: 0, evidenceNote: '试着设计独立复验', birdRate: '15', birdPick: 1, birdPassed: true,
};

describe('第四幕的主线、旧书签与学习记录', () => {
  it('十九步按章衔接，原来的进阶实验和证明仍由原页加载', () => {
    const four = DISCOVERY_STEPS.filter(s => s.chapter >= 'U11' && s.chapter <= 'U15');
    expect(four.map(s => s.id)).toEqual(Object.keys(completedAct4(emptyProgress)));
    expect(four).toHaveLength(19);
    const tasks = four.filter(s => discoverySection(s) === 'project4');
    expect(tasks.map(s => s.id)).toEqual(['radar', 'sign', 'impact', 'lamps']);
    expect(tasks[0].id).toBe(PROJECT_LINKS.project4.anchor);
    for (let k = 11; k <= 15; k++) {
      expect(discoveryStep('U' + k, 'advanced')).toBeUndefined();
      expect(discoveryStep('U' + k, 'u' + k + '-case')).toBeUndefined();
    }
    expect(discoveryStep('U15', 'act4-capstone')).toBeUndefined();
    expect(discoveryStep('U15', 'live-mic-wavelet-lab')).toBeUndefined();
    for (const [word, anchor] of [['补一支话筒', 'thirdmic'], ['找回一拍', 'missing'], ['让弦平衡', 'balance'],
      ['数清方向', 'band'], ['移动时间窗', 'window'], ['拼回八拍', 'haar'], ['第四幕综合实验', 'radar'],
      ['独立验灯', 'lamps'], ['智能车雷达热图', 'act4-capstone']]) {
      expect(searchTextbook(word)[0]?.target.anchorId, word).toBe(anchor);
    }
  });

  it('第二幕调光器和第四幕验灯独立，旧存档不会点亮新任务', () => {
    const prior = { ...initialAct1, ...initialAct2, ...initialAct3 };
    expect(Object.keys(initialAct4).filter(k => k in prior)).toEqual([]);
    const old = { firstLamp: '旋转', lampWitness: '4', lampAmounts: ['60', '0'], lampPassed: true, lampChoice: 0,
      lampPrediction: ['2', '0', '0', '0', '0', '2'], lampPredicted: true, lampSeen: Array(6).fill(true), modeNote: '检查边界' };
    const restored = restoreProgress(old);
    expect(restored).toMatchObject(old);
    expect(Object.values(completedAct4(restored)).some(Boolean)).toBe(false);
    const newer = restoreProgress({ ...old, ...result });
    expect(newer).toMatchObject(old);
    expect(newer.flashPassed).toBe(true);
    expect(pathNotes(newer).join(' ')).toContain('六路调光器复测通过');
  });

  it('刷新后保留完整证据、第一次选择和学生手记', () => {
    const p = restoreProgress(JSON.parse(JSON.stringify(result)));
    expect(Object.values(completedAct4(p)).every(Boolean)).toBe(true);
    const notes = pathNotes(p).join(' ');
    for (const s of ['第一和第三模式', '每秒 4 点', '预留点', '0.0625', '倍率为 0', '2WT', '40 ms', 'Haar', '300 MHz',
      '第一次只存平均', '未打开提示', '8.25', '试着设计独立复验', '鸟鸣']) expect(notes).toContain(s);
  });

  it('损坏或截断的存档不能把错误结果当作已经核验的证据', () => {
    const bad = restoreProgress({
      ...result, micSwap: 10, clearSite: 8, modeSums: ['', '4'], clockRate: 6, gapAnswers: ['3'],
      knotHeights: [2, 4, 2], meshLevel: -1, lightBound: ['2', '.2'], damping: 3, bandPlan: 8,
      sliceLength: 3, sliceStart: 55, pulseMs: 33, pairAmount: ['4', '-4'], stamps: [false], keepCount: 0,
      radarRate: 2, ringValues: ['5', '5', '5', '5'], impactPlan: 2, flashWitness: ['5', '5', '5', '5'],
      lampAttempts: -1, lampHints: 11, birdRate: '12',
    });
    expect(bad).toMatchObject({ micSwap: 0, clearSite: -1, bandPlan: 0, pulseMs: 60, sliceStart: 0,
      keepCount: 3, lampAttempts: 0, lampHints: 0, birdPassed: false, lampExposed: false });
    expect(completedAct4(bad)).toMatchObject({ thirdmic: false, separate: false, clock: false, missing: false,
      balance: false, refine: false, contrast: false, restore: false, pairing: false, haar: false,
      radar: false, sign: false, impact: false, lamps: false });
    expect(restoreProgress({ ...result, lampSign: 2 }).flashPassed).toBe(false);
  });
});
