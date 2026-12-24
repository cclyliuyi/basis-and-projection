import { describe, expect, it } from 'vitest';
import {
  applyPhotoFilter96,
  compareSuperResPhoto,
  compareYcbcrImage,
  computeRgbPsnr,
  computeRoomModes2D,
  jpegCompressImage,
  renderShSphereRgb,
  simulateAct1Pipeline,
  simulateAct4RadarImage,
  simulateAct5Arena,
  simulateImpactDenoise,
  simulateVideoGopFrame,
  svdDenoisePhoto36,
  synthesizeKtvAudio,
  synthesizeMusicalAudio,
} from './mediaLab';

describe('mediaLab high-clarity multimedia & 5-Act capstone kernels', () => {
  it('U03 YCbCr 4:2:0 outperforms naive RGB 2x2 subsampling by > 3 dB', () => {
    const res = compareYcbcrImage('stripeBoard');
    expect(res.orig.width).toBe(96);
    expect(res.ycbcrPsnr).toBeGreaterThan(res.rgbPsnr + 3);
  });

  it('U06 JPEG 96x96 quality increase raises PSNR and kept coefficients', () => {
    const low = jpegCompressImage('citySunset', 15);
    const high = jpegCompressImage('citySunset', 85);
    expect(high.psnrDb).toBeGreaterThan(low.psnrDb + 3);
    expect(high.keptPct).toBeGreaterThan(low.keptPct);
  });

  it('U07 48x48 SH sphere order 2 beats order 0', () => {
    expect(renderShSphereRgb(35, 32, 2).rmse).toBeLessThan(renderShSphereRgb(35, 32, 0).rmse);
  });

  it('U10 36x36 color SVD denoise improves PSNR significantly', () => {
    const den = svdDenoisePhoto36(0.16, 6);
    expect(den.denoisedPsnr).toBeGreaterThan(den.noisyPsnr + 1.5);
  });

  it('U17 96x96 Fourier-feature AI SR beats bilinear by > 5 dB', () => {
    const bi = compareSuperResPhoto('stripeBoard', 'bilinear');
    const ai = compareSuperResPhoto('stripeBoard', 'fourierAi');
    expect(ai.psnrDb).toBeGreaterThan(bi.psnrDb + 5);
  });

  it('U18 96x96 photo filters produce distinct non-trivial outputs', () => {
    const sharp = applyPhotoFilter96('citySunset', 'sharpen');
    const edge = applyPhotoFilter96('citySunset', 'edge');
    const blur = applyPhotoFilter96('citySunset', 'blur');
    const emboss = applyPhotoFilter96('citySunset', 'emboss');
    expect(computeRgbPsnr(sharp.orig, edge.out)).toBeLessThan(15);
    expect(computeRgbPsnr(blur.orig, blur.out)).toBeLessThan(32);
    expect(computeRgbPsnr(emboss.orig, emboss.out)).toBeLessThan(18);
  });

  it('Act 2 video GOP P-frame uses drastically fewer coefficients than I-frame', () => {
    const v = simulateVideoGopFrame(5, 40);
    expect(v.pKeptPct).toBeLessThan(v.iKeptPct * 0.65);
    expect(v.bitrateSavedPct).toBeGreaterThan(35);
  });

  it('U04/Act 2 audio EQ FFT raises bass band and keeps amplitude safely bounded', () => {
    const a = synthesizeMusicalAudio([10, 0, 0, 0, 0]);
    expect(a.freqBandsAfter[0]).toBeGreaterThan(a.freqBandsBefore[0] * 1.4);
    let maxVal = 0;
    for (let i = 0; i < a.after.length; i++) maxVal = Math.max(maxVal, Math.abs(a.after[i]));
    expect(maxVal).toBeLessThanOrEqual(0.4);
    const ktv = synthesizeKtvAudio(1.04, true);
    expect(ktv.before.length).toBe(ktv.after.length);
  });

  it('Act 1/3/4/5 capstones satisfy physical and quality invariants', () => {
    const bad = simulateAct1Pipeline({ useYcbcr: false, snrDb: 12, matchedFilterOn: false });
    const good = simulateAct1Pipeline({ useYcbcr: true, snrDb: 22, matchedFilterOn: true });
    expect(good.finalPsnr).toBeGreaterThan(bad.finalPsnr + 8);

    expect(computeRoomModes2D(2, 1).data.length).toBe(48 * 48 * 3);

    const blowup = simulateAct4RadarImage({ windowType: 'uniform', bandwidthMHz: 150, wienerLambda: 0.0002 });
    const opt = simulateAct4RadarImage({ windowType: 'hann', bandwidthMHz: 400, wienerLambda: 0.025 });
    expect(opt.restoredPsnr).toBeGreaterThan(blowup.restoredPsnr);
    expect(opt.restoredPsnr).toBeGreaterThan(opt.blurPsnr);

    const imp = simulateImpactDenoise();
    expect(imp.waveletPeakPct).toBeGreaterThan(imp.fourierPeakPct + 20);

    const bi = simulateAct5Arena('bilinear');
    const sr = simulateAct5Arena('fourierSr');
    const cs = simulateAct5Arena('csTv', 0.45);
    expect(sr.psnrDb).toBeGreaterThan(bi.psnrDb + 5);
    expect(cs.psnrDb).toBeGreaterThan(cs.degradedPsnr + 1.5);
  });
});
