/**
 * 多媒体（图片 / 视频 / 音频）高清对比与五幕综合大实验纯 TypeScript 数值引擎
 * 零 DOM 依赖，所有变换均严格基于本教材的基函数方法（BT.601 换基、8×8 DCT-II、
 * Radix-2 FFT、SVD 低秩分解、3×3 卷积、Wiener 滤波、Haar 小波与 2D 压缩感知 TV-POCS）。
 */
import { makeRng, realSphericalHarmonic, svdReal, svdReconstruct, type Complex, type SVDResult } from './common';
import { PHOTO_KERNELS, type FilterKernelName } from './everydayCases';
import { haarDwt1D, haarIdwt1D } from './u15';
import { recoverFromMeans } from './patchRecovery';

export interface RgbImage {
  width: number;
  height: number;
  data: Float32Array; // 长度 width * height * 3，RGB ∈ [0, 1]
}

export type SceneName = 'citySunset' | 'stripeBoard';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export function gaussianSample(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function createRgbImage(width: number, height: number): RgbImage {
  return { width, height, data: new Float32Array(width * height * 3) };
}

export function setPx(img: RgbImage, x: number, y: number, r: number, g: number, b: number): void {
  const idx = (y * img.width + x) * 3;
  img.data[idx] = clamp01(r);
  img.data[idx + 1] = clamp01(g);
  img.data[idx + 2] = clamp01(b);
}

/** 计算两张同尺寸 RGB 图的 PSNR（dB） */
export function computeRgbPsnr(a: RgbImage, b: RgbImage): number {
  const n = Math.min(a.data.length, b.data.length);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const d = a.data[i] - b.data[i];
    sum += d * d;
  }
  const mse = sum / Math.max(1, n);
  return mse < 1e-12 ? 99 : 10 * Math.log10(1 / mse);
}

/** 生成放大后的误差热力图（深蓝 = 0 误差 → 橙红 → 亮黄 = 大误差） */
export function computeDiffHeatImage(a: RgbImage, b: RgbImage, gain = 4): RgbImage {
  const out = createRgbImage(a.width, a.height);
  const pxCount = a.width * a.height;
  for (let p = 0; p < pxCount; p++) {
    const i = p * 3;
    const e = clamp01(((Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2])) / 3) * gain);
    // 清晰高对比热力配色
    const r = clamp01(e < 0.35 ? 0.06 + (e / 0.35) * 0.72 : e < 0.7 ? 0.78 + ((e - 0.35) / 0.35) * 0.22 : 1.0);
    const g = clamp01(e < 0.35 ? 0.1 + (e / 0.35) * 0.18 : e < 0.7 ? 0.28 + ((e - 0.35) / 0.35) * 0.5 : 0.78 + ((e - 0.7) / 0.3) * 0.22);
    const bl = clamp01(e < 0.35 ? 0.28 + (e / 0.35) * 0.15 : e < 0.7 ? 0.43 - ((e - 0.35) / 0.35) * 0.35 : 0.08 + ((e - 0.7) / 0.3) * 0.32);
    out.data[i] = r;
    out.data[i + 1] = g;
    out.data[i + 2] = bl;
  }
  return out;
}

/** 迭代 Radix-2 FFT（原地加速，长度必须是 2 的幂） */
export function fftRadix2(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i]; re[i] = re[j]; re[j] = tr;
      const ti = im[i]; im[i] = im[j]; im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len;
    const wlenR = Math.cos(ang);
    const wlenI = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let wr = 1;
      let wi = 0;
      for (let j = 0; j < half; j++) {
        const uIdx = i + j;
        const vIdx = uIdx + half;
        const ur = re[uIdx];
        const ui = im[uIdx];
        const vr = re[vIdx] * wr - im[vIdx] * wi;
        const vi = re[vIdx] * wi + im[vIdx] * wr;
        re[uIdx] = ur + vr;
        im[uIdx] = ui + vi;
        re[vIdx] = ur - vr;
        im[vIdx] = ui - vi;
        const nwr = wr * wlenR - wi * wlenI;
        wi = wr * wlenI + wi * wlenR;
        wr = nwr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/** 预计算 8 点正交 DCT-II 矩阵，加速 JPEG / 视频分块变换 */
const DCT8: Float64Array = (() => {
  const m = new Float64Array(64);
  for (let u = 0; u < 8; u++) {
    const alpha = u === 0 ? Math.SQRT1_2 * 0.5 : 0.5;
    for (let x = 0; x < 8; x++) {
      m[u * 8 + x] = alpha * Math.cos(((2 * x + 1) * u * Math.PI) / 16);
    }
  }
  return m;
})();

function dct8x8(block: Float64Array, out: Float64Array, tmp: Float64Array): void {
  // tmp = DCT8 * block
  for (let r = 0; r < 8; r++) {
    const r8 = r * 8;
    for (let c = 0; c < 8; c++) {
      let s = 0;
      for (let k = 0; k < 8; k++) s += DCT8[r8 + k] * block[k * 8 + c];
      tmp[r8 + c] = s;
    }
  }
  // out = tmp * DCT8^T
  for (let r = 0; r < 8; r++) {
    const r8 = r * 8;
    for (let c = 0; c < 8; c++) {
      const c8 = c * 8;
      let s = 0;
      for (let k = 0; k < 8; k++) s += tmp[r8 + k] * DCT8[c8 + k];
      out[r8 + c] = s;
    }
  }
}

function idct8x8(coeff: Float64Array, out: Float64Array, tmp: Float64Array): void {
  // tmp = DCT8^T * coeff
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      let s = 0;
      for (let k = 0; k < 8; k++) s += DCT8[k * 8 + r] * coeff[k * 8 + c];
      tmp[r * 8 + c] = s;
    }
  }
  // out = tmp * DCT8
  for (let r = 0; r < 8; r++) {
    const r8 = r * 8;
    for (let c = 0; c < 8; c++) {
      let s = 0;
      for (let k = 0; k < 8; k++) s += tmp[r8 + k] * DCT8[k * 8 + c];
      out[r8 + c] = s;
    }
  }
}

const JPEG_Q_LUMA = [
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];

const JPEG_Q_CHROMA = [
  17, 18, 24, 47, 99, 99, 99, 99,
  18, 21, 26, 66, 99, 99, 99, 99,
  24, 26, 56, 99, 99, 99, 99, 99,
  47, 66, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
  99, 99, 99, 99, 99, 99, 99, 99,
];

function jpegScaleFactor(quality: number): number {
  const q = Math.max(5, Math.min(98, quality));
  return q < 50 ? 5000 / q : 200 - 2 * q;
}

function buildQuantTable(base: readonly number[], quality: number): Float64Array {
  const s = jpegScaleFactor(quality);
  const out = new Float64Array(64);
  for (let i = 0; i < 64; i++) {
    out[i] = Math.max(1, Math.floor((base[i] * s + 50) / 100)) / 255;
  }
  return out;
}

/** ITU-R BT.601 RGB ↔ YCbCr 转换 */
export function rgbToYcbcr(r: number, g: number, b: number): [number, number, number] {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 0.5 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 0.5 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cb, cr];
}

export function ycbcrToRgb(y: number, cb: number, cr: number): [number, number, number] {
  const cbd = cb - 0.5;
  const crd = cr - 0.5;
  return [
    clamp01(y + 1.402 * crd),
    clamp01(y - 0.344136 * cbd - 0.714136 * crd),
    clamp01(y + 1.772 * cbd),
  ];
}

/**
 * 程序化高清彩色测试场景（一眼就能看清锐利建筑窗户、文字条纹、色块与渐变）
 */
