/** U17：学出来的基 —— 1D 单隐层 MLP 实时训练、残差频谱演化、随机特征对比与外推失效 */
import { cAbs, dft, makeRng, ridgeRegressionSolve } from './common';

export type TargetWaveKind = 'twoTone' | 'bumpStep' | 'chirp';
export type InputMode = 'raw' | 'fourier';

export function evalTargetWave(x: number, kind: TargetWaveKind): number {
  if (kind === 'twoTone') {
    return 0.72 * Math.sin(Math.PI * x) + 0.38 * Math.sin(4 * Math.PI * x);
  }
  if (kind === 'bumpStep') {
    const step = 0.65 * Math.tanh(4.5 * x);
    const bump = 0.55 * Math.exp(-Math.pow((x + 0.38) / 0.14, 2));
    return step + bump - 0.15;
  }
  // chirp：低频滑向高频
  return 0.85 * Math.sin(Math.PI * (1.2 * x + 1.9 * x * x));
}

export function encodeInput(x: number, mode: InputMode): number[] {
  if (mode === 'raw') return [x];
  return [
    x,
    Math.sin(Math.PI * x),
    Math.cos(Math.PI * x),
    Math.sin(3 * Math.PI * x),
    Math.cos(3 * Math.PI * x),
  ];
}

export interface MlpModel {
  inputMode: InputMode;
  hiddenCount: number;
  inDim: number;
  w: number[][]; // hiddenCount × inDim
  b: number[];
  a: number[];
  c: number;
  // 动量缓存
  vw: number[][];
  vb: number[];
  va: number[];
  vc: number;
  step: number;
}

export function initMlp(
  hiddenCount = 12,
  inputMode: InputMode = 'raw',
  seed = 202617,
): MlpModel {
  const rng = makeRng(seed);
  const inDim = inputMode === 'raw' ? 1 : 5;
  const w: number[][] = [];
  const b: number[] = [];
  const a: number[] = [];
  for (let i = 0; i < hiddenCount; i++) {
    const row: number[] = [];
    for (let j = 0; j < inDim; j++) {
      // 略微分散的初始化，方便直观看到每条 tanh 基函数曲线
      row.push(j === 0 && inputMode === 'raw' ? (rng() - 0.5) * 5.0 : (rng() - 0.5) * 1.8);
    }
    w.push(row);
    b.push((rng() - 0.5) * 2.4);
    a.push((rng() - 0.5) * 0.45);
  }
  return {
    inputMode,
    hiddenCount,
    inDim,
    w,
    b,
    a,
    c: 0,
    vw: Array.from({ length: hiddenCount }, () => new Array<number>(inDim).fill(0)),
    vb: new Array<number>(hiddenCount).fill(0),
    va: new Array<number>(hiddenCount).fill(0),
    vc: 0,
    step: 0,
  };
}

export function cloneMlp(m: MlpModel): MlpModel {
  return {
    ...m,
    w: m.w.map((r) => [...r]),
    b: [...m.b],
    a: [...m.a],
    vw: m.vw.map((r) => [...r]),
    vb: [...m.vb],
    va: [...m.va],
  };
}

export interface MlpForwardResult {
  pred: number;
  hiddenAct: number[]; // tanh(z_i)
  contributions: number[]; // a_i * tanh(z_i)
}

export function forwardMlp(model: MlpModel, x: number): MlpForwardResult {
  const inp = encodeInput(x, model.inputMode);
  const hiddenAct = new Array<number>(model.hiddenCount);
  const contributions = new Array<number>(model.hiddenCount);
  let pred = model.c;
  for (let i = 0; i < model.hiddenCount; i++) {
    let z = model.b[i];
    const wi = model.w[i];
    for (let j = 0; j < model.inDim; j++) z += wi[j] * inp[j];
    const h = Math.tanh(z);
    const contrib = model.a[i] * h;
    hiddenAct[i] = h;
    contributions[i] = contrib;
    pred += contrib;
  }
  return { pred, hiddenAct, contributions };
}

