/** 共享纯 TypeScript 数值工具库（零 DOM 依赖） */

export interface Complex {
  re: number;
  im: number;
}

export const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
export const cConj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
export const cAbs = (a: Complex): number => Math.hypot(a.re, a.im);
export const cAbsSq = (a: Complex): number => a.re * a.re + a.im * a.im;
export const cExp = (phase: number): Complex => ({ re: Math.cos(phase), im: Math.sin(phase) });
export const cScale = (a: Complex, s: number): Complex => ({ re: a.re * s, im: a.im * s });
export const cDiv = (a: Complex, b: Complex): Complex => {
  const denom = Math.max(1e-30, cAbsSq(b));
  return { re: (a.re * b.re + a.im * b.im) / denom, im: (a.im * b.re - a.re * b.im) / denom };
};

/** 确定性伪随机数（mulberry32） */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 离散傅里叶变换（支持实数或复数输入；forward 系数为 1，inverse 系数为 1/N） */
export function dft(input: readonly (number | Complex)[], inverse = false): Complex[] {
  const N = input.length;
  const sign = inverse ? 1 : -1;
  const norm = inverse ? 1 / N : 1;
  const out: Complex[] = new Array(N);
  for (let k = 0; k < N; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      const val = input[n];
      const xr = typeof val === 'number' ? val : val.re;
      const xi = typeof val === 'number' ? 0 : val.im;
      const ang = (sign * 2 * Math.PI * k * n) / N;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      re += xr * c - xi * s;
      im += xr * s + xi * c;
    }
    out[k] = { re: re * norm, im: im * norm };
  }
  return out;
}

export function idft(spec: readonly Complex[]): Complex[] {
  return dft(spec, true);
}

/** 酉 DFT（1/√N 归一），保证能量严格守恒 */
export function unitaryDft(input: readonly (number | Complex)[], inverse = false): Complex[] {
  const N = input.length;
  const s = 1 / Math.sqrt(N);
  const raw = dft(input, inverse);
  return inverse ? raw.map((z) => cScale(z, Math.sqrt(N))) : raw.map((z) => cScale(z, s));
}

/** 实矩阵乘法 */
export function matMul(A: readonly (readonly number[])[], B: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const k = B.length;
  const n = B[0].length;
  const C: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < m; i++) {
    for (let p = 0; p < k; p++) {
      const aip = A[i][p];
      if (aip === 0) continue;
      for (let j = 0; j < n; j++) {
        C[i][j] += aip * B[p][j];
      }
    }
  }
  return C;
}

export function matTranspose(A: readonly (readonly number[])[]): number[][] {
  const m = A.length;
  const n = A[0].length;
  const T: number[][] = Array.from({ length: n }, () => new Array<number>(m).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) T[j][i] = A[i][j];
  }
  return T;
}

export function matVec(A: readonly (readonly number[])[], x: readonly number[]): number[] {
  return A.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));
}

export function vecDot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function vecNorm(a: readonly number[]): number {
  return Math.sqrt(vecDot(a, a));
}

/** 带部分主元的高斯消元求解 Ax = b */
export function solveLinearSystem(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length;
  const M: number[][] = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-13) {
      throw new Error(`Singular matrix at column ${col}`);
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) s -= M[r][c] * x[c];
    x[r] = s / M[r][r];
  }
  return x;
}

/** 岭回归求解 (Φ^T Φ + λI) w = Φ^T y */
export function ridgeRegressionSolve(
  Phi: readonly (readonly number[])[],
  y: readonly number[],
  lambda: number,
): number[] {
  const m = Phi.length;
  const d = Phi[0].length;
  const A: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  const b = new Array<number>(d).fill(0);
  for (let i = 0; i < d; i++) {
    A[i][i] = lambda;
    for (let n = 0; n < m; n++) {
      const phiNI = Phi[n][i];
      b[i] += phiNI * y[n];
      for (let j = i; j < d; j++) {
        A[i][j] += phiNI * Phi[n][j];
      }
    }
  }
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < i; j++) A[i][j] = A[j][i];
  }
  return solveLinearSystem(A, b);
}

