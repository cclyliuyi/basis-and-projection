import { describe, expect, it } from 'vitest';
import {
  DETAIL, FLAT, GRID_SIZES, MIRROR, PHOTO, SIDES,
  checkAudience, checkLight, checkShifts, fitPhoto, inspectWeights, mean, measure, redistribute, squareToSine,
} from './discovery';
import {
  OPTIMAL_SQUARE_COEFFS, TARGET_FUNCTIONS, measureGibbsOvershoot,
  projectOntoBasis, squareFourierPartialSum, squareHarmonicCount,
} from './u01';

describe('U00 · 选择能回答问题的测量', () => {
  it('相同平均值可以对应不同的方向和过亮判断', () => {
    expect(mean(PHOTO)).toBe(5);
    expect(mean(MIRROR)).toBe(5);
    for (let d = 0; d <= 5; d++) {
      const { average, alarm } = redistribute(d);
      expect(average).toBe(5);
      expect(alarm).toBe(d >= 3);
    }
  });

  it('单色的平方误差与偏离平均值的距离吻合', () => {
    for (let grey = 0; grey <= 10; grey++) {
      expect(fitPhoto(0, 1, grey).error).toBe(20 + 4 * (grey - 5) ** 2);
    }
  });

  it('遍历十六套符号，只有一套能抵消整体平移、忽略组内交换并正确区分方向', () => {
    const rows = Array.from({ length: 16 }, (_, n) =>
      FLAT.map((_, i) => n & (1 << i) ? -1 : 1));
    expect(rows.filter(w => inspectWeights(w).valid)).toEqual([SIDES]);
    expect(inspectWeights(SIDES)).toMatchObject({ reading: 8, mirror: -8, shift: 0, swap: 8 });
    const invalid = inspectWeights([-1, 1, 1, -1]);
    expect(invalid.shift).toBe(0);
    expect(invalid.swap).not.toBe(invalid.reading);
  });
});

describe('U01 · 投影与原有实验的一致性', () => {
  it('标定非单位模板，改变刻度不改变投影', () => {
    expect(measure(PHOTO, FLAT)).toEqual({ reading: 20, self: 4, coefficient: 5 });
    expect(fitPhoto(2)).toMatchObject({ reading: 8, self: 4, coefficient: 2, image: [3, 3, 7, 7] });
    expect(fitPhoto(1, 2)).toMatchObject({ reading: 16, self: 16, coefficient: 1, image: [3, 3, 7, 7] });
    expect(fitPhoto(8).image).toEqual([-3, -3, 13, 13]);
    expect(() => measure(PHOTO, [0, 0, 0, 0])).toThrow();
    expect(() => measure(PHOTO, [1, 2])).toThrow();
  });

  it('残差正交于已用方向，并能被新模板完整读出', () => {
    const { image, residual, error } = fitPhoto(2);
    expect(residual).toEqual(DETAIL);
    expect([FLAT, SIDES, DETAIL].map(u => measure(residual, u).reading)).toEqual([0, 0, 4]);
    expect(measure(PHOTO, PHOTO).self).toBe(measure(image, image).self + error);
    for (let c = 0; c <= 8; c += 0.5) {
      expect(fitPhoto(c).error).toBe(4 + (2 * (c - 2)) ** 2);
    }
  });

  it('中点求积同时标定两个面积，细分后趋近积分', () => {
    let lastError = Infinity;
    for (const n of GRID_SIZES) {
      const plain = squareToSine(n, false);
      const unit = squareToSine(n, true);
      expect(plain.self).toBeCloseTo(Math.PI, 10);
      expect(unit.self).toBeCloseTo(1, 10);
      expect(unit.amplitude).toBeCloseTo(plain.amplitude, 10);
      const err = Math.abs(plain.reading - 4);
      expect(err).toBeLessThan(lastError);
      lastError = err;
    }
    expect(squareToSine(4, false).reading).toBeCloseTo(Math.PI * Math.SQRT2, 10);
  });

  it('手调的 b₁ 和三联图的 c₂ 乘回各自模板得到同一条波', () => {
    const lab = projectOntoBasis(TARGET_FUNCTIONS.square, 'fourier', 3);
    expect(squareToSine(0, false).coefficient).toBeCloseTo(OPTIMAL_SQUARE_COEFFS[0], 10);
    expect(lab.coeffs[2]).toBeCloseTo(squareToSine(0, true).coefficient, 4);
    expect(lab.coeffs[2] * lab.basisFns[2](Math.PI / 2)).toBeCloseTo(4 / Math.PI, 4);
  });

  it('N 计算常数和零系数，只有加入新奇次正弦才改变方波近似', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 13, 25].map(squareHarmonicCount)).toEqual([0, 0, 1, 1, 1, 1, 2, 3, 6]);
    expect(squareFourierPartialSum(1, 2)).toBe(0);
    expect(squareFourierPartialSum(1, 6)).toBe(squareFourierPartialSum(1, 3));
    const low = measureGibbsOvershoot(3);
    const high = measureGibbsOvershoot(25);
    expect(low.maxVal).toBeCloseTo(4 / Math.PI, 10);
    expect(high.peakX).toBeCloseTo(Math.PI / 12, 10);
    expect(high.maxVal).toBeCloseTo(1.1813, 4);
    const haar = projectOntoBasis(TARGET_FUNCTIONS.square, 'haar', 2);
    expect(haar.coeffs[0]).toBeCloseTo(0, 10);
    expect(haar.coeffs[1]).toBeCloseTo(-Math.sqrt(2 * Math.PI), 10);
    expect(high.overshootPct).toBeLessThan(low.overshootPct);
    expect(high.overshootPct).toBeGreaterThan(8.94);
    expect(measureGibbsOvershoot(2001).overshootPct).toBeCloseTo(8.949, 3);
  });
});