export function evalMlpBatch(model: MlpModel, xs: readonly number[]): number[] {
  return xs.map((x) => forwardMlp(model, x).pred);
}

/** 用岭回归一次性求出固定隐层时的最优输出系数 (a, c) */
export function fitOutputLayerRidge(
  model: MlpModel,
  xs: readonly number[],
  ys: readonly number[],
  lambda = 1e-3,
): MlpModel {
  const next = cloneMlp(model);
  const H = next.hiddenCount;
  const Phi = xs.map((x) => [...forwardMlp(next, x).hiddenAct, 1]);
  const sol = ridgeRegressionSolve(Phi, ys, lambda);
  for (let i = 0; i < H; i++) next.a[i] = sol[i];
  next.c = sol[H];
  next.step += 1;
  return next;
}

export interface TrainOptions {
  steps: number;
  lr: number;
  momentum?: number;
  trainHidden: boolean;
}

/** 动量反向传播（均方误差损失） */
export function trainMlpSteps(
  model: MlpModel,
  xs: readonly number[],
  ys: readonly number[],
  opts: TrainOptions,
): MlpModel {
  const next = cloneMlp(model);
  const N = xs.length;
  const H = next.hiddenCount;
  const D = next.inDim;
  const mom = opts.momentum ?? 0.85;
  const inputs = xs.map((x) => encodeInput(x, next.inputMode));

  for (let s = 0; s < opts.steps; s++) {
    const gradA = new Array<number>(H).fill(0);
    let gradC = 0;
    const gradB = new Array<number>(H).fill(0);
    const gradW: number[][] = Array.from({ length: H }, () => new Array<number>(D).fill(0));

    for (let n = 0; n < N; n++) {
      const inp = inputs[n];
      let pred = next.c;
      const hs = new Array<number>(H);
      for (let i = 0; i < H; i++) {
        let z = next.b[i];
        for (let j = 0; j < D; j++) z += next.w[i][j] * inp[j];
        const h = Math.tanh(z);
        hs[i] = h;
        pred += next.a[i] * h;
      }
      const dLoss = (2 * (pred - ys[n])) / N;
      gradC += dLoss;
      for (let i = 0; i < H; i++) {
        gradA[i] += dLoss * hs[i];
        if (opts.trainHidden) {
          const dz = dLoss * next.a[i] * (1 - hs[i] * hs[i]);
          gradB[i] += dz;
          for (let j = 0; j < D; j++) gradW[i][j] += dz * inp[j];
        }
      }
    }

    next.vc = mom * next.vc - opts.lr * gradC;
    next.c += next.vc;
    for (let i = 0; i < H; i++) {
      next.va[i] = mom * next.va[i] - opts.lr * gradA[i];
      next.a[i] += next.va[i];
      if (opts.trainHidden) {
        next.vb[i] = mom * next.vb[i] - opts.lr * gradB[i];
        next.b[i] += next.vb[i];
        for (let j = 0; j < D; j++) {
          next.vw[i][j] = mom * next.vw[i][j] - opts.lr * gradW[i][j];
          next.w[i][j] += next.vw[i][j];
        }
      }
    }
    next.step += 1;
  }
  return next;
}

export function computeMse(ys: readonly number[], preds: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < ys.length; i++) {
    const d = ys[i] - preds[i];
    s += d * d;
  }
  return s / Math.max(1, ys.length);
}

/** 复用共享 DFT 计算残差正频幅度谱，观察“低频先灭、高频慢热”的频率原则 */
export function computeResidualSpectrum(
  ys: readonly number[],
  preds: readonly number[],
  maxBins = 12,
): number[] {
  const N = ys.length;
  const residual = ys.map((y, i) => y - preds[i]);
  const spec = dft(residual);
  const count = Math.min(maxBins, Math.floor(N / 2));
  const out: number[] = [];
  for (let k = 0; k < count; k++) {
    out.push(cAbs(spec[k]) / N);
  }
  return out;
}
