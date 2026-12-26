import { describe, expect, it } from 'vitest';
import {
  applyConv2dKernel16,
  compareYcbcrSubsample,
  DAILY_DEVICE_XRAYS,
  denoiseEcgWavelet,
  fmcwPulseCompress,
  jpegQuantizePatch,
  renderShLightingSphere,
  simulateCsMri1D,
  simulateGpsAcquire,
  simulateMicrowaveOven,
  simulateNotchHowl,
  simulateQam16,
  simulateWifiRoom,
  solvePcbThermal1D,
  svdDenoiseImage16,
  synthesizeArrayPattern,
  wienerDeblur1D,
} from './everydayCases';

describe('everyday real-world engineering cases (U01–U20)', () => {
  it('U01 16-QAM SER drops drastically at high SNR', () => {
    expect(simulateQam16(22).ser).toBeLessThan(simulateQam16(4).ser);
    expect(simulateQam16(24).ser).toBe(0);
  });

  it('U02 GPS PRN matched filter finds exact delay even below noise floor', () => {
    const res = simulateGpsAcquire(1.6, 17, 2026);
    expect(res.peakDelay).toBe(17);
    expect(res.gainDb).toBeGreaterThan(14);
  });

  it('U03 YCbCr 4:2:0 achieves higher PSNR than naive RGB 2x2 subsampling', () => {
    const res = compareYcbcrSubsample();
    expect(res.ycbcrPsnr).toBeGreaterThan(res.rgbPsnr + 2);
  });

  it('U05 Wi-Fi room without CP suffers ISI degradation compared with CP enabled', () => {
    const withCp = simulateWifiRoom('twoWalls', 202605, true);
    const noCp = simulateWifiRoom('twoWalls', 202605, false);
    expect(noCp.evm).toBeGreaterThan(withCp.evm * 1.5);
    expect(noCp.rateMbps).toBeLessThan(withCp.rateMbps);
  });

  it('U06 JPEG quality increase raises PSNR and kept coefficients', () => {
    const low = jpegQuantizePatch(15);
    const high = jpegQuantizePatch(85);
    expect(high.psnrDb).toBeGreaterThan(low.psnrDb);
    expect(high.keptPct).toBeGreaterThan(low.keptPct);
  });

  it('U07/U08/U09 SH lighting, microwave turntable, and notch filter behave physically', () => {
    expect(renderShLightingSphere(30, 35, 2).rmse).toBeLessThan(renderShLightingSphere(30, 35, 0).rmse);
    expect(simulateMicrowaveOven(true).uniformity).toBeGreaterThan(simulateMicrowaveOven(false).uniformity);
    expect(simulateNotchHowl(1.03, false).howling).toBe(true);
    expect(simulateNotchHowl(1.03, true).howling).toBe(false);
  });

  it('U10/U11/U12/U13/U14/U15 quantitative checks pass', () => {
    const den = svdDenoiseImage16(0.14, 4);
    expect(den.denoisedPsnr).toBeGreaterThan(den.noisyPsnr + 1.5);

    const u = synthesizeArrayPattern(16, 0, 'uniform');
    const b = synthesizeArrayPattern(16, 0, 'blackman');
    expect(b.sllDb).toBeLessThan(u.sllDb - 15);

    expect(solvePcbThermal1D(1.5, 16).tMax).toBeGreaterThan(solvePcbThermal1D(0.5, 16).tMax);
    expect(wienerDeblur1D(1.5, 0.02, 0.05).restRms).toBeLessThan(wienerDeblur1D(1.5, 0.02, 0.05).blurRms);
    expect(fmcwPulseCompress(150, 20).rangeResM).toBeCloseTo(1.0, 2);

    const ecg = denoiseEcgWavelet(0.15, 0.42);
    expect(ecg.snrOut).toBeGreaterThan(ecg.snrIn + 2);
  });

  it('U18/U19/U20 filters, CS-MRI L1 recovery, and device x-ray map work', () => {
    expect(applyConv2dKernel16('edge').out.length).toBe(16);
    const mri = simulateCsMri1D(0.35);
    expect(mri.csErr).toBeLessThan(mri.zeroErr);
    expect(DAILY_DEVICE_XRAYS.length).toBe(4);
  });
});
