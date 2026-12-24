import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DOMAIN,
  TARGET_FUNCTIONS,
  demodulateIQ,
  evaluateIQModulation,
  fourierBasis,
  haarBasis,
  innerProduct,
  legendreBasis,
  makeFreehandFunction,
  measureGibbsOvershoot,
  projectOntoBasis,
} from './u01';

describe('U01 正交基与内积核', () => {
  const [a, b] = DEFAULT_DOMAIN;

  it('傅里叶基前 9 项两两正交且归一', () => {
    for (let i = 0; i < 9; i++) {
      for (let j = i; j < 9; j++) {
        const ip = innerProduct(fourierBasis(i), fourierBasis(j), a, b, 600);
        expect(ip).toBeCloseTo(i === j ? 1 : 0, 5);
      }
    }
  });

  it('勒让德多项式基前 6 项两两正交且归一', () => {
    for (let i = 0; i < 6; i++) {
      for (let j = i; j < 6; j++) {
        const ip = innerProduct(legendreBasis(i), legendreBasis(j), a, b, 600);
        expect(ip).toBeCloseTo(i === j ? 1 : 0, 4);
      }
    }
  });

  it('哈尔小波基前 8 项两两正交且归一', () => {
    for (let i = 0; i < 8; i++) {
      for (let j = i; j < 8; j++) {
        const ip = innerProduct(haarBasis(i), haarBasis(j), a, b, 1024, undefined, true);
        expect(ip).toBeCloseTo(i === j ? 1 : 0, 8);
      }
    }
  });

  it('正交投影定理：残差与前 N 个基函数均正交，且 Parseval 能量单调逼近', () => {
    const f = TARGET_FUNCTIONS.triangle;
    const res = projectOntoBasis(f, 'fourier', 15);

    for (let m = 0; m < res.N; m++) {
      const ip = innerProduct(
        (x) => f(x) - res.partialSum(x),
        res.basisFns[m],
        a,
        b,
        600,
      );
      expect(Math.abs(ip)).toBeLessThan(1e-3);
    }

    for (let i = 1; i < res.residualCurve.length; i++) {
      expect(res.residualCurve[i].residual).toBeLessThanOrEqual(res.residualCurve[i - 1].residual + 1e-10);
    }

    expect(res.energyRatio).toBeGreaterThan(0.99);
    expect(res.energyRatio).toBeLessThanOrEqual(1.0);
  });

  it('Gibbs 现象：方波在傅里叶基下 N=15, 41, 81 过冲均停留在 8%–10%，而哈尔基零过冲', () => {
    for (const N of [15, 41, 81]) {
      const g = measureGibbsOvershoot(N);
      expect(g.overshootPct).toBeGreaterThan(8.0);
      expect(g.overshootPct).toBeLessThan(10.0);
    }

    const haarRes = projectOntoBasis(TARGET_FUNCTIONS.square, 'haar', 16);
    let maxAbs = 0;
    for (let i = 0; i <= 200; i++) {
      const x = a + ((b - a) * (i + 0.5)) / 201;
      maxAbs = Math.max(maxAbs, Math.abs(haarRes.partialSum(x)));
    }
    expect(maxAbs).toBeLessThanOrEqual(1.0001);
    expect(haarRes.residualNorm).toBeLessThan(1e-6);
  });

  it('非正交帽函数基：直接套内积误差大于 Gram 方程最优解，且最优解残差与所有基正交', () => {
    const f = TARGET_FUNCTIONS.smoothMix;
    const res = projectOntoBasis(f, 'hat', 9);

    expect(res.isOrthogonal).toBe(false);
    expect(res.gramMatrix).toBeDefined();
    expect(res.naiveResidualNorm).toBeGreaterThan(res.residualNorm * 1.5);

    for (let m = 0; m < res.N; m++) {
      const ip = innerProduct(
        (x) => f(x) - res.optimalPartialSum(x),
        res.basisFns[m],
        a,
        b,
        800,
        undefined,
        true,
      );
      expect(Math.abs(ip)).toBeLessThan(1e-3);
    }
  });

  it('手绘插值函数在端点和中点精确匹配', () => {
    const f = makeFreehandFunction([-1, 0, 1], [-Math.PI, Math.PI]);
    expect(f(-Math.PI)).toBeCloseTo(-1, 10);
    expect(f(0)).toBeCloseTo(0, 10);
    expect(f(Math.PI)).toBeCloseTo(1, 10);
    expect(f(Math.PI / 2)).toBeCloseTo(0.5, 10);
  });

  it('I/Q 正交解调可无损还原任意星座坐标', () => {
    const pairs = [
      [1, 1],
      [-0.75, 0.42],
      [0.33, -0.91],
    ];
    for (const [iTrue, qTrue] of pairs) {
      const out = demodulateIQ((t) => evaluateIQModulation(iTrue, qTrue, t));
      expect(out.i).toBeCloseTo(iTrue, 6);
      expect(out.q).toBeCloseTo(qTrue, 6);
    }
  });
});
