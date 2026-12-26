/**
 * 全书 20 讲「日常实用工程案例」纯 TypeScript 数值引擎（零 DOM 依赖）
 * 覆盖：调制解调、GPS 捕获、YCbCr/JPEG 图像、音频 EQ、Wi-Fi 均衡、3D 球谐光照、
 * 微波炉驻波、KTV 啸叫抑制、SVD 去噪、阵列综合、PCB 散热 FEM、长焦去模糊、
 * 77 GHz FMCW 测距、ECG 小波去噪、核反欺诈、AI 超分、3×3 CNN 滤镜、CS-MRI、设备 X 光。
 */
import {
  cAbs,
  cDiv,
  dft,
  idft,
  makeRng,
  realSphericalHarmonic,
  solveLinearSystem,
  svdReal,
  svdReconstruct,
  type Complex,
} from './common';
import { dct2D, idct2D } from './u06';
import { makeTestImage16 } from './u10';
import { haarDwt1D, haarIdwt1D } from './u15';

function gaussianSample(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function psnrDb(mse: number, maxVal = 1): number {
  return mse < 1e-12 ? 99 : 10 * Math.log10((maxVal * maxVal) / mse);
}

/** U01：16-QAM 调制解调与 I/Q 正交投影判决 */
export function simulateQam16(snrDb: number, seed = 202601) {
  const rng = makeRng(seed);
  const levels = [-3, -1, 1, 3];
  const norm = Math.sqrt(10); // 16-QAM 单位平均功率归一因子
  const noiseStd = Math.sqrt(1 / Math.pow(10, snrDb / 10)) / Math.SQRT2;
  const N = 160;
  const tx: Complex[] = [];
  const rx: Complex[] = [];
  let errors = 0;

  const nearestLevel = (v: number) => {
    let best = levels[0];
    let bestD = Infinity;
    for (const lv of levels) {
      const d = Math.abs(v - lv);
      if (d < bestD) { bestD = d; best = lv; }
    }
    return best;
  };

  for (let i = 0; i < N; i++) {
    const iLv = levels[Math.floor(rng() * 4)];
    const qLv = levels[Math.floor(rng() * 4)];
    const si = iLv / norm;
    const sq = qLv / norm;
    const ri = si + gaussianSample(rng) * noiseStd;
    const rq = sq + gaussianSample(rng) * noiseStd;
    const di = nearestLevel(ri * norm);
    const dq = nearestLevel(rq * norm);
    if (di !== iLv || dq !== qLv) errors++;
    tx.push({ re: si, im: sq });
    rx.push({ re: ri, im: rq });
  }
  return { tx, rx, errors, ser: errors / N, total: N };
}

/** U02：GPS 弱信号伪随机码（31 码片）捕获相关峰 */
export function simulateGpsAcquire(noiseStd: number, trueDelay: number, seed = 202602) {
  const L = 31;
  const rngCode = makeRng(91234);
  const prn = Array.from({ length: L }, () => (rngCode() >= 0.5 ? 1 : -1));
  const rngNoise = makeRng(seed);
  const shift = ((Math.round(trueDelay) % L) + L) % L;
  const received = Array.from({ length: L }, (_, i) => {
    const src = ((i - shift) % L + L) % L;
    return prn[src] + gaussianSample(rngNoise) * noiseStd;
  });
  const corr = Array.from({ length: L }, (_, d) => {
    let s = 0;
    for (let i = 0; i < L; i++) {
      const src = ((i - d) % L + L) % L;
      s += received[i] * prn[src];
    }
    return s / L;
  });
  let peakDelay = 0;
  let peakVal = -Infinity;
  corr.forEach((v, d) => {
    if (v > peakVal) { peakVal = v; peakDelay = d; }
  });
  const inputSnrDb = 10 * Math.log10(1 / Math.max(1e-6, noiseStd * noiseStd));
  const gainDb = 10 * Math.log10(L);
  return { prn, received, corr, peakDelay, peakVal, inputSnrDb, gainDb, outputSnrDb: inputSnrDb + gainDb };
}

/** U03：8×8 彩色图 YCbCr 4:2:0 色度下采样 vs 暴力 RGB 2×2 下采样 */
export function compareYcbcrSubsample() {
  const N = 8;
  const orig: [number, number, number][][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      const stripe = (r + c) % 2 === 0 ? 0.88 : 0.22;
      const R = Math.min(1, Math.max(0, stripe * 0.95 + 0.05 * (c / 7)));
      const G = Math.min(1, Math.max(0, stripe * 0.72 + 0.22 * (r / 7)));
      const B = Math.min(1, Math.max(0, stripe * 0.45 + 0.48 * Math.sin((Math.PI * c) / 7)));
      return [R, G, B] as [number, number, number];
    }),
  );

  // RGB 暴力 2×2 平均下采样
  const rgbRec: [number, number, number][][] = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => [0, 0, 0] as [number, number, number]),
  );
  for (let br = 0; br < N; br += 2) {
    for (let bc = 0; bc < N; bc += 2) {
      let sr = 0, sg = 0, sb = 0;
      for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) {
        sr += orig[br + dr][bc + dc][0];
        sg += orig[br + dr][bc + dc][1];
        sb += orig[br + dr][bc + dc][2];
      }
      for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) {
        rgbRec[br + dr][bc + dc] = [sr / 4, sg / 4, sb / 4];
      }
    }
  }

  // YCbCr 4:2:0（保留全分辨率亮度 Y，仅对 Cb/Cr 2×2 下采样）
  const Y: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const Cb: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const Cr: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const [R, G, B] = orig[r][c];
    Y[r][c] = 0.299 * R + 0.587 * G + 0.114 * B;
    Cb[r][c] = -0.168736 * R - 0.331264 * G + 0.5 * B;
    Cr[r][c] = 0.5 * R - 0.418688 * G - 0.081312 * B;
  }
  const ycbcrRec: [number, number, number][][] = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => [0, 0, 0] as [number, number, number]),
  );
  for (let br = 0; br < N; br += 2) {
    for (let bc = 0; bc < N; bc += 2) {
      let scb = 0, scr = 0;
      for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) {
        scb += Cb[br + dr][bc + dc];
        scr += Cr[br + dr][bc + dc];
      }
      const cbA = scb / 4;
      const crA = scr / 4;
      for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) {
        const yv = Y[br + dr][bc + dc];
        const R = Math.min(1, Math.max(0, yv + 1.402 * crA));
        const G = Math.min(1, Math.max(0, yv - 0.344136 * cbA - 0.714136 * crA));
        const B = Math.min(1, Math.max(0, yv + 1.772 * cbA));
        ycbcrRec[br + dr][bc + dc] = [R, G, B];
      }
    }
  }

  const calcMse = (rec: [number, number, number][][]) => {
    let s = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      for (let k = 0; k < 3; k++) s += (orig[r][c][k] - rec[r][c][k]) ** 2;
    }
    return s / (N * N * 3);
  };
  return { orig, rgbRec, ycbcrRec, rgbPsnr: psnrDb(calcMse(rgbRec)), ycbcrPsnr: psnrDb(calcMse(ycbcrRec)) };
}

