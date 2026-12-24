import { describe, expect, it } from 'vitest';
import {
  buildCirculantMatrix,
  buildToeplitzMatrix,
  dftSimilarityMag,
  offDiagonalLeakRatio,
  simulateOfdmLink,
} from './u05';

describe('U05 循环对称：DFT 与 OFDM 数值核', () => {
  const h = [0.72, 0.52, -0.38, 0.28];

  it('循环矩阵在 DFT 基下严格对角化，Toeplitz 矩阵存在非对角泄漏', () => {
    const N = 12;
    const Hc = buildCirculantMatrix(h, N);
    const Ht = buildToeplitzMatrix(h, N);
    const leakCirc = offDiagonalLeakRatio(dftSimilarityMag(Hc, 0));
    const leakToep = offDiagonalLeakRatio(dftSimilarityMag(Ht, 0));

    expect(leakCirc).toBeLessThan(1e-12);
    expect(leakToep).toBeGreaterThan(0.05);
  });

  it('加上足够长 CP 且无频偏时，OFDM 单抽头均衡完美还原 QPSK 符号', () => {
    const ok = simulateOfdmLink(h, 16, h.length - 1, 0);
    const shortCp = simulateOfdmLink(h, 16, 0, 0);
    expect(ok.berEvm).toBeLessThan(1e-4);
    expect(shortCp.berEvm).toBeGreaterThan(0.15);
  });

  it('存在载波频偏 CFO 时，循环对称破缺导致频域矩阵漏水（ICI）', () => {
    const Hc = buildCirculantMatrix(h, 12);
    const leakClean = offDiagonalLeakRatio(dftSimilarityMag(Hc, 0));
    const leakCfo = offDiagonalLeakRatio(dftSimilarityMag(Hc, 0.35));
    expect(leakCfo).toBeGreaterThan(leakClean + 0.1);
  });
});
