/** U19：物理遇见学习 —— L¹ 菱形稀疏几何、压缩感知 ISTA、1D PINN 与 FNO 频域乘子 */
import { cAbs, cMul, idft, makeRng, matMul, matTranspose, matVec, ridgeRegressionSolve, solveLinearSystem, unitaryDft, type Complex } from './common';

export interface LineOptPoint {
  x: number;
  y: number;
  norm: number;
  isCorner?: boolean;
}

/** 直线 a*x + b*y = c 上距离原点最近的 L² 点 */
export function minL2OnLine(a: number, b: number, c: number): LineOptPoint {
  const d2 = Math.max(1e-12, a * a + b * b);
  const x = (a * c) / d2;
  const y = (b * c) / d2;
  return { x, y, norm: Math.hypot(x, y) };
}

/** 直线 a*x + b*y = c 上选一个 L¹ 最小点。两乘数等模且 c 非零时，另一个截点及整段并列 */
export function minL1OnLine(a: number, b: number, c: number): LineOptPoint {
  const aa = Math.abs(a);
  const bb = Math.abs(b);
  if (aa >= bb && aa > 1e-12) {
    const x = c / a;
    return { x, y: 0, norm: Math.abs(x), isCorner: true };
  }
  const y = c / (Math.abs(b) > 1e-12 ? b : 1e-12);
  return { x: 0, y, norm: Math.abs(y), isCorner: true };
}

/** 生成 32 点标准离散余弦风格正交基 Ψ[t][k] */
export function buildDctBasisMatrix(N = 32): number[][] {
  const Psi: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let n = 0; n < N; n++) {
    for (let k = 0; k < N; k++) {
      const alpha = k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
      Psi[n][k] = alpha * Math.cos((Math.PI * (n + 0.5) * k) / N);
    }
  }
  return Psi;
}

export interface CsExperimentResult {
  N: number;
  M: number;
  sampleIndices: number[];
  trueSpectrum: number[];
  trueSignal: number[];
  l2Spectrum: number[];
  l2Signal: number[];
  l1Spectrum: number[];
  l1Signal: number[];
  l2Error: number;
  l1Error: number;
}

function softThreshold(v: number, thresh: number): number {
  if (v > thresh) return v - thresh;
  if (v < -thresh) return v + thresh;
  return 0;
}

/** 估计 A^T A 的最大特征值（幂迭代）以确定 ISTA 稳定步长 */
function estimateLipschitz(A: readonly (readonly number[])[]): number {
  const N = A[0].length;
  let v = new Array<number>(N).fill(1 / Math.sqrt(N));
  for (let iter = 0; iter < 18; iter++) {
    const Av = matVec(A, v);
    const AtAv = matVec(matTranspose(A), Av);
    const norm = Math.sqrt(AtAv.reduce((s, val) => s + val * val, 0));
    if (norm < 1e-12) return 1;
    v = AtAv.map((val) => val / norm);
  }
  const Av = matVec(A, v);
  return Math.max(1e-6, Av.reduce((s, val) => s + val * val, 0));
}

/**
 * 欠采样稀疏恢复实验：
 * N=32，仅采样 M=8 个点（25% 采样率），比较最小 L² 伪逆 vs ISTA L¹ 恢复。
 */
