/**
 * 6 个新增对比交互实验的纯数学引擎（无副作用、确定性可复测）。
 * 覆盖：Gram-Schmidt 正交化、2D 傅里叶幅度/相位分离、2×2 EVD vs SVD 三步分解、
 * 加窗频谱泄漏与弱信号检出、偏差-方差权衡、CNN 固定卷积核 vs 自注意力动态权重。
 */

export type Vec2 = [number, number];
export type Mat2x2 = [[number, number], [number, number]];

/* ================================================================
 * 1. Gram-Schmidt 正交化 vs 斜基直接内积（U02）
 * ================================================================ */
export interface GramSchmidtResult {
  thetaDeg: number;
  targetDeg: number;
  v1: Vec2;
  v2: Vec2;
  f: Vec2;
  c1Naive: number;
  c2Naive: number;
  fNaive: Vec2;
  errNaive: number;
  e1: Vec2;
  e2: Vec2;
  projOfV2OnE1: Vec2;
  u2Raw: Vec2;
  c1Ortho: number;
  c2Ortho: number;
  fOrtho: Vec2;
  errOrtho: number;
  dotE1E2: number;
  condG: number;
}

export function computeGramSchmidt2D(thetaDeg: number, targetDeg: number): GramSchmidtResult {
  const th = (thetaDeg * Math.PI) / 180;
  const al = (targetDeg * Math.PI) / 180;
  const v1: Vec2 = [1, 0];
  const v2: Vec2 = [Math.cos(th), Math.sin(th)];
  const f: Vec2 = [Math.cos(al), Math.sin(al)];

  const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];

  const c1Naive = dot(f, v1);
  const c2Naive = dot(f, v2);
  const fNaive: Vec2 = [c1Naive * v1[0] + c2Naive * v2[0], c1Naive * v1[1] + c2Naive * v2[1]];
  const errNaive = Math.hypot(f[0] - fNaive[0], f[1] - fNaive[1]);

  const e1: Vec2 = [1, 0];
  const projLen = dot(v2, e1);
  const projOfV2OnE1: Vec2 = [projLen * e1[0], projLen * e1[1]];
  const u2Raw: Vec2 = [v2[0] - projOfV2OnE1[0], v2[1] - projOfV2OnE1[1]];
  const u2Norm = Math.hypot(u2Raw[0], u2Raw[1]);
  const e2: Vec2 = u2Norm > 1e-9 ? [u2Raw[0] / u2Norm, u2Raw[1] / u2Norm] : [0, 1];

  const c1Ortho = dot(f, e1);
  const c2Ortho = dot(f, e2);
  const fOrtho: Vec2 = [c1Ortho * e1[0] + c2Ortho * e2[0], c1Ortho * e1[1] + c2Ortho * e2[1]];
  const errOrtho = Math.hypot(f[0] - fOrtho[0], f[1] - fOrtho[1]);
  const dotE1E2 = dot(e1, e2);
  const absCos = Math.min(1 - 1e-9, Math.abs(Math.cos(th)));
  const condG = (1 + absCos) / Math.max(1e-9, 1 - absCos);

  return {
    thetaDeg,
    targetDeg,
    v1,
    v2,
    f,
    c1Naive,
    c2Naive,
    fNaive,
    errNaive,
    e1,
    e2,
    projOfV2OnE1,
    u2Raw,
    c1Ortho,
    c2Ortho,
    fOrtho,
    errOrtho,
    dotE1E2,
    condG,
  };
}

/* ================================================================
 * 2. 2D 傅里叶幅度谱 vs 相位谱交换实验室（U04）
 * ================================================================ */
export type MagPhaseMode = 'origA' | 'swapAB' | 'phaseOnlyA' | 'magOnlyA';

