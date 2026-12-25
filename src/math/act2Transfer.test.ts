import { describe, expect, it } from 'vitest';
import { cAbs, dft, vecDot } from './common';
import { measure, PHOTO } from './discovery';
import { angularPattern, diskRadial, DISK_ROOTS, EXTRA_NODE, rotatedHarmonic, sphereProjections } from './act2Geometry';
import { approximate, compareProbes, compressStrip, KILN, relayExperiment, ringSamples, SHORT_SIGNALS } from './act2Transfer';
import { ECHO, extendHalf, foldedWave, powerLoss, right, same } from './shiftDiscovery';
import { buildCirculantMatrix, prefixMatrix } from './u05';
import { compareDftVsDct1D, compressPatch2D, dct1D, inverseRealFourier, makePatch8x8, realFourier } from './u06';
import { degeneracySplitLevels } from './u07';

describe('U06 · 半格镜像与独立实系数预算', () => {
  it('镜像后保留全部数据，只有半格取样的余弦能让一圈波重合', () => {
    const y = extendHalf(PHOTO);
    expect(y).toEqual([2, 4, 6, 8, 8, 6, 4, 2]);
    for (const half of [false, true]) for (const cos of [false, true]) {
      expect(foldedWave(1, 4, half, cos).matches).toBe(half && cos);
    }
    for (let k = 0; k <= 4; k++) {
      const w = foldedWave(k, 4, true, true);
      expect(w.matches).toBe(true);
      expect(w.silent).toBe(k === 4);
      if (k < 4) {
        const cosSum = vecDot(PHOTO, w.wave.slice(0, 4));
        expect(cosSum * Math.sqrt((k ? 2 : 1) / 4)).toBeCloseTo(dct1D(PHOTO)[k], 10);
        const z = dft(y)[k];
        expect(z.re).toBeCloseTo(2 * Math.cos(Math.PI * k / 8) * cosSum, 10);
        expect(z.im).toBeCloseTo(2 * Math.sin(Math.PI * k / 8) * cosSum, 10);
      }
    }
  });
  it('每一个共轭对换成两项实坐标，奇偶长度都能复原且误差与舍弃能量吻合', () => {
    for (const x of [[4], [2, -3], [2, 0, -1], PHOTO, [-1, 4, 9, 3, 2, 0, 6, -8]]) {
      const coords = realFourier(x);
      expect(coords.length).toBe(x.length);
      expect(same(inverseRealFourier(coords), x)).toBe(true);
      const energy = vecDot(x, x);
      expect(vecDot(coords, coords)).toBeCloseTo(energy, 10);
      for (let n = 1; n <= x.length; n++) {
        const trial = compareDftVsDct1D(x, n);
        expect(powerLoss(x, trial.dftRec)).toBeCloseTo(energy * (1 - trial.dftEnergyRatio), 9);
        expect(powerLoss(x, trial.dctRec)).toBeCloseTo(energy * (1 - trial.dctEnergyRatio), 9);
      }
    }
  });
  it('正弦、余弦各占一个名额，斜坡和交替图的两项最优方案不同', () => {
    expect(same(realFourier([0, 1, 0, -1]), [0, 0, Math.SQRT2, 0])).toBe(true);
    for (const [i, x] of SHORT_SIGNALS.entries()) {
      const f = approximate(x, 0);
      const c = approximate(x, 1);
      expect(f.error < c.error).toBe(i === 1);
      const adv = compareDftVsDct1D(x, 2);
      expect(f.error).toBeCloseTo(4 * adv.dftRmse ** 2, 10);
      expect(c.error).toBeCloseTo(4 * adv.dctRmse ** 2, 10);
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        expect(approximate(x, 0, [a, b]).error).toBeGreaterThanOrEqual(f.error - 1e-10);
        expect(approximate(x, 1, [a, b]).error).toBeGreaterThanOrEqual(c.error - 1e-10);
      }
    }
  });
  it('二维共轭关系需要两个索引同时取反，单个斜向余弦占一个实方向', () => {
    for (const n of [5, 8]) {
      const wave = Array.from({ length: n }, (_, y) =>
        Array.from({ length: n }, (_, x) => Math.cos(2 * Math.PI * (x - 2 * y) / n)));
      expect(compressPatch2D(wave, 1).dftRmse).toBeLessThan(1e-10);
    }
    for (const key of ['blob', 'edge', 'gradient'] as const) {
      const result = compressPatch2D(makePatch8x8(key), 64);
      expect(result.dftRmse).toBeLessThan(1e-10);
      expect(result.dctRmse).toBeLessThan(1e-10);
    }
  });
});

