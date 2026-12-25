import { describe, expect, it } from 'vitest';
import { matVec, vecDot, vecNorm } from './common';
import { axialField } from './u08';
import { cavityPattern, simulateMicrowaveOven, simulateNotchHowl } from './everydayCases';
import { beadBalance, behavior, envelopeSamples, ringCheck, stringAt, stringShape, timeFactor, tipTest, transientPath } from './modeDiscovery';
import {
  axisTrial, cloudTrial, gramTrial, layerTrial, LONG_ANGLE, PANEL, PANEL_GAINS, PANEL_OUTPUTS,
  STEP_MATRIX, stepAxes,
} from './frameDiscovery';

describe('第三幕 · 从边界到时间', () => {
  it('波导截止两侧使用同样的距离单位，四壁上腔体场为零', () => {
    expect(axialField(.8, 1)).toBeCloseTo(Math.exp(-.6), 12);
    expect(axialField(1, 20)).toBe(1);
    expect(axialField(Math.SQRT2, Math.PI)).toBeCloseTo(-1, 12);
    for (const s of [.1, .35, .78]) for (const wall of [0, 1]) {
      expect(cavityPattern(s, wall)).toBeCloseTo(0, 12);
      expect(cavityPattern(wall, s)).toBeCloseTo(0, 12);
    }
    for (const aspect of [.9, 1, 1.25, 1.3]) {
      const rotating = simulateMicrowaveOven(true, aspect);
      expect(rotating.uniformity).toBeGreaterThan(simulateMicrowaveOven(false, aspect).uniformity);
      expect(rotating.field[9][10]).toBeCloseTo(rotating.field[12][11], 12);
    }
  });
  it('等幅单模与增长分开处理，增益和振幅不会被显示上限改写', () => {
    const run = simulateNotchHowl(1.12, false);
    expect(run.poleRadius).toBe(1.12);
    expect(run.ys[119]).toBeCloseTo(1.12 ** 119 * Math.sin(run.w0 * 119), 7);
    expect(simulateNotchHowl(1, false)).toMatchObject({ howling: false, behavior: '等幅' });
    expect(simulateNotchHowl(1.12, true).behavior).toBe('衰减');
  });

  it('支架在可调范围内只会对准乙的一个节圆', () => {
    const radii = Array.from({ length: 76 }, (_, i) => i + 15);
    expect(radii.filter(r => ringCheck(r).fits[0])).toEqual([]);
    expect(radii.filter(r => ringCheck(r).fits[1])).toEqual([61]);
    expect(ringCheck(55).heights[1] * ringCheck(65).heights[1]).toBeLessThan(0);
    expect(ringCheck(61).radius).toBeCloseTo(.6101, 4);
  });

  it('零曲线被排除，固定端检验值，自由端检验导数', () => {
    const grid = Array.from({ length: 13 }, (_, i) => i / 4);
    expect(grid.filter(q => tipTest(q, false).passes)).toEqual([1, 2, 3]);
    expect(grid.filter(q => tipTest(q, true).passes)).toEqual([.5, 1.5, 2.5]);
    for (const q of grid) {
      const derivative = (stringShape(q, 1 + 1e-6) - stringShape(q, 1 - 1e-6)) / 2e-6;
      expect(tipTest(q, true).slope).toBeCloseTo(derivative, 7);
    }
  });

  it('只有两种非零的两珠形状能让合力与位移成同一比例', () => {
    expect(beadBalance(3, 1)).toMatchObject({ pull: [-5, 1], factor: null });
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
      expect(beadBalance(x, y).factor).toBe(!x ? null : x === y ? -1 : x === -y ? -3 : null);
    }
  });

  it('同一对探头能分解两种形状，检不出第三种', () => {
    expect(stringAt(0).probes).toEqual([3, 1]);
    expect(stringAt(.25)).toMatchObject({ probes: [-1, 1], amounts: [0, -1], parallel: false });
    for (let i = 0; i <= 48; i++) {
      expect(stringAt(i / 48, [2, 0]).parallel).toBe(true);
      expect(stringAt(i / 48, [0, 1]).parallel).toBe(true);
      expect(stringAt(i / 48).y(1)).toBeCloseTo(0, 12);
    }
    for (const u of [1 / 3, 2 / 3]) expect(stringShape(3, u)).toBeCloseTo(0, 12);
  });

  it('符号和模长分工，时钟减半对应两个半步相乘', () => {
    expect(envelopeSamples(-.5)).toEqual([8, -4, 2, -1, .5]);
    expect([-.5, -1, -1.25, 0, 1].map(behavior)).toEqual(['衰减', '等幅', '增长', '衰减', '等幅']);
    const half = timeFactor(-1, .5, .5), whole = timeFactor(-1, .5, 1);
    expect(half.im).toBeCloseTo(Math.SQRT1_2);
    expect(half.re ** 2 - half.im ** 2).toBeCloseTo(whole.re, 7);
    expect(2 * half.re * half.im).toBeCloseTo(whole.im, 7);
    expect(whole.re).toBe(-.5);
    expect(timeFactor(-1, 1.5, 1).re).toEqual(whole.re);
    expect(timeFactor(-1, 1.5, .5).im).toBeCloseTo(-half.im);
  });

  it('非正规耦合的一步放大与长期衰减同时成立', () => {
    const path = transientPath(2, [0, 1]);
    expect(path[1].length).toBeCloseTo(Math.sqrt(4.25));
    path.forEach(({ pair }, n) => expect(pair).toEqual([4 * n / 2 ** n, 1 / 2 ** n]));
    expect(path[12].length).toBeLessThan(.012);
    expect(transientPath(0, [0, 1])[1].length).toBe(.5);
  });
});