export function runCompressedSensingDemo(opts: {
  denseMode?: boolean;
  M?: number;
  lambda?: number;
  iters?: number;
  seed?: number;
} = {}): CsExperimentResult {
  const N = 32;
  const M = Math.min(N, Math.max(6, opts.M ?? 10));
  const seed = opts.seed ?? 202619;
  const rng = makeRng(seed);
  const Psi = buildDctBasisMatrix(N);

  const trueSpectrum = new Array<number>(N).fill(0);
  if (opts.denseMode) {
    for (let k = 0; k < 16; k++) {
      trueSpectrum[k] = (k % 2 === 0 ? 1 : -1) * (0.95 / (1 + k * 0.14));
    }
  } else {
    trueSpectrum[2] = 1.65;
    trueSpectrum[7] = -1.25;
    trueSpectrum[13] = 0.95;
  }
  const trueSignal = matVec(Psi, trueSpectrum);

  // 随机选 M 个不重复采样时刻
  const pool = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const sampleIndices = pool.slice(0, M).sort((a, b) => a - b);

  // 传感矩阵 A = Φ Ψ (M × N)
  const A = sampleIndices.map((idx) => [...Psi[idx]]);
  const y = sampleIndices.map((idx) => trueSignal[idx]);

  // L² 最小能量解：s = A^T (A A^T)^{-1} y
  const At = matTranspose(A);
  const AAt = matMul(A, At);
  for (let i = 0; i < M; i++) AAt[i][i] += 1e-8;
  const dual = solveLinearSystem(AAt, y);
  const l2Spectrum = matVec(At, dual);
  const l2Signal = matVec(Psi, l2Spectrum);

  // L¹ 稀疏恢复：ISTA 软阈值迭代
  const lip = estimateLipschitz(A);
  const step = 0.95 / lip;
  const lambda = opts.lambda ?? 0.035;
  const iters = opts.iters ?? 260;
  let l1Spectrum = new Array<number>(N).fill(0);
  for (let it = 0; it < iters; it++) {
    const pred = matVec(A, l1Spectrum);
    const residual = pred.map((p, i) => p - y[i]);
    const grad = matVec(At, residual);
    l1Spectrum = l1Spectrum.map((s, k) => softThreshold(s - step * grad[k], step * lambda));
  }
  const l1Signal = matVec(Psi, l1Spectrum);

  const relErr = (est: readonly number[]) => {
    const num = Math.sqrt(est.reduce((s, v, i) => s + (v - trueSignal[i]) * (v - trueSignal[i]), 0));
    const den = Math.max(1e-12, Math.sqrt(trueSignal.reduce((s, v) => s + v * v, 0)));
    return num / den;
  };

  return {
    N,
    M,
    sampleIndices,
    trueSpectrum,
    trueSignal,
    l2Spectrum,
    l2Signal,
    l1Spectrum,
    l1Signal,
    l2Error: relErr(l2Signal),
    l1Error: relErr(l1Signal),
  };
}

/** 1D 边值问题 -u''(x) = f(x), u(0)=u(1)=0 的精确解与源项 */
export function bvpExact(x: number, freqK = 1): { u: number; f: number } {
  const w = freqK * Math.PI;
  const f = Math.sin(w * x);
  return { u: f / (w * w), f };
}

/** 满足零边界条件的基函数 φ_m(x) = x(1-x) x^m = x^{m+1} - x^{m+2} */
function bvpBasis(m: number, x: number): number {
  return Math.pow(x, m + 1) - Math.pow(x, m + 2);
}

/** 算子 -φ_m''(x) */
function negSecondDerivBvpBasis(m: number, x: number): number {
  const d1 = m === 0 ? 0 : (m + 1) * m * Math.pow(x, m - 1);
  const d2 = (m + 2) * (m + 1) * Math.pow(x, m);
  return -(d1 - d2);
}

export interface PinnComparisonResult {
  xs: number[];
  exact: number[];
  dataOnly: number[];
  pinn: number[];
  dataPts: { x: number; y: number }[];
  dataOnlyErr: number;
  pinnErr: number;
  dataOnlyResidualRms: number;
  pinnResidualRms: number;
}

