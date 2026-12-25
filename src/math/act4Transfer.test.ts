import { describe, expect, it } from 'vitest';
import {
  birdCheck, BRIGHT_RANGE, DIM_RANGE, highestPassing, impactRun, lampCheck, lampVerdict,
  peakRange, radarSlice, requiredRate, requiredSweep, ringCamera, ringWitness, SWEEPS,
} from './act4Transfer';
import { simulateAct4RadarImage, simulateImpactDenoise } from './mediaLab';
import { same } from './shiftDiscovery';

describe('智能车验收与独立迁移', () => {
  it('网格细化不改三个相同位置的功率，距离尺度和验收要求分开', () => {
    for (const mhz of SWEEPS) {
      const coarse = radarSlice(mhz, false), fine = radarSlice(mhz, true);
      expect(fine.dip).toBe(coarse.dip);
      expect(coarse.data).toEqual(fine.data.filter((_, j) => j % 6 === 0));
      expect(coarse.ranges.slice(3, 6)).toEqual([22, 22.375, 22.75]);
      expect(coarse.dip).toBeCloseTo(1 - coarse.data[4] / coarse.data[3]);
    }
    expect(radarSlice(100, true).dip).toBeLessThan(0);
    expect(radarSlice(200, true)).toMatchObject({ width: .75, passes: false });
    expect(requiredSweep).toBe(2);
    expect(requiredRate).toBe(1);
    expect(radarSlice(300, true).dip).toBeCloseTo(.827635, 6);
  });

  it('进阶热图的三个靶心落在网格上，最细物理尺度不小于两行间距', () => {
    const sim = simulateAct4RadarImage({ windowType: 'hann', bandwidthMHz: 600, wienerLambda: .025 });
    const { width, height, data } = sim.radarMap;
    expect(30 / (height - 1)).toBeLessThanOrEqual(sim.rangeResM / 2);
    for (const [r, angle] of [[22, -10], [24.4, -2], [34, 16]]) {
      const i = (angle + 40) * (width - 1) / 80, j = (42 - r) * (height - 1) / 30;
      expect(i).toBeCloseTo(Math.round(i));
      expect(j).toBeCloseTo(Math.round(j));
      expect(data[(Math.round(j) * width + i) * 3]).toBeGreaterThan(.9);
    }
  });

  it('环形路标允许任意合格证人，包含首尾检验，空白不当零', () => {
    for (const n of [0, 1, 2, 8, 9, 10]) {
      const x = [n, 10 - n, n, 10 - n];
      expect(ringCamera(x)).toEqual([5, 5, 5, 5]);
      expect(ringWitness(x.map(String))).toBe('');
    }
    for (const x of [['', '10', '0', '10'], ['5', '5', '5', '5'], ['9', '1', '9', '2']]) {
      expect(ringWitness(x)).toBeTruthy();
    }
  });

  it('重新运行进阶实验的原记录，平移一拍后阈值 0.55 不再达到保峰标准', () => {
    const original = simulateImpactDenoise();
    expect(same(impactRun(0, 0).out, original.fourierOut)).toBe(true);
    expect(same(impactRun(0, 1).out, original.waveletOut)).toBe(true);
    expect(highestPassing([0])).toBe(2);
    expect(highestPassing([0, 1])).toBe(1);
    expect(impactRun(0, 2).ratio).toBeCloseTo(.8848, 4);
    expect(impactRun(1, 2).ratio).toBeLessThan(.8);
    expect(impactRun(0, 0).ratio).toBeCloseTo(impactRun(1, 0).ratio, 10);
  });

  it('灯光任务接收多组反例，拒绝不符合量程、阈值和均值的输入', () => {
    const ok = ['5', '5', '2', '8'];
    expect(lampCheck(2, ok, 1)).toBe('');
    expect(lampCheck(2, ['3.5', '6.5', '10', '0'], 1)).toBe('');
    expect(lampCheck(1, ok, 1)).toBeTruthy();
    expect(lampCheck(2, ok, 0)).toBeTruthy();
    for (const x of [['2', '8', '9', '1'], ['4', '5', '9', '1'], ['5', '5', '7', '3'], ['5', '5', '11', '-1']]) {
      expect(lampCheck(2, x, 1)).toBeTruthy();
    }
  });

  it('报告依据最不利情形签字，并独立复核鸟鸣包络的采样与时频限制', () => {
    expect(DIM_RANGE).toEqual([7, 9]);
    expect(BRIGHT_RANGE).toEqual([8.25, 8.75]);
    expect(peakRange(-.75, .25, .25)).toEqual(DIM_RANGE);
    expect(peakRange(0, .25, .25)).toEqual([5, 6]);
    expect(lampVerdict(['7', '9'], 2, ['8.25', '8.75'], 1)).toBe('');
    expect(lampVerdict(['7', '9'], 0, ['8.25', '8.75'], 1)).toBeTruthy();
    expect(lampVerdict(['7', '9'], 2, ['8.25', '8.75'], 0)).toBeTruthy();
    expect(birdCheck('12', 1)).toBe(false);
    expect(birdCheck('15', 1)).toBe(true);
    expect(birdCheck('15', 2)).toBe(false);
  });
});