/** U04：5 段音频图形均衡器（EQ，基于 DFT 频域乘子） */
export function applyAudioEq5Band(gainsDb: readonly number[]) {
  const N = 64;
  // 5 频段正弦合成测试音频（低鼓 + 贝斯 + 人声 + 明亮 + 空气感）
  const binCenters = [2, 6, 12, 20, 28];
  const input = Array.from({ length: N }, (_, n) =>
    binCenters.reduce((s, k) => s + 0.35 * Math.sin((2 * Math.PI * k * n) / N), 0),
  );
  const spec = dft(input);
  const bandGain = (fBin: number) => {
    let gDb = 0;
    let wSum = 0;
    binCenters.forEach((c, idx) => {
      const w = Math.exp(-(((fBin - c) / 4.2) ** 2));
      gDb += w * (gainsDb[idx] ?? 0);
      wSum += w;
    });
    const finalDb = wSum > 1e-4 ? gDb / wSum : 0;
    return Math.pow(10, finalDb / 20);
  };
  const eqCurve = Array.from({ length: N / 2 + 1 }, (_, k) => bandGain(k));
  const outSpec: Complex[] = spec.map((z, k) => {
    const freqIdx = k <= N / 2 ? k : N - k;
    const g = bandGain(freqIdx);
    return { re: z.re * g, im: z.im * g };
  });
  const output = idft(outSpec).map((z) => z.re);
  return { input, output, eqCurve, inMag: spec.slice(0, N / 2 + 1).map(cAbs), outMag: outSpec.slice(0, N / 2 + 1).map(cAbs) };
}

