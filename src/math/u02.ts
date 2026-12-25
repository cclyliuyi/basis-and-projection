export type TemplateKey = 'barker' | 'chirp' | 'rect' | 'random';

export const BARKER13: readonly number[] = [1, 1, 1, 1, 1, -1, -1, 1, 1, -1, 1, -1, 1];

/** 可设种子的确定性伪随机数发生器（mulberry32） */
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

/** 高斯白噪声（Box–Muller），均值为 0、标准差为 sigma */
export function gaussianNoise(len: number, sigma: number, seed = 42): number[] {
  const rng = makeRng(seed);
  const out = new Array<number>(len);
  for (let i = 0; i < len; i += 2) {
    const u1 = Math.max(1e-12, rng());
    const u2 = rng();
    const r = Math.sqrt(-2 * Math.log(u1)) * sigma;
    out[i] = r * Math.cos(2 * Math.PI * u2);
    if (i + 1 < len) out[i + 1] = r * Math.sin(2 * Math.PI * u2);
  }
  return out;
}

/** 一阶 AR(1) 相关有色噪声（边际标准差仍保持为 sigma） */
export function coloredNoise(len: number, sigma: number, rho: number, seed = 42): number[] {
  const clamped = Math.max(-0.98, Math.min(0.98, rho));
  const white = gaussianNoise(len, sigma, seed);
  const scale = Math.sqrt(1 - clamped * clamped);
  const out = new Array<number>(len);
  out[0] = white[0];
  for (let i = 1; i < len; i++) {
    out[i] = clamped * out[i - 1] + scale * white[i];
  }
  return out;
}

export function chirpTemplate(len = 13): number[] {
  const out = new Array<number>(len);
  let energy = 0;
  for (let i = 0; i < len; i++) {
    const u = i / len;
    const val = Math.cos(2 * Math.PI * (0.04 * i + 0.44 * u * i * 0.5));
    out[i] = val;
    energy += val * val;
  }
  const scale = Math.sqrt(len / Math.max(1e-12, energy));
  return out.map((v) => v * scale);
}

export function rectTemplate(len = 13): number[] {
  return new Array<number>(len).fill(1);
}

export function randomTemplate(len = 13, seed = 999): number[] {
  const rng = makeRng(seed);
  return Array.from({ length: len }, () => (rng() >= 0.5 ? 1 : -1));
}

export function getTemplate(key: TemplateKey): number[] {
  switch (key) {
    case 'barker':
      return [...BARKER13];
    case 'chirp':
      return chirpTemplate(13);
    case 'rect':
      return rectTemplate(13);
    case 'random':
      return randomTemplate(13, 999);
  }
}

export const TEMPLATE_LABEL: Record<TemplateKey, string> = {
  barker: '巴克码-13',
  chirp: '线性调频 Chirp',
  rect: '矩形脉冲',
  random: '随机 ±1 码',
};

/** 对模板施加整数时延失配（越界补零） */
export function shiftTemplate(template: readonly number[], delayMismatch: number): number[] {
  const n = template.length;
  const shift = Math.round(delayMismatch);
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const src = i - shift;
    if (src >= 0 && src < n) out[i] = template[src];
  }
  return out;
}

/** 对模板施加频偏（调相失配，单位：周期/样本） */
export function freqMismatchTemplate(template: readonly number[], freqOffset: number): number[] {
  return template.map((v, i) => v * Math.cos(2 * Math.PI * freqOffset * i));
}

/** 逐点滑动内积（匹配滤波输出）：corr[i] = ∑ signal[i+k] * template[k] */
export function slidingCorrelation(signal: readonly number[], template: readonly number[]): number[] {
  const len = Math.max(0, signal.length - template.length + 1);
  const out = new Array<number>(len);
  for (let i = 0; i < len; i++) {
    let s = 0;
    for (let k = 0; k < template.length; k++) {
      s += signal[i + k] * template[k];
    }
    out[i] = s;
  }
  return out;
}

/** 构造含噪声的接收信号 */
export function synthesizeReceivedSignal(
  template: readonly number[],
  totalLen: number,
  embedAt: number,
  snrDb: number,
  seed = 42,
  rho = 0,
): { signal: number[]; noise: number[]; sigma: number } {
  const sigma = Math.pow(10, -snrDb / 20);
  const noise = rho === 0 ? gaussianNoise(totalLen, sigma, seed) : coloredNoise(totalLen, sigma, rho, seed);
  const signal = noise.slice();
  for (let i = 0; i < template.length; i++) {
    if (embedAt + i >= 0 && embedAt + i < totalLen) {
      signal[embedAt + i] += template[i];
    }
  }
  return { signal, noise, sigma };
}

/** AR(1) 一阶预白化算子：w[i] = seq[i] - rho * seq[i-1] */
export function preWhitenAR1(seq: readonly number[], rho: number): number[] {
  if (seq.length === 0) return [];
  const clamped = Math.max(-0.98, Math.min(0.98, rho));
  const out = new Array<number>(seq.length);
  out[0] = seq[0] * Math.sqrt(Math.max(0.01, 1 - clamped * clamped));
  for (let i = 1; i < seq.length; i++) {
    out[i] = seq[i] - clamped * seq[i - 1];
  }
  return out;
}

/**
 * 以每个候选窗为一个平稳 AR(1) 样本。窗口与模板同用 W，读数为 xᵀ Wᵀ W s。
 * 把 Wᵀ 作用到模板上，既只需一次滑动相关，也不会让窗外的前一个样本混入第一项。
 */
