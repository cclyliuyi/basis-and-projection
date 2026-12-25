import { describe, expect, it } from 'vitest';
import { vecDot } from './common';
import { basisParts, collocation, distinguish, family, MASKS, oneAt, readMasks, SPARSE, stringCheck, tieIssue, usableMask } from './sparseDiscovery';
import { compareDataOnlyVsPinn, makeFnoSig, minL1OnLine, runFnoLayerDemo } from './u19';

describe('测量、坐标与先验', () => {
  it('同一格变化在像素坐标中只占一格，换到四把正交尺下四项都非零', () => {
    expect(readMasks(SPARSE)).toEqual([4, -4, 4]);
    expect(basisParts(SPARSE)).toEqual([1, -1, 1, -1]);
    expect(distinguish(MASKS.slice(0, 2)).collision).toEqual([[0, 1], [2, 3]]);
    const valid = Array.from({ length: 16 }, (_, n) => MASKS.map((_, j) => n & 2 ** j ? 1 : -1)).filter(usableMask);
    expect(valid).toHaveLength(4);
    for (const row of valid) {
      const responses = MASKS.map((_, i) => readMasks(oneAt(i, -3), [MASKS[0], MASKS[1], row]));
      expect(new Set(responses.map(r => r.join())).size).toBe(4);
    }
  });
  it('反投影与漏测方向正交，沿整条线移动也不改变三路读数', () => {
    for (let i = -80; i <= 80; i++) {
      const t = i / 40, r = family(t);
      expect(vecDot(r.base, MASKS[3])).toBe(0);
      r.readings.forEach((v, j) => expect(v).toBeCloseTo([4, -4, 4][j], 8));
      expect(r.l2sq).toBeCloseTo(12 + 4 * t * t, 7);
      expect(r.l1).toBeGreaterThanOrEqual(4 - 1e-9);
      if (t !== -1) expect(r.l1).toBeGreaterThan(4);
    }
    expect(family(-1).x).toEqual(SPARSE);
    expect(family(-1).hidden).toBe(-4);
  });
  it('放宽单格先验后出现一整段 L¹ 最短解，其中有两份同样稀疏', () => {
    expect(tieIssue('1', '-1')).toBe('');
    expect(tieIssue('-1', '1')).toBe('');
    expect(tieIssue('0', '1')).toBeTruthy();
    expect(tieIssue('1', '1')).toBeTruthy();
    expect(tieIssue('2', '-2')).toBeTruthy();
    for (const t of [-1, -.5, 0, .5, 1]) {
      const r = family(t, true);
      expect(r.readings).toEqual([4, 0, 0]);
      expect(r.count).toBe(Math.abs(t) === 1 ? 2 : 4);
      expect(r.l1).toBe(4);
      expect(r.hidden).toBe(4 * t);
    }
    const v = minL1OnLine(1, 1, 2);
    for (const [x, y] of [[0, 2], [1, 1], [2, 0]]) expect(Math.abs(x) + Math.abs(y)).toBe(v.norm);
  });
});

describe('配点与网格验证', () => {
  it('两个候选在旧点有相同高度和残差，在新点出现可复算的差异', () => {
    for (const t of [-2, -1, 1, 2]) {
      for (const x of collocation) expect(stringCheck(x, t)).toMatchObject({ error: 0, residual: 0 });
      expect(stringCheck(.125, t).residual).toBeCloseTo(16 * Math.PI ** 2 * t, 7);
      expect(stringCheck(.375, t).error).toBe(-t);
    }
    expect(stringCheck(.125, 1)).toMatchObject({ value: 2.75, reference: 1.75 });
    const zero = compareDataOnlyVsPinn({ freqK: 2, physicsWeight: 0, basisCount: 6 });
    expect(zero.pinn).toEqual(zero.dataOnly);
  });
  it('频域乘子保持不变，误差可来自输入的采样混叠', () => {
    function mode(n: number, k: number) {
      const v = runFnoLayerDemo(makeFnoSig(n, k), 6);
      return [v.inputMag[2], v.filteredMag[2]].map(x => 2 * x / Math.sqrt(n));
    }
    for (const n of [32, 64, 128]) {
      expect(mode(n, 14)[0]).toBeCloseTo(.9, 8);
      expect(mode(n, 30)[0]).toBeCloseTo(n === 32 ? .55 : .9, 8);
      expect(mode(n, 30)[1]).toBeCloseTo((n === 32 ? .55 : .9) * Math.exp(-.15), 8);
    }
  });
});
