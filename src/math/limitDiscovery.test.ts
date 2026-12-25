import { describe, expect, it } from 'vitest';
import { compareHaarFourier } from './u15';
import { vecDot } from './common';
import { bandExperiment, calibrationTrial, camera, gaussianWindow, halves, imprint, keepLargest, LAMBDAS, SEATS, SIZES, spectralEnergy, stamp, STEADY, windowTrial } from './limitDiscovery';
import { right, same } from './shiftDiscovery';

describe('测量的不确定性、时频和小波', () => {
  it('区分方向消失与噪声区间重叠', () => {
    expect(camera(0, -2, 0).image).toEqual(camera(0, 2, 0).image);
    expect(camera(0, -2, 0).reverse).toBeNull();
    expect(camera(.1, -2, .2).image).toEqual(camera(.1, 2, -.2).image);
    expect(camera(.1, 2, 0).reverse).toBe(2);
    expect(camera(.1, 2, .2)).toMatchObject({ reverse: 4, uncertainty: 2 });
    expect(camera(1, -2, -.2).uncertainty).toBe(.2);
  });

  it('最小标定误差不能保证另一张图最好', () => {
    expect(LAMBDAS.map(v => calibrationTrial(v).risk)).toEqual([4, .5, .625, 1.3]);
    expect(calibrationTrial(.01).estimates).toEqual([2, -1]);
    expect(calibrationTrial(0, true).risk).toBe(0);
    expect(calibrationTrial(.01, true).risk).toBe(2.25);
  });

  it('集中算子迹按物理带宽计，改变采样率和时长有不同后果', () => {
    const plots = [0, 1, 2, 3].map(bandExperiment);
    expect(plots.map(b => b.count)).toEqual([16, 32, 32, 16]);
    expect(plots.map(b => b.trace)).toEqual([4, 4, 8, 8]);
    expect(plots.map(b => b.levels.filter(x => x >= .9).length)).toEqual([3, 3, 7, 7]);
    for (const b of plots) {
      expect(b.trace).toBe(2 * b.time * b.bandwidth);
      expect(b.levels.filter(x => x >= .7).length).toBeGreaterThan(b.levels.filter(x => x >= .9).length);
    }
  });

  it('柱子对应的实波形两两正交，直接对频谱积分得到的带内能量和柱高一致', () => {
    for (const { fs, tapers, bandwidth, levels } of [0, 1, 2, 3].map(bandExperiment)) {
      for (const [i, wave] of tapers.entries()) {
        for (let j = 0; j <= i; j++) expect(vecDot(wave, tapers[j])).toBeCloseTo(i === j ? 1 : 0, 9);
        const area = (half: number) => {
          const h = 2 * half / 512;
          let sum = 0;
          for (let k = 0; k < 512; k++) sum += spectralEnergy(wave, fs, -half + h * (k + .5));
          return sum * h;
        };
        expect(area(fs / 2)).toBeCloseTo(1, 9);
        expect(area(bandwidth)).toBeCloseTo(levels[i], 4);
      }
    }
  });

  it('窗端点采用左闭右开。移窗只改纯复单音的相位，窗长改变互投幅度', () => {
    expect(windowTrial(8, 24).hasClick).toBe(false);
    expect(windowTrial(8, 25).hasClick).toBe(true);
    expect(windowTrial(8, 32).hasClick).toBe(true);
    expect(windowTrial(8, 33).hasClick).toBe(false);
    expect(windowTrial(8, 4).leak).toBeCloseTo(.901764, 5);
    for (const size of SIZES) {
      const first = windowTrial(size, 0);
      expect(first.projection(8)).toBe(1);
      expect(first.leak === 0).toBe(size >= 32);
      for (let i = 0; i <= 64 - size; i++) {
        const w = windowTrial(size, i);
        expect(w.leak).toBe(first.leak);
        for (const axis of ['x', 'y'] as const) {
          expect(w.arrows.reduce((s, a) => s + a[axis], 0) / size).toBeCloseTo(w.average[axis], 9);
        }
        expect(Math.hypot(w.average.x, w.average.y)).toBeCloseTo(w.leak, 8);
      }
    }
  });

  it('能量标准差的 Hz 与角频率约定一致，给定单窗规格不可同时达到', () => {
    for (let ms = 10; ms <= 160; ms += 10) {
      const g = gaussianWindow(ms);
      expect(g.dt * g.df).toBeCloseTo(1 / (4 * Math.PI), 10);
      expect(g.dt * g.dw).toBeCloseTo(.5, 10);
      expect(g.timePower(g.dt)).toBeCloseTo(Math.exp(-.5), 10);
      expect(g.freqPower(g.df)).toBeCloseTo(Math.exp(-.5), 10);
      expect(ms <= 40 && g.df <= 1).toBe(false);
    }
  });

  it('均值与半差可逆。峰值刻度的八把尺正交，除以平方长度得到份数', () => {
    const pair = halves(SEATS);
    expect(pair.means).toEqual(halves(STEADY).means);
    expect(pair.details).toEqual([0, 0, 0, 4]);
    const full = imprint(SEATS, Array(8).fill(true));
    expect(full.amounts).toEqual([3, -1, 0, 0, 0, 0, 0, 4]);
    expect(full.result).toEqual(SEATS);
    for (let i = 0; i < 8; i++) {
      const a = stamp(i);
      expect(vecDot(a.shape, SEATS) / a.size).toBe(full.amounts[i]);
      for (let j = 0; j < 8; j++) expect(vecDot(a.shape, stamp(j).shape)).toBe(i === j ? a.size : 0);
    }
  });

  it('单位刻度下挑最大的三项，错开一拍后要留七项才能无损', () => {
    expect(keepLargest(SEATS, 3)).toMatchObject({ count: 3, error: 0 });
    const shifted = right(SEATS, 1);
    expect(keepLargest(shifted, 3)).toMatchObject({ count: 7, error: 13 });
    expect(same(keepLargest(shifted, 7).result, shifted)).toBe(true);
    expect(keepLargest(shifted, 6).error).toBeGreaterThan(0);
  });
});

describe('进阶手绘实验的预算和主线一致', () => {
  it('一个实正弦只需一个实数，移相后一般要两个。八拍示例三项 Haar 可精确恢复', () => {
    const tone = Array.from({ length: 64 }, (_, i) => Math.sin(6 * Math.PI * i / 64));
    expect(compareHaarFourier(tone, 1).fRmse).toBeLessThan(1e-10);
    expect(compareHaarFourier(right(tone, 1), 1).fRmse).toBeGreaterThan(.1);
    expect(compareHaarFourier(right(tone, 1), 2).fRmse).toBeLessThan(1e-10);
    expect(compareHaarFourier(SEATS, 3).wRmse).toBeLessThan(1e-10);
    expect(compareHaarFourier(SEATS, 8).fRmse).toBeLessThan(1e-10);
  });
});
