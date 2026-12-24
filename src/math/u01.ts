export type BasisType = 'fourier' | 'legendre' | 'haar' | 'hat';
export type TargetKey = 'square' | 'triangle' | 'sawtooth' | 'pulse' | 'smoothMix';
export type Domain = readonly [number, number];
export type ScalarFn = (x: number) => number;

export const DEFAULT_DOMAIN: Domain = [-Math.PI, Math.PI];

/** 复化 Simpson 数值积分（自动保证分段数 n 为偶数） */
export function simpsonIntegral(f: ScalarFn, a: number, b: number, n = 400): number {
  let segs = Math.max(2, Math.round(n));
  if (segs % 2 === 1) segs += 1;
  const h = (b - a) / segs;
  let sum = f(a) + f(b);
  for (let i = 1; i < segs; i++) {
    const x = a + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * f(x);
  }
  return (h / 3) * sum;
}

/** 复化中点积分：对 dyadic 分段常数函数（如 Haar 小波）避免跳变点采样，精度极高 */
export function midpointIntegral(f: ScalarFn, a: number, b: number, n = 1024): number {
  const segs = Math.max(2, Math.round(n));
  const h = (b - a) / segs;
  let sum = 0;
  for (let i = 0; i < segs; i++) {
    sum += f(a + (i + 0.5) * h);
  }
  return sum * h;
}

/** 带权 L² 内积：⟨f, g⟩_w = ∫_a^b f(x) g(x) w(x) dx */
export function innerProduct(
  f: ScalarFn,
  g: ScalarFn,
  a: number,
  b: number,
  n = 400,
  weight?: ScalarFn,
  useMidpoint = false,
): number {
  const integrand = weight
    ? (x: number) => f(x) * g(x) * weight(x)
    : (x: number) => f(x) * g(x);
  return useMidpoint ? midpointIntegral(integrand, a, b, n) : simpsonIntegral(integrand, a, b, n);
}

/** L² 范数：‖f‖ = √⟨f, f⟩ */
export function l2Norm(
  f: ScalarFn,
  a: number,
  b: number,
  n = 400,
  weight?: ScalarFn,
  useMidpoint = false,
): number {
  return Math.sqrt(Math.max(0, innerProduct(f, f, a, b, n, weight, useMidpoint)));
}

export const TARGET_META: Record<TargetKey, { label: string; desc: string }> = {
  square: { label: '方波', desc: '在 x=0 处存在幅度为 2 的跳变' },
  triangle: { label: '三角波', desc: '连续但有尖角，收敛快于方波' },
  sawtooth: { label: '锯齿波', desc: '奇函数，在端点 ±π 处周期跳变' },
  pulse: { label: '窄脉冲', desc: '局部支撑矩形脉冲，能量分散在宽频带' },
  smoothMix: { label: '光滑多频', desc: '仅含低频正余弦组合，几项即精确' },
};

export const TARGET_FUNCTIONS: Record<TargetKey, ScalarFn> = {
  square: (x: number) => (x >= 0 ? 1 : -1),
  triangle: (x: number) => 1 - (2 * Math.abs(x)) / Math.PI,
  sawtooth: (x: number) => x / Math.PI,
  pulse: (x: number) => (Math.abs(x) < Math.PI / 4 ? 1 : 0),
  smoothMix: (x: number) => 0.65 * Math.sin(x) + 0.35 * Math.cos(2 * x) - 0.2 * Math.sin(3 * x),
};

/** 将手绘采样数组转换为定义在 domain 上的连续线性插值函数 */
export function makeFreehandFunction(samples: readonly number[], domain: Domain = DEFAULT_DOMAIN): ScalarFn {
  const n = samples.length;
  if (n === 0) return () => 0;
  if (n === 1) return () => samples[0];
  const [x0, x1] = domain;
  return (x: number) => {
    const rawT = ((x - x0) / (x1 - x0)) * (n - 1);
    const t = Math.max(0, Math.min(n - 1, rawT));
    const i0 = Math.floor(t);
    const i1 = Math.min(i0 + 1, n - 1);
    const frac = t - i0;
    return samples[i0] * (1 - frac) + samples[i1] * frac;
  };
}

/** 标准正交傅里叶基（[-π, π]）：1/√(2π), cos(kx)/√π, sin(kx)/√π */
export function fourierBasis(i: number): ScalarFn {
  if (i === 0) {
    const c = 1 / Math.sqrt(2 * Math.PI);
    return () => c;
  }
  const normConst = 1 / Math.sqrt(Math.PI);
  if (i % 2 === 1) {
    const k = (i + 1) / 2;
    return (x: number) => Math.cos(k * x) * normConst;
  }
  const k = i / 2;
  return (x: number) => Math.sin(k * x) * normConst;
}

