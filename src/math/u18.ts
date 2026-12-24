/** U18：对称性决定架构 —— 1D 平移等变、图拉普拉斯谱基与 RoPE 相对位置旋转 */
import { jacobiEigenSymmetric, makeRng, matVec } from './common';

export function shiftSignal1D(x: readonly number[], shift: number): number[] {
  const N = x.length;
  const out = new Array<number>(N);
  for (let n = 0; n < N; n++) {
    const src = (((n - shift) % N) + N) % N;
    out[n] = x[src];
  }
  return out;
}

/** 1D 循环卷积（平移等变线性层） */
export function conv1dCircular(x: readonly number[], kernel: readonly number[]): number[] {
  const N = x.length;
  const K = kernel.length;
  const half = Math.floor(K / 2);
  const out = new Array<number>(N).fill(0);
  for (let n = 0; n < N; n++) {
    let s = 0;
    for (let k = 0; k < K; k++) {
      const idx = (((n - (k - half)) % N) + N) % N;
      s += kernel[k] * x[idx];
    }
    out[n] = s;
  }
  return out;
}

export function makeRandomFcMatrix(N: number, seed = 202618): number[][] {
  const rng = makeRng(seed);
  return Array.from({ length: N }, () =>
    Array.from({ length: N }, () => (rng() - 0.5) * (1.6 / Math.sqrt(N))),
  );
}

/** 比较卷积层与随机全连接层的平移等变误差 ‖f(T_s x) - T_s f(x)‖₂ */
export function measureTranslationEquivariance(
  x: readonly number[],
  kernel: readonly number[],
  W: readonly (readonly number[])[],
  shift: number,
) {
  const xShifted = shiftSignal1D(x, shift);
  const convOfShift = conv1dCircular(xShifted, kernel);
  const shiftOfConv = shiftSignal1D(conv1dCircular(x, kernel), shift);
  const fcOfShift = matVec(W, xShifted);
  const shiftOfFc = shiftSignal1D(matVec(W, x), shift);

  const l2Diff = (a: readonly number[], b: readonly number[]) =>
    Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) * (v - b[i]), 0));

  return {
    convOfShift,
    shiftOfConv,
    fcOfShift,
    shiftOfFc,
    convError: l2Diff(convOfShift, shiftOfConv),
    fcError: l2Diff(fcOfShift, shiftOfFc),
  };
}

export type GraphTopology = 'ring' | 'path' | 'star';

export interface GraphSpec {
  kind: GraphTopology;
  N: number;
  edges: [number, number][];
  positions: [number, number][]; // 归一化到 [-1, 1]² 供可视化
  laplacian: number[][];
}

export function buildGraphSpec(kind: GraphTopology, N = 8): GraphSpec {
  const edges: [number, number][] = [];
  const positions: [number, number][] = [];

  if (kind === 'ring') {
    for (let i = 0; i < N; i++) {
      edges.push([i, (i + 1) % N]);
      const a = (2 * Math.PI * i) / N - Math.PI / 2;
      positions.push([0.82 * Math.cos(a), 0.82 * Math.sin(a)]);
    }
  } else if (kind === 'path') {
    for (let i = 0; i < N; i++) {
      if (i < N - 1) edges.push([i, i + 1]);
      positions.push([-0.85 + (1.7 * i) / Math.max(1, N - 1), Math.sin(i * 0.7) * 0.14]);
    }
  } else {
    // star：0 号为中心枢纽
    positions.push([0, 0]);
    for (let i = 1; i < N; i++) {
      edges.push([0, i]);
      const a = (2 * Math.PI * (i - 1)) / (N - 1) - Math.PI / 2;
      positions.push([0.82 * Math.cos(a), 0.82 * Math.sin(a)]);
    }
  }

  const L: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (const [u, v] of edges) {
    L[u][u] += 1;
    L[v][v] += 1;
    L[u][v] -= 1;
    L[v][u] -= 1;
  }

  return { kind, N, edges, positions, laplacian: L };
}

export interface GraphSpectrum {
  spec: GraphSpec;
  values: number[];
  /** vectors[node][mode] */
  vectors: number[][];
}

export function decomposeGraphLaplacian(kind: GraphTopology, N = 8): GraphSpectrum {
  const spec = buildGraphSpec(kind, N);
  const eig = jacobiEigenSymmetric(spec.laplacian);
  return { spec, values: eig.values, vectors: eig.vectors };
}

/** 图谱低通滤波：x_out = U diag(exp(-λ / τ)) U^T x */
export function spectralGraphFilter(
  spectrum: GraphSpectrum,
  signal: readonly number[],
  tau: number,
): { filtered: number[]; coeffs: number[]; filteredCoeffs: number[] } {
  const N = spectrum.spec.N;
  const coeffs = new Array<number>(N).fill(0);
  for (let k = 0; k < N; k++) {
    let s = 0;
    for (let n = 0; n < N; n++) s += spectrum.vectors[n][k] * signal[n];
    coeffs[k] = s;
  }
  const safeTau = Math.max(0.05, tau);
  const filteredCoeffs = coeffs.map((c, k) => c * Math.exp(-Math.max(0, spectrum.values[k]) / safeTau));
  const filtered = new Array<number>(N).fill(0);
  for (let n = 0; n < N; n++) {
    let s = 0;
    for (let k = 0; k < N; k++) s += spectrum.vectors[n][k] * filteredCoeffs[k];
    filtered[n] = s;
  }
  return { filtered, coeffs, filteredCoeffs };
}

/** 2D 旋转位置编码 RoPE：R(θ) v */
export function ropeRotate2D(v: readonly [number, number], angle: number): [number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
}

export function ropeDotProduct(
  q: readonly [number, number],
  k: readonly [number, number],
  m: number,
  n: number,
  omega = 0.45,
): { qRot: [number, number]; kRot: [number, number]; dot: number; relAngle: number; expected: number } {
  const qRot = ropeRotate2D(q, m * omega);
  const kRot = ropeRotate2D(k, n * omega);
  const dot = qRot[0] * kRot[0] + qRot[1] * kRot[1];
  const kRel = ropeRotate2D(k, (n - m) * omega);
  const expected = q[0] * kRel[0] + q[1] * kRel[1];
  return { qRot, kRot, dot, relAngle: (n - m) * omega, expected };
}

/** 全局平均池化：演示位置对称性过强时丢失顺序信息 */
export function globalAveragePool(x: readonly number[]): number {
  return x.reduce((s, v) => s + v, 0) / Math.max(1, x.length);
}
