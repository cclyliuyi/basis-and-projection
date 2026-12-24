import { describe, expect, it } from 'vitest';
import {
  computeConvVsAttention,
  computeGramSchmidt2D,
  computeWindowedSpectrum,
  evdStatus2x2,
  fitBiasVarianceExperiment,
  svd2x2,
  svdStagePoints,
  synthesizeMagPhaseMix,
} from './contrastLabs';

describe('contrastLabs math engine', () => {
  it('Gram-Schmidt eliminates error for oblique basis while naive dot-product fails', () => {
    const ortho = computeGramSchmidt2D(90, 35);
    expect(ortho.errNaive).toBeLessThan(1e-12);
    expect(ortho.errOrtho).toBeLessThan(1e-12);
    expect(ortho.condG).toBeCloseTo(1, 6);

    const oblique = computeGramSchmidt2D(25, 55);
    expect(oblique.errNaive).toBeGreaterThan(0.5);
    expect(oblique.errOrtho).toBeLessThan(1e-12);
    expect(Math.abs(oblique.dotE1E2)).toBeLessThan(1e-12);
    expect(oblique.condG).toBeGreaterThan(10);
  });

  it('2D magnitude/phase swap transfers geometry to the phase owner', () => {
    const orig = synthesizeMagPhaseMix('origA', 0, 0, 24);
    expect(orig.corrA).toBeGreaterThan(0.99);

    const swapped = synthesizeMagPhaseMix('swapAB', 0, 0, 24);
    expect(swapped.corrB).toBeGreaterThan(swapped.corrA);
    expect(swapped.corrB).toBeGreaterThan(0.45);

    const phaseOnly = synthesizeMagPhaseMix('phaseOnlyA', 0, 0, 24);
    expect(phaseOnly.corrA).toBeGreaterThan(phaseOnly.corrB);
    expect(phaseOnly.corrA).toBeGreaterThan(0.25);

    const noisy = synthesizeMagPhaseMix('origA', 150, 0, 24);
    expect(noisy.corrA).toBeLessThan(orig.corrA - 0.35);
  });

  it('2x2 SVD reconstructs arbitrary matrices exactly and classifies defective/complex EVD', () => {
    const matrices: [[number, number], [number, number]][] = [
      [[1.7, 0.6], [0.6, 1.1]],
      [[1, 1.3], [0, 1]],
      [[0.8, -1.0], [1.0, 0.8]],
      [[1.5, 0.5], [0.3, -0.9]], // det < 0 反射情形
    ];
    for (const A of matrices) {
      const svd = svd2x2(A);
      // U diag(s1, signedS2) V^T == A
      const r00 =
        svd.U[0][0] * svd.s1 * svd.V[0][0] + svd.U[0][1] * svd.signedS2 * svd.V[0][1];
      const r01 =
        svd.U[0][0] * svd.s1 * svd.V[1][0] + svd.U[0][1] * svd.signedS2 * svd.V[1][1];
      const r10 =
        svd.U[1][0] * svd.s1 * svd.V[0][0] + svd.U[1][1] * svd.signedS2 * svd.V[0][1];
      const r11 =
        svd.U[1][0] * svd.s1 * svd.V[1][0] + svd.U[1][1] * svd.signedS2 * svd.V[1][1];
      expect(r00).toBeCloseTo(A[0][0], 8);
      expect(r01).toBeCloseTo(A[0][1], 8);
      expect(r10).toBeCloseTo(A[1][0], 8);
      expect(r11).toBeCloseTo(A[1][1], 8);

      const final = svdStagePoints(A, 3, 16);
      const p0 = final.circle[0]; // [1, 0] -> A*[1, 0]
      expect(p0[0]).toBeCloseTo(A[0][0], 8);
      expect(p0[1]).toBeCloseTo(A[1][0], 8);
    }

    expect(evdStatus2x2([[1, 1.3], [0, 1]]).kind).toBe('defective');
    expect(evdStatus2x2([[0.8, -1.0], [1.0, 0.8]]).kind).toBe('complex');
  });

  it('Blackman window reveals weak tone drowned by rectangular window leakage', () => {
    const rectLeak = computeWindowedSpectrum({ k1: 8.45, k2: 16, weakDb: -35, windowKind: 'rect' });
    const blackmanOk = computeWindowedSpectrum({ k1: 8.45, k2: 16, weakDb: -35, windowKind: 'blackman' });
    expect(rectLeak.detected).toBe(false);
    expect(blackmanOk.detected).toBe(true);
    expect(blackmanOk.weakPeakMarginDb).toBeGreaterThan(rectLeak.weakPeakMarginDb + 10);

    const blackmanMerge = computeWindowedSpectrum({ k1: 8.45, k2: 10.5, weakDb: -12, windowKind: 'blackman' });
    expect(blackmanMerge.detected).toBe(false);
  });

  it('Bias-variance shows underfit high bias, balanced RBF sweet spot, and poly-10 high variance', () => {
    const under = fitBiasVarianceExperiment({ modelKind: 'poly', degree: 1, lambda: 0.05, noiseStd: 0.14, seed: 42 });
    const sweet = fitBiasVarianceExperiment({ modelKind: 'rbf', degree: 3, lambda: 0.08, noiseStd: 0.14, seed: 42 });
    const over = fitBiasVarianceExperiment({ modelKind: 'poly', degree: 10, lambda: 0.05, noiseStd: 0.14, seed: 42 });
    expect(under.biasSqMean).toBeGreaterThan(sweet.biasSqMean * 5);
    expect(over.varianceMean).toBeGreaterThan(sweet.varianceMean * 2);
    expect(sweet.testRmse).toBeLessThan(under.testRmse);
    expect(sweet.testRmse).toBeLessThan(over.testRmse);
  });

  it('Attention jumps across long range and shifts equivariantly while CNN stays blind', () => {
    const lr = computeConvVsAttention({ scenario: 'longRange', queryIdx: 1, temperature: 0.3 });
    expect(lr.partnerIdx).toBe(6);
    expect(lr.convPartnerWeight).toBe(0);
    expect(lr.attnPartnerWeight).toBeGreaterThan(0.35);

    const sh = computeConvVsAttention({ scenario: 'shifted', queryIdx: 2, temperature: 0.3 });
    expect(sh.partnerIdx).toBe(7);
    expect(sh.attnPartnerWeight).toBeCloseTo(lr.attnPartnerWeight, 5);
    expect(sh.convPartnerWeight).toBe(0);
  });
});