/** 勒让德多项式原始值（三项递推，u ∈ [-1, 1]） */
export function legendrePRaw(n: number, u: number): number {
  if (n === 0) return 1;
  if (n === 1) return u;
  let pPrev = 1;
  let pCurr = u;
  for (let k = 1; k < n; k++) {
    const pNext = ((2 * k + 1) * u * pCurr - k * pPrev) / (k + 1);
    pPrev = pCurr;
    pCurr = pNext;
  }
  return pCurr;
}

/** 标准正交勒让德多项式基（映射至 [-π, π]） */
export function legendreBasis(i: number): ScalarFn {
  const normConst = Math.sqrt((2 * i + 1) / (2 * Math.PI));
  return (x: number) => legendrePRaw(i, x / Math.PI) * normConst;
}

/** 标准正交哈尔小波基（[-π, π]） */
export function haarBasis(i: number): ScalarFn {
  const invSqrtLen = 1 / Math.sqrt(2 * Math.PI);
  if (i === 0) return () => invSqrtLen;

  const j = Math.floor(Math.log2(i));
  const twoPowJ = 1 << j;
  const k = i - twoPowJ;
  const amp = Math.pow(2, j / 2) * invSqrtLen;
  const uStart = k / twoPowJ;
  const uMid = (k + 0.5) / twoPowJ;
  const uEnd = (k + 1) / twoPowJ;
  const isLast = k === twoPowJ - 1;

  return (x: number) => {
    const u = (x + Math.PI) / (2 * Math.PI);
    if (u < uStart || (isLast ? u > uEnd : u >= uEnd)) return 0;
    return u < uMid ? amp : -amp;
  };
}

/**
 * 局部帽函数基（非正交对比基，[-π, π] 上等间距覆盖含端点）。
 * 每个基函数单独做 L² 单位归一化，但相邻函数交叠导致 Gram 矩阵非对角。
 */
export function hatBasis(i: number, N: number): ScalarFn {
  if (N <= 1) {
    const normConst = 1 / Math.sqrt((2 * Math.PI) / 3);
    return (x: number) => {
      const val = Math.max(0, 1 - Math.abs(x) / Math.PI);
      return val * normConst;
    };
  }
  const h = (2 * Math.PI) / (N - 1);
  const center = -Math.PI + i * h;
  const isEndpoint = i === 0 || i === N - 1;
  const normSq = isEndpoint ? h / 3 : (2 * h) / 3;
  const normConst = 1 / Math.sqrt(normSq);
  return (x: number) => {
    const d = Math.abs(x - center) / h;
    if (d >= 1) return 0;
    return (1 - d) * normConst;
  };
}

export function getBasisFunction(type: BasisType, i: number, N = 11): ScalarFn {
  switch (type) {
    case 'fourier':
      return fourierBasis(i);
    case 'legendre':
      return legendreBasis(i);
    case 'haar':
      return haarBasis(i);
    case 'hat':
      return hatBasis(i, N);
  }
}

export function getBasisSymbol(type: BasisType, i: number): string {
  if (type === 'fourier') {
    if (i === 0) return '1/√(2π)';
    const k = Math.ceil(i / 2);
    return i % 2 === 1 ? `cos(${k}x)/√π` : `sin(${k}x)/√π`;
  }
  if (type === 'legendre') return `P̂_${i}(x/π)`;
  if (type === 'haar') {
    if (i === 0) return 'ϕ₀(x)';
    const j = Math.floor(Math.log2(i));
    const k = i - (1 << j);
    return `ψ_{${j},${k}}(x)`;
  }
  return `Λ_${i}(x)`;
}

/** 计算基函数组的 Gram 矩阵 G_{mn} = ⟨φ_m, φ_n⟩ */
export function computeGramMatrix(
  basisFns: readonly ScalarFn[],
  domain: Domain = DEFAULT_DOMAIN,
  samples = 600,
  useMidpoint = false,
): number[][] {
  const N = basisFns.length;
  const G: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const [a, b] = domain;
  for (let i = 0; i < N; i++) {
    for (let j = i; j < N; j++) {
      const val = innerProduct(basisFns[i], basisFns[j], a, b, samples, undefined, useMidpoint);
      G[i][j] = val;
      G[j][i] = val;
    }
  }
  return G;
}

/** 带部分主元的高斯消元法求解线性方程组 A x = b */
export function solveLinearSystem(A: readonly (readonly number[])[], b: readonly number[]): number[] {
  const n = b.length;
  const M: number[][] = A.map((row, idx) => [...row, b[idx]]);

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
    if (maxAbs < 1e-14) {
      throw new Error(`Linear system is singular or near-singular at column ${col}`);
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let c = r + 1; c < n; c++) {
      s -= M[r][c] * x[c];
    }
    x[r] = s / M[r][r];
  }
  return x;
}

