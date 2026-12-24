import { describe, expect, it } from 'vitest';
import { lShapeEigenModes, rectModeList, slabEigen, solveCustomCavityModes } from './u08';

describe('U08 边界带来离散数值核', () => {
  it('WR-90 矩形波导（a=22.86mm, b=10.16mm）主模 TE10 截止频率约 6.557 GHz', () => {
    const modes = rectModeList(0.02286, 0.01016, 2, 2);
    expect(modes[0].type).toBe('TE');
    expect(modes[0].m).toBe(1);
    expect(modes[0].n).toBe(0);
    expect(modes[0].fcGHz).toBeCloseTo(6.557, 2);
  });

  it('区间长度 L 越大，相邻离散本征值间距越小（趋向连续谱）', () => {
    const small = slabEigen(1, 5);
    const large = slabEigen(5, 5);
    expect(small[1] - small[0]).toBeGreaterThan((large[1] - large[0]) * 20);
  });

  it('二维 L 形腔体最小特征值严格为正且递增', () => {
    const res = lShapeEigenModes(10, 4);
    expect(res.values[0]).toBeGreaterThan(0);
    for (let i = 1; i < res.values.length; i++) {
      expect(res.values[i]).toBeGreaterThanOrEqual(res.values[i - 1] - 1e-9);
    }
  });

  it('自定义画墙腔体掩码正确求解正递增本征值', () => {
    const mask = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => r > 0 && r < 7 && c > 0 && c < 7 && !(r === 3 && c === 3)),
    );
    const res = solveCustomCavityModes(mask, 3);
    expect(res.values.length).toBe(3);
    expect(res.values[0]).toBeGreaterThan(0);
    expect(res.values[1]).toBeGreaterThanOrEqual(res.values[0] - 1e-9);
    expect(Number.isNaN(res.fields[0][3][3])).toBe(true);
  });
});