describe('U07 · 一圈的限制能管到哪里', () => {
  it('转动 45° 时两圈余弦变成正弦，2.5 圈首尾不同', () => {
    expect(same(angularPattern(2, 45, 8), [0, 1, 0, -1, 0, 1, 0, -1, 0])).toBe(true);
    expect(angularPattern(2.5, 0, 8)[8]).toBeCloseTo(-1, 10);
  });
  it('两个 J₂ 零点满足固定边界，第二个剖面内部还多出节圆', () => {
    expect(DISK_ROOTS[0]).toBeCloseTo(5.13562230184, 9);
    expect(DISK_ROOTS[1]).toBeCloseTo(8.4172441404, 9);
    DISK_ROOTS.forEach((a, i) => {
      expect(Math.abs(diskRadial(a, 1))).toBeLessThan(1e-10);
      expect(diskRadial(a, 0)).toBe(0);
      expect(diskRadial(a, .8) < 0).toBe(i === 1);
    });
    expect(Math.abs(diskRadial(DISK_ROOTS[1], EXTRA_NODE))).toBeLessThan(1e-10);
  });
  it('同阶球谐独立方向总数与平方和、扰动前后的响应', () => {
    for (const l of [1, 2, 3]) {
      const values = degeneracySplitLevels(l, l * (l + 1), 0);
      expect(values.length).toBe(2 * l + 1);
      expect(new Set(values.map(z => z.energy)).size).toBe(1);
      expect(new Set(degeneracySplitLevels(l, l * (l + 1), 1).map(z => z.energy)).size).toBeGreaterThan(1);
      for (const [r, phi] of [[0, .5], [.4, 1.1], [.95, 5.4], [1, 1]]) {
        const sum = values.reduce((s, { m }) => s + rotatedHarmonic(l, m, 0, 0)(Math.sqrt(1 - r * r), phi) ** 2, 0);
        expect(sum).toBeCloseTo((2 * l + 1) / (4 * Math.PI), 9);
      }
    }
  });
  it('转动后的同阶投影能在任意点重建原场，倾斜使 m=0 混入其他方向', () => {
    for (let l = 1; l <= 3; l++) for (let m = -l; m <= l; m++) {
      const coords = sphereProjections(l, m, 30, 45);
      expect(vecDot(coords, coords)).toBeCloseTo(1, 11);
      for (const z of [-.8, -.3, .2, 1]) {
        const rebuilt = coords.reduce((sum, v, j) => sum + v * rotatedHarmonic(l, j - l, 0, 0)(z, .37), 0);
        expect(rebuilt).toBeCloseTo(rotatedHarmonic(l, m, 30, 45)(z, .37), 10);
      }
    }
    expect(same(sphereProjections(1, 0, 0, 0), [0, 1, 0])).toBe(true);
    expect(sphereProjections(1, 0, 30, 45).every(v => Math.abs(v) > .3)).toBe(true);
  });
});

describe('第二幕综合实验 · 压缩、传输与独立补测', () => {
  it('三项固定低频方向，在两组灯带上的排序反转', () => {
    for (const i of [0, 1]) {
      const f = compressStrip(i, 0), c = compressStrip(i, 1);
      expect(f.sent.length).toBe(3);
      expect(c.sent.length).toBe(3);
      expect(c.error < f.error).toBe(i === 0);
      expect(Math.min(c.error, f.error)).toBeGreaterThan(0);
    }
  });
  it('逐项核对 4 种发送内容的全部前缀长度、频偏与补救方案', () => {
    expect(prefixMatrix(ECHO, 4, 2)).toEqual(buildCirculantMatrix(ECHO, 4));
    for (const s of [0, 1]) for (const b of [0, 1]) for (const n of [0, 1, 2, 3]) {
      const echo = relayExperiment(s, b, n, 0);
      expect(echo.matches).toBe(n >= 2);
      expect(echo.previous).toBe(n < 2);
      if (echo.matches) {
        expect(echo.deliveryError).toBeLessThan(1e-15);
        expect(echo.error).toBeCloseTo(echo.source.error, 9);
      }
      for (const fix of [-1, 0, 1, 2]) {
        const cfo = relayExperiment(s, b, n, 1, fix);
        expect(cfo.matches).toBe(n >= 2 && fix === 1);
        if (fix !== 1) expect(cfo.leakage).toBeGreaterThan(.01);
        const erased = relayExperiment(s, b, n, 2, fix);
        expect(erased.matches).toBe(n >= 1 && fix === 2);
        expect(erased.lost).toBe(fix !== 2);
        if (n >= 1) {
          expect(erased.leakage).toBeLessThan(1e-15);
          expect(cAbs(erased.gains[2])).toBeLessThan(1e-10);
          if (fix !== 2) expect(erased.recovered[0]).toBeNull();
        }
      }
    }
  });
  it('环窑读数、旋转后的正交方向、不同反例需要不同补测点', () => {
    expect(KILN).toEqual([8, 6, 4, 6, 8, 6, 4, 6]);
    const weights = [1, 0, -1, 0, 1, 0, -1, 0];
    expect(measure(KILN, weights)).toEqual({ reading: 8, self: 4, coefficient: 2 });
    expect(measure(right(KILN), weights).reading).toBe(0);
    expect(measure(right(KILN), right(weights)).reading).toBe(8);
    for (let m = 3; m <= 18; m++) {
      const alias = [6, 10, 14, 18].includes(m);
      expect(same(ringSamples(m), KILN)).toBe(alias);
      expect(compareProbes(m, 0).separates).toBe(false);
      expect(compareProbes(m, 45).separates).toBe(false);
      expect(compareProbes(m, 11.25).separates).toBe(alias);
    }
    expect(compareProbes(6, 22.5).separates).toBe(true);
    expect(compareProbes(14, 22.5).separates).toBe(false);
  });
});
