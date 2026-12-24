import { describe, expect, it } from 'vitest';
import { aliasFrequency, arrayFactor, hasGratingLobe, sinc, sincReconstruct } from './u11';

describe('U11 采样：时间与空间数值核', () => {
  it('混叠频率正确折叠进 Nyquist 区间 [0, fs/2]', () => {
    expect(aliasFrequency(0.3, 1)).toBeCloseTo(0.3, 9);
    expect(aliasFrequency(0.7, 1)).toBeCloseTo(0.3, 9);
    expect(aliasFrequency(1.3, 1)).toBeCloseTo(0.3, 9);
  });

  it('均匀线阵 d=0.5λ 无栅瓣，d=1.0λ 在 ±90° 出现栅瓣', () => {
    const thetas = Array.from({ length: 1801 }, (_, i) => ((i - 900) / 10) * (Math.PI / 180));
    const afHalf = arrayFactor(8, 0.5, 0, thetas);
    const afOne = arrayFactor(8, 1.0, 0, thetas);
    expect(hasGratingLobe(0.5, 0)).toBe(false);
    expect(hasGratingLobe(1.0, 0)).toBe(true);
    expect(afHalf[afHalf.length - 1]).toBeLessThan(0.05);
    expect(afOne[afOne.length - 2]).toBeGreaterThan(0.9);
  });

  it('移位 sinc 基在采样点上精确满足 Kronecker δ 正交插值，并重建带限正弦', () => {
    expect(sinc(0)).toBe(1);
    expect(Math.abs(sinc(1))).toBeLessThan(1e-12);
    expect(Math.abs(sinc(-3))).toBeLessThan(1e-12);
    const f = (t: number) => Math.sin(0.8 * Math.PI * t);
    expect(sincReconstruct(f, 0.37, 0.5, -50, 50)).toBeCloseTo(f(0.37), 2);
  });
});
