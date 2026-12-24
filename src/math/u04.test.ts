import { describe, expect, it } from 'vitest';
import { aperturePropagate, convolveWaveform, makeImpulseResponse, sineEigenCheck, windowedSpectrum } from './u04';

describe('U04 平移对称与傅里叶数值核', () => {
  it('LTI 系统下任意冲激响应对正弦输入仅改幅相，稳态残差趋近 0', () => {
    for (const key of ['expDecay', 'boxcar', 'oscillatory', 'edge'] as const) {
      const h = makeImpulseResponse(key);
      const res = sineEigenCheck(h, 0.35, 'lti');
      expect(res.maxErrAfterTransient).toBeLessThan(0.08);
    }
  });

  it('方波与三角波通过 LTI 系统会变形，只有正弦保持原状', () => {
    const h = makeImpulseResponse('expDecay', 28);
    const s = convolveWaveform('sine', h, 0.35, 180);
    const sq = convolveWaveform('square', h, 0.35, 180);
    expect(s.shapeError).toBeLessThan(0.02);
    expect(sq.shapeError).toBeGreaterThan(0.15);
  });

  it('破坏时不变性或线性后，正弦不再是本征函数（稳态误差明显上升）', () => {
    const h = makeImpulseResponse('expDecay');
    const lti = sineEigenCheck(h, 0.35, 'lti');
    const tv = sineEigenCheck(h, 0.35, 'timeVarying');
    const nl = sineEigenCheck(h, 0.35, 'nonlinear');
    expect(tv.maxErrAfterTransient).toBeGreaterThan(lti.maxErrAfterTransient * 4);
    expect(nl.maxErrAfterTransient).toBeGreaterThan(lti.maxErrAfterTransient * 4);
  });

  it('口径场相位梯度会把远场主瓣转向指定波束角', () => {
    const res = aperturePropagate(6, 25, 40, 128);
    let bestIdx = 0;
    let bestVal = -1;
    res.farPatternAmp.forEach((v, i) => {
      if (v > bestVal) {
        bestVal = v;
        bestIdx = i;
      }
    });
    expect(Math.abs(res.angleDegs[bestIdx] - 25)).toBeLessThanOrEqual(2);
  });

  it('非整周期截断产生频谱泄漏，汉宁窗旁瓣明显低于矩形窗', () => {
    const rect = windowedSpectrum(10.5, 'rect', 128);
    const hann = windowedSpectrum(10.5, 'hann', 128);
    // 看远离主瓣 k=25 处的旁瓣泄漏
    expect(hann.magsDb[25]).toBeLessThan(rect.magsDb[25] - 15);
  });
});
