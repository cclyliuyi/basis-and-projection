import { makeRng, ridgeRegressionSolve, vecDot } from './common';
import type { RgbImage } from './mediaLab';

// 一个可复算的小模型。3×3 低清块与中心的差值 → 固定特征 → 16 个共享线性读出。
// 模型看不到待评分的原图。训练样本仅为独立合成的斜边、波纹与缓坡。
export const TRAINING_PATCHES = 640;
function features(tile: number[]) {
  const d = tile.map(v => v - tile[4]).filter((_, i) => i !== 4);
  return d.flatMap(x => [x, Math.sin(Math.PI * x), Math.max(0, x - .12), Math.max(0, -x - .12)]);
}

function fitReadout() {
  const rng = makeRng(715201);
  const samples: number[][] = [], residuals: number[][] = [];
  for (let n = 0; n < TRAINING_PATCHES; n++) {
    const phi = rng() * Math.PI * 2, offset = rng() * 2 - 1;
    const contrast = rng() * .42 + .04, freq = rng() * .45 + .05;
    const low = Array(9).fill(0) as number[], inner: number[] = [];
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const s = ((x - 5.5) * Math.cos(phi) + (y - 5.5) * Math.sin(phi)) / 4 - offset;
      const detail = n % 3 === 0 ? Math.sign(s) : n % 3 === 1 ? Math.sin(2 * Math.PI * freq * s) : Math.tanh(2 * s);
      const v = .5 + contrast * detail;
      const index = Math.floor(y / 4) * 3 + Math.floor(x / 4);
      low[index] += v / 16;
      if (index === 4) inner.push(v);
    }
    samples.push(features(low));
    residuals.push(inner.map(v => v - low[4]));
  }
  return Array.from({ length: 16 }, (_, i) => ridgeRegressionSolve(samples, residuals.map(r => r[i]), .08));
}

let weights: number[][] | undefined;
export function recoverFromMeans(low: RgbImage): RgbImage {
  const model = weights ??= fitReadout();
  const width = low.width * 4, height = low.height * 4;
  const data = new Float32Array(width * height * 3);
  const clamp = (k: number, n: number) => Math.max(0, Math.min(k, n - 1));
  for (let y = 0; y < low.height; y++) for (let x = 0; x < low.width; x++) for (let c = 0; c < 3; c++) {
    const tile = Array.from({ length: 9 }, (_, i) => {
      const u = clamp(x + i % 3 - 1, low.width), v = clamp(y + Math.floor(i / 3) - 1, low.height);
      return low.data[3 * (v * low.width + u) + c];
    });
    const z = features(tile);
    const raw = model.map(w => vecDot(w, z));
    // 将补出的细节限制在不改变实测块均值的方向，统一缩小以避免剪裁改变均值。
    const mean = raw.reduce((s, v) => s + v, 0) / 16;
    const detail = raw.map(v => v - mean);
    const scale = Math.min(1, ...detail.map(d => d > 0 ? (1 - tile[4]) / d : d < 0 ? -tile[4] / d : 1));
    detail.forEach((d, i) => {
      const k = (4 * y + Math.floor(i / 4)) * width + 4 * x + i % 4;
      data[3 * k + c] = tile[4] + d * scale;
    });
  }
  return { width, height, data };
}
