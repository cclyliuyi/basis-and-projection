import { describe, expect, it } from 'vitest';
import {
  BARKER13,
  analyzeCorrelation,
  linearFilterSnr,
  linearLeastSquares1D,
  preWhitenAR1,
  projectOntoPlane3D,
  randomTemplate,
  slidingCorrelation,
  synthesizeReceivedSignal,
} from './u02';

describe('U02 投影即测量数值核', () => {
  it('巴克码-13 自相关主峰等于 13，所有旁瓣幅度不超过 1', () => {
    const padded = [...new Array(12).fill(0), ...BARKER13, ...new Array(12).fill(0)];
    const corr = slidingCorrelation(padded, BARKER13);
    expect(corr[12]).toBe(13);
    for (let i = 0; i < corr.length; i++) {
      if (i !== 12) expect(Math.abs(corr[i])).toBeLessThanOrEqual(1);
    }
  });

  it('Cauchy–Schwarz 最优性：白噪声下匹配模板输出 SNR 高于失配或随机模板', () => {
    const s = BARKER13;
    const snrMatched = linearFilterSnr(s, s, 1);
    const snrRandom = linearFilterSnr(s, randomTemplate(13, 123), 1);
    const snrReversed = linearFilterSnr(s, [...s].reverse(), 1);
    expect(snrMatched).toBeCloseTo(13, 10);
    expect(snrMatched).toBeGreaterThan(snrRandom);
    expect(snrMatched).toBeGreaterThanOrEqual(snrReversed);
  });

  it('强有色噪声下预白化匹配滤波的峰值显著度显著高于普通匹配滤波', () => {
    const rho = 0.92;
    const embedAt = 68;
    const { signal } = synthesizeReceivedSignal(BARKER13, 160, embedAt, -4, 77, rho);
    const plainCorr = slidingCorrelation(signal, BARKER13);
    const whiteCorr = slidingCorrelation(preWhitenAR1(signal, rho), preWhitenAR1(BARKER13, rho));
    const plainStats = analyzeCorrelation(plainCorr, embedAt);
    const whiteStats = analyzeCorrelation(whiteCorr, embedAt);

    expect(whiteStats.hit).toBe(true);
    expect(whiteStats.zScore).toBeGreaterThan(plainStats.zScore * 1.5);
  });

  it('3D 平面正交投影满足幂等性 P²=P、正交性与勾股定理', () => {
    const res = projectOntoPlane3D([3, -2, 4.5], [1, 2, -1]);
    expect(Math.abs(res.dotPxNormal)).toBeLessThan(1e-12);
    expect(Math.abs(res.dotErrPx)).toBeLessThan(1e-12);
    expect(res.p2x[0]).toBeCloseTo(res.px[0], 12);
    expect(res.p2x[1]).toBeCloseTo(res.px[1], 12);
    expect(res.p2x[2]).toBeCloseTo(res.px[2], 12);
    expect(res.normSqPx + res.normSqErr).toBeCloseTo(res.normSqX, 12);
  });

  it('最小二乘直线残差与全 1 向量和 t 向量严格正交', () => {
    const pts = [
      { t: -2, y: -0.4 },
      { t: -1, y: 0.9 },
      { t: 0, y: 1.1 },
      { t: 1, y: 2.3 },
      { t: 2, y: 2.9 },
    ];
    const fit = linearLeastSquares1D(pts);
    expect(Math.abs(fit.dotOneResidual)).toBeLessThan(1e-10);
    expect(Math.abs(fit.dotTResidual)).toBeLessThan(1e-10);
  });
});