export interface ResidualPoint {
  N: number;
  residual: number;
}

export interface ProjectionResult {
  basisType: BasisType;
  N: number;
  isOrthogonal: boolean;
  basisFns: ScalarFn[];
  /** 直接内积系数 b_n = ⟨f, φ_n⟩（对正交基就是最优系数；对非正交基是错误示范） */
  coeffs: number[];
  /** 真正最优最小二乘系数（正交基下与 coeffs 相同；非正交基下为 G⁻¹b） */
  optimalCoeffs: number[];
  /** 基于 coeffs 的重建（对非正交基即“直接套公式”的失真重建） */
  partialSum: ScalarFn;
  /** 基于 optimalCoeffs 的真正最优投影重建 */
  optimalPartialSum: ScalarFn;
  fNormSq: number;
  /** 能量占比（Parseval）：∑ c_n² / ‖f‖²（正交基）；非正交基使用最优投影能量 ‖S_N*‖² / ‖f‖² */
  energyRatio: number;
  residualNorm: number;
  naiveResidualNorm: number;
  residualCurve: ResidualPoint[];
  gramMatrix?: number[][];
}

function makeLinearCombo(basisFns: readonly ScalarFn[], weights: readonly number[]): ScalarFn {
  return (x: number) => {
    let s = 0;
    for (let i = 0; i < weights.length; i++) {
      s += weights[i] * basisFns[i](x);
    }
    return s;
  };
}

/** 统一投影计算入口 */
export function projectOntoBasis(
  f: ScalarFn,
  basisType: BasisType,
  N: number,
  domain: Domain = DEFAULT_DOMAIN,
): ProjectionResult {
  const count = Math.max(1, Math.round(N));
  const [a, b] = domain;
  const useMidpoint = basisType === 'haar' || basisType === 'hat';
  const samples = basisType === 'haar' ? 1024 : basisType === 'hat' ? 800 : 600;

  const basisFns: ScalarFn[] = [];
  const naiveCoeffs: number[] = [];
  for (let i = 0; i < count; i++) {
    const phi = getBasisFunction(basisType, i, count);
    basisFns.push(phi);
    naiveCoeffs.push(innerProduct(f, phi, a, b, samples, undefined, useMidpoint));
  }

  const fNormSq = Math.max(1e-15, innerProduct(f, f, a, b, samples, undefined, useMidpoint));

  if (basisType !== 'hat') {
    const partialSum = makeLinearCombo(basisFns, naiveCoeffs);
    let cumEnergy = 0;
    const residualCurve: ResidualPoint[] = [];
    for (let k = 0; k < count; k++) {
      cumEnergy += naiveCoeffs[k] * naiveCoeffs[k];
      const rem = Math.max(0, fNormSq - cumEnergy);
      residualCurve.push({ N: k + 1, residual: Math.sqrt(rem) });
    }
    const residualNorm = residualCurve[residualCurve.length - 1].residual;
    return {
      basisType,
      N: count,
      isOrthogonal: true,
      basisFns,
      coeffs: naiveCoeffs,
      optimalCoeffs: naiveCoeffs,
      partialSum,
      optimalPartialSum: partialSum,
      fNormSq,
      energyRatio: Math.min(1, cumEnergy / fNormSq),
      residualNorm,
      naiveResidualNorm: residualNorm,
      residualCurve,
    };
  }

  // 非正交帽函数基：同时计算错误示范（直接套内积）和正确解法（Gram 方程 G c* = b）
  const gramMatrix = computeGramMatrix(basisFns, domain, 600, true);
  const optimalCoeffs = solveLinearSystem(gramMatrix, naiveCoeffs);
  const naivePartialSum = makeLinearCombo(basisFns, naiveCoeffs);
  const optimalPartialSum = makeLinearCombo(basisFns, optimalCoeffs);

  const quad = (G: number[][], c: number[]) => {
    let total = 0;
    for (let i = 0; i < c.length; i++) {
      let row = 0;
      for (let j = 0; j < c.length; j++) row += G[i][j] * c[j];
      total += c[i] * row;
    }
    return total;
  };
  const dotVec = (u: number[], v: number[]) => {
    let s = 0;
    for (let i = 0; i < u.length; i++) s += u[i] * v[i];
    return s;
  };

  const optNormSq = Math.max(0, quad(gramMatrix, optimalCoeffs));
  const optResSq = Math.max(0, fNormSq - 2 * dotVec(optimalCoeffs, naiveCoeffs) + optNormSq);
  const naiveResSq = Math.max(
    0,
    fNormSq - 2 * dotVec(naiveCoeffs, naiveCoeffs) + quad(gramMatrix, naiveCoeffs),
  );

  const residualCurve: ResidualPoint[] = [];
  for (let k = 1; k <= count; k++) {
    const subG = gramMatrix.slice(0, k).map((row) => row.slice(0, k));
    const subB = naiveCoeffs.slice(0, k);
    const subC = solveLinearSystem(subG, subB);
    const subResSq = Math.max(0, fNormSq - dotVec(subC, subB));
    residualCurve.push({ N: k, residual: Math.sqrt(subResSq) });
  }

  return {
    basisType,
    N: count,
    isOrthogonal: false,
    basisFns,
    coeffs: naiveCoeffs,
    optimalCoeffs,
    partialSum: naivePartialSum,
    optimalPartialSum,
    fNormSq,
    energyRatio: Math.min(1, optNormSq / fNormSq),
    residualNorm: Math.sqrt(optResSq),
    naiveResidualNorm: Math.sqrt(naiveResSq),
    residualCurve,
    gramMatrix,
  };
}

