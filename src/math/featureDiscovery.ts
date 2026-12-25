import { solveLinearSystem, vecDot } from './common';
import { powerLoss, right, same, tidy } from './shiftDiscovery';

// U16. 一次检测只能用一个仿射分数和一个门槛；把另一侧也算进去本身就是一次非线性操作。
export const DIFFERENCES = [-3, 0, 3];
export const PAIRS = DIFFERENCES.map(d => [5 + d, 5 - d]);
export const FLAGS = PAIRS.map(v => Math.max(...v) >= 8);
export function alarmTrial(slope: number, bias: number, feature = 0) {
  const score = (d: number) => feature === 0 ? slope * d + bias : feature === 1 ? Math.abs(d) - 3 : d * d - 9;
  const scores = DIFFERENCES.map(score);
  const correct = scores.map((s, i) => (s >= 0) === FLAGS[i]);
  return { scores, correct, flags: scores.map(s => s >= 0), passed: correct.every(Boolean), score };
}

// 用离散校准样本来比较三种评分。平移零点不改变相对坐标。
export const CAL_POINTS = [[0, 0], [2, 0], [0, -2], [2, 2], [-2, 2], [3, 0], [-3, 0], [0, 3], [0, -3], [-2, -3], [2, -3]];
export const POWER_TESTS = ['两数相加', '绝对值相加', '平方相加'];
export function powerScore([x, y]: readonly number[], feature: number) {
  return feature === 0 ? x + y : feature === 1 ? Math.abs(x) + Math.abs(y) : x * x + y * y;
}
export const powerRows = (feature: number, limit: number) => CAL_POINTS.map(pos => {
  const value = powerScore(pos, feature);
  const alarm = powerScore(pos, 2) >= 9;
  return { pos, value, alarm, right: (value >= limit) === alarm };
});
export const quadratic = ([x, y]: readonly number[]) => [x * x, x * y, y * x, y * y];
export const degreeTwo = (x: readonly number[], z: readonly number[]) => vecDot(x, z) ** 2;
export const ANCHORS = [[1, 1], [1, -1]];
export function kernelReading(q: readonly number[]) {
  const terms = ANCHORS.map(v => degreeTwo(v, q));
  return { terms, result: (terms[0] + terms[1]) / 2 };
}

// 高斯核插值。每一档都只用五个标定点解系数，核宽以“相隔多远响应减半”定义。
export const TRAIN_X = [0, 1, 2, 3, 4], TRAIN_Y = [0, 0, 0, 2, 4];
export const VALID_X = [.5, 1.5, 2.5, 3.5], VALID_Y = [0, 0, 1, 3];
export const WIDTHS = [.25, 1.5, 4];
export function fitKernel(width: number) {
  const k = (x: number, z: number) => 2 ** (-(((x - z) / width) ** 2));
  const gram = TRAIN_X.map(x => TRAIN_X.map(z => k(x, z)));
  const weights = solveLinearSystem(gram, TRAIN_Y);
  const terms = (x: number) => weights.map((a, i) => a * k(x, TRAIN_X[i]));
  const predict = (x: number) => terms(x).reduce((s, v) => s + v, 0);
  const trainingError = powerLoss(TRAIN_X.map(predict), TRAIN_Y) / TRAIN_X.length;
  const validationError = powerLoss(VALID_X.map(predict), VALID_Y) / VALID_X.length;
  return { width, gram, weights, response: k, predict, terms, trainingError, validationError };
}
export const KERNEL_FITS = WIDTHS.map(fitKernel);
export const BEST_WIDTH = KERNEL_FITS.findIndex(f => f.validationError === Math.min(...KERNEL_FITS.map(x => x.validationError)));

// U17. 一只 ReLU，a 是输出权重，t 是转折点。对折点处的导数选 0。
export const positive = (x: number) => Math.max(x, 0);
export const hinge = (x: number, t: number, a: number) => a * positive(x - t);
export const trainingLoss = (t: number, a: number) => powerLoss(TRAIN_X.map(x => hinge(x, t, a)), TRAIN_Y) / TRAIN_X.length;
export function slopeStep(t: number, a: number, x: number, y: number, rate: number) {
  const value = hinge(x, t, a), error = value - y;
  const da = error * positive(x - t), dt = x > t ? -a * error : 0;
  const next = { t: t - rate * dt, a: a - rate * da };
  return { value, error, da, dt, ...next, after: hinge(x, next.t, next.a) };
}
export const STARTS = ['固定折点', '一起学习', '起步太晚'];
export const EPOCHS = [0, 1, 20, 200, 800];
export function fitHinge(mode: number, epochs: number) {
  let t = mode === 2 ? 5 : 1, a = 1;
  const history = [trainingLoss(t, a)];
  for (let j = 0; j < epochs; j++) {
    const rows = TRAIN_X.map((x, i) => slopeStep(t, a, x, TRAIN_Y[i], 0));
    a -= .15 * rows.reduce((s, r) => s + r.da, 0) / rows.length;
    if (mode !== 0) t -= .15 * rows.reduce((s, r) => s + r.dt, 0) / rows.length;
    history.push(trainingLoss(t, a));
  }
  return { t, a, history, loss: history[epochs], predict: (x: number) => hinge(x, t, a) };
}
export const bump = (x: number) => 4 * (positive(x - 2) - 2 * positive(x - 2.5) + positive(x - 3));
export const driverA = (x: number) => hinge(x, 2, 2);
export const driverB = (x: number) => driverA(x) + bump(x);

// U18. 四扇环窗。每扇复用同一个对比度神经元；同一输入还可只在固定位置读出。
export const PANEL = [2, 8, 2, 2];
export function localDetector(x: readonly number[], loop = true, center = 2) {
  const at = (i: number) => loop ? x[(i + x.length) % x.length] : x[Math.max(0, Math.min(x.length - 1, i))];
  return x.map((v, i) => positive((center * v - at(i - 1) - at(i + 1)) / 2));
}
export function detectorTrial(turn: number, shared: boolean) {
  const run = (x: number[]) => localDetector(x).map((v, i) => shared || i === 1 ? v : 0);
  const input = right(PANEL, turn);
  const expected = right(run(PANEL), turn), actual = run(input);
  return { input, expected, actual, match: same(expected, actual) };
}
export const LOG_KEYS = ['甲', '乙', '甲'];
export function lookupTrial(reversed: boolean, mode: number, query = 0) {
  const values = reversed ? [8, 2, 2] : [2, 2, 8];
  const key = ['甲', '乙'][query];
  const last = LOG_KEYS.lastIndexOf(key);
  const raw = LOG_KEYS.map((s, i) => mode === 2 ? Number(i === last) : (s === key ? 2 : 1) * (mode === 1 ? 2 ** i : 1));
  const total = raw.reduce((s, v) => s + v, 0), weights = raw.map(v => v / total);
  return { values, raw, total, weights, result: tidy(vecDot(weights, values)), wanted: values[last] };
}