describe('U20 · 迁移证据', () => {
  it('采光复测接受全部三种可选刻度，并按学生自己的刻度判定读数和份数', () => {
    for (const k of [1, 2, 3]) {
      const w = [2, -1, -1, 2, -1, -1].map(x => String(k * x));
      expect(checkLight(w, [String(36 * k), String(3 / k), '9'])).toBeNull();
      expect(checkLight(w, [String(36 * k), '9', '9'])).toContain('份数');
    }
    expect(checkLight('1 -1 -1 1 -1 -1'.split(' '), [])).toContain('全是 1');
    expect(checkLight('2 0 -1 2 -1 -2'.split(' '), [])).toContain('交换');
    expect(checkLight('0 0 0 0 0 0'.split(' '), [])).toContain('正数');
  });

  const weights = ['-2', '2', '-2', '2'];
  const answers = ['16', '16', '1', '4'];
  it('按不变性、分组、方向和四个计算结果逐项反馈', () => {
    expect(checkShifts(weights, answers)).toBeNull();
    expect(checkShifts(['2', '2', '2', '2'], answers)).toContain('没有差别');
    expect(checkShifts(['-2', '-2', '2', '2'], answers)).toContain('交换');
    expect(checkShifts(['2', '-2', '2', '-2'], answers)).toContain('增大');
    expect(checkShifts([], answers)).not.toBeNull();
    for (let i = 0; i < 4; i++) {
      expect(checkShifts(weights, answers.map((v, j) => i === j ? '0' : v))).not.toBeNull();
    }
  });

  it('接受多种客流反例，峰值可以出现在早场或晚场，也可以恰好等于阈值', () => {
    for (const row of [[8, 15, 8, 9, 8, 12], [16, 12, 8, 12, 0, 12], [0, 0, 24, 36, 0, 0]]) {
      expect(checkAudience(row.map(String))).toBeNull();
    }
  });

  it('不把无效记录、错误摘要或未改变结论的记录当作证据', () => {
    for (const row of [[], [-1, 15, 9, 9, 16, 12], [8, 15.5, 8, 8.5, 8, 12], ['', 15, 16, 9, 8, 12]]) {
      expect(checkAudience(row.map(String))).toContain('非负整数');
    }
    expect(checkAudience('8 15 8 11 8 12'.split(' '))).toContain('总人数');
    expect(checkAudience('10 15 6 12 7 10'.split(' '))).toContain('总体均值符合');
    expect(checkAudience('8 12 8 12 8 12'.split(' '))).toContain('峰值');
  });
});
