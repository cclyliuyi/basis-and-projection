/**
 * AI 时代前沿跨界数学核（纯 TypeScript，零 DOM 依赖）：
 * 1. HiPPO-LegS / S4 / Mamba：用 U01 勒让德正交多项式基 + U09 连续状态空间 ODE 实时压缩长历史序列
 * 2. Diffusion 扩散生成模型：2D 图像 1/f^α 功率谱信噪比淹没与由粗到细频域维纳重建
 * 3. 经典波内积投影 vs 量子态测量坍缩（玻恩定则 + U15 Hadamard 换基相位干涉）
 */
import { makeRng } from './common';
import { computeRgbPsnr, createRgbImage, fftRadix2, generateSceneImage, type RgbImage, type SceneName } from './mediaLab';

// ============================================================================
// 1. HiPPO-LegS / Mamba 连续历史正交多项式记忆核
// ============================================================================

export type HippoSignalKind = 'earlyCode' | 'multiscale';

export interface HippoMemoryResult {
  ts: number[];
  signal: number[];
  nowTime: number;
  nowIdx: number;
  hippoRecon: number[];       // 长度等于 nowIdx + 1（[0, t_now] 全历史重建）
  slidingWindowRecon: number[]; // 同等参数预算 N 的局部短滑窗/指数遗忘对比
  coeffs: number[];           // N 个勒让德状态系数 c_0..c_{N-1}
  hippoA: number[][];         // N×N HiPPO-LegS 状态转移矩阵（下三角，特征值 -1..-N）
  eigenvalues: number[];      // [-1, -2, ..., -N] 严格左半平面稳定！
  hippoMse: number;
  naiveMse: number;
  earlyPulseRetainedPct: number;
}

/** 计算区间 [-1, 1] 上的第 n 阶勒让德多项式 P_n(x)（三项递推） */
export function evalLegendreP(n: number, x: number): number {
  if (n === 0) return 1;
  if (n === 1) return x;
  let pPrev2 = 1;
  let pPrev1 = x;
  for (let k = 2; k <= n; k++) {
    const pCur = ((2 * k - 1) * x * pPrev1 - (k - 1) * pPrev2) / k;
    pPrev2 = pPrev1;
    pPrev1 = pCur;
  }
  return pPrev1;
}

/** 构造 Gu et al. (NeurIPS 2020) 经典 HiPPO-LegS 状态矩阵 A 与输入向量 B */
export function buildHippoLegSMatrix(orderN: number): { A: number[][]; B: number[]; eigenvalues: number[] } {
  const A: number[][] = Array.from({ length: orderN }, () => new Array<number>(orderN).fill(0));
  const B: number[] = new Array<number>(orderN).fill(0);
  const eigenvalues: number[] = [];
  for (let n = 0; n < orderN; n++) {
    B[n] = Math.sqrt(2 * n + 1);
    eigenvalues.push(-(n + 1));
    for (let k = 0; k <= n; k++) {
      if (n > k) {
        A[n][k] = -Math.sqrt(2 * n + 1) * Math.sqrt(2 * k + 1);
      } else {
        A[n][k] = -(n + 1);
      }
    }
  }
  return { A, B, eigenvalues };
}