describe('第三幕 · 从一步伸长到选基', () => {
  it('极轴给出一对正交输出，覆盖滑轨上所有方向的增益', () => {
    const best = stepAxes(77);
    expect(best.aligned).toBe(true);
    expect(LONG_ANGLE).toBeCloseTo(76.717474, 5);
    expect(stepAxes(167).reversed).toBe(true);
    expect(best.crossTerm).toBeCloseTo(0, 12);
    expect(best.lengths[0]).toBeCloseTo(1 + Math.sqrt(5) / 2, 10);
    expect(best.lengths[1]).toBeCloseTo(Math.sqrt(5) / 2 - 1, 10);
    const lengths = Array.from({ length: 181 }, (_, i) => axisTrial(STEP_MATRIX, i).lengths[0]);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(best.lengths[0]);
    expect(Math.min(...lengths)).toBeGreaterThanOrEqual(best.lengths[1]);
  });

  it('逐列测量的对称表，即使第一窗左右不再对称，也给出正确方向', () => {
    expect(PANEL_GAINS).toEqual([3, 1]);
    expect(PANEL_OUTPUTS).toEqual([[4, 1, 1], [0, 1, -1]]);
    expect(gramTrial(3, 2).G).toEqual([[10, 6], [6, 5]]);
    for (const left of [2, 3, 4, 5]) for (let x = 1; x <= 6; x++) {
      const t = gramTrial(left, x);
      expect(vecDot(t.v, t.w)).toBe(0);
      expect(t.dot).toBe(vecDot(t.w, t.gv));
      expect(t.dot === 0).toBe(x === left);
      if (!t.dot) {
        expect(t.squaredGain).toBe(5 + left ** 2);
        expect(t.gv).toEqual(t.v.map(a => t.squaredGain * a));
        expect(vecNorm(matVec(t.H, t.w))).toBeCloseTo(vecNorm(t.w));
      }
    }
  });

  it('留一层的矩阵误差、特定样本误差与全漏反例', () => {
    expect(layerTrial([1, 1], [3, 1]).model).toEqual(PANEL);
    expect(layerTrial([1, 0], [3, 1])).toMatchObject({
      matrixLoss: 1, sampleLoss: 2, y: [8, 2, 2], target: [8, 3, 1],
    });
    expect(layerTrial([1, 0], [1, -1]).y).toEqual([0, 0, 0]);
    expect(layerTrial([0, 1], [1, -1])).toMatchObject({ matrixLoss: 9, sampleLoss: 0 });
  });

  it('从过原点改成过均值，投影残差与最佳方向一起改变', () => {
    expect(cloudTrial(true, 0).mean).toEqual([5, 5]);
    for (const centered of [false, true]) {
      const losses = Array.from({ length: 37 }, (_, i) => {
        const { loss, saved, total } = cloudTrial(centered, i * 5);
        expect(loss + saved).toBeCloseTo(total, 10);
        return loss;
      });
      expect(Math.min(...losses)).toBeCloseTo(centered ? 3 : 29, 10);
      expect(5 * losses.indexOf(Math.min(...losses))).toBe(centered ? 135 : 45);
    }
  });
});
