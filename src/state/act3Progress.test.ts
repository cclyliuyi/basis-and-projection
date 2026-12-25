import { describe, expect, it } from 'vitest';
import { DISCOVERY_STEPS, discoverySection, discoveryStep } from '../data/discoveryPath';
import { searchTextbook } from '../data/searchIndex';
import { completedAct3, initialAct3 } from './act3Progress';
import { emptyProgress, pathNotes, restoreProgress } from './discoveryProgress';

const worked = {
  firstBrace: '先猜都留下', braceFound: true, braceReason: 1, tipsFound: [true, true, true, true], tipRule: 2,
  pluckPassed: true, pluckSeen: true, pluckGuess: 1, pluckAmounts: ['2', '1'],
  loopPassed: true, loopAmounts: ['-.5', '-1'], loopRead: [true, true, true], loopRule: 2,
  poleTargets: [true, true], timeRule: 1, burstAmounts: ['2', '.5'], burstPassed: true, burstGuess: 0,
  burstLate: true, burstReason: 1, axisFirst: 90, axisFound: true, axisRule: 2, frameChoice: 1,
  frameSum: ['4', '1', '1'], frameDiff: ['0', '1', '-1'], frameSeen: true, framePassed: true, frameGains: ['3', '1'],
  layerChoice: 0, layerPassed: true, layerAnswer: ['1', '2'], lostDirection: true, lossRule: 0,
  cloudFound: [true, true], cloudReason: 1, hallMode: 1, hallSite: 2, hallGain: '-1.25', hallLocated: true,
  hallFixed: true, hallScale: 7, micNull: true, micBest: true, micRule: 1,
  nightVotes: [2, 4], nightPassed: true, nightCheck: 1, pipeShapes: ['.5', '1.5'], pipeSite: 1,
  pipeAmounts: ['-1', '1.5', '-1.5', '3.25'], pipeVerdict: 2, pipePassed: true, pipeAttempts: 2, pipeHints: 1,
  firstPipe: '我先猜错了乘数', modeNote: '往旁边再量一次', boxPassed: true, boxChoice: 1, boxAmounts: ['4', '.5'],
};

describe('第三幕 · 导航、进度与手记', () => {
  it('14 步有序，入口与旧实验书签互不覆盖', () => {
    const steps = DISCOVERY_STEPS.filter(s => s.chapter >= 'U08' && s.chapter <= 'U10');
    expect(steps.map(s => s.id)).toEqual(Object.keys(completedAct3(emptyProgress)));
    expect(steps.filter(s => discoverySection(s) === 'project3').map(s => s.id))
      .toEqual(['hall', 'listen', 'beacon', 'commission']);
    for (const chapter of ['U08', 'U09', 'U10']) {
      expect(discoveryStep(chapter, 'advanced')).toBeUndefined();
      expect(discoveryStep(chapter, chapter.toLowerCase() + '-hook')).toBeUndefined();
    }
    expect(discoveryStep('U10', 'act3-capstone')).toBeUndefined();
    for (const [term, anchor] of [['给鼓加圈', 'brace'], ['改变时钟', 'poles'], ['两列互测', 'frames'],
      ['第三幕综合实验', 'hall'], ['布置话筒', 'listen'], ['看清小灯', 'beacon'], ['独立验管', 'commission']]) {
      expect(searchTextbook(term)[0]?.target.anchorId, term).toBe(anchor);
    }
    expect(searchTextbook('房间声学驻波').some(x => x.target.anchorId === 'act3-capstone')).toBe(true);
  });

  it('旧存档仍能从第二幕接续，残损和越界字段不污染新控件', () => {
    const old = restoreProgress({ photo: 1, diskFound: [true, true], sphereGuess: 1, symmetryNote: '盯住不变的量' });
    expect(old).toMatchObject({ photo: 1, diskFound: [true, true], symmetryNote: '盯住不变的量' });
    expect(Object.values(completedAct3(old)).some(Boolean)).toBe(false);
    expect(restoreProgress({
      bracePercent: 14, tipQuarter: 13, tipsFound: [true], pluckSeen: true, rateTick: 3,
      turnTick: 1.5, loopRead: [true, true, true], axisFirst: 200, cloudAngle: 43,
      micSites: [1, 5], nightVotes: [-1, 6], pipeAttempts: -2, boxChoice: 3,
    })).toMatchObject(initialAct3);
  });

  it('恢复时复核学生的实际答案，不凭单个通过标记计分', () => {
    const p = restoreProgress({ ...worked, pluckAmounts: ['4', '2'], loopAmounts: ['.5', '-1'],
      burstAmounts: ['.5', '2'], frameDiff: ['', '1', '-1'], layerChoice: 1, hallScale: 8,
      nightVotes: [2, 2], pipeSite: 2, boxChoice: 0 });
    expect(completedAct3(p)).toMatchObject({ pluck: false, echo: false, surge: false, frames: false,
      rank: false, hall: false, beacon: false, commission: false });
    expect(p.boxPassed).toBe(false);
    expect(p.pluckSeen || p.burstLate || p.lostDirection).toBe(false);
  });

  it('完成后重载仍保留首次判断、使用过的提示、独立证据和复测', () => {
    const p = restoreProgress(JSON.parse(JSON.stringify(worked)));
    expect(Object.values(completedAct3(p)).every(Boolean)).toBe(true);
    const notes = pathNotes(p).join(' ');
    for (const part of ['先猜都留下', '−0.5', '继续越变越大', '2.118', '奇异值是 3 和 1',
      '70%', '24 层', '我先猜错了乘数', '第 2 次通过，打开过提示', '往旁边再量一次', '两台装置']) {
      expect(notes).toContain(part);
    }
  });
});