export interface MagPhaseResult {
  size: number;
  imgA: number[];
  imgB: number[];
  recon: number[];
  corrA: number;
  corrB: number;
}

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildTestImageA(size: number): number[] {
  // 高对比几何图形 A：三角形屋顶 + 矩形墙体 + 居中门洞（房子）
  const out = new Array<number>(size * size).fill(0.06);
  const cx = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const yn = y / (size - 1);
      const dx = Math.abs(x - cx) / (size - 1);
      // 屋顶三角形
      if (yn >= 0.12 && yn <= 0.48 && dx <= (yn - 0.10) * 1.15) {
        out[y * size + x] = 0.96;
      }
      // 墙体矩形
      if (yn > 0.48 && yn <= 0.86 && dx <= 0.30) {
        out[y * size + x] = 0.90;
      }
      // 门洞挖空
      if (yn >= 0.64 && yn <= 0.86 && dx <= 0.085) {
        out[y * size + x] = 0.06;
      }
      // 小窗
      if (yn >= 0.54 && yn <= 0.64 && Math.abs(dx - 0.19) <= 0.045) {
        out[y * size + x] = 0.12;
      }
    }
  }
  return out;
}

function buildTestImageB(size: number): number[] {
  // 高对比几何图形 B：正交粗十字 + 外圈方框靶（与房子结构迥异）
  const out = new Array<number>(size * size).fill(0.06);
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rx = (x - c) / (size / 2);
      const ry = (y - c) / (size / 2);
      const r = Math.hypot(rx, ry);
      if (r >= 0.68 && r <= 0.88) out[y * size + x] = 0.94;
      if (Math.abs(rx) <= 0.16 && Math.abs(ry) <= 0.80) out[y * size + x] = 0.96;
      if (Math.abs(ry) <= 0.16 && Math.abs(rx) <= 0.80) out[y * size + x] = 0.96;
    }
  }
  return out;
}

function dft2D(reIn: number[], size: number, inverse: boolean): { re: number[]; im: number[] } {
  const reTmp = new Array<number>(size * size).fill(0);
  const imTmp = new Array<number>(size * size).fill(0);
  const sign = inverse ? 1 : -1;
  const twoPiOverN = (2 * Math.PI) / size;

  // 行变换
  for (let y = 0; y < size; y++) {
    const off = y * size;
    for (let u = 0; u < size; u++) {
      let sr = 0;
      let si = 0;
      for (let x = 0; x < size; x++) {
        const ang = sign * twoPiOverN * u * x;
        const val = reIn[off + x];
        sr += val * Math.cos(ang);
        si += val * Math.sin(ang);
      }
      reTmp[off + u] = sr;
      imTmp[off + u] = si;
    }
  }

  // 列变换
  const re = new Array<number>(size * size).fill(0);
  const im = new Array<number>(size * size).fill(0);
  const norm = inverse ? 1 / (size * size) : 1;
  for (let u = 0; u < size; u++) {
    for (let v = 0; v < size; v++) {
      let sr = 0;
      let si = 0;
      for (let y = 0; y < size; y++) {
        const ang = sign * twoPiOverN * v * y;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const tr = reTmp[y * size + u];
        const ti = imTmp[y * size + u];
        sr += tr * ca - ti * sa;
        si += tr * sa + ti * ca;
      }
      re[v * size + u] = sr * norm;
      im[v * size + u] = si * norm;
    }
  }
  return { re, im };
}

function idft2DComplex(reFreq: number[], imFreq: number[], size: number): number[] {
  const reTmp = new Array<number>(size * size).fill(0);
  const imTmp = new Array<number>(size * size).fill(0);
  const twoPiOverN = (2 * Math.PI) / size;

  // 先对 u（行）做逆 DFT
  for (let v = 0; v < size; v++) {
    const off = v * size;
    for (let x = 0; x < size; x++) {
      let sr = 0;
      let si = 0;
      for (let u = 0; u < size; u++) {
        const ang = twoPiOverN * u * x;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const fr = reFreq[off + u];
        const fi = imFreq[off + u];
        sr += fr * ca - fi * sa;
        si += fr * sa + fi * ca;
      }
      reTmp[off + x] = sr;
      imTmp[off + x] = si;
    }
  }

  // 再对 v（列）做逆 DFT
  const out = new Array<number>(size * size).fill(0);
  const invN2 = 1 / (size * size);
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      let sr = 0;
      for (let v = 0; v < size; v++) {
        const ang = twoPiOverN * v * y;
        sr += reTmp[v * size + x] * Math.cos(ang) - imTmp[v * size + x] * Math.sin(ang);
      }
      out[y * size + x] = sr * invN2;
    }
  }
  return out;
}