export function simulateHippoLegendreMemory(
  orderN: number,
  nowRatio: number,
  kind: HippoSignalKind = 'earlyCode',
): HippoMemoryResult {
  const N = Math.max(2, Math.min(20, Math.round(orderN)));
  const ratio = Math.max(0.25, Math.min(1.0, nowRatio));
  const numPts = 200;
  const ts = Array.from({ length: numPts }, (_, i) => i / (numPts - 1));

  const signal = ts.map((t) => {
    if (kind === 'earlyCode') {
      // t ≈ 0.16 处藏着早期关键触发脉冲（如长文档开头的密钥），后面跟长段低频波动
      const earlyPulse = 1.35 * Math.exp(-(((t - 0.16) / 0.055) ** 2));
      const midDip = -0.75 * Math.exp(-(((t - 0.52) / 0.09) ** 2));
      const wave = 0.36 * Math.sin(2 * Math.PI * 1.6 * t);
      return earlyPulse + midDip + wave;
    }
    return (
      0.65 * Math.sin(2 * Math.PI * 1.2 * t) +
      0.42 * Math.cos(2 * Math.PI * 3.1 * t) +
      0.55 * (t > 0.45 ? 0.6 : -0.4)
    );
  });

  const nowIdx = Math.max(12, Math.min(numPts - 1, Math.round(ratio * (numPts - 1))));
  const nowTime = ts[nowIdx];
  const M = nowIdx + 1;

  // 在缩放区间 u ∈ [0, 1] (对应 τ ∈ [0, t_now]) 上用中点求积计算标准正交勒让德基 φ_n(u) = √(2n+1) P_n(2u - 1) 投影系数
  const coeffs = new Array<number>(N).fill(0);
  const du = 1 / M;
  for (let n = 0; n < N; n++) {
    const scale = Math.sqrt(2 * n + 1);
    let acc = 0;
    for (let i = 0; i < M; i++) {
      const u = (i + 0.5) / M;
      acc += signal[i] * scale * evalLegendreP(n, 2 * u - 1) * du;
    }
    coeffs[n] = acc;
  }

  const hippoRecon = new Array<number>(M).fill(0);
  const slidingWindowRecon = new Array<number>(M).fill(0);
  // 同等 N 个标量预算的“短记忆滑窗 / 单指数遗忘 RNN”：只能记住最近 ~18% 窗口，早期历史指数衰减归零
  const decayTau = 0.18 * nowTime;

  let hippoSq = 0;
  let naiveSq = 0;
  let earlyOrigPeak = 1e-6;
  let earlyHippoPeak = 0;

  for (let i = 0; i < M; i++) {
    const u = (i + 0.5) / M;
    let sum = 0;
    for (let n = 0; n < N; n++) {
      sum += coeffs[n] * Math.sqrt(2 * n + 1) * evalLegendreP(n, 2 * u - 1);
    }
    hippoRecon[i] = sum;

    const age = nowTime - ts[i];
    const forgetWeight = Math.exp(-age / Math.max(0.04, decayTau));
    slidingWindowRecon[i] = signal[i] * forgetWeight;

    hippoSq += (signal[i] - hippoRecon[i]) ** 2;
    naiveSq += (signal[i] - slidingWindowRecon[i]) ** 2;

    if (ts[i] >= 0.10 && ts[i] <= 0.22) {
      earlyOrigPeak = Math.max(earlyOrigPeak, Math.abs(signal[i]));
      earlyHippoPeak = Math.max(earlyHippoPeak, Math.abs(hippoRecon[i]));
    }
  }

  const { A, eigenvalues } = buildHippoLegSMatrix(N);

  return {
    ts,
    signal,
    nowTime,
    nowIdx,
    hippoRecon,
    slidingWindowRecon,
    coeffs,
    hippoA: A,
    eigenvalues,
    hippoMse: hippoSq / M,
    naiveMse: naiveSq / M,
    earlyPulseRetainedPct: Math.min(100, (earlyHippoPeak / earlyOrigPeak) * 100),
  };
}

// ============================================================================
// 2. Diffusion 扩散模型 2D 频谱信噪比演化与由粗到细维纳重建
// ============================================================================

export interface DiffusionShellStat {
  shell: number;        // 径向空间频率壳 k = 1..16 (1=大轮廓低频, 16=精细窗格高频)
  signalPower: number;  // ᾱ_t * E_0(k)
  noisePower: number;   // (1 - ᾱ_t) * σ²
  snr: number;          // signalPower / noisePower
  unlocked: boolean;    // SNR >= 1（浮出噪声海平面！）
}

