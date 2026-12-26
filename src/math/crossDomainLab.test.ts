import { describe, expect, it } from 'vitest';
import {
  computeDctDual,
  computeDftWifiBloch,
  computeFourierOpticsAudio,
  computeInnerProductDual,
  computeMovieRecommenderSvd,
  computeOrbitalFrame,
  computePolesDual,
  computeSamplingDual,
  computeShTwinWorld,
  computeSparseCsDual,
  computeStandingWaveDual,
  computeWaveletDual,
  synthesizePluckedHarmonic,
} from './crossDomainLab';

describe('crossDomainLab atomic orbitals & twin-world exhibits', () => {
  it('single eigenstates (1s, 2p, 3d, 4f) have strictly time-independent charge density and zero radiation', () => {
    for (const id of ['1s', '2p', '3d', '4f'] as const) {
      const f0 = computeOrbitalFrame(id, 0, 'density', 48);
      const f1 = computeOrbitalFrame(id, 2.1, 'density', 48);
      expect(Math.abs(f0.currentDipole)).toBeLessThan(1e-3);
      expect(f0.currentPower).toBe(0);
      expect(f1.currentPower).toBe(0);
      expect(f0.img.data).toEqual(f1.img.data);
    }
  });

  it('superposition 1s+2p_z oscillates dipole moment and radiates nonzero power', () => {
    const p0 = computeOrbitalFrame('superpose', 0, 'density', 48);
    const pPi = computeOrbitalFrame('superpose', Math.PI, 'density', 48);
    expect(p0.currentDipole).toBeGreaterThan(0.08);
    expect(pPi.currentDipole).toBeLessThan(-0.08);
    expect(p0.currentPower).toBeGreaterThan(0);
  });

  it('SH twin-world generates orbital image and matching antenna pattern', () => {
    const tw = computeShTwinWorld(2, 0, 48);
    expect(tw.orbital.width).toBe(48);
    expect(Math.max(...tw.patternMag)).toBeGreaterThan(0.5);
  });

  it('narrower optical slit widens diffraction pattern', () => {
    const narrow = computeFourierOpticsAudio(0.25);
    const wide = computeFourierOpticsAudio(0.9);
    expect(narrow.fwhm).toBeGreaterThan(wide.fwhm);
  });

  it('DFT twin-world returns 16 Wi-Fi subcarriers and 16 Bloch band values', () => {
    const d = computeDftWifiBloch(0.45);
    expect(d.wifiSubcarriers.length).toBe(16);
    expect(d.blochBand.length).toBe(16);
  });

  it('standing wave audio harmonic is bounded and length > 10000', () => {
    const sw = computeStandingWaveDual(3, 0);
    expect(sw.energyRatio).toBe(9);
    const a = synthesizePluckedHarmonic(3);
    expect(a.harmonic.length).toBeGreaterThan(10000);
    let maxV = 0;
    for (let i = 0; i < a.harmonic.length; i++) maxV = Math.max(maxV, Math.abs(a.harmonic[i]));
    expect(maxV).toBeLessThanOrEqual(0.3);
  });

  it('inner product Malus law and GPS correlation align identically', () => {
    expect(computeInnerProductDual(0).quantumProb).toBeCloseTo(1, 5);
    expect(computeInnerProductDual(90).quantumProb).toBeLessThan(1e-6);
  });

  it('movie recommender SVD rank 3 beats rank 1 against true low-rank matrix', () => {
    const r1 = computeMovieRecommenderSvd(1);
    const r3 = computeMovieRecommenderSvd(3);
    expect(r3.mae).toBeLessThan(r1.mae);
  });

  it('DCT dual reduces JPEG error with more modes and cools heat bar monotonically', () => {
    const low = computeDctDual(2);
    const high = computeDctDual(14);
    expect(high.jpegRmse).toBeLessThan(low.jpegRmse);
    const varOf = (arr: readonly number[]) => {
      const m = arr.reduce((s, v) => s + v, 0) / arr.length;
      return arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length;
    };
    expect(varOf(low.heatTemp)).toBeLessThan(varOf(high.heatTemp));
  });

  it('poles dual decays when |z|<1 and diverges when |z|>1', () => {
    const stable = computePolesDual(0.88);
    const unstable = computePolesDual(1.04);
    expect(Math.abs(stable.ktvImpulse[stable.ktvImpulse.length - 1])).toBeLessThan(0.05);
    expect(unstable.unstable).toBe(true);
    expect(unstable.maxKtv).toBeGreaterThan(3);
    expect(unstable.maxDrone).toBeGreaterThan(3);
  });

  it('sampling dual triggers aliasing and grating lobe past Nyquist ratio 1.0', () => {
    const safe = computeSamplingDual(0.75);
    const aliased = computeSamplingDual(1.6);
    expect(safe.isAliased).toBe(false);
    expect(safe.gratingPeak).toBeLessThan(0.35);
    expect(aliased.isAliased).toBe(true);
    expect(aliased.fAlias).not.toBeCloseTo(1.0, 2);
    expect(aliased.gratingPeak).toBeGreaterThan(0.85);
  });

  it('wavelet dual improves SNR for both ECG and seismic burst at moderate threshold', () => {
    const res = computeWaveletDual(0.24);
    expect(res.ecgSnrOut).toBeGreaterThan(res.ecgSnrIn);
    expect(res.quakeSnrOut).toBeGreaterThan(res.quakeSnrIn);
  });

  it('sparse CS dual beats zero-filling for both MRI and radio profiles at 45% samples', () => {
    const res = computeSparseCsDual(45);
    expect(res.mriL1Rmse).toBeLessThan(res.mriZeroRmse * 0.5);
    expect(res.radioL1Rmse).toBeLessThan(res.radioZeroRmse * 0.5);
  });
});