function pearsonCorr(a: number[], b: number[]): number {
  const n = a.length;
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < n; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= n;
  mb /= n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  const den = Math.sqrt(da * db);
  return den < 1e-12 ? 0 : num / den;
}

export function synthesizeMagPhaseMix(
  mode: MagPhaseMode,
  phaseNoiseDeg: number,
  magFlatten: number,
  size = 24,
  customGrayA?: number[],
): MagPhaseResult {
  const imgA = customGrayA && customGrayA.length === size * size ? customGrayA : buildTestImageA(size);
  const imgB = buildTestImageB(size);
  const fA = dft2D(imgA, size, false);
  const fB = dft2D(imgB, size, false);

  const count = size * size;
  const magA = new Array<number>(count);
  const phaseA = new Array<number>(count);
  const magB = new Array<number>(count);
  const phaseB = new Array<number>(count);

  let sumMagA = 0;
  for (let i = 0; i < count; i++) {
    magA[i] = Math.hypot(fA.re[i], fA.im[i]);
    phaseA[i] = Math.atan2(fA.im[i], fA.re[i]);
    magB[i] = Math.hypot(fB.re[i], fB.im[i]);
    phaseB[i] = Math.atan2(fB.im[i], fB.re[i]);
    sumMagA += magA[i];
  }
  const meanMagA = sumMagA / count;
  const flatten = Math.max(0, Math.min(1, magFlatten));
  const noiseRad = (Math.max(0, Math.min(180, phaseNoiseDeg)) * Math.PI) / 180;
  const rng = makeSeededRng(202604);

  // Hermitian 共轭对称的确定性相位扰动，确保 IDFT 输出严格为实数
  const delta = new Array<number>(count).fill(0);
  if (noiseRad > 0) {
    for (let v = 0; v < size; v++) {
      for (let u = 0; u < size; u++) {
        const pv = (size - v) % size;
        const pu = (size - u) % size;
        const i1 = v * size + u;
        const i2 = pv * size + pu;
        if (i1 === i2) {
          delta[i1] = 0;
        } else if (i1 < i2) {
          const j = (rng() * 2 - 1) * noiseRad;
          delta[i1] = j;
          delta[i2] = -j;
        }
      }
    }
  }

  const reOut = new Array<number>(count);
  const imOut = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    const baseMag = mode === 'phaseOnlyA' ? meanMagA : magA[i];
    const mag = (1 - flatten) * baseMag + flatten * meanMagA;
    const basePhase =
      mode === 'swapAB' ? phaseB[i] : mode === 'magOnlyA' ? 0 : phaseA[i];
    const phase = basePhase + delta[i];
    reOut[i] = mag * Math.cos(phase);
    imOut[i] = mag * Math.sin(phase);
  }

  const raw = idft2DComplex(reOut, imOut, size);
  const corrA = pearsonCorr(raw, imgA);
  const corrB = pearsonCorr(raw, imgB);

  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < count; i++) {
    if (raw[i] < minV) minV = raw[i];
    if (raw[i] > maxV) maxV = raw[i];
  }
  const span = maxV - minV;
  const recon = raw.map((val) => (span < 1e-9 ? 0.5 : (val - minV) / span));

  return { size, imgA, imgB, recon, corrA, corrB };
}

/* ================================================================
 * 3. 2×2 SVD 三步几何分解 vs EVD 状态对比（U10）
 * ================================================================ */
export interface Svd2x2Result {
  U: Mat2x2;
  V: Mat2x2;
  s1: number;
  s2: number;
  signedS2: number;
  vAngle: number; // V^T 旋转角（rad）
  uAngle: number; // U 旋转角（rad）
}

export interface EvdStatus2x2 {
  kind: 'symmetric' | 'realNonOrtho' | 'defective' | 'complex';
  label: string;
  eigVals: [number, number] | null;
  eigVecs: [Vec2, Vec2] | [Vec2] | null;
  eigAngleDeg: number | null;
}

