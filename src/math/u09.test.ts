import { describe, expect, it } from 'vitest';
import { nonNormalTransientCurve, poleQualityFactor, simulateFdtd1D } from './u09';

describe('U09 本征值的位置数值核', () => {
  it('极点越靠近虚轴，品质因数 Q 越高', () => {
    expect(poleQualityFactor(-0.02, 5)).toBeGreaterThan(poleQualityFactor(-1.5, 5));
    expect(poleQualityFactor(0, 5)).toBe(Infinity);
  });

  it('FDTD 一维推进满足 CFL 稳定性判据：S ≤ 1 稳定，S > 1 发散', () => {
    const stable = simulateFdtd1D(0.9, 80, 160);
    const unstable = simulateFdtd1D(1.12, 80, 160);
    expect(stable.diverged).toBe(false);
    expect(unstable.diverged).toBe(true);
  });

  it('非正规矩阵即使特征值全为负（稳定），也会产生显著的瞬态能量暴涨', () => {
    const res = nonNormalTransientCurve(-0.2, 6, 20, 200);
    expect(res.peakNorm).toBeGreaterThan(5);
    expect(res.norms[res.norms.length - 1]).toBeLessThan(res.peakNorm);
  });
});
