import { matMul, matTranspose, matVec, vecDot, vecNorm, svdReal, svdReconstruct } from './common';
import { shearStep } from './modeDiscovery';
import { powerLoss, rad, tidy } from './shiftDiscovery';

export const direction = (degrees: number) => [Math.cos(rad(degrees)), Math.sin(rad(degrees))];
export const normSquared = (x: number[]) => vecDot(x, x);
export const unit = (x: number[]) => {
  const length = vecNorm(x);
  return x.map(v => length ? v / length : 0);
};

// 一步演化和反复演化用同一个矩阵。直接试转两根轴，不先把 SVD 的答案给读者。
export const STEP_MATRIX = shearStep(2);
export function axisTrial(A: number[][], degrees: number) {
  const axes = [direction(degrees), direction(degrees + 90)];
  const outputs = axes.map(v => matVec(A, v));
  const lengths = outputs.map(vecNorm);
  const crossTerm = vecDot(outputs[0], outputs[1]);
  return { axes, outputs, lengths, crossTerm };
}
const stepSvd = svdReal(STEP_MATRIX);
export const LONG_ANGLE = Math.atan2(stepSvd.V[1][0], stepSvd.V[0][0]) * 180 / Math.PI;
export function stepAxes(degrees: number) {
  const aligned = Math.abs(degrees - LONG_ANGLE) <= .51;
  const reversed = Math.abs(degrees - (LONG_ANGLE + 90)) <= .51;
  const angle = aligned ? LONG_ANGLE : reversed ? LONG_ANGLE + 90 : degrees;
  return { angle, aligned, reversed, ...axisTrial(STEP_MATRIX, angle) };
}

// 两个旋钮，三个显示窗。第一窗看两数之和的两倍，另两窗各看一个旋钮。
export const PANEL = [[2, 2], [1, 0], [0, 1]];
export const PANEL_INPUTS = [[1, 1], [1, -1]];
export const PANEL_OUTPUTS = PANEL_INPUTS.map(v => matVec(PANEL, v));
export const PANEL_GAINS = PANEL_OUTPUTS.map((v, i) => tidy(vecNorm(v) / vecNorm(PANEL_INPUTS[i])));

// 调节左通道灵敏度，破坏交换对称。把两个输出的点积带回输入端。
export function gramTrial(left: number, x: number) {
  const H = [[left, 2], ...PANEL.slice(1)];
  const columns = matTranspose(H), G = matMul(columns, H);
  const v = [x, 2], w = [2, -x], gv = matVec(G, v);
  const hv = matVec(H, v), hw = matVec(H, w);
  return {
    H, columns, G, v, w, gv, hv, hw, dot: vecDot(hv, hw),
    squaredGain: normSquared(hv) / normSquared(v),
  };
}

// 用同向和反向的未归一化模板做外积，分母不能省去。
export const PANEL_LAYERS = PANEL_OUTPUTS.map((u, k) =>
  u.map(y => PANEL_INPUTS[k].map(x => x * y / normSquared(PANEL_INPUTS[k]))));
export function layerTrial(weights: number[], input: number[]) {
  const model = PANEL.map((row, i) => row.map((_, j) =>
    weights.reduce((s, w, k) => s + w * PANEL_LAYERS[k][i][j], 0)));
  const y = matVec(model, input);
  const target = matVec(PANEL, input);
  return { model, y, target, matrixLoss: powerLoss(PANEL.flat(), model.flat()), sampleLoss: powerLoss(target, y) };
}

export const CLOUD = [[8, 3], [3, 8], [6, 4], [4, 6], [4, 4]];
export function cloudTrial(centered: boolean, degrees: number) {
  const v = direction(degrees);
  const mean = [0, 1].map(i => centered ? CLOUD.reduce((s, p) => s + p[i], 0) / CLOUD.length : 0);
  const x = CLOUD.map(p => p.map((z, i) => z - mean[i]));
  const scores = x.map(row => vecDot(row, v));
  const rebuilt = scores.map(a => v.map((u, i) => mean[i] + a * u));
  const total = normSquared(x.flat()), saved = normSquared(scores);
  return { mean, scores, rebuilt, saved, total, loss: powerLoss(CLOUD.flat(), rebuilt.flat()) };
}

// 小矩阵实际分解后的各层。教学页展示原始值，只有预览像素才截断至 [0,1]。
export function lowRankStudy(image: number[][], ranks: number[]) {
  const svd = svdReal(image);
  return ranks.map(rank => {
    const values = svdReconstruct(svd, rank);
    return { rank, values, tail: normSquared(svd.S.slice(rank)) };
  });
}