export interface EigenResult {
  values: number[];
  /** 列 vectors[row][k] 是第 k 个特征向量 */
  vectors: number[][];
}

/** 对称矩阵 Jacobi 本征分解（结果已按特征值升序排列） */
export function jacobiEigenSymmetric(Ain: readonly (readonly number[])[], maxSweeps = 120): EigenResult {
  const n = Ain.length;
  const A = Ain.map((r) => [...r]);
  const V: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array<number>(n).fill(0);
    row[i] = 1;
    return row;
  });

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
    }
    if (off < 1e-22) break;

    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-15) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * apq);
        const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        const app = A[p][p];
        const aqq = A[q][q];
        A[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
        A[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
        A[p][q] = 0;
        A[q][p] = 0;

        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const arp = A[r][p];
          const arq = A[r][q];
          A[r][p] = c * arp - s * arq;
          A[p][r] = A[r][p];
          A[r][q] = s * arp + c * arq;
          A[q][r] = A[r][q];
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p];
          const vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => A[i][i] - A[j][j]);
  const values = order.map((idx) => A[idx][idx]);
  const vectors: number[][] = Array.from({ length: n }, (_, r) => order.map((idx) => V[r][idx]));
  return { values, vectors };
}

export interface SVDResult {
  U: number[][]; // m × r
  S: number[]; // r（降序）
  V: number[][]; // n × r
}

/** 实矩阵奇异值分解（通过较小侧 Gram 矩阵特征分解实现，适合中小教学矩阵） */
export function svdReal(A: readonly (readonly number[])[]): SVDResult {
  const m = A.length;
  const n = A[0].length;
  const r = Math.min(m, n);

  if (m >= n) {
    const At = matTranspose(A);
    const AtA = matMul(At, A);
    const eig = jacobiEigenSymmetric(AtA);
    // 转为降序
    const idxDesc = Array.from({ length: n }, (_, i) => n - 1 - i);
    const S = idxDesc.map((idx) => Math.sqrt(Math.max(0, eig.values[idx])));
    const V: number[][] = Array.from({ length: n }, (_, row) => idxDesc.map((idx) => eig.vectors[row][idx]));
    const U: number[][] = Array.from({ length: m }, () => new Array<number>(r).fill(0));
    for (let k = 0; k < r; k++) {
      const vk = V.map((row) => row[k]);
      const avk = matVec(A, vk);
      const sigma = S[k];
      if (sigma > 1e-12) {
        for (let i = 0; i < m; i++) U[i][k] = avk[i] / sigma;
      }
    }
    return { U, S, V };
  } else {
    const At = matTranspose(A);
    const AAt = matMul(A, At);
    const eig = jacobiEigenSymmetric(AAt);
    const idxDesc = Array.from({ length: m }, (_, i) => m - 1 - i);
    const S = idxDesc.map((idx) => Math.sqrt(Math.max(0, eig.values[idx])));
    const U: number[][] = Array.from({ length: m }, (_, row) => idxDesc.map((idx) => eig.vectors[row][idx]));
    const V: number[][] = Array.from({ length: n }, () => new Array<number>(r).fill(0));
    for (let k = 0; k < r; k++) {
      const uk = U.map((row) => row[k]);
      const atuk = matVec(At, uk);
      const sigma = S[k];
      if (sigma > 1e-12) {
        for (let j = 0; j < n; j++) V[j][k] = atuk[j] / sigma;
      }
    }
    return { U, S, V };
  }
}

