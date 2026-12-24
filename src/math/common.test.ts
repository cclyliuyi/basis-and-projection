import { describe, expect, it } from 'vitest';
import {
  besselJ,
  cAbs,
  dft,
  idft,
  jacobiEigenSymmetric,
  realSphericalHarmonic,
  sphericalBesselJ,
  svdReal,
  svdReconstruct,
} from './common';

describe('共享数值底座 common.ts', () => {
  it('DFT 与 IDFT 严格互逆', () => {
    const x = [1.2, -0.5, 0.8, 2.1, -1.3, 0.0, 0.7, -0.4];
    const y = idft(dft(x));
    for (let i = 0; i < x.length; i++) {
      expect(y[i].re).toBeCloseTo(x[i], 10);
      expect(Math.abs(y[i].im)).toBeLessThan(1e-10);
    }
  });

  it('Jacobi 特征分解精确对角化实对称阵', () => {
    const A = [
      [3, -1, 0],
      [-1, 2, -1],
      [0, -1, 3],
    ];
    const { values, vectors } = jacobiEigenSymmetric(A);
    expect(values[0]).toBeCloseTo(1, 10);
    expect(values[1]).toBeCloseTo(3, 10);
    expect(values[2]).toBeCloseTo(4, 10);
    // 特征向量列两两正交
    let dot01 = 0;
    for (let r = 0; r < 3; r++) dot01 += vectors[r][0] * vectors[r][1];
    expect(Math.abs(dot01)).toBeLessThan(1e-10);
  });

  it('SVD 能无损重建原始非方阵', () => {
    const A = [
      [1, 2, 0],
      [3, -1, 2],
      [0, 1, 4],
      [-2, 0, 1],
    ];
    const svd = svdReal(A);
    const rec = svdReconstruct(svd, 3);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        expect(rec[i][j]).toBeCloseTo(A[i][j], 9);
      }
    }
    expect(cAbs({ re: svd.S[0], im: 0 })).toBeGreaterThanOrEqual(svd.S[1]);
  });

  it('球贝塞尔、柱贝塞尔与实球谐函数数值准确', () => {
    expect(besselJ(0, 0)).toBe(1);
    expect(besselJ(0, 2.4048255577)).toBeCloseTo(0, 6);
    expect(sphericalBesselJ(0, 1.5)).toBeCloseTo(Math.sin(1.5) / 1.5, 10);
    expect(sphericalBesselJ(5, 0.5)).toBeGreaterThan(0);
    expect(realSphericalHarmonic(0, 0, 1.0, 0.5)).toBeCloseTo(1 / Math.sqrt(4 * Math.PI), 10);
  });
});