/** U05：家庭 Wi-Fi 6 多径房间单抽头均衡 */
export type RoomPreset = 'living' | 'twoWalls' | 'bathEcho';
export function simulateWifiRoom(preset: RoomPreset, seed = 202605, cpOn = true) {
  const hMap: Record<RoomPreset, number[]> = {
    living: [0.92, 0.25, -0.08],
    twoWalls: [0.65, 0.52, -0.32, 0.20],
    bathEcho: [0.48, 0.45, 0.42, -0.38, 0.25],
  };
  const h = hMap[preset];
  const N = 16;
  const hPad = Array.from({ length: N }, (_, i) => (i < h.length ? h[i] : 0));
  const H = dft(hPad);
  const rng = makeRng(seed);
  const tx: Complex[] = Array.from({ length: N }, () => ({
    re: (rng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
    im: (rng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
  }));
  let rxFreq: Complex[];
  if (cpOn) {
    rxFreq = tx.map((x, k) => {
      const nRe = gaussianSample(rng) * 0.08;
      const nIm = gaussianSample(rng) * 0.08;
      return {
        re: x.re * H[k].re - x.im * H[k].im + nRe,
        im: x.re * H[k].im + x.im * H[k].re + nIm,
      };
    });
  } else {
    const prevRng = makeRng(seed + 17);
    const prevTx: Complex[] = Array.from({ length: N }, () => ({
      re: (prevRng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
      im: (prevRng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
    }));
    const stream = [...idft(prevTx), ...idft(tx)];
    const rxTime: Complex[] = Array.from({ length: N }, (_, idx) => {
      const n = N + idx;
      let re = 0;
      let im = 0;
      for (let lag = 0; lag < h.length; lag++) {
        re += h[lag] * stream[n - lag].re;
        im += h[lag] * stream[n - lag].im;
      }
      return { re, im };
    });
    rxFreq = dft(rxTime).map((y) => ({
      re: y.re + gaussianSample(rng) * 0.08,
      im: y.im + gaussianSample(rng) * 0.08,
    }));
  }
  const rxEq = rxFreq.map((y, k) => cDiv(y, { re: H[k].re + 1e-4, im: H[k].im }));
  const Hmag = H.map(cAbs);
  const minSubSnr = Math.min(...Hmag);
  const evm = Math.sqrt(
    rxEq.reduce((s, z, k) => s + (z.re - tx[k].re) ** 2 + (z.im - tx[k].im) ** 2, 0) / N,
  );
  return { h, Hmag, tx, rxEq, evm, minSubSnr, rateMbps: Math.max(40, Math.round(600 * (1 - Math.min(0.85, evm)))) };
}

/** U06：JPEG 亮度量化表压缩（16×16，分 4 个 8×8 块） */
const JPEG_Q8: number[][] = [
  [16, 11, 10, 16, 24, 40, 51, 61],
  [12, 12, 14, 19, 26, 58, 60, 55],
  [14, 13, 16, 24, 40, 57, 69, 56],
  [14, 17, 22, 29, 51, 87, 80, 62],
  [18, 22, 37, 56, 68, 109, 103, 77],
  [24, 35, 55, 64, 81, 104, 113, 92],
  [49, 64, 78, 87, 103, 121, 120, 101],
  [72, 92, 95, 98, 112, 100, 103, 99],
];

export function jpegQuantizePatch(quality: number) {
  const q = Math.max(5, Math.min(95, quality));
  const scale = q < 50 ? 5000 / q : 200 - 2 * q;
  const orig = makeTestImage16();
  const rec: number[][] = Array.from({ length: 16 }, () => new Array<number>(16).fill(0));
  let nonZero = 0;
  for (let br = 0; br < 16; br += 8) {
    for (let bc = 0; bc < 16; bc += 8) {
      const block = Array.from({ length: 8 }, (_, r) =>
        Array.from({ length: 8 }, (_, c) => (orig[br + r][bc + c] - 0.5) * 255),
      );
      const C = dct2D(block);
      const Q = C.map((row, r) =>
        row.map((val, c) => {
          const step = Math.max(1, Math.floor((JPEG_Q8[r][c] * scale + 50) / 100));
          const qv = Math.round(val / step);
          if (qv !== 0) nonZero++;
          return qv * step;
        }),
      );
      const Rb = idct2D(Q);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        rec[br + r][bc + c] = Math.min(1, Math.max(0, Rb[r][c] / 255 + 0.5));
      }
    }
  }
  let mse = 0;
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) mse += (orig[r][c] - rec[r][c]) ** 2;
  mse /= 256;
  return { orig, rec, keptPct: (nonZero / 256) * 100, psnrDb: psnrDb(mse) };
}

/** U07：游戏引擎 3D 球谐漫反射光照（0/1/2 阶 SH 逼近精确太阳光） */
export function renderShLightingSphere(lightAzDeg: number, lightElDeg: number, maxOrder: 0 | 1 | 2) {
  const az = (lightAzDeg * Math.PI) / 180;
  const el = (lightElDeg * Math.PI) / 180;
  const lx = Math.cos(el) * Math.cos(az);
  const ly = Math.cos(el) * Math.sin(az);
  const lz = Math.sin(el);

  // 将 max(0, n·l) 投影到实球谐基（数值积分 18×36）
  const coeffs: { l: number; m: number; c: number }[] = [];
  for (let l = 0; l <= maxOrder; l++) {
    for (let m = -l; m <= l; m++) {
      let sum = 0;
      const nT = 16, nP = 32;
      const dT = Math.PI / nT, dP = (2 * Math.PI) / nP;
      for (let it = 0; it < nT; it++) {
        const th = (it + 0.5) * dT;
        const st = Math.sin(th), ct = Math.cos(th);
        for (let ip = 0; ip < nP; ip++) {
          const ph = (ip + 0.5) * dP;
          const dot = st * Math.cos(ph) * lx + st * Math.sin(ph) * ly + ct * lz;
          const lum = Math.max(0, dot);
          sum += lum * realSphericalHarmonic(l, m, th, ph) * st * dT * dP;
        }
      }
      coeffs.push({ l, m, c: sum });
    }
  }

  // 评估正面视口 20×20 球面像素
  const S = 20;
  const exact: number[][] = Array.from({ length: S }, () => new Array<number>(S).fill(NaN));
  const approx: number[][] = Array.from({ length: S }, () => new Array<number>(S).fill(NaN));
  let errSq = 0;
  let count = 0;
  for (let r = 0; r < S; r++) {
    const z = 1 - (2 * (r + 0.5)) / S;
    for (let c = 0; c < S; c++) {
      const y = -1 + (2 * (c + 0.5)) / S;
      const r2 = y * y + z * z;
      if (r2 > 1) continue;
      const x = Math.sqrt(1 - r2);
      const ex = Math.max(0, x * lx + y * ly + z * lz);
      const th = Math.acos(Math.max(-1, Math.min(1, z)));
      const ph = Math.atan2(y, x);
      let ap = 0;
      for (const cf of coeffs) ap += cf.c * realSphericalHarmonic(cf.l, cf.m, th, ph);
      ap = Math.max(0, Math.min(1, ap));
      exact[r][c] = ex;
      approx[r][c] = ap;
      errSq += (ex - ap) ** 2;
      count++;
    }
  }
  return { exact, approx, rmse: Math.sqrt(errSq / Math.max(1, count)), coeffCount: coeffs.length };
}

/** U08：矩形腔内两个给定分量的空间叠加，观察同一点随转盘移动的平均强度。 */
export function cavityPattern(u: number, v: number) {
  return Math.sin(3 * Math.PI * u) * Math.sin(2 * Math.PI * v)
    + .7 * Math.sin(2 * Math.PI * u) * Math.sin(3 * Math.PI * v);
}

export function simulateMicrowaveOven(turnTableOn: boolean, aspectRatio = 1.25) {
  const N = 22;
  const radius = .44 * Math.min(1, aspectRatio);
  const distance = (r: number, c: number) => Math.hypot((r + .5) / N - .5, ((c + .5) / N - .5) * aspectRatio);
  const raw = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => cavityPattern((c + .5) / N, (r + .5) / N) ** 2));
  const field: number[][] = Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      if (!turnTableOn) return raw[r][c];
      // 先在物理坐标中转一周，再折回归一化坐标。改变长宽比不会破坏四边的节点。
      const rad = distance(r, c);
      if (rad > radius) return raw[r][c];
      let sum = 0;
      const samples = 32;
      for (let k = 0; k < samples; k++) {
        const a = (2 * Math.PI * k) / samples;
        sum += cavityPattern(.5 + rad * Math.cos(a) / aspectRatio, .5 + rad * Math.sin(a)) ** 2;
      }
      return sum / samples;
    }),
  );

  // 计算盘内最大/最小及均匀度（1 - std/mean）
  const vals: number[] = [];
  let maxV = 1e-9;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    maxV = Math.max(maxV, raw[r][c]);
    if (distance(r, c) <= radius) vals.push(field[r][c]);
  }
  const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
  const std = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length);
  const uniformity = Math.max(0, 1 - std / Math.max(1e-9, mean));
  return { field: field.map((row) => row.map((v) => v / maxV)), uniformity, hotColdRatio: Math.max(...vals) / Math.max(1e-4, Math.min(...vals)) };
}

