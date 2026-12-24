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

  it('CDMA 同步时无损拆回 4 用户比特，引入延迟后正交性破缺产生干扰', () => {
    const bits = [1, -1, 1, 1];
    const sync = simulateCdma(bits, 0);
    for (let u = 0; u < 4; u++) expect(sync.recovered[u]).toBeCloseTo(bits[u], 10);

    const asyncRes = simulateCdma(bits, 1);
    const maxErr = Math.max(...bits.map((b, u) => Math.abs(asyncRes.recovered[u] - b)));
    expect(maxErr).toBeGreaterThan(0.4);
  });
});