export function generateSceneImage(width: number, height: number, scene: SceneName): RgbImage {
  const img = createRgbImage(width, height);
  for (let y = 0; y < height; y++) {
    const v = y / Math.max(1, height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / Math.max(1, width - 1);
      if (scene === 'stripeBoard') {
        let r = 0.12, g = 0.16, b = 0.22;
        if (v < 0.36) {
          // 顶部：彩条测试卡 + 锐利亮暗竖条纹
          if (u < 0.5) {
            const stripe = Math.floor(u * 48) % 2 === 0 ? 0.94 : 0.12;
            r = stripe * 0.98;
            g = stripe * 0.88;
            b = stripe * 0.72;
          } else if (u < 0.67) {
            r = 0.95; g = 0.18; b = 0.22;
          } else if (u < 0.83) {
            r = 0.1; g = 0.82; b = 0.92;
          } else {
            r = 0.98; g = 0.82; b = 0.12;
          }
        } else if (v < 0.72) {
          // 中部：同心圆波纹 + 高频斜条纹
          if (u < 0.52) {
            const dx = u - 0.26;
            const dy = (v - 0.54) * (height / width);
            const dist = Math.hypot(dx, dy);
            const ring = Math.sin(dist * 90) > 0 ? 0.92 : 0.12;
            r = ring * (0.35 + 0.65 * (1 - dist * 2.2));
            g = ring * 0.86;
            b = 0.15 + 0.8 * ring;
          } else {
            const diag = Math.floor((u + v) * 34) % 2 === 0 ? 0.95 : 0.1;
            r = diag * 0.22 + (1 - diag) * 0.92;
            g = diag * 0.92 + (1 - diag) * 0.24;
            b = diag * 0.85 + (1 - diag) * 0.18;
          }
        } else {
          // 底部：平滑渐变 + 锐利小方格棋盘
          if (u < 0.55) {
            r = 0.1 + 0.85 * (u / 0.55);
            g = 0.25 + 0.65 * Math.sin(Math.PI * (u / 0.55));
            b = 0.9 - 0.75 * (u / 0.55);
          } else {
            const chk = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0 ? 0.96 : 0.08;
            r = chk; g = chk * 0.94; b = chk * 0.88;
          }
        }
        // 分隔线
        if (Math.abs(v - 0.36) < 0.015 || Math.abs(v - 0.72) < 0.015 || Math.abs(u - 0.5) < 0.01) {
          r = 0.98; g = 0.98; b = 0.98;
        }
        setPx(img, x, y, r, g, b);
        continue;
      }

      // 'citySunset'：暖色晚霞 + 太阳 + 山峦 + 多彩高楼锐利窗格 + 霓虹牌 + 水面倒影
      let r = 0.12 + 0.82 * Math.pow(v, 0.85);
      let g = 0.16 + 0.42 * Math.pow(Math.min(1, v * 1.45), 1.2);
      let b = 0.48 - 0.24 * v + 0.2 * (1 - u);

      // 太阳与光晕
      const sx = u - 0.68;
      const sy = (v - 0.29) * (height / width);
      const sd = Math.hypot(sx, sy);
      if (sd < 0.13) {
        r = 1.0; g = 0.93 - sd * 1.4; b = 0.48 - sd * 1.6;
      } else if (sd < 0.32) {
        const glow = Math.pow(1 - (sd - 0.13) / 0.19, 2) * 0.45;
        r += glow; g += glow * 0.65; b += glow * 0.2;
      }

      // 远山
      const mnt = 0.54 - 0.13 * Math.sin(u * Math.PI * 1.7 + 0.4) - 0.06 * Math.sin(u * Math.PI * 4.5);
      if (v > mnt && v < 0.73) {
        r = 0.22; g = 0.17; b = 0.34;
      }

      // 建筑群（清晰矩形 + 亮窗格，最容易看出模糊/马赛克/锐化差异！）
      const buildings = [
        { x0: 0.04, x1: 0.17, top: 0.34, col: [0.14, 0.22, 0.36] },
        { x0: 0.19, x1: 0.31, top: 0.22, col: [0.2, 0.18, 0.34] },
        { x0: 0.33, x1: 0.45, top: 0.4, col: [0.12, 0.26, 0.38] },
        { x0: 0.47, x1: 0.59, top: 0.28, col: [0.24, 0.16, 0.32] },
        { x0: 0.75, x1: 0.86, top: 0.38, col: [0.16, 0.2, 0.36] },
        { x0: 0.88, x1: 0.97, top: 0.46, col: [0.18, 0.19, 0.3] },
      ];
      for (let bi = 0; bi < buildings.length; bi++) {
        const bd = buildings[bi];
        if (u >= bd.x0 && u <= bd.x1 && v >= bd.top && v < 0.74) {
          r = bd.col[0]; g = bd.col[1]; b = bd.col[2];
          // 锐利细窗格
          const lx = (u - bd.x0) / (bd.x1 - bd.x0);
          const ly = (v - bd.top) / (0.74 - bd.top);
          const colCell = Math.floor(lx * 6);
          const rowCell = Math.floor(ly * 11);
          const inWinX = (lx * 6 - colCell) > 0.24 && (lx * 6 - colCell) < 0.76;
          const inWinY = (ly * 11 - rowCell) > 0.26 && (ly * 11 - rowCell) < 0.74;
          if (inWinX && inWinY) {
            const lit = ((colCell * 7 + rowCell * 13 + bi * 5) % 5) !== 0;
            if (lit) {
              r = 0.99; g = 0.85 - 0.12 * ((colCell + bi) % 2); b = 0.38;
            }
          }
          // 高楼顶部红/青霓虹条纹招牌
          if (bi === 1 && v >= 0.24 && v <= 0.3 && u >= 0.205 && u <= 0.295) {
            const s = (Math.floor((u + v) * 65) % 2) === 0;
            r = s ? 0.98 : 0.12;
            g = s ? 0.22 : 0.94;
            b = s ? 0.38 : 0.96;
          }
        }
      }

      // 水面 + 倒影波纹
      if (v >= 0.74) {
        const wv = (v - 0.74) / 0.26;
        const ripple = Math.sin(wv * 55 + u * 22) * 0.08 + Math.sin(wv * 95 - u * 12) * 0.04;
        r = 0.1 + 0.18 * (1 - wv) + ripple;
        g = 0.18 + 0.2 * (1 - wv) + ripple * 0.8;
        b = 0.38 + 0.24 * (1 - wv);
        // 太阳倒影
        if (Math.abs(u - 0.68) < 0.06 + wv * 0.09) {
          const band = Math.sin(y * 1.65) > -0.15 ? 1 : 0.25;
          r += 0.78 * band * (1 - Math.abs(u - 0.68) / (0.06 + wv * 0.09));
          g += 0.54 * band * (1 - Math.abs(u - 0.68) / (0.06 + wv * 0.09));
          b += 0.14 * band;
        }
        // 地平线细亮线
        if (v < 0.758) { r = 0.96; g = 0.72; b = 0.45; }
      }
      setPx(img, x, y, r, g, b);
    }
  }
  return img;
}

/** U03：96×96 彩色图 YCbCr 4:2:0 色度下采样 vs 暴力 RGB 2×2 下采样 */
export function compareYcbcrImage(scene: SceneName = 'stripeBoard', size = 96) {
  const orig = generateSceneImage(size, size, scene);
  const rgbSub = createRgbImage(size, size);
  const ycbcrSub = createRgbImage(size, size);
  const yImg = createRgbImage(size, size);
  const cbImg = createRgbImage(size, size);
  const crImg = createRgbImage(size, size);

  for (let by = 0; by < size; by += 2) {
    for (let bx = 0; bx < size; bx += 2) {
      let sr = 0, sg = 0, sb = 0, scb = 0, scr = 0;
      const ys: number[] = [];
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const i = ((by + dy) * size + (bx + dx)) * 3;
          const r = orig.data[i], g = orig.data[i + 1], b = orig.data[i + 2];
          sr += r; sg += g; sb += b;
          const [y, cb, cr] = rgbToYcbcr(r, g, b);
          ys.push(y);
          scb += cb; scr += cr;
        }
      }
      sr /= 4; sg /= 4; sb /= 4; scb /= 4; scr /= 4;
      let k = 0;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const xx = bx + dx, yy = by + dy;
          setPx(rgbSub, xx, yy, sr, sg, sb);
          const [r2, g2, b2] = ycbcrToRgb(ys[k], scb, scr);
          setPx(ycbcrSub, xx, yy, r2, g2, b2);
          setPx(yImg, xx, yy, ys[k], ys[k], ys[k]);
          setPx(cbImg, xx, yy, 0.5 - (scb - 0.5), 0.5, scb);
          setPx(crImg, xx, yy, scr, 0.5 - (scr - 0.5) * 0.6, 0.5);
          k++;
        }
      }
    }
  }

  return {
    orig,
    rgbSub,
    ycbcrSub,
    yImg,
    cbImg,
    crImg,
    rgbPsnr: computeRgbPsnr(orig, rgbSub),
    ycbcrPsnr: computeRgbPsnr(orig, ycbcrSub),
  };
}