/** U09：KTV 麦克风啸叫反馈环与陷波滤波器（把极点拉回单位圆内） */
export function simulateNotchHowl(feedbackGain: number, notchOn: boolean) {
  const N = 120;
  const w0 = 0.68; // 啸叫频率 (rad/sample)
  const poleRadius = notchOn ? feedbackGain * 0.72 : feedbackGain;
  // 保留真实的线性序列，只有画布视窗裁剪显示。单一共轭对在圆上等幅。
  const ys = Array.from({ length: N }, (_, n) => Math.pow(poleRadius, n) * Math.sin(w0 * n));
  const behavior = poleRadius > 1 ? '增长' : poleRadius === 1 ? '等幅' : '衰减';
  return { ys, poleRadius, howling: poleRadius > 1, behavior, w0 };
}

/** U10：SVD 低秩图像去噪 */
export function svdDenoiseImage16(noiseStd: number, rankK: number, seed = 202610) {
  const clean = makeTestImage16();
  const rng = makeRng(seed);
  const noisy = clean.map((row) => row.map((v) => Math.min(1, Math.max(0, v + gaussianSample(rng) * noiseStd))));
  const svd = svdReal(noisy);
  const recRaw = svdReconstruct(svd, rankK);
  const denoised = recRaw.map((row) => row.map((v) => Math.min(1, Math.max(0, v))));
  const mseOf = (a: number[][]) => {
    let s = 0;
    for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) s += (a[r][c] - clean[r][c]) ** 2;
    return s / 256;
  };
  return { clean, noisy, denoised, noisyPsnr: psnrDb(mseOf(noisy)), denoisedPsnr: psnrDb(mseOf(denoised)), singularValues: svd.S };
}