function mulMat2Vec2(M: Mat2x2, v: Vec2): Vec2 {
  return [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
}

export function svd2x2(A: Mat2x2): Svd2x2Result {
  const a00 = A[0][0];
  const a01 = A[0][1];
  const a10 = A[1][0];
  const a11 = A[1][1];

  // A^T A 对称 2×2
  const m00 = a00 * a00 + a10 * a10;
  const m01 = a00 * a01 + a10 * a11;
  const m11 = a01 * a01 + a11 * a11;

  const phi = Math.abs(m01) < 1e-15 && Math.abs(m00 - m11) < 1e-15 ? 0 : 0.5 * Math.atan2(2 * m01, m00 - m11);
  let v1: Vec2 = [Math.cos(phi), Math.sin(phi)];
  let v2: Vec2 = [-Math.sin(phi), Math.cos(phi)];

  const lam = (v: Vec2) => v[0] * (m00 * v[0] + m01 * v[1]) + v[1] * (m01 * v[0] + m11 * v[1]);
  let l1 = lam(v1);
  let l2 = lam(v2);
  if (l2 > l1) {
    const tmp = v1;
    v1 = v2;
    v2 = [-tmp[0], -tmp[1]]; // 保持 det(V) = +1
    const tl = l1;
    l1 = l2;
    l2 = tl;
  }

  const s1 = Math.sqrt(Math.max(0, l1));
  const s2 = Math.sqrt(Math.max(0, l2));

  let u1: Vec2;
  if (s1 > 1e-12) {
    const av1 = mulMat2Vec2(A, v1);
    u1 = [av1[0] / s1, av1[1] / s1];
  } else {
    u1 = [1, 0];
  }

  // 令 det(U) = +1（纯旋转）；若 det(A) < 0 则将反射收进 signedS2
  const u2Pure: Vec2 = [-u1[1], u1[0]];
  const av2 = mulMat2Vec2(A, v2);
  const projOnU2Pure = av2[0] * u2Pure[0] + av2[1] * u2Pure[1];
  const signedS2 = s2 > 1e-12 ? (projOnU2Pure < 0 ? -s2 : s2) : 0;

  const U: Mat2x2 = [
    [u1[0], u2Pure[0]],
    [u1[1], u2Pure[1]],
  ];
  const V: Mat2x2 = [
    [v1[0], v2[0]],
    [v1[1], v2[1]],
  ];

  // V^T = [[v1x, v1y], [v2x, v2y]] 的旋转角
  const vAngle = Math.atan2(-v1[1], v1[0]);
  const uAngle = Math.atan2(u1[1], u1[0]);

  return { U, V, s1, s2, signedS2, vAngle, uAngle };
}

export function evdStatus2x2(A: Mat2x2): EvdStatus2x2 {
  const tr = A[0][0] + A[1][1];
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const disc = tr * tr - 4 * det;
  const isSym = Math.abs(A[0][1] - A[1][0]) < 1e-9;

  if (disc < -1e-9) {
    return { kind: 'complex', label: '复共轭特征值（实平面无不变方向）', eigVals: null, eigVecs: null, eigAngleDeg: null };
  }

  const sqrtD = Math.sqrt(Math.max(0, disc));
  const l1 = 0.5 * (tr + sqrtD);
  const l2 = 0.5 * (tr - sqrtD);

  const nullVec = (lam: number): Vec2 => {
    const r0: Vec2 = [A[0][0] - lam, A[0][1]];
    const r1: Vec2 = [A[1][0], A[1][1] - lam];
    const n0 = Math.hypot(r0[0], r0[1]);
    const n1 = Math.hypot(r1[0], r1[1]);
    if (n0 >= n1 && n0 > 1e-12) return [-r0[1] / n0, r0[0] / n0];
    if (n1 > 1e-12) return [-r1[1] / n1, r1[0] / n1];
    return [1, 0];
  };

  if (Math.abs(disc) <= 1e-9 && Math.abs(A[0][1]) + Math.abs(A[1][0]) > 1e-9) {
    const ev = nullVec(l1);
    return { kind: 'defective', label: '亏格矩阵（特征方向塌成 1 条）', eigVals: [l1, l2], eigVecs: [ev], eigAngleDeg: 0 };
  }

  const e1 = isSym && Math.abs(l1 - l2) < 1e-9 ? ([1, 0] as Vec2) : nullVec(l1);
  const e2 = isSym && Math.abs(l1 - l2) < 1e-9 ? ([0, 1] as Vec2) : nullVec(l2);
  const cosAng = Math.min(1, Math.max(-1, Math.abs(e1[0] * e2[0] + e1[1] * e2[1])));
  const eigAngleDeg = (Math.acos(cosAng) * 180) / Math.PI;

  return {
    kind: isSym ? 'symmetric' : 'realNonOrtho',
    label: isSym ? '对称阵（两特征基正交）' : `实特征基斜交（夹角 ${eigAngleDeg.toFixed(0)}°）`,
    eigVals: [l1, l2],
    eigVecs: [e1, e2],
    eigAngleDeg,
  };
}

export interface SvdStageGeometry {
  circle: Vec2[];
  basis1: Vec2;
  basis2: Vec2;
  svd: Svd2x2Result;
  stageLabel: string;
}

export function svdStagePoints(A: Mat2x2, stageProgress: number, segments = 64): SvdStageGeometry {
  const svd = svd2x2(A);
  const p = Math.max(0, Math.min(3, stageProgress));
  const t1 = Math.min(1, p);
  const t2 = Math.max(0, Math.min(1, p - 1));
  const t3 = Math.max(0, Math.min(1, p - 2));

  const rot = (v: Vec2, ang: number): Vec2 => {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return [c * v[0] - s * v[1], s * v[0] + c * v[1]];
  };

  const applyStage = (pt: Vec2): Vec2 => {
    const afterVt = rot(pt, t1 * svd.vAngle);
    const sx = 1 + t2 * (svd.s1 - 1);
    const sy = 1 + t2 * (svd.signedS2 - 1);
    const afterSigma: Vec2 = [afterVt[0] * sx, afterVt[1] * sy];
    return rot(afterSigma, t3 * svd.uAngle);
  };

  const circle: Vec2[] = [];
  for (let i = 0; i <= segments; i++) {
    const ang = (2 * Math.PI * i) / segments;
    circle.push(applyStage([Math.cos(ang), Math.sin(ang)]));
  }
  const v1: Vec2 = [svd.V[0][0], svd.V[1][0]];
  const v2: Vec2 = [svd.V[0][1], svd.V[1][1]];
  const stageLabel =
    p < 0.05
      ? '初始单位圆与右奇异基 v₁, v₂'
      : p <= 1
        ? '步骤 1 / 3：乘以 Vᵀ（把 v₁, v₂ 旋到坐标轴）'
        : p <= 2
          ? '步骤 2 / 3：乘以 Σ（沿轴独立拉伸 σ₁, σ₂）'
          : '步骤 3 / 3：乘以 U（整体旋转到最终位置 A·x）';

  return {
    circle,
    basis1: applyStage(v1),
    basis2: applyStage(v2),
    svd,
    stageLabel,
  };
}

/* ================================================================
 * 4. 加窗频谱泄漏与弱信号淹没实验室（U14）
 * ================================================================ */
export type WindowKind = 'rect' | 'hann' | 'blackman';

export interface WindowSpectrumResult {
  windowVals: number[];
  windowedSignal: number[];
  freqs: number[];
  magDb: number[];
  weakPeakDb: number;
  localFloorDb: number;
  weakPeakMarginDb: number;
  detected: boolean;
  mainlobeHalfCycles: number;
}

function fftRadix2(re: number[], im: number[]): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const ang = (-2 * Math.PI) / len;
    const wLenR = Math.cos(ang);
    const wLenI = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      for (let j = 0; j < half; j++) {
        const uR = re[i + j];
        const uI = im[i + j];
        const vR = re[i + j + half] * wr - im[i + j + half] * wi;
        const vI = re[i + j + half] * wi + im[i + j + half] * wr;
        re[i + j] = uR + vR;
        im[i + j] = uI + vI;
        re[i + j + half] = uR - vR;
        im[i + j + half] = uI - vI;
        const nextWr = wr * wLenR - wi * wLenI;
        wi = wr * wLenI + wi * wLenR;
        wr = nextWr;
      }
    }
  }
}