export interface SpectralDiffusionResult {
  clean: RgbImage;
  noisyXt: RgbImage;
  denoisedX0Hat: RgbImage;
  alphaBar: number;
  noisyPsnr: number;
  denoisedPsnr: number;
  shells: DiffusionShellStat[];
  unlockedShellCount: number;
}

function fft2Channel64(reRows: Float64Array, imRows: Float64Array, size: number, inverse: boolean): void {
  const rowRe = new Float64Array(size);
  const rowIm = new Float64Array(size);
  for (let y = 0; y < size; y++) {
    const off = y * size;
    for (let x = 0; x < size; x++) {
      rowRe[x] = reRows[off + x];
      rowIm[x] = imRows[off + x];
    }
    fftRadix2(rowRe, rowIm, inverse);
    for (let x = 0; x < size; x++) {
      reRows[off + x] = rowRe[x];
      imRows[off + x] = rowIm[x];
    }
  }
  const colRe = new Float64Array(size);
  const colIm = new Float64Array(size);
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) {
      colRe[y] = reRows[y * size + x];
      colIm[y] = imRows[y * size + x];
    }
    fftRadix2(colRe, colIm, inverse);
    for (let y = 0; y < size; y++) {
      reRows[y * size + x] = colRe[y];
      imRows[y * size + x] = colIm[y];
    }
  }
}

/** 将任意尺寸 RgbImage 重采样为 64×64 以供极速 Radix-2 2D FFT */
export function resizeRgbTo64(src: RgbImage): RgbImage {
  if (src.width === 64 && src.height === 64) return src;
  const out = createRgbImage(64, 64);
  for (let y = 0; y < 64; y++) {
    const sy = Math.min(src.height - 1, Math.floor((y / 64) * src.height));
    for (let x = 0; x < 64; x++) {
      const sx = Math.min(src.width - 1, Math.floor((x / 64) * src.width));
      const si = (sy * src.width + sx) * 3;
      const di = (y * 64 + x) * 3;
      out.data[di] = src.data[si];
      out.data[di + 1] = src.data[si + 1];
      out.data[di + 2] = src.data[si + 2];
    }
  }
  return out;
}