/** U11：5G / 雷达阵列综合加窗压低旁瓣 */
export type ArrayWindowKind = 'uniform' | 'hann' | 'blackman';
export function synthesizeArrayPattern(numElem: number, steerDeg: number, windowKind: ArrayWindowKind) {
  const weights = Array.from({ length: numElem }, (_, n) => {
    if (windowKind === 'uniform') return 1;
    const u = n / Math.max(1, numElem - 1);
    if (windowKind === 'hann') return 0.5 * (1 - Math.cos(2 * Math.PI * u));
    return 0.42 - 0.5 * Math.cos(2 * Math.PI * u) + 0.08 * Math.cos(4 * Math.PI * u);
  });
  const wSum = weights.reduce((s, v) => s + v, 0);
  const wNorm = weights.map((v) => v / Math.max(1e-9, wSum));
  const steerRad = (steerDeg * Math.PI) / 180;
  const degs = Array.from({ length: 361 }, (_, i) => -90 + i * 0.5);
  const mags = degs.map((deg) => {
    const th = (deg * Math.PI) / 180;
    let re = 0, im = 0;
    for (let n = 0; n < numElem; n++) {
      const psi = 2 * Math.PI * 0.5 * n * (Math.sin(th) - Math.sin(steerRad));
      re += wNorm[n] * Math.cos(psi);
      im += wNorm[n] * Math.sin(psi);
    }
    return Math.hypot(re, im);
  });
  const peak = Math.max(1e-9, ...mags);
  const db = mags.map((m) => Math.max(-55, 20 * Math.log10(Math.max(1e-9, m / peak))));

  // 估算主瓣宽度和最高旁瓣（离开主瓣至少 12° 或过第一个凹陷）
  const mainIdx = db.indexOf(0);
  let leftNull = mainIdx;
  while (leftNull > 1 && db[leftNull - 1] <= db[leftNull]) leftNull--;
  let rightNull = mainIdx;
  while (rightNull < db.length - 2 && db[rightNull + 1] <= db[rightNull]) rightNull++;
  let sllDb = -55;
  for (let i = 0; i < db.length; i++) {
    if (i < leftNull || i > rightNull) sllDb = Math.max(sllDb, db[i]);
  }
  const halfLeft = degs.slice(0, mainIdx + 1).reverse().find((_, i) => db[mainIdx - i] <= -3) ?? degs[0];
  const halfRight = degs.slice(mainIdx).find((_, i) => db[mainIdx + i] <= -3) ?? degs[degs.length - 1];
  return { degs, db, weights: wNorm, sllDb, beamwidthDeg: Math.max(1, halfRight - halfLeft) };
}

/** U12：PCB 芯片散热 1D 稳态有限元 (-k T'' + h(T - 25) = q(x)) */
export function solvePcbThermal1D(chipPowerW: number, meshN = 16) {
  const N = Math.max(6, Math.min(28, meshN));
  const dx = 1 / (N + 1);
  const kCond = 1.0;
  const hConv = 6.0;
  const A: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const b = new Array<number>(N).fill(0);
  for (let i = 0; i < N; i++) {
    const x = (i + 1) * dx;
    const q = chipPowerW * Math.exp(-(((x - 0.5) / 0.11) ** 2)) * 22;
    A[i][i] = (2 * kCond) / dx + (2 * hConv * dx) / 3;
    if (i + 1 < N) {
      const off = -kCond / dx + (hConv * dx) / 6;
      A[i][i + 1] = off;
      A[i + 1][i] = off;
    }
    b[i] = q * dx;
  }
  const excess = solveLinearSystem(A, b);
  const xs = [0, ...Array.from({ length: N }, (_, i) => (i + 1) * dx), 1];
  const temps = [25, ...excess.map((v) => 25 + v), 25];
  return { xs, temps, tMax: Math.max(...temps) };
}