export function computeWindowedSpectrum(opts: {
  k1: number;
  k2: number;
  weakDb: number;
  windowKind: WindowKind;
  N?: number;
}): WindowSpectrumResult {
  const N = opts.N ?? 128;
  const M = 256; // 2× 零填充，频率分辨率 0.5 周期/帧
  const amp2 = Math.pow(10, opts.weakDb / 20);
  const windowVals = new Array<number>(N);
  const windowedSignal = new Array<number>(N);

  for (let n = 0; n < N; n++) {
    const r = (2 * Math.PI * n) / (N - 1);
    const w =
      opts.windowKind === 'rect'
        ? 1
        : opts.windowKind === 'hann'
          ? 0.5 * (1 - Math.cos(r))
          : 0.42 - 0.5 * Math.cos(r) + 0.08 * Math.cos(2 * r);
    const x =
      Math.cos((2 * Math.PI * opts.k1 * n) / N) +
      amp2 * Math.cos((2 * Math.PI * opts.k2 * n) / N);
    windowVals[n] = w;
    windowedSignal[n] = x * w;
  }

  const re = new Array<number>(M).fill(0);
  const im = new Array<number>(M).fill(0);
  for (let n = 0; n < N; n++) re[n] = windowedSignal[n];
  fftRadix2(re, im);

  const half = M / 2;
  const freqs = new Array<number>(half + 1);
  const mags = new Array<number>(half + 1);
  let maxMag = 1e-12;
  for (let bin = 0; bin <= half; bin++) {
    freqs[bin] = (bin * N) / M;
    const m = Math.hypot(re[bin], im[bin]);
    mags[bin] = m;
    if (m > maxMag) maxMag = m;
  }
  const magDb = mags.map((m) => Math.max(-85, 20 * Math.log10(Math.max(1e-10, m / maxMag))));

  const mainlobeHalfCycles = opts.windowKind === 'rect' ? 1.0 : opts.windowKind === 'hann' ? 2.0 : 3.0;
  let weakPeakDb = -85;
  const floorSamples: number[] = [];
  for (let bin = 0; bin <= half; bin++) {
    const f = freqs[bin];
    const d2 = Math.abs(f - opts.k2);
    const d1 = Math.abs(f - opts.k1);
    if (d2 <= 0.6 && magDb[bin] > weakPeakDb) weakPeakDb = magDb[bin];
    if (d2 >= 1.6 && d2 <= 3.6 && d1 >= mainlobeHalfCycles + 0.5) {
      floorSamples.push(magDb[bin]);
    }
  }
  const sorted = (floorSamples.length >= 2 ? floorSamples : magDb).slice().sort((a, b) => a - b);
  const localFloorDb = sorted[Math.floor(sorted.length / 2)];
  const weakPeakMarginDb = weakPeakDb - localFloorDb;
  const detected = weakPeakMarginDb >= 6 && Math.abs(opts.k2 - opts.k1) >= mainlobeHalfCycles;

  return {
    windowVals,
    windowedSignal,
    freqs,
    magDb,
    weakPeakDb,
    localFloorDb,
    weakPeakMarginDb,
    detected,
    mainlobeHalfCycles,
  };
}

