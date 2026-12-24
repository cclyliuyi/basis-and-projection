/** U16：升维与核 —— 2D→3D 抛物面抬升、RBF 核岭回归、Bochner RFF 近似与维数灾难 */
import { makeRng, solveLinearSystem } from './common';

export interface RingPoint {
  x: number;
  y: number;
  label: 1 | -1;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
  label: 1 | -1;
}

/** 生成 2D 同心圆不可线性分割数据（内圈 +1，外圈 -1） */
export function generateConcentricData(nPerRing = 20, seed = 202616): RingPoint[] {
  const rng = makeRng(seed);
  const pts: RingPoint[] = [];
  for (let i = 0; i < nPerRing; i++) {
    const aIn = (2 * Math.PI * i) / nPerRing + (rng() - 0.5) * 0.25;
    const rIn = 0.42 + (rng() - 0.5) * 0.14;
    pts.push({ x: rIn * Math.cos(aIn), y: rIn * Math.sin(aIn), label: 1 });

    const aOut = (2 * Math.PI * i) / nPerRing + (rng() - 0.5) * 0.25;
    const rOut = 1.12 + (rng() - 0.5) * 0.18;
    pts.push({ x: rOut * Math.cos(aOut), y: rOut * Math.sin(aOut), label: -1 });
  }
  return pts;
}

/** 抛物面特征映射 φ(x, y) = (x, y, x² + y²) */
export function paraboloidLift(pt: { x: number; y: number; label: 1 | -1 }): Point3D {
  return { x: pt.x, y: pt.y, z: pt.x * pt.x + pt.y * pt.y, label: pt.label };
}

/** 高斯 RBF 核函数 k(a, b) = exp(-γ ‖a - b‖²) */
export function rbfKernel(a: readonly number[], b: readonly number[], gamma: number): number {
  let d2 = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    d2 += diff * diff;
  }
  return Math.exp(-gamma * d2);
}

export interface KernelRidgeModel {
  alpha: number[];
  gamma: number;
  points: RingPoint[];
  predict: (x: number, y: number) => number;
}

/** 对偶核岭回归：(K + λI) α = y */
export function fitKernelRidge(points: RingPoint[], gamma: number, lambda = 0.08): KernelRidgeModel {
  const n = points.length;
  const K: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const y = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    y[i] = points[i].label;
    for (let j = i; j < n; j++) {
      const val = rbfKernel(
        [points[i].x, points[i].y],
        [points[j].x, points[j].y],
        gamma,
      );
      K[i][j] = val;
      K[j][i] = val;
    }
    K[i][i] += lambda;
  }
  const alpha = solveLinearSystem(K, y);
  const predict = (px: number, py: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      s += alpha[i] * rbfKernel([px, py], [points[i].x, points[i].y], gamma);
    }
    return s;
  };
  return { alpha, gamma, points, predict };
}

/** 在 [-range, range]² 网格上评估决策值 */
export function evaluateBoundaryGrid(
  model: KernelRidgeModel,
  gridN = 40,
  range = 1.65,
): number[][] {
  const grid: number[][] = [];
  for (let iy = 0; iy < gridN; iy++) {
    const y = range - (2 * range * iy) / (gridN - 1);
    const row: number[] = [];
    for (let ix = 0; ix < gridN; ix++) {
      const x = -range + (2 * range * ix) / (gridN - 1);
      row.push(model.predict(x, y));
    }
    grid.push(row);
  }
  return grid;
}

/** Box–Muller 高斯采样 */
function sampleGaussian(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export interface RffParams {
  D: number;
  gamma: number;
  omegas: [number, number][];
  phases: number[];
}

/**
 * Bochner 随机傅里叶特征（RFF）：
 * 对 RBF 核 exp(-γ‖x-y‖²)，其傅里叶逆变换为 ω ~ N(0, 2γ I₂)。
 */
export function sampleRffParams(D: number, gamma: number, seed = 202699): RffParams {
  const rng = makeRng(seed);
  const std = Math.sqrt(2 * gamma);
  const omegas: [number, number][] = [];
  const phases: number[] = [];
  for (let k = 0; k < D; k++) {
    omegas.push([sampleGaussian(rng) * std, sampleGaussian(rng) * std]);
    phases.push(rng() * 2 * Math.PI);
  }
  return { D, gamma, omegas, phases };
}

export function rffFeatureMap(pt: readonly [number, number], params: RffParams): number[] {
  const scale = Math.sqrt(2 / params.D);
  const out = new Array<number>(params.D);
  for (let k = 0; k < params.D; k++) {
    const [wx, wy] = params.omegas[k];
    out[k] = scale * Math.cos(wx * pt[0] + wy * pt[1] + params.phases[k]);
  }
  return out;
}

export function rffKernelApprox(
  a: readonly [number, number],
  b: readonly [number, number],
  params: RffParams,
): number {
  const fa = rffFeatureMap(a, params);
  const fb = rffFeatureMap(b, params);
  let s = 0;
  for (let k = 0; k < fa.length; k++) s += fa[k] * fb[k];
  return s;
}

export interface RffErrorPoint {
  D: number;
  rmse: number;
  maxErr: number;
}

/** 评估不同随机特征维数 D 下 RFF 内积对真实 RBF 核的逼近误差 */
export function computeRffConvergence(
  gamma: number,
  dList: readonly number[] = [4, 8, 16, 32, 64, 128, 256],
  seed = 202699,
): RffErrorPoint[] {
  const rng = makeRng(111222);
  const pairs: { a: [number, number]; b: [number, number]; exact: number }[] = [];
  for (let i = 0; i < 40; i++) {
    const a: [number, number] = [(rng() - 0.5) * 2.4, (rng() - 0.5) * 2.4];
    const b: [number, number] = [(rng() - 0.5) * 2.4, (rng() - 0.5) * 2.4];
    pairs.push({ a, b, exact: rbfKernel(a, b, gamma) });
  }
  const maxD = Math.max(...dList);
  const full = sampleRffParams(maxD, gamma, seed);
  return dList.map((D) => {
    const sub: RffParams = {
      D,
      gamma,
      omegas: full.omegas.slice(0, D),
      phases: full.phases.slice(0, D),
    };
    let sq = 0;
    let mx = 0;
    for (const pair of pairs) {
      const err = Math.abs(rffKernelApprox(pair.a, pair.b, sub) - pair.exact);
      sq += err * err;
      if (err > mx) mx = err;
    }
    return { D, rmse: Math.sqrt(sq / pairs.length), maxErr: mx };
  });
}

/** 维数灾难计数：每轴 m 个网格点时共 m^d 个；二项式多项式基数 C(d+p, p) */
export function curseOfDimStats(d: number, pointsPerAxis = 10, polyDeg = 3) {
  const gridPoints = Math.pow(pointsPerAxis, d);
  let polyFeatures = 1;
  for (let i = 1; i <= polyDeg; i++) {
    polyFeatures = (polyFeatures * (d + i)) / i;
  }
  return { d, gridPoints, polyFeatures: Math.round(polyFeatures) };
}