/** 从 SVD 结果按秩 K 重建近似矩阵 */
export function svdReconstruct(svd: SVDResult, K: number): number[][] {
  const m = svd.U.length;
  const n = svd.V.length;
  const rank = Math.max(0, Math.min(K, svd.S.length));
  const out: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let k = 0; k < rank; k++) {
    const s = svd.S[k];
    for (let i = 0; i < m; i++) {
      const su = s * svd.U[i][k];
      for (let j = 0; j < n; j++) out[i][j] += su * svd.V[j][k];
    }
  }
  return out;
}

export function factorial(k: number): number {
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

/** 第一类柱贝塞尔函数 J_n(x)（幂级数，适合 n<=6, x<=22） */
export function besselJ(n: number, x: number, terms = 80): number {
  if (x === 0) return n === 0 ? 1 : 0;
  const half = x / 2;
  let sum = 0;
  for (let k = 0; k < terms; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const term = (sign * Math.pow(half, 2 * k + n)) / (factorial(k) * factorial(n + k));
    sum += term;
    if (Math.abs(term) < 1e-18 && k > n + 6) break;
  }
  return sum;
}

export function besselJp(n: number, x: number): number {
  if (n === 0) return -besselJ(1, x);
  return besselJ(n - 1, x) - (n / x) * besselJ(n, x);
}

/** 球贝塞尔函数 j_l(x)（低阶解析 + 高阶稳定幂级数/递推） */
export function sphericalBesselJ(l: number, x: number): number {
  if (Math.abs(x) < 1e-10) return l === 0 ? 1 : 0;
  if (l === 0) return Math.sin(x) / x;
  if (l === 1) return Math.sin(x) / (x * x) - Math.cos(x) / x;
  // 若 x 较大使用向上递推；x 小于 l 时使用向下 Miller 递推避免灾难性抵消
  if (x > l) {
    let jPrev = Math.sin(x) / x;
    let jCurr = Math.sin(x) / (x * x) - Math.cos(x) / x;
    for (let k = 1; k < l; k++) {
      const jNext = ((2 * k + 1) / x) * jCurr - jPrev;
      jPrev = jCurr;
      jCurr = jNext;
    }
    return jCurr;
  }
  const mStart = Math.max(l + 20, Math.ceil(x) + 25);
  let jNext = 0;
  let jCurr = 1e-30;
  let target = 0;
  for (let k = mStart; k >= 1; k--) {
    const jPrev = ((2 * k + 1) / x) * jCurr - jNext;
    if (k - 1 === l) target = jPrev;
    jNext = jCurr;
    jCurr = jPrev;
  }
  const scale = Math.sin(x) / x / jCurr;
  return target * scale;
}

/** 缔合勒让德多项式 P_l^m(x)（m >= 0, x ∈ [-1, 1]） */
export function assocLegendreP(l: number, mAbs: number, x: number): number {
  const m = Math.abs(mAbs);
  if (m > l) return 0;
  let pmm = 1;
  if (m > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x)));
    let fact = 1;
    for (let i = 1; i <= m; i++) {
      pmm *= -fact * somx2;
      fact += 2;
    }
  }
  if (l === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pmmp1;
  let pll = 0;
  for (let ll = m + 2; ll <= l; ll++) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

/** 实球谐函数 Y_l^m(θ, φ)（在单位球面上严格正交归一） */
export function realSphericalHarmonic(l: number, m: number, theta: number, phi: number): number {
  const mAbs = Math.abs(m);
  if (mAbs > l) return 0;
  const norm = Math.sqrt(
    ((2 * l + 1) / (4 * Math.PI)) * (factorial(l - mAbs) / factorial(l + mAbs)),
  );
  const plm = assocLegendreP(l, mAbs, Math.cos(theta));
  if (m === 0) return norm * plm;
  if (m > 0) return Math.SQRT2 * norm * plm * Math.cos(mAbs * phi);
  return Math.SQRT2 * norm * plm * Math.sin(mAbs * phi);
}

/** 勒让德多项式 P_l(x) */
export function legendreP(l: number, x: number): number {
  return assocLegendreP(l, 0, x);
}
