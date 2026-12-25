import { dpssSpectrumAndTapers } from './u13';
import { pulseUncertainty } from './u14';
import { powerLoss, tidy } from './shiftDiscovery';
import { haarDwt1D, haarIdwt1D } from './u15';

export const GAINS = [1, .1, 0];
export const LIMIT = .2;
export const splitLight = (d: number) => [tidy(5 + d), tidy(5 - d)];
// 两盏灯的平均值精确，测到的半差为 σd+e。单位相同，|e|≤0.2。
export function camera(sigma: number, d: number, noise: number) {
  const z = tidy(sigma * d + noise);
  const reverse = sigma === 0 ? null : tidy(z / sigma);
  const uncertainty = sigma === 0 ? null : tidy(LIMIT / sigma);
  return { original: splitLight(d), image: splitLight(z), z, reverse, uncertainty };
}
export const LAMBDAS = [0, .01, .03, .09];
export function calibrationTrial(lambda: number, held = false) {
  const sigma = .1;
  const truth = held ? [3] : [2, 0];
  const measured = truth.map((d, i) => camera(sigma, d, held ? 0 : i ? -.2 : .2).z);
  const estimates = measured.map(z => tidy(sigma * z / (sigma ** 2 + lambda)));
  return { truth, measured, estimates, risk: tidy(powerLoss(truth, estimates) / truth.length) };
}

// 离散集中算子的半带宽按“周/样本”填写，物理半带宽按 Hz 填写。
export const BANDS = [
  { fs: 16, time: 1, bandwidth: 2 }, { fs: 32, time: 1, bandwidth: 2 },
  { fs: 16, time: 2, bandwidth: 2 }, { fs: 16, time: 1, bandwidth: 4 },
];
export function bandExperiment(index: number) {
  const { fs, time, bandwidth } = BANDS[index];
  const count = fs * time;
  const { values: levels, tapers } = dpssSpectrumAndTapers(count, bandwidth / fs);
  const trace = tidy(levels.reduce((s, v) => s + v, 0));
  return { fs, time, bandwidth, count, levels, trace, tapers };
}

// 对同一条有限记录逐频投影。除以 fs 后按 Hz 积分，一个频率周期的面积等于样本平方和。
export function spectralEnergy(record: readonly number[], fs: number, f: number) {
  const step = -2 * Math.PI * f / fs;
  let re = 0, im = 0;
  for (let n = 0; n < record.length; n++) {
    re += record[n] * Math.cos(n * step);
    im += record[n] * Math.sin(n * step);
  }
  return (re * re + im * im) / fs;
}

// 在同一条 64 Hz 时钟上，矩形窗的两次校准。右端不包含。
// 按长度归一化的复正弦互投，与一次单位冲击能否进入这扇窗。
export const SIZES = [8, 16, 32, 64];
export const RATE = 64;
export const CLICK_AT = 32;
export function windowTrial(size: number, start: number) {
  const phase = (f: number, i: number) => 2 * Math.PI * f * i / RATE;
  const mean = (f: number) => {
    let re = 0, im = 0;
    for (let i = start; i < start + size; i++) {
      const angle = phase(8 - f, i);
      re += Math.cos(angle);
      im += Math.sin(angle);
    }
    return { x: re / size, y: im / size, length: tidy(Math.hypot(re, im) / size) };
  };
  const projection = (f: number) => mean(f).length;
  const arrows = Array.from({ length: size }, (_, i) => {
    const a = phase(8 - 10, start + i);
    return { x: Math.cos(a), y: Math.sin(a) };
  });
  const average = mean(10);
  const gap = (10 - 8) * size / RATE;
  const hasClick = start <= CLICK_AT && CLICK_AT < start + size;
  return { projection, leak: average.length, arrows, average, gap, hasClick, duration: size / RATE };
}

export function gaussianWindow(ms: number) {
  const pulse = pulseUncertainty('gaussian', Math.SQRT2 * ms / 1000);
  const dt = pulse.dt, df = pulse.dw / (2 * Math.PI);
  return { dt, df, dw: pulse.dw, product: pulse.product,
    timePower: (seconds: number) => Math.exp(-.5 * (seconds / dt) ** 2),
    freqPower: (hz: number) => Math.exp(-.5 * (hz / df) ** 2) };
}

export const SEATS = [2, 2, 2, 2, 4, 4, 8, 0];
export const STEADY = [2, 2, 2, 2, 4, 4, 4, 4];
export function halves(values: readonly number[]) {
  const left = values.filter((_, i) => i % 2 === 0);
  return { means: left.map((a, i) => (a + values[2 * i + 1]) / 2),
    details: left.map((a, i) => (a - values[2 * i + 1]) / 2) };
}

// 书写用峰值 ±1 的印章，在正交 Haar 的单位长度坐标里统一做投影和逆变换。
export function stamp(index: number, count = 8) {
  const unit = haarIdwt1D(Array.from({ length: count }, (_, i) => Number(i === index)));
  const length = 1 / Math.max(...unit.map(Math.abs));
  const shape = unit.map(v => tidy(v * length));
  const start = shape.findIndex(v => v !== 0);
  const size = shape.filter(v => v !== 0).length;
  return { shape, length, size, start };
}
export function imprint(values: readonly number[], chosen: readonly boolean[]) {
  const coeffs = haarDwt1D(values);
  const amounts = coeffs.map((c, i) => tidy(c / stamp(i, values.length).length));
  const result = haarIdwt1D(coeffs.map((v, i) => chosen[i] ? v : 0)).map(v => tidy(v));
  return { result, amounts, coeffs, error: tidy(powerLoss(values, result)) };
}
export function keepLargest(values: readonly number[], k: number) {
  const coeffs = haarDwt1D(values);
  const top = coeffs.map((c, i) => ({ v: tidy(Math.abs(c)), i })).sort((a, b) => b.v - a.v || a.i - b.i).slice(0, k);
  const chosen = coeffs.map((_, i) => top.some(t => t.i === i));
  return { ...imprint(values, chosen), chosen, count: coeffs.filter(c => tidy(c) !== 0).length };
}
