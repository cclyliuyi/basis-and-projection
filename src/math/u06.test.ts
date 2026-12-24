import { describe, expect, it } from 'vitest';
import { compareDftVsDct1D, compressPatch2D, dct1D, evenOddDecompose, idct1D, makePatch8x8 } from './u06';

describe('U06 镜像对称：奇偶分解与 DCT 数值核', () => {
  it('奇偶分解严格正交且满足能量守恒', () => {
    const x = [0.2, 1.5, -0.4, 0.9, 2.0, -0.7, 0.3, 1.1];
    const res = evenOddDecompose(x);
    expect(Math.abs(res.dotEvenOdd)).toBeLessThan(1e-12);
    expect(res.energyDiff).toBeLessThan(1e-12);
    for (let i = 0; i < x.length; i++) {
      expect(res.even[i] + res.odd[i]).toBeCloseTo(x[i], 12);
    }
  });

  it('DCT-II 与 IDCT-II 严格互逆', () => {
    const x = [0.1, 0.4, 0.8, 0.6, -0.2, 0.5, 0.9, 0.7];
    const y = idct1D(dct1D(x));
    for (let i = 0; i < x.length; i++) {
      expect(y[i]).toBeCloseTo(x[i], 10);
    }
  });

  it('平滑斜坡截断压缩时，DCT（镜像延拓）误差显著低于 DFT（周期延拓）', () => {
    const ramp = Array.from({ length: 32 }, (_, i) => i / 31);
    const res = compareDftVsDct1D(ramp, 4);
    expect(res.dctRmse).toBeLessThan(res.dftRmse * 0.4);
  });

  it('2D 8×8 渐变块保留 6 个系数时，DCT 远优于 DFT', () => {
    const patch = makePatch8x8('gradient');
    const res = compressPatch2D(patch, 6);
    expect(res.dctRmse).toBeLessThan(res.dftRmse * 0.5);
  });
});