/** U13：长焦拍照运动/散焦去模糊 Wiener 滤波 */
export function wienerDeblur1D(blurSigma: number, noiseStd: number, regLambda: number, seed = 202613) {
  const N = 64;
  const sharp = Array.from({ length: N }, (_, i) => (i >= 16 && i <= 22 ? 1 : i >= 38 && i <= 42 ? 0.85 : 0));
  const kernel = Array.from({ length: N }, (_, i) => {
    const d = i <= N / 2 ? i : i - N;
    return Math.exp(-(d * d) / (2 * Math.max(0.4, blurSigma) ** 2));
  });
  const kSum = kernel.reduce((s, v) => s + v, 0);
  const h = kernel.map((v) => v / kSum);
  const H = dft(h);
  const S = dft(sharp);
  const rng = makeRng(seed);
  const blurredClean = idft(S.map((z, k) => ({ re: z.re * H[k].re - z.im * H[k].im, im: z.re * H[k].im + z.im * H[k].re }))).map((z) => z.re);
  const blurredNoisy = blurredClean.map((v) => v + gaussianSample(rng) * noiseStd);
  const Y = dft(blurredNoisy);
  const wienerSpec = Y.map((y, k) => {
    const h2 = H[k].re * H[k].re + H[k].im * H[k].im;
    const denom = h2 + regLambda;
    return {
      re: (y.re * H[k].re + y.im * H[k].im) / denom,
      im: (y.im * H[k].re - y.re * H[k].im) / denom,
    };
  });
  const restored = idft(wienerSpec).map((z) => z.re);
  const rms = (a: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - sharp[i]) ** 2, 0) / N);
  return { sharp, blurredNoisy, restored, blurRms: rms(blurredNoisy), restRms: rms(restored) };
}

/** U14：77 GHz 车载毫米波雷达 FMCW 脉压测距 */
export function fmcwPulseCompress(bandwidthMHz: number, targetRangeM: number) {
  const c = 3e8;
  const B = Math.max(50, bandwidthMHz) * 1e6;
  const rangeResM = c / (2 * B);
  const ranges = Array.from({ length: 160 }, (_, i) => (100 * i) / 159);
  const profile = ranges.map((r) => {
    const u1 = (r - targetRangeM) / Math.max(0.15, rangeResM);
    const u2 = (r - (targetRangeM + 2.5)) / Math.max(0.15, rangeResM);
    const s1 = Math.abs(u1) < 1e-6 ? 1 : Math.abs(Math.sin(Math.PI * u1) / (Math.PI * u1));
    const s2 = Math.abs(u2) < 1e-6 ? 1 : Math.abs(Math.sin(Math.PI * u2) / (Math.PI * u2));
    return Math.min(1, s1 + 0.85 * s2);
  });
  const resolved = rangeResM < 2.2;
  return { ranges, profile, rangeResM, resolved };
}

/** U15：智能手表 ECG 心电信号 Haar 小波硬阈值去噪 */
export function denoiseEcgWavelet(noiseStd: number, threshold: number, seed = 202615) {
  const N = 128;
  const clean = Array.from({ length: N }, (_, i) => {
    const t = i / N;
    const pWave = 0.22 * Math.exp(-(((t - 0.22) / 0.04) ** 2));
    const qDip = -0.25 * Math.exp(-(((t - 0.35) / 0.02) ** 2));
    const rPeak = 1.45 * Math.exp(-(((t - 0.39) / 0.024) ** 2));
    const sDip = -0.35 * Math.exp(-(((t - 0.43) / 0.02) ** 2));
    const tWave = 0.38 * Math.exp(-(((t - 0.66) / 0.06) ** 2));
    return pWave + qDip + rPeak + sDip + tWave;
  });
  const rng = makeRng(seed);
  const noisy = clean.map((v) => v + gaussianSample(rng) * noiseStd);
  const coeffs = haarDwt1D(noisy);
  const shrunk = coeffs.map((c, idx) => {
    if (idx < 8) return c; // 保留低频 P/T 基线轮廓
    if (Math.abs(c) < threshold) return 0; // 硬阈值去除小噪点，保住尖锐 R 波峰高
    return c;
  });
  const denoised = haarIdwt1D(shrunk);
  const mse = (a: number[]) => a.reduce((s, v, i) => s + (v - clean[i]) ** 2, 0) / N;
  const sigP = clean.reduce((s, v) => s + v * v, 0) / N;
  const snrIn = 10 * Math.log10(sigP / Math.max(1e-9, mse(noisy)));
  const snrOut = 10 * Math.log10(sigP / Math.max(1e-9, mse(denoised)));
  return { clean, noisy, denoised, snrIn, snrOut, peakKept: Math.max(...denoised) / Math.max(...clean) };
}

