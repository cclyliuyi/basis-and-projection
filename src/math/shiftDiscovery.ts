import { cAdd, cExp, cMul, cScale, dft, vecDot, type Complex } from './common';
import { PHOTO, DETAIL, FLAT, SIDES, measure } from './discovery';
import { EDGES } from './act1Discovery';
import { freqResponseAt, linearConvolve } from './u04';
import { buildCirculantMatrix } from './u05';

export const wrap = (index: number, n: number) => ((index % n) + n) % n;
export const rad = (degrees: number) => Math.PI * degrees / 180;
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
export const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => close(x, b[i]));
// 避免整圈旋转的微小负误差变成带方向的 −0。
export const tidy = (v: number, places = 8) => Number(v.toFixed(places)) + 0;
export const clean = (z: Complex) => ({ re: tidy(z.re, 12), im: tidy(z.im, 12) });
export const phasor = (degrees: number) => clean(cExp(rad(degrees)));
export const powerLoss = (x: readonly number[], y: readonly number[]) => x.reduce((s, v, i) => s + (v - y[i]) ** 2, 0);
export const sameNumeric = (inputs: string[], expected: readonly number[]) =>
  inputs.length === expected.length && inputs.every((s, i) => !!s.trim() && close(Number(s), expected[i]));

// 右移一格。第 n 格读原来第 n−1 格。图中给人看的格号从 1 开始。
export function right<T>(source: readonly T[], steps = 1): T[] {
  return source.map((_, n) => source[wrap(n - steps, source.length)]);
}

export function shiftPhoto(steps: number) {
  const pixels = right(PHOTO, steps);
  const readings = [SIDES, EDGES, DETAIL, FLAT].map(u => measure(pixels, u).reading);
  return { pixels, readings };
}

// 归一到第一格 +1，先试只含正负号的模板。每格所需乘数为移位后与移位前的比。
export function realShiftTrial(pattern: readonly number[]) {
  const shifted = right(pattern);
  const factors = shifted.map((v, i) => v / pattern[i]);
  const common = factors.every(v => v === factors[0]) ? factors[0] : null;
  return { shifted, factors, common };
}

// 线性移不变、线性但位置敏感、移不变但非线性。数值不截断。
export const DEVICES = ['邻格混光', '固定遮挡', '逐格平方'];
export const RULES = [
  '每格留自己的 3/4，再加左邻的 1/4。第一格的左邻是末格。',
  '只把第一格减半，其他位置照旧。遮光片固定不动。',
  '每格的数都乘自己。这里记录计算值，允许大于 10。',
];
export function machine(x: readonly number[], kind: number) {
  if (kind === 1) return x.map((v, i) => i === 0 ? v / 2 : v);
  if (kind === 2) return x.map(v => v * v);
  return x.map((v, i) => (3 * v + x[wrap(i - 1, x.length)]) / 4);
}

export function testDevice(kind: number, x: readonly number[] = PHOTO) {
  const out = machine(x, kind);
  const before = machine(right(x), kind);
  const after = right(out);
  const doubleIn = machine(x.map(v => 2 * v), kind);
  const doubleOut = out.map(v => 2 * v);
  return { out, before, after, doubleIn, doubleOut, commutes: same(before, after), scales: same(doubleIn, doubleOut) };
}

export function impulseColumns(x: readonly number[]) {
  const point = x.map((_, n) => +(n === 0));
  const pattern = machine(point, 0);
  const columns = x.map((v, i) => right(pattern, i).map(t => v * t));
  return { pattern, columns, result: x.map((_, i) => columns.reduce((s, col) => s + col[i], 0)) };
}

export function closes(turn: number, slots: number) {
  return close(turn * slots / 360, Math.round(turn * slots / 360));
}
export function rotationSequence(step: number, count: number) {
  return Array.from({ length: count }, (_, i) => phasor(i * step));
}
export function harmonic(k: number, n = 4) {
  return rotationSequence(360 * k / n, n);
}

// 对每格都用同一组合，右移后的复数指针乘 e^(-2πik/N)。
export function runHarmonic(k: number, neighbor: number, n = 4) {
  const pattern = harmonic(k, n);
  const shifted = right(pattern);
  const filtered = pattern.map((v, i) =>
    clean(cAdd(cScale(v, 1 - neighbor), cScale(shifted[i], neighbor))));
  const factor = clean(freqResponseAt([1 - neighbor, neighbor], 2 * Math.PI * k / n));
  return { pattern, shifted, filtered, factor };
}

export function fourierReading(k: number, source: readonly number[] = PHOTO) {
  const n = source.length;
  const u = harmonic(k, n);
  const weights = u.map(({ re, im }) => clean({ re, im: -im }));
  const products = weights.map((z, i) => clean(cScale(z, source[i])));
  const reading = clean(products.reduce(cAdd, { re: 0, im: 0 }));
  const self = u.reduce((sum, z) => sum + z.re ** 2 + z.im ** 2, 0);
  const coefficient = clean(cScale(reading, 1 / self));
  return { u, weights, products, self: tidy(self), reading, coefficient };
}

export function reassemble(steps: number, mask: readonly boolean[] = [true, true, true]) {
  const groups = [[0], [1, 3], [2]];
  const coefficients = dft(PHOTO).map((z, k) => clean(cScale(cMul(z, phasor(-90 * k * steps)), .25)));
  const layers = groups.map(indices => PHOTO.map((_, n) =>
    tidy(indices.reduce((sum, k) => sum + cMul(coefficients[k], phasor(90 * k * n)).re, 0))));
  const image = PHOTO.map((_, n) => layers.reduce((s, row, i) => s + (mask[i] ? row[n] : 0), 0));
  return { coefficients, layers, image };
}

export const PREFIX_CHOICES = ['补 0', '复制开头', '复制末尾'];
export const ECHO = [.5, .25, .25] as const;
export const PRIOR = [7, 3, 9, 1] as const;
export function prefixDemo(count: number, rule: number, previous: readonly number[] = PRIOR) {
  const x: number[] = [...PHOTO];
  const prefix = rule === 0 ? new Array<number>(count).fill(0) :
    rule === 1 ? x.slice(0, count) : x.slice(x.length - count);
  const stream = [...previous.slice(-2), ...prefix, ...x];
  const output = linearConvolve(stream, ECHO).slice(-x.length);
  const target = buildCirculantMatrix(ECHO, x.length).map(row => vecDot(row, x));
  return { prefix, stream, output, target, matches: same(output, target) };
}

export function extendHalf(x: readonly number[]) {
  return [...x, ...[...x].reverse()];
}
export function foldedWave(k: number, n: number, half: boolean, cosine: boolean) {
  const wave = Array.from({ length: 2 * n }, (_, j) => {
    const angle = Math.PI * k * (j + (half ? .5 : 0)) / n;
    return cosine ? Math.cos(angle) : Math.sin(angle);
  });
  const folded = wave.slice(n).reverse();
  return { wave, folded, matches: same(wave.slice(0, n), folded), silent: wave.every(v => close(v, 0)) };
}
