import { describe, expect, it } from 'vitest';
import { degeneracySplitLevels, planeWaveExpansion, sphereInnerProduct, sphericalBesselJ } from './u07';

describe('U07 旋转对称：Bessel 与球谐数值核', () => {
  it('球贝塞尔 j0, j1 与解析公式一致', () => {
    expect(sphericalBesselJ(0, 1.5)).toBeCloseTo(Math.sin(1.5) / 1.5, 10);
    const x = Math.PI / 2;
    expect(sphericalBesselJ(1, x)).toBeCloseTo(Math.sin(x) / (x * x) - Math.cos(x) / x, 10);
  });

  it('实球谐函数在单位球面上正交归一', () => {
    expect(sphereInnerProduct(0, 0, 0, 0)).toBeCloseTo(1, 2);
    expect(sphereInnerProduct(2, 1, 2, 1)).toBeCloseTo(1, 2);
    expect(Math.abs(sphereInnerProduct(1, 0, 2, 0))).toBeLessThan(0.02);
    expect(Math.abs(sphereInnerProduct(1, 1, 1, -1))).toBeLessThan(0.02);
  });

  it('平面波 Rayleigh 展开在 N ≳ ka 后快速收敛', () => {
    const ka = 5;
    const cosTh = 0.6;
    const exactRe = Math.cos(ka * cosTh);
    const exactIm = Math.sin(ka * cosTh);
    const low = planeWaveExpansion(ka, cosTh, 2);
    const high = planeWaveExpansion(ka, cosTh, 15);
    expect(Math.hypot(high.re - exactRe, high.im - exactIm)).toBeLessThan(0.01);
    expect(Math.hypot(high.re - exactRe, high.im - exactIm)).toBeLessThan(
      Math.hypot(low.re - exactRe, low.im - exactIm),
    );
  });

  it('无破缺时 2l+1 个模式严格简并，加扰动后分裂', () => {
    const intact = degeneracySplitLevels(3, 5, 0);
    const broken = degeneracySplitLevels(3, 5, 1.0);
    expect(intact.length).toBe(7);
    expect(intact.every((item) => item.energy === 5)).toBe(true);
    expect(new Set(broken.map((item) => item.energy.toFixed(4))).size).toBe(7);
  });
});
