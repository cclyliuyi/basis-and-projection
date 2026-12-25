import { cAbs, cDiv, cExp, cMul, dft, type Complex } from './common';
import { PHOTO } from './discovery';
import { dftSimilarityMag, offDiagonalLeakRatio, prefixMatrix } from './u05';
import { dct1D, idct1D, inverseRealFourier, largestIndices, realFourier } from './u06';
import { close, ECHO, powerLoss, PRIOR, rad, same, tidy } from './shiftDiscovery';

export const SHORT_SIGNALS = [PHOTO, [4, 6, 4, 6]] as const;
export const SENSOR_SIGNALS = [[2, 3, 4, 5, 6, 7, 8, 9], [5, 7, 8, 7, 5, 3, 2, 3]] as const;
export const BASIS_NAMES = ['首尾相接 · 傅里叶', '照镜子 · 余弦'];
export const SENSOR_NAMES = ['直线灯带', '环形灯带'];
export const REAL_LABELS = [
  ['底色', '余弦 1', '正弦 1', '交替'],
  ['底色', '余弦 1', '余弦 2', '余弦 3'],
];

function recover(x: readonly number[], basis: number) {
  return basis ? idct1D(x) : inverseRealFourier(x);
}

// 短练习可自选两个方向，综合实验约定三个固定方向，收发双方无需再传索引。
export function approximate(x: readonly number[], basis: number, indices?: readonly number[]) {
  const coords = basis ? dct1D(x) : realFourier(x);
  const kept = indices ?? largestIndices(coords, 2);
  const selected = coords.map((v, i) => kept.includes(i) ? v : 0);
  const reconstruction = recover(selected, basis);
  return { coords, kept, reconstruction, error: powerLoss(x, reconstruction) };
}

export function compressStrip(signal: number, basis: number) {
  const data = SENSOR_SIGNALS[signal];
  const result = approximate(data, basis, [0, 1, 2]);
  return { ...result, data, sent: result.coords.slice(0, 3) };
}

export const RELAY_STATES = ['普通回声', '频率偏了', '一道被抹掉'];
const SIZE = 4;

export function relayExperiment(signal: number, basis: number, prefix: number, mode: number, fix = -1) {
  const source = compressStrip(signal, basis);
  const kernel = mode === 2 ? [.5, .5] : ECHO;
  const offset = mode === 1 && fix !== 1 ? .25 : 0;
  // 底色专门送上 k=2，能观察到“对角但不可逆”；k=0 是备用通道。
  const carriers = [fix === 2 ? 0 : 2, 1, 3];
  const bins = Array<number>(SIZE).fill(0);
  carriers.forEach((carrier, i) => { bins[carrier] = source.sent[i]; });
  const samples = dft(bins, true);
  const stream = [
    ...PRIOR.map(re => ({ re, im: 0 })),
    ...samples.slice(SIZE - prefix), ...samples,
  ];
  const rx = samples.map((_, n) => {
    const sum: Complex = { re: 0, im: 0 };
    kernel.forEach((weight, lag) => {
      const z = stream[PRIOR.length + prefix + n - lag];
      sum.re += weight * z.re;
      sum.im += weight * z.im;
    });
    return cMul(sum, cExp(2 * Math.PI * offset * n / SIZE));
  });
  const freq = dft(rx);
  const gains = dft([...kernel, ...Array<number>(SIZE - kernel.length).fill(0)]);
  const recovered = carriers.map(k => cAbs(gains[k]) < 1e-10 ? null : cDiv(freq[k], gains[k]));
  const matrix = dftSimilarityMag(prefixMatrix(kernel, SIZE, prefix), offset);
  const leakage = offDiagonalLeakRatio(matrix);
  const previous = prefix < kernel.length - 1;
  const lost = recovered.includes(null);
  const matches = !previous && close(leakage, 0) && !lost &&
    recovered.every((z, i) => z && close(z.re, source.sent[i]) && close(z.im, 0));
  // 演示接收端的实际显示约定，丢失用零占位，复数取实部。是否成功还需核对虚部。
  const image = recover([...recovered.map(z => z?.re ?? 0), 0, 0, 0, 0, 0], basis);
  return { source, carriers, samples, rx, freq, gains, matrix, leakage, previous, lost, matches, recovered,
    image, error: powerLoss(source.data, image), deliveryError: powerLoss(source.reconstruction, image) };
}

export function kilnReading(m: number, degrees: number) {
  return tidy(6 + 2 * Math.cos(m * rad(degrees)));
}

export const ringSamples = (m: number) => Array.from({ length: 8 }, (_, n) => kilnReading(m, n * 45));
export const KILN = ringSamples(2);

export function compareProbes(m: number, angle: number) {
  const data = ringSamples(m);
  const old = kilnReading(2, angle);
  const extra = kilnReading(m, angle);
  const aliases = m !== 2 && same(KILN, data);
  return { data, old, extra, aliases, separates: aliases && !close(old, extra) };
}
