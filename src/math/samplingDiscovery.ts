import { pressureRow } from './act3Transfer';
import { matVec, solveLinearSystem, vecDot } from './common';
import { close, same, tidy } from './shiftDiscovery';
import { getGalerkinBasisFn } from './u12';

export const HALL_STOPS = [1 / 2, 1 / 3, 2 / 3, 1 / 4];
export const STOP_NAMES = ['中央', '⅓ 处', '⅔ 处', '¼ 处'];

// 沿用 U10 起始时刻的声压场。把其中 c 份第一模式换成第三模式，第二模式保持一份。
export const threeModes = (u: number) => [...pressureRow(u), Math.cos(3 * Math.PI * u)].map(v => tidy(v, 12));
export const hallAt = (c: number, u: number) => tidy(vecDot(threeModes(u), [4 - c, 1, c]));
export function thirdProbe(c: number, site: number) {
  const at = HALL_STOPS[site];
  const matrix = [threeModes(0), threeModes(1), threeModes(at)];
  const original = matVec(matrix, [4, 1, 0]).map(v => tidy(v));
  const changed = matVec(matrix, [4 - c, 1, c]).map(v => tidy(v));
  return { at, matrix, original, changed, detects: !same(original, changed) };
}

// 一秒为一个周期，取半开区间，末端与起点不重复计数。
export const CLOCK_CASES = ['1 和 3 Hz', '2 和 3 Hz', '3 Hz 正弦和静止'];
export function clockTrace(fs: number, pair: number) {
  const a = (t: number) => pair === 2 ? Math.sin(6 * Math.PI * t) : Math.cos(2 * Math.PI * (pair + 1) * t);
  const b = (t: number) => pair === 2 ? 0 : Math.cos(6 * Math.PI * t);
  const times = Array.from({ length: fs }, (_, i) => i / fs);
  const x = times.map(t => tidy(a(t)));
  const y = times.map(t => tidy(b(t)));
  return { times, a, b, x, y, alias: same(x, y) };
}

export const TICKS = [0, .25, .5, .75];
export const TRACE = [5, 4, 1, 2];
export const slowTrace = (t: number) => 3 + 2 * Math.cos(2 * Math.PI * t) + Math.sin(2 * Math.PI * t);
export function alternativeTrace(t: number, extra: number) {
  return slowTrace(t) + extra * (1 - 2 * Math.sin(2 * Math.PI * t) - Math.cos(4 * Math.PI * t));
}

// 周期折线的节点基，以及同样过四点的实三角插值基（Nyquist 项只取余弦）。
export function joinTrace(t: number, samples: readonly number[], curved: boolean) {
  const weights = TICKS.map(u => {
    const d = Math.abs(u - t);
    if (!curved) return Math.max(0, 1 - 4 * Math.min(d, 1 - d));
    return (1 + 2 * Math.cos(2 * Math.PI * d) + Math.cos(4 * Math.PI * d)) / 4;
  });
  return { weights, value: vecDot(samples, weights) };
}

export const bowExact = (x: number) => 16 * x * (1 - x);
export function testString(heights: readonly number[]) {
  const nodes = [0, ...heights, 0];
  const h = 1 / (heights.length + 1);
  const loads = heights.map((v, i) => tidy(2 * v - nodes[i] - nodes[i + 2]));
  const target = 32 * h * h;
  const gaps = loads.map(v => tidy(v - target));
  const hats = heights.map((_, i) => getGalerkinBasisFn('hat', i, heights.length));
  const value = (x: number) => vecDot(heights, hats.map(phi => phi(x)));
  return { target, h, nodes, loads, gaps, hats, value, balanced: gaps.every(g => close(g, 0)) };
}

// -u''=32，端点固定为 0。弱式两边同乘 h，得到三对角刚度方程。
export function bowMesh(parts: number) {
  const n = parts - 1;
  const matrix = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0));
  const heights = solveLinearSystem(matrix, Array(n).fill(32 / parts ** 2));
  const result = testString(heights);
  const centers = Array.from({ length: parts }, (_, i) => (i + .5) / parts);
  const maxError = Math.max(...centers.map(u => Math.abs(bowExact(u) - result.value(u))));
  return { ...result, heights, matrix, maxError: tidy(maxError) };
}
