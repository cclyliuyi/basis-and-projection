import { describe, expect, it } from 'vitest';
import { dpssEigenvalues, dpssSpectrumAndTapers, gaussianBlurMatrix, truncatedSvdDeconvolve, waterfilling } from './u13';
import { matVec, svdReal } from './common';

describe('U13 自由度与信息数值核', () => {
  it('DPSS 本征值谱呈陡峭台阶，大于 0.5 的模式数约为 2NW', () => {
    const eigs = dpssEigenvalues(32, 0.12);
    const above = eigs.filter((v) => v > 0.5).length;
    expect(Math.abs(above - 2 * 32 * 0.12)).toBeLessThanOrEqual(2);
    expect(eigs[0]).toBeGreaterThan(0.99);
    expect(eigs[eigs.length - 1]).toBeLessThan(0.01);

    const st = dpssSpectrumAndTapers(24, 0.15);
    const norm0 = st.tapers[0].reduce((s, v) => s + v * v, 0);
    const dot01 = st.tapers[0].reduce((s, v, i) => s + v * st.tapers[1][i], 0);
    expect(norm0).toBeCloseTo(1, 5);
    expect(Math.abs(dot01)).toBeLessThan(1e-6);
  });

  it('截断 SVD 反卷积：含噪声时 K 过大反而使重建误差炸屏', () => {
    const N = 28;
    const H = gaussianBlurMatrix(N, 1.8);
    const xTrue = Array.from({ length: N }, (_, i) => (i >= 10 && i <= 17 ? 1 : 0));
    const yClean = matVec(H, xTrue);
    const yNoisy = yClean.map((v, i) => v + 0.01 * Math.sin(i * 1.9 + 0.3));
    const rms = (K: number) => {
      const r = truncatedSvdDeconvolve(H, yNoisy, K).xhat;
      return Math.sqrt(r.reduce((s, v, i) => s + (v - xTrue[i]) ** 2, 0) / N);
    };
    expect(rms(10)).toBeLessThan(rms(3));
    expect(rms(28)).toBeGreaterThan(rms(10) * 3);

    const precomputed = svdReal(H);
    const a = truncatedSvdDeconvolve(H, yNoisy, 12).xhat;
    const b = truncatedSvdDeconvolve(H, yNoisy, 12, precomputed).xhat;
    expect(b).toEqual(a);
  });

  it('注水功率分配满足总功率约束，并自动放弃极差子通道', () => {
    const res = waterfilling([4.0, 2.0, 0.6, 0.05], 2.0);
    const sumP = res.powers.reduce((s, v) => s + v, 0);
    expect(sumP).toBeCloseTo(2.0, 8);
    expect(res.powers[0]).toBeGreaterThan(res.powers[2]);
    expect(res.powers[3]).toBe(0);
  });
});
