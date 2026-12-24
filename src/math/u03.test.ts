import { describe, expect, it } from 'vitest';
import {
  det2,
  dot2,
  eigenSymmetric2,
  matVec2,
  offDiagonalEnergy,
  orthogonalTransform2,
  rotationMatrix2,
  shearMatrix,
  simulateCoupledSystem,
  trace2,
  type Mat2,
} from './u03';

describe('U03 换基即换视角数值核', () => {
  it('正交相似变换严格保迹、保行列式、保内积', () => {
    const A: Mat2 = [
      [2.1, 0.9],
      [0.9, 1.3],
    ];
    for (const theta of [0.2, 0.77, 1.5, 2.6]) {
      const Ap = orthogonalTransform2(A, theta);
      expect(trace2(Ap)).toBeCloseTo(trace2(A), 12);
      expect(det2(Ap)).toBeCloseTo(det2(A), 12);

      const Q = rotationMatrix2(theta);
      const u = [1.2, -0.7] as const;
      const v = [0.4, 2.3] as const;
      expect(dot2(matVec2(Q, u), matVec2(Q, v))).toBeCloseTo(dot2(u, v), 12);
    }
  });

  it('实对称 2×2 解析特征分解：在 thetaOpt 处非对角元严格归零且两特征向量正交', () => {
    const A: Mat2 = [
      [2.2, 1.05],
      [1.05, 1.4],
    ];
    const eig = eigenSymmetric2(A);
    const diag = orthogonalTransform2(A, eig.thetaOpt);

    expect(Math.abs(diag[0][1])).toBeLessThan(1e-12);
    expect(Math.abs(diag[1][0])).toBeLessThan(1e-12);
    expect(diag[0][0]).toBeCloseTo(eig.lambda1, 12);
    expect(diag[1][1]).toBeCloseTo(eig.lambda2, 12);
    expect(Math.abs(dot2(eig.q1, eig.q2))).toBeLessThan(1e-12);
  });

  it('耦合双振子总能量守恒，且简正模严格按独立单频余弦振荡', () => {
    const k = 4.0;
    const kc = 1.5;
    const s0 = simulateCoupledSystem(1.0, 0.2, k, kc, 0);
    for (const t of [0.3, 1.1, 2.7, 5.4, 9.2]) {
      const st = simulateCoupledSystem(1.0, 0.2, k, kc, t);
      expect(st.energy).toBeCloseTo(s0.energy, 10);
      expect(st.u1).toBeCloseTo(s0.u1 * Math.cos(s0.w1 * t), 10);
      expect(st.u2).toBeCloseTo(s0.u2 * Math.cos(s0.w2 * t), 10);
    }
  });

  it('亏损非对称剪切矩阵对任意正交旋转都无法对角化（非对角耦合能量恒 > 0）', () => {
    const S = shearMatrix(1.2);
    let minOff = Infinity;
    for (let i = 0; i < 360; i++) {
      const theta = (i * Math.PI) / 180;
      const off = offDiagonalEnergy(orthogonalTransform2(S, theta));
      minOff = Math.min(minOff, off);
    }
    expect(minOff).toBeGreaterThan(0.5);
  });
});
