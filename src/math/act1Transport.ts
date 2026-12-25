import { makeRng, vecDot } from './common';
import { DETAIL, SIDES } from './discovery';
import { PILOT } from './act1Link';
import { scanStrip } from './act1Discovery';
import {
  computeRgbPsnr, createRgbImage, gaussianSample, generateSceneImage, rgbToYcbcr,
  setPx, ycbcrToRgb, type RgbImage, type SceneName,
} from './mediaLab';

export type Source = SceneName | 'lightLines' | 'colorRows';
export const SOURCES: Record<Source, string> = {
  stripeBoard: '条纹卡', citySunset: '城市日落', lightLines: '明暗竖线', colorRows: '等亮色行',
};

export function colorSource(source: Source, side = 64) {
  if (source === 'citySunset' || source === 'stripeBoard') return generateSceneImage(side, side, source);
  const img = createRgbImage(side, side);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const level = x % 2 ? .85 : .15;
      const delta = y % 2 ? .21 : -.21;
      if (source === 'lightLines') setPx(img, x, y, level, level, level);
      else setPx(img, x, y, ...ycbcrToRgb(.5, .5 + delta, .5 - delta));
    }
  }
  return img;
}

const BLOCK = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;

// 统一预算。RGB 每行共用三个分量，YCbCr 每块保留四个 Y 和两个均值。
export function storeSix(img: RgbImage, ycc: boolean) {
  if (img.width % 2 || img.height % 2) throw new RangeError('请使用偶数宽高');
  const samples = new Float64Array(img.width * img.height * 3 / 2);
  let k = 0;
  for (let y = 0; y < img.height; y += 2) {
    for (let x = 0; x < img.width; x += 2) {
      BLOCK.forEach(([dx, dy], j) => {
        const i = ((y + dy) * img.width + x + dx) * 3;
        if (ycc) {
          const [luma, cb, cr] = rgbToYcbcr(img.data[i], img.data[i + 1], img.data[i + 2]);
          samples[k + j] = luma;
          samples[k + 4] += cb / 4;
          samples[k + 5] += cr / 4;
        } else {
          for (let ch = 0; ch < 3; ch++) samples[k + dy * 3 + ch] += img.data[i + ch] / 2;
        }
      });
      k += 6;
    }
  }
  return samples;
}

export function rebuildColor(width: number, height: number, samples: ArrayLike<number>, ycc: boolean) {
  if (width % 2 || height % 2 || samples.length !== width * height * 3 / 2) throw new RangeError('每块必须有六个数');
  const img = createRgbImage(width, height);
  let k = 0;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      BLOCK.forEach(([dx, dy], j) => {
        if (ycc) setPx(img, x + dx, y + dy, ...ycbcrToRgb(samples[k + j], samples[k + 4], samples[k + 5]));
        else {
          const i = k + dy * 3;
          setPx(img, x + dx, y + dy, samples[i], samples[i + 1], samples[i + 2]);
        }
      });
      k += 6;
    }
  }
  return img;
}

// 比特对 00、01、11、10 从左到右相邻。16 个星座点等概率时，平均能量为 1。
const LEVELS = [-3, -1, 3, 1].map(v => v / Math.sqrt(10));
export const I_WAVE = SIDES.map(v => v / 2);
export const Q_WAVE = DETAIL.map(v => v / 2);
export const qamPoint = (n: number) => ({ i: LEVELS[(n >> 2) & 3], q: LEVELS[n & 3] });
const nearest = (v: number) => v < -2 / Math.sqrt(10) ? 0 : v < 0 ? 1 : v < 2 / Math.sqrt(10) ? 3 : 2;

export function modulate(n: number) {
  const { i, q } = qamPoint(n);
  return I_WAVE.map((value, k) => i * value + q * Q_WAVE[k]);
}

export function demodulate(wave: number[]) {
  const i = vecDot(wave, I_WAVE);
  const q = vecDot(wave, Q_WAVE);
  return { i, q, code: 4 * nearest(i) + nearest(q) };
}

function bytesToImage(width: number, height: number, bytes: Uint8Array, ycc: boolean) {
  return rebuildColor(width, height, Float64Array.from(bytes, n => n / 255), ycc);
}

export function encodeImage(img: RgbImage, ycc: boolean) {
  const samples = storeSix(img, ycc);
  const reduced = rebuildColor(img.width, img.height, samples, ycc);
  const bytes = Uint8Array.from(samples, v => Math.round(Math.min(1, Math.max(0, v)) * 255));
  const encoded = bytesToImage(img.width, img.height, bytes, ycc);
  const codes = new Uint8Array(bytes.length * 2);
  bytes.forEach((v, i) => {
    codes[2 * i] = v >> 4;
    codes[2 * i + 1] = v & 15;
  });
  return {
    img, ycc, samples, reduced, encoded, bytes, codes,
    samplingPsnr: computeRgbPsnr(img, reduced), sourcePsnr: computeRgbPsnr(img, encoded),
  };
}

type Frame = ReturnType<typeof encodeImage>;

export function transmitImage(frame: Frame, snrDb: number | null, sync: boolean, seed = 20260101) {
  const { img, codes, ycc } = frame;
  const rng = makeRng(seed);
  // 参考信噪比取等概率星座的 Es/N0。换图片或分量表示时，噪声样本和方差不变。
  const sigma = snrDb === null ? 0 : Math.pow(10, -snrDb / 20) / Math.SQRT2;
  const noise = () => sigma ? gaussianSample(rng) * sigma : 0;
  // 并行的已知标记带，每格对应一个四采样符号。发射起点在两格保护间隔后。
  const pilot = PILOT.map(v => v + noise());
  const scan = scanStrip(pilot);
  const txStart = 2;
  const start = sync ? scan.start : txStart + 1;
  const offset = start - txStart;
  const waves = Array.from({ length: codes.length + 4 }, (_, k) => {
    const n = codes[k - txStart];
    const ideal = n === undefined ? [0, 0, 0, 0] : modulate(n);
    return ideal.map(v => v + noise());
  });
  let errors = 0;
  let firstError = -1;
  const received = new Uint8Array(frame.bytes.length);
  const points = Array.from(codes, (expected, k) => {
    const wave = waves[start + k];
    const point = demodulate(wave);
    if (expected !== point.code) {
      errors++;
      if (firstError < 0) firstError = k;
    }
    received[k >> 1] |= point.code << (k % 2 ? 0 : 4);
    return { ...point, expected, wave };
  });
  const finalImg = bytesToImage(img.width, img.height, received, ycc);
  return {
    pilot, scan, start, offset, received, points, errors, firstError, finalImg,
    ser: 100 * errors / codes.length,
    finalPsnr: computeRgbPsnr(img, finalImg),
  };
}
