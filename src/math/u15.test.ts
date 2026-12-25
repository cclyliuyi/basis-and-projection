import { describe, expect, it } from 'vitest';
import { haarDwt1D, haarIdwt1D, hadamardMatrix, simulateCdma } from './u15';

describe('U15 小波多尺度与 Walsh–Hadamard 有限群数值核', () => {
  it('Haar DWT 正反变换互逆且严格保能量（Parseval）', () => {
    const sig = Array.from({ length: 32 }, (_, i) => (i < 16 ? 1 : -1) + (i === 22 ? 3 : 0));
    const coeffs = haarDwt1D(sig);
    const rec = haarIdwt1D(coeffs);
    const e1 = sig.reduce((s, v) => s + v * v, 0);
    const e2 = coeffs.reduce((s, v) => s + v * v, 0);
    expect(e2).toBeCloseTo(e1, 10);
    for (let i = 0; i < sig.length; i++) {
      expect(rec[i]).toBeCloseTo(sig[i], 10);
    }
  });

  it('Hadamard 矩阵 H₄ 满足 H Hᵀ = 4I', () => {
    const H = hadamardMatrix(4);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        let dot = 0;
        for (let k = 0; k < 4; k++) dot += H[i][k] * H[j][k];
        expect(dot).toBe(i === j ? 4 : 0);
      }
    }
  });

  it('同步可拆回；交替码错一格只翻转自己，错两格回到原码', () => {
    const bits = [1, -1, 1, 1];
    const sync = simulateCdma(bits, 0);
    for (let u = 0; u < 4; u++) expect(sync.recovered[u]).toBeCloseTo(bits[u], 10);

    expect(simulateCdma(bits, 1).recovered).toEqual([1, 1, 1, 1]);
    expect(simulateCdma(bits, 2).recovered).toEqual(bits);
  });

  it('两正两负错一格投到用户 3，码片乘积求和后按平方长度归一', () => {
    const result = simulateCdma([1, -1, 1, -1], 1, 2);
    expect(result.shifted).toEqual([-1, 1, 1, -1]);
    expect(result.projection).toEqual([0, 0, 0, -1]);
    expect(result.recovered).toEqual([1, -1, 0, -2]);
    expect(simulateCdma([1, -1, 1, -1], 2, 2).projection).toEqual([0, 0, -1, 0]);
  });
});