/** 对比纯数据稀疏拟合 vs PINN（数据损失 + PDE 配点余量约束） */
export function compareDataOnlyVsPinn(opts: {
  freqK?: number;
  physicsWeight?: number;
  basisCount?: number;
} = {}): PinnComparisonResult {
  const freqK = opts.freqK ?? 1;
  const mu = opts.physicsWeight ?? 0.5;
  const basisCount = opts.basisCount ?? 8;

  // 故意只在靠近两端处给 4 个稀疏观测点，中间大段留白
  const obsXs = [0.06, 0.14, 0.86, 0.94];
  const dataPts = obsXs.map((x) => ({ x, y: bvpExact(x, freqK).u }));

  // 纯数据拟合（复用共享岭回归）
  const PhiData = dataPts.map((pt) =>
    Array.from({ length: basisCount }, (_, m) => bvpBasis(m, pt.x)),
  );
  const yData = dataPts.map((pt) => pt.y);
  const cData = ridgeRegressionSolve(PhiData, yData, 1e-6);

  // 为隔离配点本身的作用，两边用同一多项式基和同一岭参数。
  const collocN = 18;
  const collocXs = Array.from({ length: collocN }, (_, i) => (i + 1) / (collocN + 1));
  const PhiComb = [
    ...PhiData,
    ...collocXs.map((xc) =>
      Array.from({ length: basisCount }, (_, m) => Math.sqrt(mu) * negSecondDerivBvpBasis(m, xc)),
    ),
  ];
  const yComb = [
    ...yData,
    ...collocXs.map((xc) => Math.sqrt(mu) * bvpExact(xc, freqK).f),
  ];
  const cPinn = ridgeRegressionSolve(PhiComb, yComb, 1e-6);

  const evalCurve = (coeffs: number[], x: number) =>
    coeffs.reduce((s, c, m) => s + c * bvpBasis(m, x), 0);
  const evalNegUpp = (coeffs: number[], x: number) =>
    coeffs.reduce((s, c, m) => s + c * negSecondDerivBvpBasis(m, x), 0);

  const xs = Array.from({ length: 81 }, (_, i) => i / 80);
  const exact = xs.map((x) => bvpExact(x, freqK).u);
  const dataOnly = xs.map((x) => evalCurve(cData, x));
  const pinn = xs.map((x) => evalCurve(cPinn, x));

  const l2Err = (arr: number[]) =>
    Math.sqrt(arr.reduce((s, v, i) => s + (v - exact[i]) * (v - exact[i]), 0) / xs.length);
  const resRms = (coeffs: number[]) =>
    Math.sqrt(
      collocXs.reduce((s, xc) => {
        const r = evalNegUpp(coeffs, xc) - bvpExact(xc, freqK).f;
        return s + r * r;
      }, 0) / collocXs.length,
    );

  return {
    xs,
    exact,
    dataOnly,
    pinn,
    dataPts,
    dataOnlyErr: l2Err(dataOnly),
    pinnErr: l2Err(pinn),
    dataOnlyResidualRms: resRms(cData),
    pinnResidualRms: resRms(cPinn),
  };
}

/** 三个输入频率分别为 2、5、14 或 30。30 周在 32 点网格上折回负的 2 周。 */
export function makeFnoSig(N: number, high = 14) {
  return Array.from({ length: N }, (_, n) => {
    const t = (2 * Math.PI * n) / N;
    return 0.9 * Math.sin(2 * t) + 0.45 * Math.cos(5 * t) + 0.35 * Math.sin(high * t);
  });
}

/** 1D FNO 的频域分支演示。复乘子取指定值，展示一次前向计算。 */
export function runFnoLayerDemo(
  signal: readonly number[],
  keepModes: number,
  smoothStrength = 0.25,
): { output: number[]; inputMag: number[]; filteredMag: number[]; keptIndices: number[] } {
  const N = signal.length;
  const spec = unitaryDft(signal);
  const outSpec: Complex[] = spec.map(() => ({ re: 0, im: 0 }));
  const keptIndices: number[] = [];

  for (let k = 0; k < N; k++) {
    const freqIdx = k <= N / 2 ? k : N - k;
    if (freqIdx <= keepModes) {
      keptIndices.push(k);
      // 模拟学到的复乘子：高频衰减 + 微小相移（类似扩散/对流算子）
      const gain = Math.exp(-smoothStrength * freqIdx * 0.3);
      const phase = -0.18 * (k <= N / 2 ? freqIdx : -freqIdx);
      const mult: Complex = { re: gain * Math.cos(phase), im: gain * Math.sin(phase) };
      outSpec[k] = cMul(spec[k], mult);
    }
  }

  const rawOut = idft(outSpec);
  // 还原 unitaryDft 的 sqrt(N) 比例因子
  const output = rawOut.map((z) => z.re * Math.sqrt(N));
  const half = Math.floor(N / 2) + 1;
  return {
    output,
    inputMag: spec.slice(0, half).map(cAbs),
    filteredMag: outSpec.slice(0, half).map(cAbs),
    keptIndices,
  };
}
