import { vecDot } from './common';
import { same, tidy } from './shiftDiscovery';

// U19. 四格有符号偏差，前三行是测量，最后一行先封存。
export const MASKS = [[1, 1, 1, 1], [1, 1, -1, -1], [1, -1, 1, -1], [1, -1, -1, 1]];
export const SPARSE = [0, 0, 4, 0];
export const FIRST_ROWS = MASKS.slice(0, 3);
export const readMasks = (x: readonly number[], rows = FIRST_ROWS) => rows.map(r => vecDot(r, x));
export const oneAt = (i: number, strength = 4) => MASKS[0].map((_, k) => k === i ? strength : 0);
export const distinguish = (rows: number[][]) => {
  const signatures = MASKS.map((_, i) => readMasks(oneAt(i, 1), rows));
  const collision = signatures.flatMap((a, i) => signatures.slice(i + 1)
    .flatMap((b, j) => same(a, b) ? [[i, i + j + 1]] : []));
  return { signatures, collision };
};
export const usableMask = (third: number[]) =>
  third.length === 4 && third.every(v => v === 1 || v === -1) && !distinguish([MASKS[0], MASKS[1], third]).collision.length;
export const basisParts = (x: number[]) => readMasks(x, MASKS).map(v => v / 4);

// 前三行彼此正交，故最短解是 3 次反投影之和，所有解只差第四行的倍数。
export function family(t: number, tie = false) {
  const readings = tie ? [4, 0, 0] : readMasks(SPARSE);
  const base = MASKS[0].map((_, k) => readings.reduce((s, v, i) => s + v * MASKS[i][k] / 4, 0));
  const x = base.map((v, i) => tidy(v + t * MASKS[3][i]));
  const l1 = x.reduce((s, v) => s + Math.abs(v), 0);
  const l2sq = vecDot(x, x);
  return { base, x, l1, l2sq, count: x.filter(Boolean).length, readings: readMasks(x), hidden: vecDot(x, MASKS[3]) };
}
export function tieIssue(a: string, b: string) {
  if (![a, b].every(v => v.trim() && Number.isFinite(+v) && Math.abs(+v) <= 2)) return '两次都从 −2 到 2 之间选。';
  if (+a === +b) return '要找两份不同的记录。';
  const rows = [family(+a, true), family(+b, true)];
  if (rows.some(r => r.l1 !== 4)) return '总和为 4，绝对值之和最少也是 4。把出现负数的那份往中间挪。';
  if (rows.some(r => r.count > 2)) return '两份都要符合“至多两格变化”。看看什么时候会有两格恰好变为 0。';
  return '';
}

// 归一化弦方程 −u″=32。漏掉的正弦在原配点取零，方程残差也为零。
export const collocation = [0, .25, .5, .75, 1];
export const probeXs = [0.5, 0.125, 0.75, 0.375];
export function stringCheck(x: number, amplitude: number) {
  const reference = 16 * x * (1 - x);
  const extra = amplitude * Math.sin(4 * Math.PI * x);
  return { reference: tidy(reference), value: tidy(reference + extra), error: tidy(extra), residual: tidy(16 * Math.PI ** 2 * extra) };
}
