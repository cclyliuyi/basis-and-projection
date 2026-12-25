import { makeRng, matVec, svdReal, vecNorm } from './common';
import { gaussianSample, generateSceneImage } from './mediaLab';
import { direction, lowRankStudy } from './frameDiscovery';
import { powerLoss, sameNumeric, tidy } from './shiftDiscovery';

export const HALL_LABELS = ['左墙', '¼ 处', '中央', '¾ 处', '右墙'];
// 硬壁平行的一维厅，所画的是声压偏差。两个非恒定纵向模态。
// 每一拍表示一次离散反馈更新。为突出可观测性，假定已完成模态分离。
export function pressureRow(u: number) {
  return [Math.cos(Math.PI * u), Math.cos(2 * Math.PI * u)].map(x => Math.abs(x) < 1e-12 ? 0 : x);
}
export function hallFrame(n: number, ratio = 1) {
  const modes = [4 * .5 ** n, (-1.25 * ratio) ** n];
  const at = (u: number) => matVec([pressureRow(u)], modes)[0];
  return { modes, at, mics: HALL_LABELS.map((_, i) => at(i / 4)) };
}
export const hallMatrix = (a: number, b: number) => [pressureRow(a / 4), pressureRow(b / 4)];

export function micTest(A: number[][]) {
  const { V, S } = svdReal(A);
  const weakest = V.map(row => row[1]);
  // 零奇异值也用 Av 的实际长度验证，避免开方放大舍入误差。
  const floor = vecNorm(matVec(A, weakest));
  return { A, peak: S[0], floor, weakest };
}
export function testAngle(A: number[][], degrees: number) {
  const input = direction(degrees);
  const output = matVec(A, input);
  return { input, output, length: vecNorm(output) };
}

// 夜景用第三幕原实验的场景。固定噪声实现，分别对亮、灭两帧做截断。
// 所有误差用未裁剪的重建值，避免把显示器的裁剪误算为截断的功劳。
export const NIGHT_SIZE = 36, BEACON = { x: 10, y: 5 };
export const RANKS = [1, 3, 6, 12, 24, 36];
export const MIN_CONTRAST = .4;
export function spotContrast(frame: number[][]) {
  const { x, y } = BEACON;
  const neighbors = [frame[y - 1][x], frame[y + 1][x], frame[y][x - 1], frame[y][x + 1]];
  return frame[y][x] - neighbors.reduce((s, a) => s + a, 0) / neighbors.length;
}
function studyFrame(on: boolean, seed: number) {
  const rgb = generateSceneImage(NIGHT_SIZE, NIGHT_SIZE, 'citySunset').data;
  const rng = makeRng(seed);
  const clean = Array.from({ length: NIGHT_SIZE }, (_, y) => Array.from({ length: NIGHT_SIZE }, (_, x) => {
    const k = 3 * (y * NIGHT_SIZE + x);
    return on && x === BEACON.x && y === BEACON.y ? 1 : .299 * rgb[k] + .587 * rgb[k + 1] + .114 * rgb[k + 2];
  }));
  const noisy = clean.map(row => row.map(v => Math.min(1, Math.max(0, v + .13 * gaussianSample(rng)))));
  const layers = lowRankStudy(noisy, RANKS).map(layer => ({
    ...layer, mse: powerLoss(layer.values.flat(), clean.flat()) / NIGHT_SIZE ** 2, contrast: spotContrast(layer.values),
  }));
  return { clean, noisy, layers };
}
export function nightStudy(seed = 202610) {
  const on = studyFrame(true, seed), off = studyFrame(false, seed);
  const best = on.layers.reduce((i, layer, j) => layer.mse < on.layers[i].mse ? j : i, 0);
  const first = on.layers.findIndex((layer, j) => layer.contrast >= MIN_CONTRAST && off.layers[j].contrast < MIN_CONTRAST);
  return { on, off, best, first };
}
let cachedNight: ReturnType<typeof nightStudy> | undefined;
export const nightTrial = () => cachedNight ??= nightStudy();

// 独立题。管内左开右闭，忽略开口修正。只含前两种模式。
// 传感器的位置用管长的比例，状态使用压力模态的有符号系数。
export const PIPE_SPOTS = ['开口处', '⅓ 处', '⅔ 处'];
export const pipeRow = (u: number) => [.5, 1.5].map(q => tidy(Math.sin(q * Math.PI * u), 12));
export const pipeMatrix = (spot: number) => [pipeRow(1), pipeRow(spot / 3)];
export function pipeData(spot: number, n: number) {
  const modes = [4 * .5 ** n, -((-1.5) ** n)];
  const readings = matVec(pipeMatrix(spot), modes);
  return { modes, readings };
}
export function pipeCheck(shapes: string[], spot: number, results: string[], conclusion: number) {
  if (!sameNumeric(shapes, [.5, 1.5])) return 'shapes';
  if (spot !== 1) return 'spot';
  if (!sameNumeric(results.slice(0, 2), [-1, 1.5])) return 'amounts';
  if (!sameNumeric(results.slice(2), [-1.5, 3.25])) return 'prediction';
  if (conclusion !== 2) return 'conclusion';
  return '';
}

export const SECOND_VISIT = '两台装置每拍都把长度为 1 的输入圈变成半长轴 2、半短轴 0.25 的椭圆。甲把 (x, y) 变成 (2x, 0.25y)，乙把它变成 (2y, 0.25x)。从 (1, 0) 开始，各走两步。哪台能让所有初态最终归零？只看一次伸长够吗？';
export const BOXES = [[[2, 0], [0, .25]], [[0, 2], [.25, 0]]];
export function boxPath(index: number, steps = 2) {
  const path = [[1, 0]];
  for (let i = 0; i < steps; i++) path.push(matVec(BOXES[index], path[i]));
  return path;
}