/** 计算方波在前 N 项傅里叶基下的 Gibbs 过冲（相对跳变高度 2.0 的百分比） */
export function measureGibbsOvershoot(N: number): {
  maxVal: number;
  overshootAmp: number;
  overshootPct: number;
  peakX: number;
} {
  const count = Math.max(1, Math.round(N));
  const maxHarmonic = Math.floor(count / 2); // 仅 sin(kx) 项对奇方波非零，k=1,3,5,...
  const evalSum = (x: number) => {
    let s = 0;
    for (let k = 1; k <= maxHarmonic; k += 2) {
      s += (4 / (Math.PI * k)) * Math.sin(k * x);
    }
    return s;
  };
  let maxVal = -Infinity;
  let peakX = 0;
  // 密集采样靠近跳变点 x=0^+ 的第一峰区间
  const fineSteps = 1200;
  const fineEnd = Math.min(Math.PI / 2, Math.max(0.25, (4 * Math.PI) / Math.max(count, 1)));
  for (let i = 1; i <= fineSteps; i++) {
    const x = (fineEnd * i) / fineSteps;
    const v = evalSum(x);
    if (v > maxVal) {
      maxVal = v;
      peakX = x;
    }
  }
  const overshootAmp = Math.max(0, maxVal - 1);
  return {
    maxVal,
    overshootAmp,
    overshootPct: (overshootAmp / 2) * 100,
    peakX,
  };
}

/** 评估方波在前 N 项傅里叶基下的解析部分和（用于高频快速绘制） */
export function squareFourierPartialSum(x: number, N: number): number {
  const maxHarmonic = Math.floor(Math.max(1, Math.round(N)) / 2);
  let s = 0;
  for (let k = 1; k <= maxHarmonic; k += 2) {
    s += (4 / (Math.PI * k)) * Math.sin(k * x);
  }
  return s;
}

/** 手动 4 滑块钩子实验的奇谐波合成：b1 sin(x) + b3 sin(3x) + b5 sin(5x) + b7 sin(7x) */
export const MANUAL_HARMONICS = [1, 3, 5, 7] as const;
export const OPTIMAL_SQUARE_COEFFS: readonly number[] = MANUAL_HARMONICS.map((k) => 4 / (Math.PI * k));

export function evalManualSquareApprox(coeffs: readonly number[], x: number): number {
  let s = 0;
  for (let i = 0; i < MANUAL_HARMONICS.length; i++) {
    s += (coeffs[i] ?? 0) * Math.sin(MANUAL_HARMONICS[i] * x);
  }
  return s;
}

export function manualSquareL2Error(coeffs: readonly number[]): number {
  const f = (x: number) => {
    const d = TARGET_FUNCTIONS.square(x) - evalManualSquareApprox(coeffs, x);
    return d * d;
  };
  // 用中点积分避免 x=0 跳变误差
  return Math.sqrt(midpointIntegral(f, -Math.PI, Math.PI, 800));
}

/** 通信 I/Q 正交调制：s(t) = I cos(t) + Q sin(t) */
export function evaluateIQModulation(iCoord: number, qCoord: number, t: number): number {
  return iCoord * Math.cos(t) + qCoord * Math.sin(t);
}

/** 通信 I/Q 正交相干解调（本质即向 cos(t), sin(t) 正交基做内积投影） */
export function demodulateIQ(signalFn: ScalarFn): { i: number; q: number } {
  const iVal = simpsonIntegral((t) => signalFn(t) * Math.cos(t), -Math.PI, Math.PI, 400) / Math.PI;
  const qVal = simpsonIntegral((t) => signalFn(t) * Math.sin(t), -Math.PI, Math.PI, 400) / Math.PI;
  return { i: iVal, q: qVal };
}