export function whitenedCorrelation(signal: readonly number[], template: readonly number[], rho: number) {
  const r = Math.max(-0.98, Math.min(0.98, rho));
  const white = preWhitenAR1(template, r);
  const weights = white.map((v, i) => (i ? v : Math.sqrt(1 - r * r) * v) - r * (white[i + 1] ?? 0));
  return slidingCorrelation(signal, weights);
}

export interface CorrelationStats {
  peakIdx: number;
  peakVal: number;
  hit: boolean;
  sidelobeMax: number;
  psrDb: number;
  zScore: number;
}

/** 统计滑动相关峰的显著度与主旁瓣比 */
export function analyzeCorrelation(corr: readonly number[], trueIdx: number): CorrelationStats {
  let peakIdx = 0;
  let peakVal = -Infinity;
  for (let i = 0; i < corr.length; i++) {
    if (corr[i] > peakVal) {
      peakVal = corr[i];
      peakIdx = i;
    }
  }

  let sidelobeMax = 0;
  const bgVals: number[] = [];
  for (let i = 0; i < corr.length; i++) {
    if (Math.abs(i - trueIdx) > 2) {
      sidelobeMax = Math.max(sidelobeMax, Math.abs(corr[i]));
      bgVals.push(corr[i]);
    }
  }

  const meanBg = bgVals.length > 0 ? bgVals.reduce((s, v) => s + v, 0) / bgVals.length : 0;
  const varBg =
    bgVals.length > 0
      ? bgVals.reduce((s, v) => s + (v - meanBg) * (v - meanBg), 0) / bgVals.length
      : 1;
  const stdBg = Math.sqrt(Math.max(1e-12, varBg));
  const trueVal = corr[trueIdx] ?? 0;

  return {
    peakIdx,
    peakVal,
    hit: Math.abs(peakIdx - trueIdx) <= 1,
    sidelobeMax,
    psrDb: 20 * Math.log10(Math.max(1e-6, Math.abs(peakVal)) / Math.max(1e-6, sidelobeMax)),
    zScore: (trueVal - meanBg) / stdBg,
  };
}

/** 白噪声下线性滤波输出信噪比：|⟨s, h⟩|² / (σ² ‖h‖²) */
export function linearFilterSnr(s: readonly number[], h: readonly number[], sigma = 1): number {
  let sh = 0;
  let hh = 0;
  const n = Math.min(s.length, h.length);
  for (let i = 0; i < n; i++) {
    sh += s[i] * h[i];
    hh += h[i] * h[i];
  }
  return (sh * sh) / Math.max(1e-15, sigma * sigma * hh);
}

// ================= 三维正交投影几何 =================
export type Vec3 = readonly [number, number, number];

export function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function norm3(a: Vec3): number {
  return Math.sqrt(dot3(a, a));
}

export function normalize3(a: Vec3): Vec3 {
  const n = norm3(a);
  if (n < 1e-12) return [0, 0, 1];
  return [a[0] / n, a[1] / n, a[2] / n];
}

export interface PlaneProjectionResult {
  normalUnit: Vec3;
  px: Vec3;
  err: Vec3;
  p2x: Vec3;
  dotPxNormal: number;
  dotErrPx: number;
  normSqX: number;
  normSqPx: number;
  normSqErr: number;
}

/** 把三维观测向量 x 正交投影到过原点且法向量为 normal 的平面上 */
export function projectOntoPlane3D(x: Vec3, normal: Vec3): PlaneProjectionResult {
  const n = normalize3(normal);
  const d = dot3(x, n);
  const err: Vec3 = [d * n[0], d * n[1], d * n[2]];
  const px: Vec3 = [x[0] - err[0], x[1] - err[1], x[2] - err[2]];
  const d2 = dot3(px, n);
  const p2x: Vec3 = [px[0] - d2 * n[0], px[1] - d2 * n[1], px[2] - d2 * n[2]];

  return {
    normalUnit: n,
    px,
    err,
    p2x,
    dotPxNormal: dot3(px, n),
    dotErrPx: dot3(err, px),
    normSqX: dot3(x, x),
    normSqPx: dot3(px, px),
    normSqErr: dot3(err, err),
  };
}

// ================= 一维最小二乘直线拟合 =================
export interface Point2D {
  t: number;
  y: number;
}

export interface LeastSquaresLineResult {
  a: number;
  b: number;
  residuals: number[];
  dotOneResidual: number;
  dotTResidual: number;
  rmsError: number;
}

/** 拟合 y ≈ a + b t，并验证残差向量与基向量 1、t 均严格正交 */
export function linearLeastSquares1D(points: readonly Point2D[]): LeastSquaresLineResult {
  const n = points.length;
  if (n === 0) {
    return { a: 0, b: 0, residuals: [], dotOneResidual: 0, dotTResidual: 0, rmsError: 0 };
  }
  let sumT = 0;
  let sumY = 0;
  let sumTT = 0;
  let sumTY = 0;
  for (const p of points) {
    sumT += p.t;
    sumY += p.y;
    sumTT += p.t * p.t;
    sumTY += p.t * p.y;
  }
  const denom = n * sumTT - sumT * sumT;
  const b = Math.abs(denom) > 1e-12 ? (n * sumTY - sumT * sumY) / denom : 0;
  const a = (sumY - b * sumT) / n;

  const residuals = points.map((p) => p.y - (a + b * p.t));
  let dotOne = 0;
  let dotT = 0;
  let sse = 0;
  for (let i = 0; i < n; i++) {
    dotOne += residuals[i];
    dotT += residuals[i] * points[i].t;
    sse += residuals[i] * residuals[i];
  }

  return {
    a,
    b,
    residuals,
    dotOneResidual: dotOne,
    dotTResidual: dotT,
    rmsError: Math.sqrt(sse / n),
  };
}
