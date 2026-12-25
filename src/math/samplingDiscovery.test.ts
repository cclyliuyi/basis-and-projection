import { describe, expect, it } from 'vitest';
import { hallFrame } from './act3Transfer';
import { alternativeTrace, bowExact, bowMesh, clockTrace, hallAt, joinTrace, slowTrace, testString, thirdProbe, TICKS, TRACE } from './samplingDiscovery';
import { same, tidy } from './shiftDiscovery';
import { wheelReading } from './u11';

describe('从第三幕礼堂到采样和网格', () => {
  it('沿用原来两个模式的初始状态，中央一行不能拆开奇数阶', () => {
    const hall = hallFrame(0);
    for (let i = 0; i <= 20; i++) expect(hallAt(0, i / 20)).toBeCloseTo(hall.at(i / 20), 7);
    for (let c = 1; c <= 4; c++) {
      expect(thirdProbe(c, 0).changed).toEqual([5, -3, -1]);
      expect(thirdProbe(c, 0).detects).toBe(false);
      for (const site of [1, 2, 3]) expect(thirdProbe(c, site).detects).toBe(true);
    }
    expect(thirdProbe(1, 1).changed).toEqual([5, -3, 0]);
    expect(hallAt(1, 2 / 3)).toBe(-1);
  });

  it('选定的三种替身正好说明 4、5、6 点的问题，7 点逐对分开', () => {
    for (let i = 0; i < 3; i++) {
      const t = clockTrace(4 + i, i);
      expect(t.alias).toBe(true);
      expect(t.x).toEqual(t.y);
      expect(t.times).toHaveLength(4 + i);
      expect(t.times[t.times.length - 1]).toBeLessThan(1);
      expect(clockTrace(7, i).alias).toBe(false);
    }
    expect(clockTrace(6, 2).x).toEqual(Array(6).fill(0));
  });

  it('每秒两圈的四辐车轮，7 帧慢顺转、8 帧停、9 帧倒转。标记一根后不再四重对称', () => {
    expect([7, 8, 9].map(fps => wheelReading(2, fps, false).apparent)).toEqual([1, 0, -1]);
    expect(wheelReading(2, 16, false)).toMatchObject({ ambiguous: true, safe: false });
    expect(wheelReading(2, 8, true)).toMatchObject({ apparent: 2, safe: true });
    expect(wheelReading(2, 20, false)).toMatchObject({ apparent: 8, safe: true });
  });

  it('在四拍中只改末拍，三角插值和折线通过全部已知点却不同意预留点', () => {
    for (const n of [-1, 0, 1, 2]) {
      expect(TICKS.map(t => tidy(alternativeTrace(t, n)))).toEqual([5, 4, 1, 2 + n * 4]);
    }
    for (const curved of [true, false]) {
      for (let i = 0; i <= 4; i++) {
        const j = joinTrace(i / 4, TRACE, curved);
        expect(j.value).toBeCloseTo(TRACE[i % 4]);
        expect(same(j.weights, TRACE.map((_, k) => Number(k === i % 4)))).toBe(true);
      }
    }
    expect(joinTrace(1 / 8, TRACE, false).value).toBe(4.5);
    expect(joinTrace(1 / 8, TRACE, true).value).toBeCloseTo(slowTrace(.125), 12);
  });

  it('局部力平衡给唯一一组三点高度，邻近方程也会受到影响', () => {
    const solutions: number[][] = [];
    for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) for (let c = 0; c <= 6; c++) {
      if (testString([a, b, c]).balanced) solutions.push([a, b, c]);
    }
    expect(solutions).toEqual([[3, 4, 3]]);
    expect(testString([3, 5, 3]).gaps).toEqual([-1, 2, -1]);
  });

  it('给定的抛物线恰好在节点匹配，段中点差 4h²，加密后误差缩至 1/4', () => {
    for (const parts of [2, 4, 8, 16]) {
      const b = bowMesh(parts);
      expect(b.balanced).toBe(true);
      expect(b.maxError).toBe(4 / parts ** 2);
      for (let j = 0; j <= 160; j++) {
        const x = j / 160;
        expect(Math.abs(bowExact(x) - b.value(x))).toBeLessThanOrEqual(b.maxError + 1e-10);
      }
      b.nodes.forEach((v, i) => expect(v).toBeCloseTo(bowExact(i / parts), 9));
    }
  });
});