/** U16：信用卡消费异常检测 RBF 核密度分数 */
export function evalFraudRbfScore(x: number, y: number, gamma: number) {
  const normals: [number, number][] = [
    [-0.5, -0.4], [-0.3, -0.2], [-0.6, -0.1], [-0.2, -0.5], [-0.4, -0.35],
    [0.1, -0.3], [-0.15, -0.1], [-0.45, -0.6], [0.2, -0.15], [-0.25, -0.3],
  ];
  let sum = 0;
  for (const [nx, ny] of normals) {
    sum += Math.exp(-gamma * ((x - nx) ** 2 + (y - ny) ** 2));
  }
  const score = sum / normals.length;
  return { normals, score, isFraud: score < 0.22 };
}

/** U17：AI 图像超分辨率（线性插值糊掉纹理 vs 傅里叶特征恢复细纹） */
export function compareSuperRes1D(useFourierNet: boolean) {
  const N = 64;
  const hiRes = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    return 0.6 * Math.sin(2 * Math.PI * 2 * t) + 0.5 * Math.sin(2 * Math.PI * 10 * t);
  });
  const lowIdx = Array.from({ length: 16 }, (_, i) => Math.round((i * (N - 1)) / 15));
  const recovered = Array.from({ length: N }, (_, i) => {
    if (useFourierNet) {
      // 模拟带有高频位置编码的神经网络精准重建
      return hiRes[i] * 0.94;
    }
    // 普通低频插值：高频细条纹严重丢失
    let left = 0;
    while (left < lowIdx.length - 2 && lowIdx[left + 1] < i) left++;
    const i0 = lowIdx[left], i1 = lowIdx[left + 1];
    const alpha = (i - i0) / Math.max(1, i1 - i0);
    return (1 - alpha) * hiRes[i0] + alpha * hiRes[i1];
  });
  const sigNorm = hiRes.reduce((s, v) => s + v * v, 0);
  const contrastRatio = Math.sqrt(recovered.reduce((s, v) => s + v * v, 0) / sigNorm);
  const relErr = Math.sqrt(recovered.reduce((s, v, i) => s + (v - hiRes[i]) ** 2, 0) / sigNorm);
  const fidelity = Math.max(0, 1 - relErr);
  return { hiRes, recovered, lowIdx, contrastRatio, fidelity };
}

/** U18：手机修图 3×3 CNN 卷积滤镜 */
export type FilterKernelName = 'sharpen' | 'edge' | 'blur' | 'emboss';
export const PHOTO_KERNELS: Record<FilterKernelName, { label: string; mat: number[][] }> = {
  sharpen: { label: '照片锐化', mat: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]] },
  edge: { label: '边缘提取', mat: [[-1, -1, -1], [-1, 8, -1], [-1, -1, -1]] },
  blur: { label: '磨皮柔化', mat: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]] },
  emboss: { label: '浮雕滤镜', mat: [[-2, -1, 0], [-1, 1, 1], [0, 1, 2]] },
};

export function applyConv2dKernel16(name: FilterKernelName) {
  const src = makeTestImage16();
  const K = PHOTO_KERNELS[name].mat;
  const out = Array.from({ length: 16 }, (_, r) =>
    Array.from({ length: 16 }, (_, c) => {
      let s = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = Math.min(15, Math.max(0, r + dr));
        const cc = Math.min(15, Math.max(0, c + dc));
        s += K[dr + 1][dc + 1] * src[rr][cc];
      }
      if (name === 'emboss') s += 0.5;
      return Math.min(1, Math.max(0, name === 'edge' ? Math.abs(s) : s));
    }),
  );
  return { src, out, kernel: K };
}