export function simulateDiffusionSpectral2D(
  source: SceneName | RgbImage,
  noiseStepT: number,
  seed = 202620,
): SpectralDiffusionResult {
  const size = 64;
  const clean = typeof source === 'string' ? generateSceneImage(size, size, source) : resizeRgbTo64(source);
  const t = Math.max(0, Math.min(0.98, noiseStepT));

  // 余弦扩散调度 ᾱ_t ∈ (0.001, 1]
  const alphaBar = Math.max(0.0015, Math.cos((t * Math.PI) / 2) ** 2);
  const sqrtAlpha = Math.sqrt(alphaBar);
  const noiseStd = 0.34; // 归一化图像空间白噪声标准差
  const sqrtOneMinus = Math.sqrt(1 - alphaBar);

  const rng = makeRng(seed);
  const noisyXt = createRgbImage(size, size);
  const denoisedX0Hat = createRgbImage(size, size);
  const pxCount = size * size;

  // 生成标准高斯白噪声场并叠加得到 x_t
  const epsField = new Float32Array(pxCount * 3);
  for (let i = 0; i < pxCount * 3; i += 2) {
    const u1 = Math.max(1e-10, rng());
    const u2 = rng();
    const mag = Math.sqrt(-2 * Math.log(u1)) * noiseStd;
    epsField[i] = mag * Math.cos(2 * Math.PI * u2);
    if (i + 1 < pxCount * 3) {
      epsField[i + 1] = mag * Math.sin(2 * Math.PI * u2);
    }
  }

  const rawXt = new Float64Array(pxCount * 3);
  for (let i = 0; i < pxCount * 3; i++) {
    const val = sqrtAlpha * clean.data[i] + sqrtOneMinus * epsField[i];
    rawXt[i] = val;
    noisyXt.data[i] = Math.max(0, Math.min(1, val));
  }

  // 预计算每个 (kx, ky) 所属径向频率壳 shell ∈ 0..16 (0 为直流均值，1..16 为低频到高频)
  const numShells = 16;
  const maxRad = 32;
  const shellOfIdx = new Int32Array(pxCount);
  for (let y = 0; y < size; y++) {
    const ky = y <= size / 2 ? y : y - size;
    for (let x = 0; x < size; x++) {
      const kx = x <= size / 2 ? x : x - size;
      const rad = Math.hypot(kx, ky);
      const sh = rad === 0 ? 0 : Math.min(numShells, Math.max(1, Math.ceil((rad / maxRad) * numShells)));
      shellOfIdx[y * size + x] = sh;
    }
  }

  const shellCleanSum = new Float64Array(numShells + 1);
  const shellCount = new Float64Array(numShells + 1);

  const cleanRe = [new Float64Array(pxCount), new Float64Array(pxCount), new Float64Array(pxCount)];
  const cleanIm = [new Float64Array(pxCount), new Float64Array(pxCount), new Float64Array(pxCount)];
  const xtRe = [new Float64Array(pxCount), new Float64Array(pxCount), new Float64Array(pxCount)];
  const xtIm = [new Float64Array(pxCount), new Float64Array(pxCount), new Float64Array(pxCount)];

  for (let c = 0; c < 3; c++) {
    for (let p = 0; p < pxCount; p++) {
      cleanRe[c][p] = clean.data[p * 3 + c];
      xtRe[c][p] = rawXt[p * 3 + c];
    }
    fft2Channel64(cleanRe[c], cleanIm[c], size, false);
    fft2Channel64(xtRe[c], xtIm[c], size, false);

    for (let p = 0; p < pxCount; p++) {
      const sh = shellOfIdx[p];
      const mag2 = (cleanRe[c][p] ** 2 + cleanIm[c][p] ** 2) / pxCount;
      shellCleanSum[sh] += mag2;
      shellCount[sh] += 1;
    }
  }

  // 根据 2D Parseval 定理，每个频点白噪声期望功率 = (1 - ᾱ_t) * noiseStd²
  const perBinNoisePower = Math.max(1e-9, (1 - alphaBar) * (noiseStd ** 2));

  const shells: DiffusionShellStat[] = [];
  const wienerGain = new Float64Array(numShells + 1);
  wienerGain[0] = 1.0; // 直流保持

  for (let s = 1; s <= numShells; s++) {
    const avgCleanBin = shellCleanSum[s] / Math.max(1, shellCount[s]);
    const sigP = alphaBar * avgCleanBin;
    const snr = t === 0 ? 1e6 : sigP / perBinNoisePower;
    wienerGain[s] = snr / (1 + snr);
    shells.push({
      shell: s,
      signalPower: sigP,
      noisePower: t === 0 ? 1e-7 : perBinNoisePower,
      snr,
      unlocked: snr >= 1.0,
    });
  }

  // 频域最优条件期望去噪 E[x_0 | x_t] = (1 / √ᾱ_t) * Wiener(k) * X_t(k)
  for (let c = 0; c < 3; c++) {
    for (let p = 0; p < pxCount; p++) {
      const sh = shellOfIdx[p];
      const g = t === 0 ? 1.0 : wienerGain[sh] / sqrtAlpha;
      xtRe[c][p] *= g;
      xtIm[c][p] *= g;
    }
    fft2Channel64(xtRe[c], xtIm[c], size, true);
    for (let p = 0; p < pxCount; p++) {
      denoisedX0Hat.data[p * 3 + c] = Math.max(0, Math.min(1, xtRe[c][p]));
    }
  }

  return {
    clean,
    noisyXt,
    denoisedX0Hat,
    alphaBar,
    noisyPsnr: computeRgbPsnr(clean, noisyXt),
    denoisedPsnr: computeRgbPsnr(clean, denoisedX0Hat),
    shells,
    unlockedShellCount: shells.filter((s) => s.unlocked).length,
  };
}

