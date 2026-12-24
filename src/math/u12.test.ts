import { describe, expect, it } from 'vitest';
import { fdtd1DDispersionRatio, galerkinExactSolution, galerkinReconstruct, galerkinSolve1D } from './u12';

describe('U12 数值方法即选基数值核', () => {
  it('正弦基严格对角，且 N=5 时精确还原双频解析解', () => {
    const r = galerkinSolve1D('sine', 5, 1.0);
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        if (i !== j) expect(r.A[i][j]).toBe(0);
      }
    }
    const xs = Array.from({ length: 41 }, (_, i) => i / 40);
    const approx = galerkinReconstruct('sine', 5, r.coeffs, xs);
    for (let i = 0; i < xs.length; i++) {
      expect(approx[i]).toBeCloseTo(galerkinExactSolution(xs[i], 1.0), 10);
    }
  });

  it('帽函数基刚度阵严格三对角且随 N 增大收敛', () => {
    const r6 = galerkinSolve1D('hat', 6, 1.0);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        if (Math.abs(i - j) > 1) expect(r6.A[i][j]).toBe(0);
      }
    }
    const xs = Array.from({ length: 41 }, (_, i) => i / 40);
    const rms = (N: number) => {
      const r = galerkinSolve1D('hat', N, 1.0);
      const a = galerkinReconstruct('hat', N, r.coeffs, xs);
      return Math.sqrt(a.reduce((s, v, idx) => s + (v - galerkinExactSolution(xs[idx], 1.0)) ** 2, 0) / xs.length);
    };
    expect(rms(24)).toBeLessThan(rms(6));
  });

  it('FDTD 魔幻步长 S=1 无色散，S<1 且 PPW 越小时色散越重', () => {
    expect(fdtd1DDispersionRatio(1.0, 5)).toBeCloseTo(1.0, 9);
    expect(Math.abs(fdtd1DDispersionRatio(0.5, 3) - 1)).toBeGreaterThan(
      Math.abs(fdtd1DDispersionRatio(0.5, 20) - 1),
    );
  });
});