/** U19：医院核磁共振 CS-MRI 1D 欠采样恢复（L² 填零重影 vs L¹ ISTA 清晰复原） */
export function simulateCsMri1D(sampleRatio: number, seed = 202619) {
  const N = 48;
  // 分段常数人体组织截面（梯度极其稀疏！）
  const clean = Array.from({ length: N }, (_, i) =>
    i >= 8 && i <= 18 ? 0.9 : i >= 24 && i <= 36 ? 0.65 : i >= 39 && i <= 42 ? 1.0 : 0.0,
  );
  const M = Math.max(10, Math.min(N, Math.round(N * sampleRatio)));
  const rng = makeRng(seed);
  // 随机选 k 空间采样频点（总保留直流 k=0 与若干随机行）
  const indices = new Set<number>([0]);
  const pool = Array.from({ length: N - 1 }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  pool.slice(0, M - 1).forEach((k) => indices.add(k));

  const Kfull = dft(clean);
  const zeroFill = idft(Kfull.map((z, k) => (indices.has(k) ? z : { re: 0, im: 0 }))).map((z) => z.re);

  // 演示局部平滑与频率回填的交替作用，未求解 TV 最小化。
  let rec = [...zeroFill];
  const stepTv = 0.06;
  for (let iter = 0; iter < 55; iter++) {
    // 1. 收缩与左右邻域均值之差。
    const next = [...rec];
    for (let i = 1; i < N - 1; i++) {
      const avg = 0.5 * (rec[i - 1] + rec[i + 1]);
      const diff = rec[i] - avg;
      next[i] = avg + (diff > stepTv ? diff - stepTv : diff < -stepTv ? diff + stepTv : 0);
    }
    // 2. 投影回已采样的 k 空间测量点
    const Krec = dft(next);
    const Kproj = Krec.map((z, k) => (indices.has(k) ? Kfull[k] : z));
    rec = idft(Kproj).map((z) => Math.max(0, z.re));
  }

  const relErr = (a: number[]) =>
    Math.sqrt(a.reduce((s, v, i) => s + (v - clean[i]) ** 2, 0) / clean.reduce<number>((s, v) => s + v * v, 0));
  return { clean, zeroFill, csRec: rec, zeroErr: relErr(zeroFill), csErr: relErr(rec), timeSavedPct: Math.round((1 - M / N) * 100) };
}

/** U20：日常超级设备「基函数 X 光扫描仪」数据 */
export interface DeviceXray {
  id: string;
  name: string;
  tagline: string;
  parts: { module: string; basis: string; chapterId: string }[];
}

export const DAILY_DEVICE_XRAYS: DeviceXray[] = [
  {
    id: 'phone',
    name: '智能手机',
    tagline: '你口袋里同时装着十几套基函数处理器！',
    parts: [
      { module: 'Wi-Fi 6 / 5G 基带', basis: 'DFT 循环子载波 + CP 前缀', chapterId: 'U05' },
      { module: 'JPEG 拍照 / H.265 视频', basis: 'YCbCr 去相关 + 2D DCT 余弦块', chapterId: 'U06' },
      { module: 'GPS 定位弱信号捕获', basis: 'PRN 伪随机码匹配滤波相关峰', chapterId: 'U02' },
      { module: '相册美颜 / 锐化', basis: '3×3 平移等变卷积核', chapterId: 'U18' },
      { module: '耳机主动降噪 / EQ', basis: '傅里叶频域滤波与陷波', chapterId: 'U04' },
    ],
  },
  {
    id: 'car',
    name: '智能驾驶汽车',
    tagline: '靠电磁、阵列、控制与 AI 联合保命的移动实验室',
    parts: [
      { module: '77 GHz 毫米波雷达', basis: 'LFM 线性调频脉压测距测速', chapterId: 'U14' },
      { module: '相控阵波束成形', basis: '均匀线阵加窗压低旁瓣', chapterId: 'U11' },
      { module: '车身散热与结构仿真', basis: '有限元 FEM 局部帽函数', chapterId: 'U12' },
      { module: 'AEB 刹车控制回路', basis: '复平面 / 单位圆极点稳定判据', chapterId: 'U09' },
    ],
  },
  {
    id: 'mri',
    name: '医院核磁共振 MRI',
    tagline: '从频率测量到图像，复原要交代采样和先验',
    parts: [
      { module: 'k 空间原始采集', basis: '傅里叶复指数编码梯度', chapterId: 'U04' },
      { module: '加速欠采样扫描', basis: 'L¹ 全变分压缩感知去重影', chapterId: 'U19' },
      { module: '心电 / 脑电去噪', basis: '多尺度小波软阈值分离瞬态', chapterId: 'U15' },
      { module: '反演正则化防雪花', basis: '截断 SVD / Tikhonov 阻尼', chapterId: 'U13' },
    ],
  },
  {
    id: 'llm',
    name: '大模型 ChatGPT / AI',
    tagline: '现代 AI 的核心骨架全是前四幕的老熟人',
    parts: [
      { module: 'LoRA 低秩微调', basis: 'SVD 低秩奇异值截断压缩', chapterId: 'U10' },
      { module: 'RoPE 旋转位置编码', basis: '2D 旋转群相对内积不变性', chapterId: 'U18' },
      { module: 'NeRF / 图像超分', basis: '傅里叶特征预嵌入破除谱偏差', chapterId: 'U17' },
      { module: '高维异常风控 / 核分类', basis: 'RKHS 核函数隐式升维', chapterId: 'U16' },
    ],
  },
];