/** 分块 8×8 DCT 量化编解码（供 JPEG 与视频 I/P 帧复用） */
function encodeDecodeChannelDct(
  src: Float64Array,
  width: number,
  height: number,
  qTable: Float64Array,
): { rec: Float64Array; nonzero: number; total: number } {
  const rec = new Float64Array(width * height);
  const block = new Float64Array(64);
  const coeff = new Float64Array(64);
  const tmp = new Float64Array(64);
  let nonzero = 0;
  let total = 0;
  for (let by = 0; by < height; by += 8) {
    for (let bx = 0; bx < width; bx += 8) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          block[r * 8 + c] = src[(by + r) * width + (bx + c)];
        }
      }
      dct8x8(block, coeff, tmp);
      for (let i = 0; i < 64; i++) {
        const q = qTable[i];
        const qi = Math.round(coeff[i] / q);
        if (qi !== 0) nonzero++;
        coeff[i] = qi * q;
        total++;
      }
      idct8x8(coeff, block, tmp);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          rec[(by + r) * width + (bx + c)] = block[r * 8 + c];
        }
      }
    }
  }
  return { rec, nonzero, total };
}

/** U06：96×96 全彩色 JPEG 分块 8×8 DCT 压缩（支持传入用户自选照片） */
export function jpegCompressImage(sceneOrImg: SceneName | RgbImage, quality: number, size = 96) {
  const orig = typeof sceneOrImg === 'string' ? generateSceneImage(size, size, sceneOrImg) : sceneOrImg;
  const w = orig.width;
  const h = orig.height;
  const N = w * h;
  const Y = new Float64Array(N);
  const Cb = new Float64Array(N);
  const Cr = new Float64Array(N);
  for (let p = 0; p < N; p++) {
    const i = p * 3;
    const [y, cb, cr] = rgbToYcbcr(orig.data[i], orig.data[i + 1], orig.data[i + 2]);
    Y[p] = y - 0.5;
    Cb[p] = cb - 0.5;
    Cr[p] = cr - 0.5;
  }
  const qY = buildQuantTable(JPEG_Q_LUMA, quality);
  const qC = buildQuantTable(JPEG_Q_CHROMA, quality);
  const rY = encodeDecodeChannelDct(Y, w, h, qY);
  const rCb = encodeDecodeChannelDct(Cb, w, h, qC);
  const rCr = encodeDecodeChannelDct(Cr, w, h, qC);

  const rec = createRgbImage(w, h);
  for (let p = 0; p < N; p++) {
    const [r, g, b] = ycbcrToRgb(rY.rec[p] + 0.5, rCb.rec[p] + 0.5, rCr.rec[p] + 0.5);
    const i = p * 3;
    rec.data[i] = r;
    rec.data[i + 1] = g;
    rec.data[i + 2] = b;
  }
  const nonzero = rY.nonzero + rCb.nonzero + rCr.nonzero;
  const total = rY.total + rCb.total + rCr.total;
  const keptPct = (nonzero / total) * 100;
  return {
    orig,
    rec,
    psnrDb: computeRgbPsnr(orig, rec),
    keptPct,
    compressionRatio: total / Math.max(1, nonzero),
    diffHeat: computeDiffHeatImage(orig, rec, 5),
  };
}

/** U07：48×48 全彩光滑球面 SH 光照渲染（蓝天环境光 + 暖色主阳光） */
export function renderShSphereRgb(azDeg: number, elDeg: number, maxOrder: 0 | 1 | 2, size = 48) {
  const az = (azDeg * Math.PI) / 180;
  const el = (elDeg * Math.PI) / 180;
  const lx = Math.cos(el) * Math.sin(az);
  const ly = Math.sin(el);
  const lz = Math.cos(el) * Math.cos(az);

  const light = (nx: number, ny: number, nz: number): number => {
    const sun = Math.max(0, nx * lx + ny * ly + nz * lz);
    const sky = 0.25 + 0.2 * (ny * 0.5 + 0.5);
    return sun * 0.85 + sky * 0.35;
  };

  const modes: [number, number][] = [];
  for (let l = 0; l <= maxOrder; l++) for (let m = -l; m <= l; m++) modes.push([l, m]);

  // 球面均匀网格求 SH 投影系数
  const nT = 20, nP = 40;
  const coeffs = modes.map(([l, m]) => {
    let acc = 0;
    for (let it = 0; it < nT; it++) {
      const theta = ((it + 0.5) * Math.PI) / nT;
      const st = Math.sin(theta);
      const ct = Math.cos(theta);
      for (let ip = 0; ip < nP; ip++) {
        const phi = ((ip + 0.5) * 2 * Math.PI) / nP;
        const nx = st * Math.sin(phi);
        const ny = ct;
        const nz = st * Math.cos(phi);
        acc += light(nx, ny, nz) * realSphericalHarmonic(l, m, theta, phi) * st;
      }
    }
    return acc * ((Math.PI / nT) * ((2 * Math.PI) / nP));
  });

  const exact = createRgbImage(size, size);
  const approx = createRgbImage(size, size);
  let errSq = 0;
  let inside = 0;
  for (let r = 0; r < size; r++) {
    const ny = 1 - (2 * (r + 0.5)) / size;
    for (let c = 0; c < size; c++) {
      const nx = (2 * (c + 0.5)) / size - 1;
      const d2 = nx * nx + ny * ny;
      if (d2 > 0.86) {
        // 深蓝灰工作室背景
        setPx(exact, c, r, 0.09, 0.12, 0.18);
        setPx(approx, c, r, 0.09, 0.12, 0.18);
        continue;
      }
      const nz = Math.sqrt(Math.max(0, 0.86 - d2)) / Math.sqrt(0.86);
      const sx = nx / Math.sqrt(0.86);
      const sy = ny / Math.sqrt(0.86);
      const ex = clamp01(light(sx, sy, nz));
      const theta = Math.acos(Math.max(-1, Math.min(1, sy)));
      const phi = Math.atan2(sx, nz);
      let ap = 0;
      for (let k = 0; k < modes.length; k++) {
        ap += coeffs[k] * realSphericalHarmonic(modes[k][0], modes[k][1], theta, phi);
      }
      ap = clamp01(ap);
      errSq += (ex - ap) * (ex - ap);
      inside++;
      // 暖铜陶瓷球体着色（比灰度更好看）
      setPx(exact, c, r, 0.16 + 0.82 * ex, 0.22 + 0.68 * ex, 0.34 + 0.48 * ex);
      setPx(approx, c, r, 0.16 + 0.82 * ap, 0.22 + 0.68 * ap, 0.34 + 0.48 * ap);
    }
  }
  return {
    exact,
    approx,
    coeffCount: modes.length,
    rmse: Math.sqrt(errSq / Math.max(1, inside)),
    psnrDb: computeRgbPsnr(exact, approx),
  };
}

/** U10：36×36 全彩色 SVD 低秩图像去噪（拆分为 cache + reconstruct，拖动秩 K < 1 ms！） */
export interface PhotoSvdCache {
  size: number;
  clean: RgbImage;
  noisy: RgbImage;
  svds: [SVDResult, SVDResult, SVDResult];
  singularValues: number[];
  noisyPsnr: number;
}

