import { describe, expect, it } from 'vitest';
import { cAbs, cConj, cMul, cAdd, dft, vecDot } from './common';
import { PHOTO } from './discovery';
import {
  closes, DEVICES, ECHO, fourierReading, harmonic, impulseColumns, machine, phasor, prefixDemo, reassemble, right,
  runHarmonic, same, shiftPhoto, testDevice,
} from './shiftDiscovery';
import { buildCirculantMatrix } from './u05';

describe('U04 · 从平移一格到单一复方向', () => {
  it('右移逐格轮换，原读数的两个分量逆时针转动', () => {
    expect(shiftPhoto(1).pixels).toEqual([8, 2, 4, 6]);
    expect([0, 1, 2, 3, 4].map(t => shiftPhoto(t).readings))
      .toEqual([[8, 0, 4, 20], [0, 8, -4, 20], [-8, 0, 4, 20], [0, -8, -4, 20], [8, 0, 4, 20]]);
    expect(right(right(PHOTO, -1), 5)).toEqual(PHOTO);
  });
  it('交换与线性是不同要求，点亮每格的响应相加给出卷积', () => {
    expect(DEVICES.map((_, i) => { const d = testDevice(i); return [d.commutes, d.scales]; }))
      .toEqual([[true, true], [false, true], [true, false]]);
    for (const x of [PHOTO, [-.5, 0, 1.5, 2.5, 0]]) {
      const { result, pattern } = impulseColumns(x);
      expect(result).toEqual(machine(x, 0));
      expect(buildCirculantMatrix(pattern, x.length).map(row => vecDot(x, row))).toEqual(result);
    }
    expect(machine([1, -1, 1, -1], 2)).toEqual([1, 1, 1, 1]);
  });
  it('0 和 360 为同一种，90 和 270 是相反走向', () => {
    const valid = Array.from({ length: 25 }, (_, i) => i * 15).filter(a => closes(a, 4));
    expect(valid).toEqual([0, 90, 180, 270, 360]);
    expect(harmonic(0)).toEqual(harmonic(4));
    expect(harmonic(1)).toEqual([{ re: 1, im: 0 }, { re: 0, im: 1 }, { re: -1, im: 0 }, { re: 0, im: -1 }]);
  });
  it('每格都乘相同的复数，右移相位符号与模板相反，也可能被抹掉', () => {
    for (const n of [4, 7, 8]) for (let k = 0; k < n; k++) for (const p of [0, .25, .5, 1]) {
      const { pattern, shifted, filtered, factor } = runHarmonic(k, p, n);
      pattern.forEach((v, i) => {
        const moved = cMul(v, phasor(-360 * k / n)), out = cMul(v, factor);
        expect(Math.hypot(shifted[i].re - moved.re, shifted[i].im - moved.im)).toBeLessThan(1e-10);
        expect(Math.hypot(filtered[i].re - out.re, filtered[i].im - out.im)).toBeLessThan(1e-10);
      });
    }
    expect(runHarmonic(1, .25).factor).toEqual({ re: .75, im: -.25 });
    expect(cAbs(runHarmonic(2, .5).factor)).toBe(0);
  });
  it('每种模板量自己的读数为 N，量其他模板读数为 0', () => {
    for (const n of [4, 5, 8]) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const input = harmonic(j, n);
      const measured = harmonic(k, n).map((v, i) => cMul(cConj(v), input[i])).reduce(cAdd);
      expect(measured.re).toBeCloseTo(j === k ? n : 0, 9);
      expect(measured.im).toBeCloseTo(0, 9);
    }
  });
});

describe('U05 · 复投影与复制尾巴', () => {
  it('按共轭测量，区分原始读数与重建份数', () => {
    const { self, reading, coefficient } = fourierReading(1);
    expect({ self, reading, coefficient }).toEqual({ self: 4, reading: { re: -4, im: 4 }, coefficient: { re: -1, im: 1 } });
    for (const x of [PHOTO, [7, 0, 1, 4, -2]]) {
      dft(x).forEach((z, k) => {
        const value = fourierReading(k, x);
        expect(value.reading.re).toBeCloseTo(z.re, 9);
        expect(value.reading.im).toBeCloseTo(z.im, 9);
        expect(value.self).toBe(x.length);
      });
    }
  });
  it('相位实现所有平移，幅度保持不变，舍交替层回到第一幕', () => {
    expect(reassemble(0).layers).toEqual([[5, 5, 5, 5], [-2, -2, 2, 2], [-1, 1, -1, 1]]);
    expect(reassemble(0, [true, true, false]).image).toEqual([3, 3, 7, 7]);
    expect(reassemble(1).coefficients[1]).toEqual({ re: 1, im: 1 });
    for (let t = 0; t <= 4; t++) {
      const { coefficients, image } = reassemble(t);
      expect(same(coefficients.map(cAbs), [5, Math.SQRT2, 1, Math.SQRT2])).toBe(true);
      expect(image).toEqual(right(PHOTO, t));
    }
  });
  it('穷举 12 种接法，最短为复制末 2 格，结果与上一块无关', () => {
    for (let n = 0; n <= 3; n++) for (let kind = 0; kind < 3; kind++) {
      expect(prefixDemo(n, kind).matches).toBe(n >= ECHO.length - 1 && kind === 2);
    }
    const result = prefixDemo(2, 2, [1000, -999]);
    expect(result.prefix).toEqual([6, 8]);
    expect(result.output).toEqual([4.5, 4.5, 4.5, 6.5]);
    expect(result.output).toEqual(result.target);
    expect(prefixDemo(0, 0).output.slice(2)).toEqual(result.target.slice(2));
  });
});