// ============================================================================
// 3. 经典波正交内积投影 vs 量子态测量坍缩（90% 同构 + 10% 分水岭）
// ============================================================================

export type QuantumMeasureBasis = 'Z' | 'X';

export interface QuantumClassicalCompareResult {
  basisLabels: [string, string];
  classicalReadout: [number, number]; // 单次经典接收机同时读出两路实投影能量/幅度模
  prob0: number;                      // |⟨b_0|ψ⟩|²
  prob1: number;                      // |⟨b_1|ψ⟩|²
  singleShotOutcome: 0 | 1;           // 单次量子测量随机坍缩到的本征基编号
  shotsTotal: number;
  count0: number;
  count1: number;
  freq0: number;
  freq1: number;
}

/**
 * 量子态 |ψ⟩ = cos(α)|0⟩ + e^{jφ} sin(α)|1⟩
 * - 在 Z 基 {|0⟩, |1⟩} 下：概率为 cos²α 与 sin²α（相对相位 φ 被模平方完全抹平，看不出相位！）
 * - 经过 U15 的 Hadamard 换基门切到 X 基 {|+⟩, |−⟩} 后：
 *   ⟨±|ψ⟩ = (cos α ± e^{jφ} sin α) / √2，此时相对相位 φ 直接决定相长干涉还是相消干涉！
 */
export function simulateQuantumVsClassicalMeasurement(
  alphaDeg: number,
  phaseDeg: number,
  basis: QuantumMeasureBasis,
  shots: number,
  seed = 202607,
): QuantumClassicalCompareResult {
  const alpha = (alphaDeg * Math.PI) / 180;
  const phi = (phaseDeg * Math.PI) / 180;

  const c0Re = Math.cos(alpha);
  const c0Im = 0;
  const c1Re = Math.sin(alpha) * Math.cos(phi);
  const c1Im = Math.sin(alpha) * Math.sin(phi);

  let a0Re: number, a0Im: number, a1Re: number, a1Im: number;
  let basisLabels: [string, string];

  if (basis === 'Z') {
    basisLabels = ['|0⟩ (水平基 φ₀)', '|1⟩ (垂直基 φ₁)'];
    a0Re = c0Re; a0Im = c0Im;
    a1Re = c1Re; a1Im = c1Im;
  } else {
    basisLabels = ['|+⟩ = (|0⟩+|1⟩)/√2', '|−⟩ = (|0⟩−|1⟩)/√2'];
    const invSqrt2 = Math.SQRT1_2;
    a0Re = (c0Re + c1Re) * invSqrt2;
    a0Im = (c0Im + c1Im) * invSqrt2;
    a1Re = (c0Re - c1Re) * invSqrt2;
    a1Im = (c0Im - c1Im) * invSqrt2;
  }

  const prob0 = Math.max(0, Math.min(1, a0Re * a0Re + a0Im * a0Im));
  const prob1 = Math.max(0, Math.min(1, 1 - prob0));

  const nShots = Math.max(1, Math.min(5000, Math.round(shots)));
  const rng = makeRng(seed);
  let count0 = 0;
  let singleShotOutcome: 0 | 1 = 0;
  for (let i = 0; i < nShots; i++) {
    const hit0 = rng() < prob0;
    if (i === 0) singleShotOutcome = hit0 ? 0 : 1;
    if (hit0) count0++;
  }
  const count1 = nShots - count0;

  return {
    basisLabels,
    classicalReadout: [Math.hypot(a0Re, a0Im), Math.hypot(a1Re, a1Im)],
    prob0,
    prob1,
    singleShotOutcome,
    shotsTotal: nShots,
    count0,
    count1,
    freq0: count0 / nShots,
    freq1: count1 / nShots,
  };
}