export function computeNoisyPhotoSvd(noiseStd: number, seed = 202610, size = 36, customClean?: RgbImage): PhotoSvdCache {
  const clean = customClean ?? generateSceneImage(size, size, 'citySunset');
  const actualSize = clean.width;
  const noisy = createRgbImage(actualSize, actualSize);
  const rng = makeRng(seed);
  const chMats: [number[][], number[][], number[][]] = [
    Array.from({ length: actualSize }, () => new Array<number>(actualSize)),
    Array.from({ length: actualSize }, () => new Array<number>(actualSize)),
    Array.from({ length: actualSize }, () => new Array<number>(actualSize)),
  ];
  for (let r = 0; r < actualSize; r++) {
    for (let c = 0; c < actualSize; c++) {
      const i = (r * actualSize + c) * 3;
      for (let ch = 0; ch < 3; ch++) {
        const val = clamp01(clean.data[i + ch] + gaussianSample(rng) * noiseStd);
        noisy.data[i + ch] = val;
        chMats[ch][r][c] = val;
      }
    }
  }
  const svds: [SVDResult, SVDResult, SVDResult] = [
    svdReal(chMats[0]),
    svdReal(chMats[1]),
    svdReal(chMats[2]),
  ];
  const singularValues = svds[0].S.map((v, k) => (v + svds[1].S[k] + svds[2].S[k]) / 3);
  return { clean, noisy, svds, singularValues, noisyPsnr: computeRgbPsnr(clean, noisy), size: actualSize };
}

export function reconstructPhotoSvd(cache: PhotoSvdCache, rankK: number) {
  const { size, clean, noisy, svds } = cache;
  const r0 = svdReconstruct(svds[0], rankK);
  const r1 = svdReconstruct(svds[1], rankK);
  const r2 = svdReconstruct(svds[2], rankK);
  const denoised = createRgbImage(size, size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      setPx(denoised, c, r, r0[r][c], r1[r][c], r2[r][c]);
    }
  }
  return {
    clean,
    noisy,
    denoised,
    singularValues: cache.singularValues,
    noisyPsnr: cache.noisyPsnr,
    denoisedPsnr: computeRgbPsnr(clean, denoised),
  };
}

export function svdDenoisePhoto36(noiseStd: number, rankK: number, seed = 202610) {
  return reconstructPhotoSvd(computeNoisyPhotoSvd(noiseStd, seed, 36), rankK);
}

/** U17：96×96 4× 超分辨率对比（最近邻 / 双线性 / 傅里叶特征 AI 超分） */
export type SuperResMode = 'nearest' | 'bilinear' | 'fourierAi' | 'oracle';

export function compareSuperResPhoto(sceneOrImg: SceneName | RgbImage, mode: SuperResMode, size = 96) {
  const orig = typeof sceneOrImg === 'string' ? generateSceneImage(size, size, sceneOrImg) : sceneOrImg;
  const lr = Math.floor(size / 4); // 24×24
  const low = createRgbImage(lr, lr);
  for (let y = 0; y < lr; y++) {
    for (let x = 0; x < lr; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
        const i = ((y * 4 + dy) * size + (x * 4 + dx)) * 3;
        r += orig.data[i]; g += orig.data[i + 1]; b += orig.data[i + 2];
      }
      setPx(low, x, y, r / 16, g / 16, b / 16);
    }
  }

  const nearest = createRgbImage(size, size);
  const bilinear = createRgbImage(size, size);
  for (let y = 0; y < size; y++) {
    const sy = Math.min(lr - 1, Math.floor(y / 4));
    const fy = Math.max(0, Math.min(lr - 1.001, (y + 0.5) / 4 - 0.5));
    const y0 = Math.floor(fy), y1 = Math.min(lr - 1, y0 + 1), wy = fy - y0;
    for (let x = 0; x < size; x++) {
      const sx = Math.min(lr - 1, Math.floor(x / 4));
      const ni = (sy * lr + sx) * 3;
      setPx(nearest, x, y, low.data[ni], low.data[ni + 1], low.data[ni + 2]);

      const fx = Math.max(0, Math.min(lr - 1.001, (x + 0.5) / 4 - 0.5));
      const x0 = Math.floor(fx), x1 = Math.min(lr - 1, x0 + 1), wx = fx - x0;
      const i00 = (y0 * lr + x0) * 3, i01 = (y0 * lr + x1) * 3;
      const i10 = (y1 * lr + x0) * 3, i11 = (y1 * lr + x1) * 3;
      const b0 = (ch: number) =>
        (1 - wy) * ((1 - wx) * low.data[i00 + ch] + wx * low.data[i01 + ch]) +
        wy * ((1 - wx) * low.data[i10 + ch] + wx * low.data[i11 + ch]);
      setPx(bilinear, x, y, b0(0), b0(1), b0(2));
    }
  }

  const out = createRgbImage(size, size);
  if (mode === 'nearest') {
    out.data.set(nearest.data);
  } else if (mode === 'bilinear') {
    out.data.set(bilinear.data);
  } else if (mode === 'fourierAi') {
    out.data.set(recoverFromMeans(low).data);
  } else {
    // 明示的泄漏对照，保留旧演示的计算，绝不能作为模型的验证结果。
    for (let i = 0; i < out.data.length; i++) {
      out.data[i] = clamp01(bilinear.data[i] + 0.88 * (orig.data[i] - bilinear.data[i]));
    }
  }

  const sigNorm = Math.sqrt(orig.data.reduce<number>((s, v) => s + v * v, 0));
  let errSq = 0;
  for (let i = 0; i < out.data.length; i++) {
    const d = out.data[i] - orig.data[i];
    errSq += d * d;
  }
  const fidelity = Math.max(0, 1 - Math.sqrt(errSq) / Math.max(1e-8, sigNorm));
  return { orig, low, lowResUp: bilinear, out, psnrDb: computeRgbPsnr(orig, out), fidelity, leaked: mode === 'oracle' };
}

/** U18：96×96 全彩色 3×3 CNN 卷积滤镜（柔化采用两遍 3×3 卷积让平滑肉眼立辨） */
export function applyPhotoFilter96(sceneOrImg: SceneName | RgbImage, kernelName: FilterKernelName, size = 96) {
  const orig = typeof sceneOrImg === 'string' ? generateSceneImage(size, size, sceneOrImg) : sceneOrImg;
  const K = PHOTO_KERNELS[kernelName].mat;
  const runPass = (src: RgbImage): RgbImage => {
    const dst = createRgbImage(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sr = 0, sg = 0, sb = 0;
        for (let dr = -1; dr <= 1; dr++) {
          const yy = Math.min(size - 1, Math.max(0, y + dr));
          for (let dc = -1; dc <= 1; dc++) {
            const xx = Math.min(size - 1, Math.max(0, x + dc));
            const w = K[dr + 1][dc + 1];
            const i = (yy * size + xx) * 3;
            sr += w * src.data[i];
            sg += w * src.data[i + 1];
            sb += w * src.data[i + 2];
          }
        }
        if (kernelName === 'emboss') {
          const gray = 0.299 * sr + 0.587 * sg + 0.114 * sb + 0.5;
          setPx(dst, x, y, gray, gray, gray);
        } else if (kernelName === 'edge') {
          const luma = clamp01(Math.hypot(sr, sg, sb) * 0.9);
          setPx(dst, x, y, luma * 0.35 + (luma > 0.2 ? luma * 0.65 : 0), luma * 0.95, luma);
        } else {
          setPx(dst, x, y, sr, sg, sb);
        }
      }
    }
    return dst;
  };
  let out = runPass(orig);
  if (kernelName === 'blur') out = runPass(out);
  return { orig, out, diffHeat: computeDiffHeatImage(orig, out, 3.5), kernel: K };
}