/* ================================================================
 * 5. 偏差–方差权衡实验室（U16）
 * ================================================================ */
export interface BiasVarianceResult {
  trainXs: number[];
  trainYs: number[];
  testXs: number[];
  trueYs: number[];
  trialPreds: number[][];
  meanPred: number[];
  trainRmse: number;
  testRmse: number;
  varianceMean: number;
  biasSqMean: number;
}

function fTrueBiasVar(x: number): number {
  return 0.65 * Math.sin(1.55 * Math.PI * x) + 0.25 * x;
}

function solveLinearSystem(mat: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const A = mat.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[pivot][col])) pivot = r;
    }
    if (pivot !== col) {
      const tmp = A[col];
      A[col] = A[pivot];
      A[pivot] = tmp;
    }
    const diag = Math.abs(A[col][col]) < 1e-14 ? 1e-14 : A[col][col];
    for (let c = col; c <= n; c++) A[col][c] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = A[r][col];
      for (let c = col; c <= n; c++) A[r][c] -= factor * A[col][c];
    }
  }
  return A.map((row) => row[n]);
}

function randNormal(rng: () => number): number {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function fitBiasVarianceExperiment(opts: {
  modelKind: 'poly' | 'rbf';
  degree: number;
  lambda: number;
  noiseStd: number;
  seed: number;
  trials?: number;
}): BiasVarianceResult {
  const nTrain = 14;
  const nTest = 80;
  const trials = opts.trials ?? 5;
  const trainXs = Array.from({ length: nTrain }, (_, i) => -0.95 + (1.9 * i) / (nTrain - 1));
  const testXs = Array.from({ length: nTest }, (_, i) => -1 + (2 * i) / (nTest - 1));
  const trueTrain = trainXs.map(fTrueBiasVar);
  const trueYs = testXs.map(fTrueBiasVar);

  const rng = makeSeededRng(opts.seed);
  const allTrainYs: number[][] = [];
  for (let t = 0; t < trials; t++) {
    allTrainYs.push(trueTrain.map((y) => y + randNormal(rng) * opts.noiseStd));
  }

  const trialPreds: number[][] = [];
  const trialTrainPreds: number[][] = [];
  const gamma = 6.0;

  if (opts.modelKind === 'poly') {
    const p = Math.max(1, Math.min(11, opts.degree)) + 1;
    const Phi = trainXs.map((x) => Array.from({ length: p }, (_, k) => Math.pow(x, k)));
    const PhiTPhi = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => {
        let s = 0;
        for (let n = 0; n < nTrain; n++) s += Phi[n][i] * Phi[n][j];
        return s + (i === j ? 1e-10 : 0);
      }),
    );
    for (let t = 0; t < trials; t++) {
      const rhs = Array.from({ length: p }, (_, i) => {
        let s = 0;
        for (let n = 0; n < nTrain; n++) s += Phi[n][i] * allTrainYs[t][n];
        return s;
      });
      const w = solveLinearSystem(PhiTPhi, rhs);
      const evalPoly = (x: number) => {
        let acc = 0;
        let xp = 1;
        for (let k = 0; k < p; k++) {
          acc += w[k] * xp;
          xp *= x;
        }
        return acc;
      };
      trialPreds.push(testXs.map(evalPoly));
      trialTrainPreds.push(trainXs.map(evalPoly));
    }
  } else {
    const lam = Math.max(1e-6, opts.lambda);
    const K = trainXs.map((xi, i) =>
      trainXs.map((xj, j) => Math.exp(-(((xi - xj) * (xi - xj)) * gamma)) + (i === j ? lam : 0)),
    );
    for (let t = 0; t < trials; t++) {
      const alpha = solveLinearSystem(K, allTrainYs[t]);
      const evalRbf = (x: number) => {
        let acc = 0;
        for (let j = 0; j < nTrain; j++) {
          acc += alpha[j] * Math.exp(-(((x - trainXs[j]) * (x - trainXs[j])) * gamma));
        }
        return acc;
      };
      trialPreds.push(testXs.map(evalRbf));
      trialTrainPreds.push(trainXs.map(evalRbf));
    }
  }

  const meanPred = testXs.map((_, i) => {
    let s = 0;
    for (let t = 0; t < trials; t++) s += trialPreds[t][i];
    return s / trials;
  });

  let varianceSum = 0;
  let biasSqSum = 0;
  for (let i = 0; i < nTest; i++) {
    const d = meanPred[i] - trueYs[i];
    biasSqSum += d * d;
    let vs = 0;
    for (let t = 0; t < trials; t++) {
      const dv = trialPreds[t][i] - meanPred[i];
      vs += dv * dv;
    }
    varianceSum += vs / trials;
  }
  const varianceMean = varianceSum / nTest;
  const biasSqMean = biasSqSum / nTest;
  const testRmse = Math.sqrt(biasSqMean + varianceMean);

  let trErr = 0;
  for (let i = 0; i < nTrain; i++) {
    const d = trialTrainPreds[0][i] - allTrainYs[0][i];
    trErr += d * d;
  }
  const trainRmse = Math.sqrt(trErr / nTrain);

  return {
    trainXs,
    trainYs: allTrainYs[0],
    testXs,
    trueYs,
    trialPreds,
    meanPred,
    trainRmse,
    testRmse,
    varianceMean,
    biasSqMean,
  };
}

