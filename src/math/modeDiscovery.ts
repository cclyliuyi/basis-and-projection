import { DISK_ROOTS, EXTRA_NODE, diskRadial } from './act2Geometry';
import { close, rad, tidy } from './shiftDiscovery';
import { matVec, vecNorm } from './common';

// 只检查旧模态是否能原样保留。固定圈不改变其余部分的局部波动方程。
export function ringCheck(percent: number) {
  const radius = percent === Math.round(EXTRA_NODE * 100) ? EXTRA_NODE : percent / 100;
  const heights = DISK_ROOTS.map(a => tidy(diskRadial(a, radius)));
  return { radius, heights, fits: heights.map(v => close(v, 0)) };
}

// 左端固定。q = kL/π 是两端之间有几段半波。斜率对位置 x/L 求导。
export const stringShape = (q: number, u: number) => Math.sin(q * Math.PI * u);
export function tipTest(q: number, free: boolean) {
  const height = tidy(stringShape(q, 1));
  const slope = tidy(q * Math.PI * Math.cos(q * Math.PI));
  const passes = q > 0 && close(free ? slope : height, 0);
  const order = passes ? q + (free ? .5 : 0) : null;
  return { height, slope, passes, order };
}

export const STRING_TEMPLATES = [[1, 1], [1, -1]];
export const PLUCK = [3, 1];
// 固定两端，中间两颗等质量珠。小振动近似下各段的张力/间距与质量都选作单位。
export function beadBalance(x: number, y: number) {
  const pull = [y - 2 * x, x - 2 * y];
  const zero = x === 0 && y === 0;
  const parallel = !zero && close(x * pull[1], y * pull[0]);
  const factor = parallel ? x !== 0 ? pull[0] / x : pull[1] / y : null;
  return { pull, zero, factor };
}

// 两个正弦都除以 sin(π/3)，三等分点的值恰好为 ±1。时间单位取第一模式的周期。
export function stringAt(periods: number, amplitudes = [2, 1]) {
  const amounts = amplitudes.map((a, i) => a * Math.cos(2 * Math.PI * (i + 1) * periods));
  const y = (u: number) => (amounts[0] * stringShape(1, u) + amounts[1] * stringShape(2, u)) / Math.sin(Math.PI / 3);
  const probes = [y(1 / 3), y(2 / 3)].map(v => tidy(v));
  const start = matVec(STRING_TEMPLATES, amplitudes);
  const parallel = close(start[0] * probes[1], start[1] * probes[0]);
  return { probes, amounts: amounts.map(v => tidy(v)), y, parallel };
}

export const LOOP_FACTORS = [-.5, -1, -1.25];
export const envelopeSamples = (factor: number, count = 5, initial = 8) =>
  Array.from({ length: count }, (_, i) => initial * factor ** i);
export const behavior = (r: number) => close(Math.abs(r), 1) ? '等幅' : Math.abs(r) < 1 ? '衰减' : '增长';

// 连续复坐标 a(t)=a(0) exp((σ+iω)t)。半衰、倍增方便心算，内部仍使用自然指数。
export function timeFactor(doublings: number, turns: number, seconds: number) {
  const sigma = doublings * Math.LN2, omega = rad(360 * turns);
  const radius = Math.exp(sigma * seconds), angle = omega * seconds;
  return { sigma, omega, radius, angle, re: tidy(radius * Math.cos(angle)), im: tidy(radius * Math.sin(angle)) };
}

export const shearStep = (coupling: number) => [[.5, coupling], [0, .5]];
export function transientPath(coupling: number, start: number[], steps = 12) {
  const A = shearStep(coupling);
  const path = [start];
  for (let i = 0; i < steps; i++) path.push(matVec(A, path[i]));
  return path.map(pair => ({ pair, length: vecNorm(pair) }));
}