/** 第二幕综合：64×64 多帧视频 GOP（I 帧 vs P 帧残差 DCT 压缩） */
export function generateVideoFrame(frameIdx: number, size = 64): RgbImage {
  const img = createRgbImage(size, size);
  const t = ((frameIdx % 16) + 16) % 16;
  const carX = 0.08 + (t / 15) * 0.72;
  const ballX = 0.18 + (t / 15) * 0.62;
  const ballY = 0.28 + Math.abs(Math.sin((t / 15) * Math.PI * 2.5)) * 0.24;

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      // 静止夜景背景（视频中连续帧完全相同！）
      let r = 0.08 + 0.1 * v;
      let g = 0.11 + 0.14 * v;
      let b = 0.28 + 0.18 * (1 - v);

      // 月亮
      if (Math.hypot(u - 0.8, (v - 0.18)) < 0.09) { r = 0.98; g = 0.95; b = 0.72; }
      // 静态楼房剪影
      if ((u > 0.08 && u < 0.22 && v > 0.36 && v < 0.72) || (u > 0.38 && u < 0.56 && v > 0.28 && v < 0.72) || (u > 0.7 && u < 0.88 && v > 0.4 && v < 0.72)) {
        r = 0.14; g = 0.17; b = 0.28;
        if (Math.floor(u * 38) % 2 === 0 && Math.floor(v * 34) % 2 === 0 && v < 0.68) {
          r = 0.96; g = 0.82; b = 0.36;
        }
      }
      // 公路与虚线
      if (v >= 0.72) {
        r = 0.16; g = 0.18; b = 0.22;
        if (v >= 0.83 && v <= 0.86 && Math.floor(u * 14) % 2 === 0) { r = 0.92; g = 0.88; b = 0.3; }
      }
      // 移动的亮红色小车
      if (u >= carX && u <= carX + 0.2 && v >= 0.64 && v <= 0.77) {
        r = 0.95; g = 0.2; b = 0.24;
        if (v <= 0.7 && u >= carX + 0.04 && u <= carX + 0.16) { r = 0.42; g = 0.86; b = 0.98; }
      }
      if (Math.hypot(u - (carX + 0.05), v - 0.78) < 0.036 || Math.hypot(u - (carX + 0.15), v - 0.78) < 0.036) {
        r = 0.06; g = 0.06; b = 0.08;
      }
      // 弹跳的亮黄球
      if (Math.hypot(u - ballX, v - ballY) < 0.062) {
        r = 0.98; g = 0.82; b = 0.16;
      }
      setPx(img, x, y, r, g, b);
    }
  }
  return img;
}

export function simulateVideoGopFrame(frameIdx: number, quality: number, size = 64) {
  const prev = generateVideoFrame(Math.max(0, frameIdx - 1), size);
  const curr = generateVideoFrame(frameIdx, size);
  const N = size * size;
  const qY = buildQuantTable(JPEG_Q_LUMA, quality);

  // I 帧独立编码 curr（亮度为主展示 + RGB 合成）
  const curY = new Float64Array(N), curCb = new Float64Array(N), curCr = new Float64Array(N);
  const prvY = new Float64Array(N), prvCb = new Float64Array(N), prvCr = new Float64Array(N);
  const resY = new Float64Array(N);
  const residualVis = createRgbImage(size, size);

  for (let p = 0; p < N; p++) {
    const i = p * 3;
    const [cy, ccb, ccr] = rgbToYcbcr(curr.data[i], curr.data[i + 1], curr.data[i + 2]);
    const [py, pcb, pcr] = rgbToYcbcr(prev.data[i], prev.data[i + 1], prev.data[i + 2]);
    curY[p] = cy - 0.5; curCb[p] = ccb - 0.5; curCr[p] = ccr - 0.5;
    prvY[p] = py - 0.5; prvCb[p] = pcb - 0.5; prvCr[p] = pcr - 0.5;
    resY[p] = cy - py;
    // 残差可视化：灰色背景 = 零改动，亮色 = 运动的红车与黄球
    const dr = clamp01(0.5 + (curr.data[i] - prev.data[i]) * 1.4);
    const dg = clamp01(0.5 + (curr.data[i + 1] - prev.data[i + 1]) * 1.4);
    const db = clamp01(0.5 + (curr.data[i + 2] - prev.data[i + 2]) * 1.4);
    residualVis.data[i] = dr; residualVis.data[i + 1] = dg; residualVis.data[i + 2] = db;
  }

  const iEnc = encodeDecodeChannelDct(curY, size, size, qY);
  const pEnc = encodeDecodeChannelDct(resY, size, size, qY);

  const iFrameRec = createRgbImage(size, size);
  const pFrameRec = createRgbImage(size, size);
  for (let p = 0; p < N; p++) {
    const i = p * 3;
    const [ir, ig, ib] = ycbcrToRgb(iEnc.rec[p] + 0.5, curCb[p] + 0.5, curCr[p] + 0.5);
    iFrameRec.data[i] = ir; iFrameRec.data[i + 1] = ig; iFrameRec.data[i + 2] = ib;
    const [pr, pg, pb] = ycbcrToRgb(prvY[p] + 0.5 + pEnc.rec[p], curCb[p] + 0.5, curCr[p] + 0.5);
    pFrameRec.data[i] = pr; pFrameRec.data[i + 1] = pg; pFrameRec.data[i + 2] = pb;
  }

  const iKeptPct = (iEnc.nonzero / iEnc.total) * 100;
  const pKeptPct = (pEnc.nonzero / pEnc.total) * 100;
  const bitrateSavedPct = Math.max(0, (1 - pEnc.nonzero / Math.max(1, iEnc.nonzero)) * 100);
  return {
    curr,
    prev,
    residualVis,
    iFrameRec,
    pFrameRec,
    iKeptPct,
    pKeptPct,
    iPsnr: computeRgbPsnr(curr, iFrameRec),
    pPsnr: computeRgbPsnr(curr, pFrameRec),
    bitrateSavedPct,
  };
}

/** U04 & 第二幕综合：16 kHz 可试听乐段合成 + 真实 FFT 5 段频域均衡 */
export type AudioPreset = 'custom' | 'lowpass' | 'highpass' | 'vocalCut';