/* ================================================================
 * 6. CNN 固定局部卷积核 vs Transformer 动态自注意力（U18）
 * ================================================================ */
export type ConvAttnScenario = 'local' | 'longRange' | 'shifted';

export interface ConvVsAttnResult {
  labels: string[];
  keys: Vec2[];
  partnerMap: Record<number, number>;
  convMatrix: number[][];
  attnMatrix: number[][];
  partnerIdx: number | null;
  convPartnerWeight: number;
  attnPartnerWeight: number;
  entropyBits: number;
}

export function computeConvVsAttention(opts: {
  scenario: ConvAttnScenario;
  queryIdx: number;
  temperature: number;
}): ConvVsAttnResult {
  const N = 8;
  const temp = Math.max(0.1, opts.temperature);
  const qIdx = Math.max(0, Math.min(N - 1, opts.queryIdx));

  const labels =
    opts.scenario === 'local'
      ? ['背景0', '背景1', '猫耳', '猫脸', '桌角', '阴影', '地毯', '墙面']
      : opts.scenario === 'longRange'
        ? ['开头', '主语', '昨天', '在', '图书馆', '读完', '它', '句号']
        : ['占位', '开头', '主语', '昨天', '在', '图书馆', '读完', '它'];

  const keys: Vec2[] =
    opts.scenario === 'local'
      ? [
          [0.0, 1.0],
          [-0.6, 0.8],
          [1.0, 0.0],
          [1.0, 0.0],
          [-0.4, -0.9],
          [0.2, -0.95],
          [-0.9, 0.3],
          [-0.2, 0.95],
        ]
      : opts.scenario === 'longRange'
        ? [
            [0.0, 1.0],
            [1.0, 0.0],
            [-0.5, 0.85],
            [-0.8, -0.5],
            [0.0, -1.0],
            [-0.6, 0.8],
            [1.0, 0.0],
            [-0.9, -0.3],
          ]
        : [
            [-0.9, -0.3],
            [0.0, 1.0],
            [1.0, 0.0],
            [-0.5, 0.85],
            [-0.8, -0.5],
            [0.0, -1.0],
            [-0.6, 0.8],
            [1.0, 0.0],
          ];

  const partnerMap: Record<number, number> =
    opts.scenario === 'local'
      ? { 2: 3, 3: 2 }
      : opts.scenario === 'longRange'
        ? { 1: 6, 6: 1 }
        : { 2: 7, 7: 2 };

  // 固定 3-tap 对称卷积核 [0.25, 0.5, 0.25]（边界归一化）
  const convMatrix: number[][] = Array.from({ length: N }, (_, i) => {
    const row = new Array<number>(N).fill(0);
    let sum = 0;
    for (let d = -1; d <= 1; d++) {
      const j = i + d;
      if (j >= 0 && j < N) {
        const w = d === 0 ? 0.5 : 0.25;
        row[j] = w;
        sum += w;
      }
    }
    return row.map((w) => w / sum);
  });

  // 数据相关的缩放点积自注意力矩阵 softmax((q_i · k_j) / τ)
  const attnMatrix: number[][] = Array.from({ length: N }, (_, i) => {
    const scores = Array.from({ length: N }, (_, j) => (keys[i][0] * keys[j][0] + keys[i][1] * keys[j][1]) / temp);
    const maxS = Math.max(...scores);
    const exps = scores.map((s) => Math.exp(s - maxS));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((e) => e / sum);
  });

  const partnerIdx = partnerMap[qIdx] ?? null;
  const convPartnerWeight = partnerIdx !== null ? convMatrix[qIdx][partnerIdx] : 0;
  const attnPartnerWeight = partnerIdx !== null ? attnMatrix[qIdx][partnerIdx] : 0;
  const entropyBits = -attnMatrix[qIdx].reduce((acc, p) => (p > 1e-12 ? acc + p * Math.log2(p) : acc), 0);

  return {
    labels,
    keys,
    partnerMap,
    convMatrix,
    attnMatrix,
    partnerIdx,
    convPartnerWeight,
    attnPartnerWeight,
    entropyBits,
  };
}
