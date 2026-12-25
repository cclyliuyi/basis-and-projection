import { describe, expect, it } from 'vitest';
import { vecDot } from './common';
import { compareYcbcrImage } from './mediaLab';
import {
  colorSource, demodulate, encodeImage, I_WAVE, modulate, Q_WAVE, qamPoint, rebuildColor,
  SOURCES, storeSix, transmitImage, type Source,
} from './act1Transport';

describe('第一幕 · 彩色照片逐符号传输', () => {
  it('两条单位波形互相正交，16 个符号都能从四个采样的投影取回', () => {
    expect(vecDot(I_WAVE, Q_WAVE)).toBe(0);
    expect(vecDot(I_WAVE, I_WAVE)).toBe(1);
    expect(vecDot(Q_WAVE, Q_WAVE)).toBe(1);
    const points = new Set();
    for (let n = 0; n < 16; n++) {
      const wave = modulate(n);
      const tx = qamPoint(n);
      const rx = demodulate(wave);
      expect(rx.code).toBe(n);
      expect(rx.i).toBeCloseTo(tx.i);
      expect(rx.q).toBeCloseTo(tx.q);
      points.add(wave.join(','));
    }
    expect(points.size).toBe(16);
  });

  it('编码前预算相同，YCbCr 实现与进阶案例的 4:2:0 一致', () => {
    const demo = compareYcbcrImage('citySunset', 32);
    const rgb = encodeImage(demo.orig, false);
    const ycc = encodeImage(demo.orig, true);
    expect(rgb.samples.length).toBe(16 * 16 * 6);
    expect(ycc.samples.length).toBe(rgb.samples.length);
    expect(rgb.codes.length).toBe(16 * 16 * 12);
    expect(ycc.codes.length).toBe(rgb.codes.length);
    expect(ycc.reduced.data).toEqual(demo.ycbcrSub.data);
    expect(ycc.samplingPsnr).toBeCloseTo(demo.ycbcrPsnr);
    expect(() => storeSix(colorSource('lightLines', 3), false)).toThrow();
    expect(() => rebuildColor(4, 4, [1], true)).toThrow();
  });

  it('两种投影各有盲点，同样六个数的优劣取决于照片', () => {
    const luma = colorSource('lightLines', 4);
    const color = colorSource('colorRows', 4);
    expect(encodeImage(luma, true).sourcePsnr).toBeGreaterThan(encodeImage(luma, false).sourcePsnr + 20);
    expect(encodeImage(color, false).sourcePsnr).toBeGreaterThan(encodeImage(color, true).sourcePsnr + 20);
  });

  it('无噪声并用相关峰对齐，逐字节恢复量化图，不能补回下采样', () => {
    for (const scene of Object.keys(SOURCES) as Source[]) {
      const img = colorSource(scene, 16);
      for (const ycc of [false, true]) {
        const frame = encodeImage(img, ycc);
        const link = transmitImage(frame, null, true);
        expect(link.scan.scores).toEqual([2, -3, 4, -3, 2]);
        expect(link.start).toBe(2);
        expect(link.firstError).toBe(-1);
        expect(link.received).toEqual(frame.bytes);
        expect(link.finalImg.data).toEqual(frame.encoded.data);
        expect(link.finalPsnr).toBe(frame.sourcePsnr);
      }
    }
  });

  it('错位直接改变符号配对，图像由收到的字节解码，不另外伪造噪点', () => {
    const frame = encodeImage(colorSource('citySunset', 32), true);
    const late = transmitImage(frame, null, false);
    expect(late.offset).toBe(1);
    expect(late.points.slice(0, -1).every((z, i) => z.code === frame.codes[i + 1])).toBe(true);
    expect(late.errors).toBeGreaterThan(frame.codes.length / 2);
    expect(late.finalPsnr).toBeLessThan(frame.sourcePsnr - 5);
    const weak = transmitImage(frame, 6, true);
    const strong = transmitImage(frame, 23, true);
    expect(weak.ser).toBeGreaterThan(strong.ser + 10);
    expect(weak.finalPsnr).toBeLessThan(strong.finalPsnr);
    expect(weak.points.filter(z => z.expected !== z.code).length).toBe(weak.errors);
    const samples = Float64Array.from(weak.received, v => v / 255);
    expect(rebuildColor(32, 32, samples, true).data).toEqual(weak.finalImg.data);
  });
});