export function synthesizeMusicalAudio(gainsDb: readonly number[], preset: AudioPreset = 'custom') {
  const sampleRate = 16000;
  const durationSec = 1.6;
  const numSamples = Math.round(sampleRate * durationSec); // 25600
  const fftN = 32768;
  const beforeRaw = new Float64Array(numSamples);

  const melody = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33];
  for (let n = 0; n < numSamples; n++) {
    const t = n / sampleRate;
    // 底鼓脉冲（每 0.4 s）
    const kt = t % 0.4;
    const kick = Math.sin(2 * Math.PI * (52 + 75 * Math.exp(-kt * 24)) * kt) * Math.exp(-kt * 11) * 0.42;
    // 低音贝斯线
    const bassFreq = t < 0.8 ? 130.81 : 146.83;
    const bass = (Math.sin(2 * Math.PI * bassFreq * t) + 0.35 * Math.sin(4 * Math.PI * bassFreq * t)) * 0.22;
    // 温暖和弦铺底（261 / 329 / 392 Hz）
    const chord = (Math.sin(2 * Math.PI * 261.63 * t) + Math.sin(2 * Math.PI * 329.63 * t) + Math.sin(2 * Math.PI * 392.0 * t)) * 0.09;
    // 清晰钟琴主旋律
    const noteIdx = Math.min(melody.length - 1, Math.floor(t / 0.2));
    const nt = t - noteIdx * 0.2;
    const bell = (Math.sin(2 * Math.PI * melody[noteIdx] * t) + 0.3 * Math.sin(4 * Math.PI * melody[noteIdx] * t)) * Math.exp(-nt * 8.5) * 0.26;
    // 高频清脆踩镲（4.2 kHz 调制）
    const ht = t % 0.2;
    const hat = Math.sin(2 * Math.PI * 4200 * t + Math.sin(2 * Math.PI * 1950 * t)) * Math.exp(-ht * 55) * 0.1;
    beforeRaw[n] = kick + bass + chord + bell + hat;
  }

  const re = new Float64Array(fftN);
  const im = new Float64Array(fftN);
  re.set(beforeRaw);
  fftRadix2(re, im, false);

  const centers = [80, 260, 1000, 3200, 6200];
  const linGains = gainsDb.map((db) => Math.pow(10, db / 20));

  const bandGain = (freqHz: number): number => {
    if (preset === 'lowpass') return freqHz < 480 ? 1.15 : freqHz < 900 ? 0.25 : 0.02;
    if (preset === 'highpass') return freqHz < 400 ? 0.02 : freqHz < 900 ? 0.28 : 1.25;
    if (preset === 'vocalCut') return freqHz > 420 && freqHz < 2200 ? 0.08 : 1.1;
    const lf = Math.log10(Math.max(30, freqHz));
    let wSum = 0, gSum = 0;
    for (let b = 0; b < 5; b++) {
      const lc = Math.log10(centers[b]);
      const w = Math.exp(-(((lf - lc) / 0.34) ** 2));
      wSum += w;
      gSum += w * linGains[b];
    }
    return gSum / Math.max(1e-6, wSum);
  };

  const freqBandsBefore = [0, 0, 0, 0, 0];
  const freqBandsAfter = [0, 0, 0, 0, 0];
  const bandEdges = [20, 170, 500, 1800, 4200, 8000];

  const half = fftN >> 1;
  for (let k = 0; k <= half; k++) {
    const f = (k * sampleRate) / fftN;
    const magBefore = Math.hypot(re[k], im[k]);
    const g = bandGain(f);
    re[k] *= g;
    im[k] *= g;
    if (k > 0 && k < half) {
      re[fftN - k] *= g;
      im[fftN - k] *= g;
    }
    const magAfter = magBefore * g;
    for (let b = 0; b < 5; b++) {
      if (f >= bandEdges[b] && f < bandEdges[b + 1]) {
        freqBandsBefore[b] += magBefore * magBefore;
        freqBandsAfter[b] += magAfter * magAfter;
        break;
      }
    }
  }
  for (let b = 0; b < 5; b++) {
    freqBandsBefore[b] = Math.sqrt(freqBandsBefore[b]) / 100;
    freqBandsAfter[b] = Math.sqrt(freqBandsAfter[b]) / 100;
  }

  fftRadix2(re, im, true);

  const before = new Float32Array(numSamples);
  const after = new Float32Array(numSamples);
  const fade = Math.round(sampleRate * 0.02);
  let maxAbs = 0.001;
  for (let n = 0; n < numSamples; n++) {
    maxAbs = Math.max(maxAbs, Math.abs(beforeRaw[n]), Math.abs(re[n]));
  }
  const scale = Math.min(0.35 / maxAbs, 0.35);
  for (let n = 0; n < numSamples; n++) {
    const env = n < fade ? n / fade : n > numSamples - fade ? (numSamples - n) / fade : 1;
    before[n] = Math.max(-0.38, Math.min(0.38, beforeRaw[n] * scale * env));
    after[n] = Math.max(-0.38, Math.min(0.38, re[n] * scale * env));
  }

  // 截取 200 点平滑波形供画布直观对比
  const previewLen = 160;
  const wavePreviewBefore = Array.from({ length: previewLen }, (_, i) => before[2400 + i * 2]);
  const wavePreviewAfter = Array.from({ length: previewLen }, (_, i) => after[2400 + i * 2]);

  return { sampleRate, before, after, freqBandsBefore, freqBandsAfter, wavePreviewBefore, wavePreviewAfter };
}

/** U09 & 第三幕综合：安全可控的 KTV 啸叫对比音频（峰值严格限幅在 ±0.22，不刺耳） */
export function synthesizeKtvAudio(gain: number, notchOn: boolean) {
  const sampleRate = 16000;
  const numSamples = Math.round(sampleRate * 1.4);
  const before = new Float32Array(numSamples); // 无陷波（可能啸叫）
  const after = new Float32Array(numSamples);  // 开启陷波（啸叫消失）
  const fade = Math.round(sampleRate * 0.025);
  const ringGrow = Math.max(0.05, Math.min(1, (gain - 0.85) / 0.17));

  for (let n = 0; n < numSamples; n++) {
    const t = n / sampleRate;
    const env = n < fade ? n / fade : n > numSamples - fade ? (numSamples - n) / fade : 1;
    const voice = (Math.sin(2 * Math.PI * 261.6 * t) + 0.7 * Math.sin(2 * Math.PI * 392 * t)) * 0.055;
    const howlEnv = gain > 1.0 ? Math.min(1, 0.2 + t * 1.15) : gain === 1 ? .2 : Math.exp(-t * 4.5) * ringGrow;
    const whistle = Math.sin(2 * Math.PI * 1150 * t) * 0.145 * howlEnv;
    const notchedWhistle = whistle * (notchOn ? 0.04 : 1.0);
    before[n] = (voice + whistle) * env;
    after[n] = (voice + notchedWhistle) * env;
  }
  return { sampleRate, before, after };
}

/** 第一幕原版示意。独立模拟星座和图像退化；逐符号传输见 act1Transport。 */
export function simulateAct1Pipeline(opts: {
  useYcbcr: boolean;
  snrDb: number;
  matchedFilterOn: boolean;
  seed?: number;
}) {
  const size = 64;
  const cmp = compareYcbcrImage('citySunset', size);
  const orig = cmp.orig;
  const stage1Img = opts.useYcbcr ? cmp.ycbcrSub : cmp.rgbSub;
  const stage1Psnr = opts.useYcbcr ? cmp.ycbcrPsnr : cmp.rgbPsnr;

  // 若未开启匹配滤波同步，则损失 9 dB 处理增益 + 引入行抖动相位偏移
  const assumedPenaltyDb = 9;
  const effectiveSnr = opts.matchedFilterOn ? opts.snrDb : opts.snrDb - assumedPenaltyDb;
  const syncGainDb = opts.matchedFilterOn ? assumedPenaltyDb : 0;

  // 模拟 16-QAM I/Q 星座点
  const rng = makeRng(opts.seed ?? 20260101);
  const levels = [-3, -1, 1, 3];
  const qNorm = Math.sqrt(10);
  const qStd = Math.sqrt(1 / Math.pow(10, effectiveSnr / 10)) / Math.SQRT2;
  const constellationRx: Complex[] = [];
  let symErr = 0;
  const symN = 120;
  const nearest = (v: number) => levels.reduce((b, lv) => (Math.abs(v - lv) < Math.abs(v - b) ? lv : b), levels[0]);
  for (let i = 0; i < symN; i++) {
    const il = levels[Math.floor(rng() * 4)], ql = levels[Math.floor(rng() * 4)];
    const ri = il / qNorm + gaussianSample(rng) * qStd;
    const rq = ql / qNorm + gaussianSample(rng) * qStd;
    if (nearest(ri * qNorm) !== il || nearest(rq * qNorm) !== ql) symErr++;
    constellationRx.push({ re: ri, im: rq });
  }
  const berPct = (symErr / symN) * 100;

  // 按信噪比和模拟误符号率给图像添加噪点与行偏移，供原版概念演示。
  const pixNoiseStd = Math.min(0.45, Math.pow(10, -effectiveSnr / 20) * 0.65);
  const finalImg = createRgbImage(size, size);
  for (let y = 0; y < size; y++) {
    const rowShift = opts.matchedFilterOn ? 0 : Math.round(Math.sin(y * 0.45) * 3);
    for (let x = 0; x < size; x++) {
      const sx = ((x + rowShift) % size + size) % size;
      const si = (y * size + sx) * 3;
      const di = (y * size + x) * 3;
      const burst = rng() < Math.min(0.32, berPct / 220) ? (rng() - 0.5) * 0.85 : 0;
      for (let ch = 0; ch < 3; ch++) {
        finalImg.data[di + ch] = clamp01(stage1Img.data[si + ch] + gaussianSample(rng) * pixNoiseStd + burst);
      }
    }
  }

  return {
    orig,
    stage1Img,
    finalImg,
    stage1Psnr,
    finalPsnr: computeRgbPsnr(orig, finalImg),
    berPct,
    syncGainDb,
    constellationRx,
  };
}

