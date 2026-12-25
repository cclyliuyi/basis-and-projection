import { describe, expect, it } from 'vitest';
import { blindIssue, blindRun, coarseIssue, instrument, legalWires, starCounter, starNext, starScore, TILES,
  validateForecast } from './act5Transfer';
import { checkOpenTable, coordinatesFor, observationPair, openTable, TABLE_BASES, tableNote } from './openMeasurement';
import { vecDot } from './common';

describe('盲审修图和泄漏对照', () => {
  it('接受多种反例，拒绝均值改变或没有亮格的候选', () => {
    expect(blindIssue(['8', '2'])).toBe('');
    expect(blindIssue(['.75', '9.25'])).toBe('');
    for (const pair of [['5', '5'], ['11', '-1'], ['', '10'], ['8', '3']]) expect(blindIssue(pair)).toBeTruthy();
  });
  it('替换封存的原图时，只有乙的输出改变，整图高分仍漏报', () => {
    const trials = [0, 1, 2].map(i => blindRun(true, i));
    for (const [i, run] of trials.entries()) {
      expect(run.values).toEqual(TILES);
      expect(run.target).toBeCloseTo(8, 5);
      expect(run.max).toBeLessThan(8);
      const alt = blindRun(false, i);
      expect(alt.values).toEqual(run.values);
      expect(alt.patch.every((v, j) => v === run.patch[j])).toBe(i !== 1);
    }
    expect(trials[0].mean).toBeCloseTo(5, 5);
    expect(trials[1].psnr).toBeGreaterThan(Math.max(trials[0].psnr, trials[2].psnr));
    expect(trials[1].psnr - trials[2].psnr).toBeCloseTo(-20 * Math.log10(.12), 4);
  });
});

describe('星点独立设计', () => {
  it('先检查物理约束和下一拍，不能只比较本拍与阈值', () => {
    expect(starCounter(['5', '0', '-5', '0'])).toBe('');
    expect(starCounter(['-3', '4', '3', '-4'])).toBe('');
    for (const values of [['3', '0', '-3', '0'], ['5', '1', '-5', '0'], ['7', '0', '-7', '0'], ['5', '', '-5', '0']])
      expect(starCounter(values)).toBeTruthy();
    expect(starNext(2, -2)).toEqual([1, 1]);
    expect(legalWires(Array(8).fill(2))).toBe(false);
  });

  it('遍历 3⁸ 种接线。每副可逆接线都支持反例、复测和保守证明', () => {
    let valid = 0, blind = 0, lowest = Infinity;
    const wrong: number[] = [];
    for (let id = 0; id < 3 ** 8; id++) {
      const row = Array.from({ length: 8 }, (_, j) => Math.floor(id / 3 ** j) % 3 - 1);
      const m = instrument(row);
      if (m.det === 0) {
        blind++;
        if (m.inverse || validateForecast(row, ['3', '4', '-2', '1.5', '6.25'])) wrong.push(id);
        continue;
      }
      valid++;
      const fine = m.bound(.02);
      lowest = Math.min(lowest, fine.minScore);
      if (m.measured.some((y, i) => y !== vecDot(m.wires[i], [3, 4, -3, -4])) ||
          !validateForecast(row, ['3', '4', '-2', '1.5', '6.25']) ||
          coarseIssue(row, ['2.9', '3.9']) || !coarseIssue(row, ['3', '4']) ||
          m.fits(2.9, 3.9, .02) || fine.maxScore < 6.25) wrong.push(id);
      for (const du of [-.02, .02]) for (const dv of [-.02, .02]) {
        const [a, b] = m.inverse!.map(v => vecDot(v, [m.measured[0] + du, m.measured[1] + dv]));
        const q = starScore(a, b);
        if (q < fine.minScore - 1e-10 || q > fine.maxScore + 1e-10 ||
          Math.abs(a - 3) > fine.radii[0] + 1e-10 || Math.abs(b - 4) > fine.radii[1] + 1e-10) wrong.push(id);
      }
    }
    expect([valid, blind]).toEqual([4272, 2289]);
    expect(lowest).toBeGreaterThan(6);
    expect(wrong.slice(0, 8)).toEqual([]);
  });
});

describe('把自己的问题带进手记', () => {
  const { ownValues, ownSettings } = openTable;
  it('换坐标可还原同一差值，每组尺都独立标定', () => {
    for (const [i, basis] of TABLE_BASES.entries()) {
      const delta = [2, -4, 7.1, 2];
      const cs = coordinatesFor(delta, i);
      const rebuilt = delta.map((_, j) => basis.rows.reduce((s, r, k) => s + cs[k] * r[j], 0));
      rebuilt.forEach((v, j) => expect(v).toBeCloseTo(delta[j], 7));
    }
  });
  it('误差区间在端点接触也会混淆，改变任务可能消除决定分歧', () => {
    const wire = [0, 1, 0, 0];
    const t = observationPair(ownValues, ['30', '2'], 0, wire)!;
    expect(t.targets).toEqual([28, 32]);
    expect(t.total.pair).toEqual([104, 104]);
    expect(t.extra.common).toBe(30);
    expect(t.ambiguous && t.split).toBe(true);
    expect(observationPair(ownValues, ['30', '1.9999'], 0, wire)?.ambiguous).toBe(false);
    expect(observationPair(ownValues, ownSettings, 1, wire)?.split).toBe(false);
    expect(observationPair(ownValues, ['30', '-1'], 1, wire)).toBeNull();
    const attempt = { ...openTable, ownWire: wire, ownWork: ['4', '1'], ownDone: true };
    expect(checkOpenTable(attempt)).toBe('');
    expect(tableNote(attempt)).toContain('区间已分开');
    expect(checkOpenTable({ ...attempt, ownWire: [0, 0, 0, 0] })).toBeTruthy();
    expect(tableNote({ ...attempt, ownWork: ['4', '0'] })).toBe('');
  });
});
