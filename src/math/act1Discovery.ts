import { vecDot } from './common';
import { DETAIL, FLAT, PHOTO, SIDES, mean, measure } from './discovery';
import { slidingCorrelation } from './u02';
import { matVec2, type Mat2, type Vec2 } from './u03';

// 照片丙将甲的两对像素各自反过来。原先的两个坐标都不受影响。
export const REVERSED_PAIRS = [PHOTO[1], PHOTO[0], PHOTO[3], PHOTO[2]];
export const EDGES = [1, -1, -1, 1] as const;
export const RULERS = [
  { name: '底色', values: FLAT },
  { name: '左右', values: SIDES },
  { name: '条纹', values: DETAIL },
  { name: '两端', values: EDGES },
] as const;

export function stripeTest(w: readonly number[]) {
  const a = vecDot(PHOTO, w);
  const b = vecDot(REVERSED_PAIRS, w);
  const left = w[0] + w[1];
  const right = w[2] + w[3];
  return { a, b, left, right, valid: left === 0 && right === 0 && a > 0 && b < 0 };
}

export const TEST_STRIPS = [
  [5, 6, 4, 3, 7, 3, 7, 4, 6, 5],
  [5, 6, 4, 6, 5, 7, 6, 6, 5, 5],
] as const;

export function scanStrip(strip: readonly number[]) {
  const scores = slidingCorrelation(strip, DETAIL);
  const peak = Math.max(...scores);
  return { scores, peak, start: scores.indexOf(peak) };
}

// 每个传感器独立等概率取正负误差。把 16 种情况列全，无需随机抽样。
export const TRUST = [1, 1 / 3, 1 / 9, 0] as const;
export const TRUST_LABELS = ['全信', '给 1/3', '给 1/9', '忽略'];

export function compareNoise(lastError: number, lastWeight: number) {
  const signal = DETAIL.map(v => 5 + v);
  const weights = [1, 1, 1, lastWeight];
  const ruler = DETAIL.map((v, i) => v * weights[i]);
  const self = vecDot(DETAIL, ruler);
  const trials = Array.from({ length: 16 }, (_, mask) => {
    const noise = signal.map((_, i) => (mask & (1 << i) ? 1 : -1) * (i === 3 ? lastError : 1));
    const sample = signal.map((v, i) => v + noise[i]);
    const terms = sample.map((v, i) => (v - 5) * ruler[i]);
    const reading = terms.reduce((a, b) => a + b, 0);
    const estimate = reading / self;
    return { noise, sample, terms, reading, estimate, error: (estimate - 1) ** 2 };
  });
  return { signal, ruler, self, trials, mse: mean(trials.map(t => t.error)) };
}

export const HALF_LEVELS: Vec2 = [mean(PHOTO.slice(0, 2)), mean(PHOTO.slice(2))];
export const LENSES: readonly Mat2[] = [
  [[0.75, 0.25], [0.25, 0.75]],
  [[1, 0], [0, 0.5]],
];

export function toTone([l, r]: Vec2): Vec2 {
  return [(l + r) / 2, (r - l) / 2];
}

export function toHalves([m, d]: Vec2): Vec2 {
  return [m - d, m + d];
}

export function repeatLens(lens: Mat2, input: Vec2, times: number) {
  let levels = input;
  for (let i = 0; i < times; i++) levels = matVec2(lens, levels);
  return { levels, tone: toTone(levels) };
}

/** 小格点的坐标与镜头矩阵都是二进制可精确表示的数。零向量、重复方向都不能补足一组基。 */
export function testDirection(input: Vec2, saved: readonly number[]) {
  const [x, y] = input;
  const output = matVec2(LENSES[0], input);
  if (x === 0 && y === 0) return { output, factor: null, issue: 'zero' } as const;
  if (x * output[1] !== y * output[0]) return { output, factor: null, issue: 'turn' } as const;
  const factor = x ? output[0] / x : output[1] / y;
  const repeated = saved.some((_, k) => k % 2 === 0 && x * saved[k + 1] === y * saved[k]);
  return { output, factor, issue: repeated ? 'repeat' : null } as const;
}

// 在指定坐标里逐一送入 (1,0)、(0,1)，输出就是同一操作在该组基下的两列。
export function probeLens(lens: Mat2, useTone: boolean) {
  const probe = (unit: Vec2) => {
    const input = useTone ? toHalves(unit) : unit;
    const levels = matVec2(lens, input);
    return { input, levels, output: useTone ? toTone(levels) : levels };
  };
  const first = probe([1, 0]);
  const second = probe([0, 1]);
  return { first, second, independent: first.output[1] === 0 && second.output[0] === 0 };
}

export function weightedHalves(edgeWeight: number) {
  const denom = edgeWeight + 1;
  const left = (PHOTO[0] * edgeWeight + PHOTO[1]) / denom;
  const right = (PHOTO[2] + PHOTO[3] * edgeWeight) / denom;
  const image = [left, left, right, right];
  const loss = (v: number[]) => PHOTO.reduce((s, x, i) =>
    s + (x - v[i]) ** 2 * (i === 0 || i === 3 ? edgeWeight : 1), 0);
  return { image, error: loss(image), oldError: loss([3, 3, 7, 7]) };
}

export function projectPair(first: number, second: number) {
  if (first === second || !RULERS[first] || !RULERS[second]) throw new RangeError('请选择两个不同的方向');
  const u = RULERS[first].values;
  const v = RULERS[second].values;
  const a = measure(PHOTO, u).coefficient;
  const b = measure(PHOTO, v).coefficient;
  const image = u.map((x, i) => a * x + b * v[i]);
  const residual = PHOTO.map((x, i) => x - image[i]);
  return { a, b, image, residual, error: vecDot(residual, residual) };
}