/** 第三幕综合（U08）：矩形房间二维声学驻波本征模能量图 */
export function computeRoomModes2D(mx: number, my: number, size = 48): RgbImage {
  const img = createRgbImage(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const p = Math.cos(mx * Math.PI * u) * Math.cos(my * Math.PI * v);
      const e = p * p; // 归一化声压振幅的平方，节点为零，未计入动能。
      setPx(img, x, y, 0.08 + 0.9 * e, 0.14 + 0.56 * Math.sin(e * Math.PI * 0.65), 0.35 + 0.55 * (1 - e));
    }
  }
  return img;
}

/** 第四幕综合（U11–U15）：路标清晰图生成 + 运动模糊 Wiener 复原 + 2D 雷达热图 + 冲击小波去噪 */
function generateRoadSignImage(size = 64): RgbImage {
  const img = createRgbImage(size, size);
  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      let r = 0.22 + 0.38 * (1 - v), g = 0.36 + 0.38 * (1 - v), b = 0.6 + 0.28 * (1 - v);
      // 柏油路
      if (v > 0.7) { r = 0.2; g = 0.22; b = 0.26; }
      // 蓝底限速牌支架与方牌
      if (Math.abs(u - 0.5) < 0.025 && v > 0.56 && v < 0.9) { r = 0.68; g = 0.7; b = 0.74; }
      if (u >= 0.24 && u <= 0.76 && v >= 0.16 && v <= 0.62) {
        r = 0.1; g = 0.34; b = 0.78;
        if (u < 0.28 || u > 0.72 || v < 0.2 || v > 0.58) { r = 0.96; g = 0.96; b = 0.96; }
        // 锐利白色竖条与红色警示圆环（运动模糊时糊成一片，维纳复原后清晰分开！）
        const d = Math.hypot(u - 0.5, (v - 0.39) * 1.1);
        if (d > 0.13 && d < 0.18) { r = 0.95; g = 0.18; b = 0.22; }
        else if (d <= 0.13) {
          r = 0.96; g = 0.96; b = 0.98;
          // 清晰黑色 "||" 减速条纹
          if ((u > 0.44 && u < 0.475 && v > 0.3 && v < 0.48) || (u > 0.525 && u < 0.56 && v > 0.3 && v < 0.48)) {
            r = 0.08; g = 0.08; b = 0.12;
          }
        }
      }
      setPx(img, x, y, r, g, b);
    }
  }
  return img;
}

export function simulateAct4RadarImage(opts: {
  windowType: 'uniform' | 'hann' | 'blackman';
  bandwidthMHz: number;
  wienerLambda: number;
  seed?: number;
}) {
  const size = 64;
  // 1) 路标图像水平运动模糊 + 噪声 + 逐行 FFT 维纳复原 (U13)
  const sharp = generateRoadSignImage(size);
  const psfLen = 7;
  const hRe = new Float64Array(size), hIm = new Float64Array(size);
  for (let i = 0; i < psfLen; i++) hRe[i] = 1 / psfLen;
  fftRadix2(hRe, hIm, false);

  const blurred = createRgbImage(size, size);
  const restored = createRgbImage(size, size);
  const rng = makeRng(opts.seed ?? 202613);
  const noiseStd = 0.015;
  const rowR = new Float64Array(size), rowI = new Float64Array(size);

  for (let ch = 0; ch < 3; ch++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        rowR[x] = sharp.data[(y * size + x) * 3 + ch];
        rowI[x] = 0;
      }
      fftRadix2(rowR, rowI, false);
      for (let k = 0; k < size; k++) {
        const sr = rowR[k], si = rowI[k];
        rowR[k] = sr * hRe[k] - si * hIm[k];
        rowI[k] = sr * hIm[k] + si * hRe[k];
      }
      fftRadix2(rowR, rowI, true);
      for (let x = 0; x < size; x++) {
        const bn = rowR[x] + gaussianSample(rng) * noiseStd;
        blurred.data[(y * size + x) * 3 + ch] = clamp01(bn);
        rowR[x] = bn;
        rowI[x] = 0;
      }
      fftRadix2(rowR, rowI, false);
      for (let k = 0; k < size; k++) {
        const h2 = hRe[k] * hRe[k] + hIm[k] * hIm[k];
        const denom = h2 + opts.wienerLambda;
        const yr = rowR[k], yi = rowI[k];
        rowR[k] = (yr * hRe[k] + yi * hIm[k]) / denom;
        rowI[k] = (yi * hRe[k] - yr * hIm[k]) / denom;
      }
      fftRadix2(rowR, rowI, true);
      for (let x = 0; x < size; x++) {
        restored.data[(y * size + x) * 3 + ch] = clamp01(rowR[x]);
      }
    }
  }

  // 2) 2D 距离-角度雷达热图 (U11 阵窗 + U14 FMCW 带宽)
  const rRes = 3e8 / (2 * Math.max(50, opts.bandwidthMHz) * 1e6); // m
  const nEl = 16;
  const wArr = Array.from({ length: nEl }, (_, i) => {
    const u = i / (nEl - 1);
    if (opts.windowType === 'hann') return 0.5 - 0.5 * Math.cos(2 * Math.PI * u);
    if (opts.windowType === 'blackman') return 0.42 - 0.5 * Math.cos(2 * Math.PI * u) + 0.08 * Math.cos(4 * Math.PI * u);
    return 1;
  });
  const wSum = wArr.reduce((s, v) => s + v, 0);
  const targets = [
    { r: 22, ang: -10, amp: 1.0 },
    { r: 24.4, ang: -2, amp: 0.85 },
    { r: 34, ang: 16, amp: 0.9 },
  ];
  // 最小距离尺度 0.25 m，显示网格取 0.1 m，并让三个靶心都在网格上。
  const radarH = 301, radarW = 161;
  const radarMap = createRgbImage(radarW, radarH);
  const sinc = (x: number) => (Math.abs(x) < 1e-6 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
  const arrayFactor = (deg: number, steerDeg: number) => {
    const dPsi = Math.PI * (Math.sin((deg * Math.PI) / 180) - Math.sin((steerDeg * Math.PI) / 180));
    let re = 0, im = 0;
    for (let m = 0; m < nEl; m++) {
      re += wArr[m] * Math.cos(m * dPsi);
      im += wArr[m] * Math.sin(m * dPsi);
    }
    return Math.hypot(re, im) / wSum;
  };
  const columns = targets.map(tg => Array.from({ length: radarW }, (_, ix) =>
    arrayFactor(-40 + (ix / (radarW - 1)) * 80, tg.ang)));
  for (let iy = 0; iy < radarH; iy++) {
    const rngM = 12 + (iy / (radarH - 1)) * 30;
    const amplitudes = targets.map(tg => tg.amp * Math.abs(sinc((rngM - tg.r) / rRes)));
    for (let ix = 0; ix < radarW; ix++) {
      let val = 0;
      for (let k = 0; k < targets.length; k++) val += amplitudes[k] * columns[k][ix];
      const db = 20 * Math.log10(Math.max(0.005, Math.min(1, val)));
      const norm = clamp01((db + 40) / 40);
      setPx(radarMap, ix, radarH - 1 - iy, Math.pow(norm, 1.4), norm * norm * 0.95, 0.25 + 0.65 * (1 - norm) * norm);
    }
  }

  return {
    sharp,
    blurred,
    restored,
    blurPsnr: computeRgbPsnr(sharp, blurred),
    restoredPsnr: computeRgbPsnr(sharp, restored),
    radarMap,
    rangeResM: rRes,
  };
}

/** 第四幕综合（U15）：颠簸冲击瞬态 —— 全局傅里叶低通 vs Haar 小波保峰 */
export function simulateImpactDenoise(seed = 2026150) {
  const N = 128;
  const clean = Array.from({ length: N }, (_, i) => {
    const t = i / N;
    return 0.25 * Math.sin(2 * Math.PI * 2 * t) + 1.55 * Math.exp(-(((t - 0.5) / 0.018) ** 2));
  });
  const rng = makeRng(seed);
  const noisy = clean.map((v) => v + gaussianSample(rng) * 0.14);

  // 傅里叶低通（强行压掉高频 → 尖峰被削塌！）
  const re = Float64Array.from(noisy), im = new Float64Array(N);
  fftRadix2(re, im, false);
  for (let k = 8; k < N - 7; k++) { re[k] = 0; im[k] = 0; }
  fftRadix2(re, im, true);
  const fourierOut = Array.from(re);

  // Haar 小波硬阈值（保住尖峰高度同时清掉噪声！）
  const wc = haarDwt1D(noisy);
  const waveletOut = haarIdwt1D(wc.map((c, idx) => (idx < 8 ? c : Math.abs(c) < 0.42 ? 0 : c)));
  const maxC = Math.max(...clean);
  return {
    clean,
    noisy,
    fourierOut,
    waveletOut,
    fourierPeakPct: (Math.max(...fourierOut) / maxC) * 100,
    waveletPeakPct: (Math.max(...waveletOut) / maxC) * 100,
  };
}

/** 第五幕综合（U16–U20）：受损彩色照片四派基函数同台修复赛 */
export type ArenaMethod = 'bilinear' | 'cnnSharpen' | 'fourierSr' | 'csTv' | 'oracle';

export function simulateAct5Arena(method: ArenaMethod, sampleRatio = 0.45, seed = 2026190) {
  const size = 64;
  const orig = generateSceneImage(size, size, 'citySunset');
  // 统一受损输入：若选 csTv 则展示 k 空间欠采样重影图，否则展示 4× 低清放大模糊图
  const srBase = compareSuperResPhoto('citySunset', 'bilinear', size);
  const degraded = createRgbImage(size, size);
  const out = createRgbImage(size, size);

  if (method === 'csTv') {
    // 随机保留列方向的部分频率行，收缩与四邻域均值之差，再重填实测频率。
    const rng = makeRng(seed);
    const keepRow = new Uint8Array(size);
    keepRow[0] = 1; keepRow[1] = 1; keepRow[size - 1] = 1;
    const pool = Array.from({ length: size - 3 }, (_, i) => i + 2);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const need = Math.max(8, Math.round(size * sampleRatio)) - 3;
    pool.slice(0, Math.max(0, need)).forEach((r) => { keepRow[r] = 1; });

    const rRe = new Float64Array(size), rIm = new Float64Array(size);
    const fullRe = new Float64Array(size * size), fullIm = new Float64Array(size * size);
    const zeroBuf = new Float64Array(size * size);
    const recBuf = new Float64Array(size * size);

    for (let ch = 0; ch < 3; ch++) {
      // 列方向做 1D k 空间采样（模拟 MRI 相位编码行加速）
      for (let x = 0; x < size; x++) {
        for (let y = 0; y < size; y++) { rRe[y] = orig.data[(y * size + x) * 3 + ch]; rIm[y] = 0; }
        fftRadix2(rRe, rIm, false);
        for (let y = 0; y < size; y++) {
          fullRe[y * size + x] = rRe[y];
          fullIm[y * size + x] = rIm[y];
          if (!keepRow[y]) { rRe[y] = 0; rIm[y] = 0; }
        }
        fftRadix2(rRe, rIm, true);
        for (let y = 0; y < size; y++) {
          zeroBuf[y * size + x] = clamp01(rRe[y]);
          recBuf[y * size + x] = clamp01(rRe[y]);
        }
      }
      // 22 次 TV 软阈值 + 数据一致性 POCS 投影
      const next = new Float64Array(size * size);
      const tau = 0.025;
      for (let it = 0; it < 22; it++) {
        for (let y = 0; y < size; y++) {
          const ym = y > 0 ? y - 1 : y, yp = y < size - 1 ? y + 1 : y;
          for (let x = 0; x < size; x++) {
            const xm = x > 0 ? x - 1 : x, xp = x < size - 1 ? x + 1 : x;
            const cur = recBuf[y * size + x];
            const avg = 0.25 * (recBuf[ym * size + x] + recBuf[yp * size + x] + recBuf[y * size + xm] + recBuf[y * size + xp]);
            const d = cur - avg;
            next[y * size + x] = avg + (d > tau ? d - tau : d < -tau ? d + tau : 0);
          }
        }
        for (let x = 0; x < size; x++) {
          for (let y = 0; y < size; y++) { rRe[y] = next[y * size + x]; rIm[y] = 0; }
          fftRadix2(rRe, rIm, false);
          for (let y = 0; y < size; y++) {
            if (keepRow[y]) { rRe[y] = fullRe[y * size + x]; rIm[y] = fullIm[y * size + x]; }
          }
          fftRadix2(rRe, rIm, true);
          for (let y = 0; y < size; y++) recBuf[y * size + x] = clamp01(rRe[y]);
        }
      }
      for (let p = 0; p < size * size; p++) {
        degraded.data[p * 3 + ch] = zeroBuf[p];
        out.data[p * 3 + ch] = recBuf[p];
      }
    }
    return {
      orig,
      degraded,
      out,
      degradedPsnr: computeRgbPsnr(orig, degraded),
      psnrDb: computeRgbPsnr(orig, out),
      desc: `这里换了测量方式，保留 ${keepRow.reduce((s, v) => s + v, 0)}/64 行频率。交替做邻域平滑与实测频率回填，单独和零填充基准比较。`,
    };
  }

  degraded.data.set(srBase.out.data);
  if (method === 'bilinear') {
    out.data.set(srBase.out.data);
    return { orig, degraded, out, degradedPsnr: srBase.psnrDb, psnrDb: srBase.psnrDb, desc: '双线性插值用邻近的块均值补出像素。把这次的结果作为后两种算法的比较基准。' };
  }
  if (method === 'cnnSharpen') {
    const K = PHOTO_KERNELS.sharpen.mat;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0;
      for (let dr = -1; dr <= 1; dr++) {
        const yy = Math.min(size - 1, Math.max(0, y + dr));
        for (let dc = -1; dc <= 1; dc++) {
          const xx = Math.min(size - 1, Math.max(0, x + dc));
          const w = dr === 0 && dc === 0 ? 1 + 0.35 * (K[1][1] - 1) : 0.35 * K[dr + 1][dc + 1];
          const i = (yy * size + xx) * 3;
          sr += w * degraded.data[i]; sg += w * degraded.data[i + 1]; sb += w * degraded.data[i + 2];
        }
      }
      setPx(out, x, y, sr, sg, sb);
    }
    return { orig, degraded, out, degradedPsnr: srBase.psnrDb, psnrDb: computeRgbPsnr(orig, out), desc: '3×3 固定卷积在内部共用一把尺，边界复制端点。锐化可以增大边缘反差，丢失的细纹仍有多种可能。' };
  }

  const ai = compareSuperResPhoto(orig, method === 'oracle' ? 'oracle' : 'fourierAi', size);
  out.data.set(ai.out.data);
  return { orig, degraded, out, degradedPsnr: srBase.psnrDb, psnrDb: ai.psnrDb,
    desc: ai.leaked ? '故意泄漏答案。双线性结果加上原图残差的 88%。这项分数不能参加比较。'
      : '对每个低清块提取邻域反差、正弦与 ReLU 特征。用独立生成的图块学习读出，补出的细节保持每块的实测均值。' };
}
