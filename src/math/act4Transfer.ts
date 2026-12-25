import { sinc } from './u11';
import { haarDwt1D, haarIdwt1D } from './u15';
import { simulateImpactDenoise } from './mediaLab';
import { close, powerLoss, right, same, sameNumeric, tidy } from './shiftDiscovery';

export const SWEEPS = [100, 200, 300, 400];
export const RATES = [8, 10, 20];
export const RADAR_MID = 22.375;

// 教学用一维距离切片。两个等强、非相干点目标的平均功率相加。显示网格不改变接收链路。
export function radarSlice(mhz: number, fine: boolean) {
  const width = 150 / mhz;
  const power = (r: number) => sinc((r - 22) / width) ** 2 + sinc((r - 22.75) / width) ** 2;
  const n = fine ? 48 : 8;
  const ranges = Array.from({ length: n + 1 }, (_, i) => RADAR_MID + 3 * (i / n - .5));
  const data = ranges.map(power);
  const center = power(RADAR_MID);
  const target = power(22);
  const dip = tidy(1 - center / target);
  return { width, ranges, data, center, target, dip, passes: dip >= .35 };
}
export const requiredSweep = SWEEPS.findIndex(mhz => radarSlice(mhz, true).passes);
export const requiredRate = RATES.findIndex(fs => fs > 2 * 4);

export const ringCamera = (sectors: readonly number[]) =>
  sectors.map((v, i) => (v + sectors[(i + 1) % 4]) / 2);
export const RING_PROBES = ['再量第 1、2 格的平均', '量第 1、3 格的平均', '量全部四格的平均'];
export function ringWitness(values: string[]) {
  const x = values.map(Number);
  if (x.length !== 4 || values.some(s => !s.trim()) || !x.every(v => Number.isInteger(v) && v >= 0 && v <= 10))
    return '请填写四个 0 到 10 之间的整数。';
  const readings = ringCamera(x);
  const bad = readings.findIndex(v => v !== 5);
  if (bad >= 0) return `第 ${bad + 1} 格和第 ${(bad + 1) % 4 + 1} 格的平均是 ${readings[bad]}。先让它们加起来等于 10。`;
  if (Math.max(...x) < 8) return '确实符合四次读数。但这和全为 5 的图案会触发同一种结果。试着让一格更亮。';
  return '';
}

export const IMPACT_METHODS = ['傅里叶低通', 'Haar 0.42', 'Haar 0.55', 'Haar 0.70'];
const cuts = [0, .42, .55, .70];
export function impactRun(offset: number, method: number) {
  const original = simulateImpactDenoise(2026150);
  const clean = right(original.clean, offset), noisy = right(original.noisy, offset);
  // 同一噪声随记录一起循环移位。傅里叶低通与移位可交换，抽取式 Haar 须重新分组。
  const out = method === 0 ? right(original.fourierOut, offset)
    : haarIdwt1D(haarDwt1D(noisy).map((c, i) => i < 8 || Math.abs(c) >= cuts[method] ? c : 0));
  const ratio = Math.max(...out) / Math.max(...clean);
  const rms = Math.sqrt(powerLoss(out, clean) / clean.length);
  return { clean, noisy, out, ratio, rms, pass: ratio >= .8 && rms <= .12 };
}
export function highestPassing(offsets: number[]) {
  return IMPACT_METHODS.reduce((best, _, i) => offsets.every(k => impactRun(k, i).pass) ? i : best, -1);
}

// 独立任务采用不同的量程和不确定度，也允许构造顺序不同的证人。
export const LAMP_MEANS = [1, 3, 5, 2];
export const LAMP_OPTIONS = ['第 1、2 轮', '第 3、4 轮', '第 5、6 轮', '第 7、8 轮'];
export const LAMP_ACTIONS = ['直接判有闪光', '直接判没有闪光', '保留两种可能，换挡补测'];
export const LAMP_CHANNELS = ['重复保存全场均值', '只多存这两轮的半差', '两轮各取一半再相加'];

export function lampCheck(pair: number, values: string[], channel: number) {
  if (pair < 0) return '先选需要追查的两轮。';
  if (pair !== 2) return `这两轮加起来只有 ${2 * LAMP_MEANS[pair]}。有一轮达到 8，另一轮还能非负吗？`;
  if (values.length !== 4 || values.some(v => !v.trim() || !Number.isFinite(+v) || +v < 0 || +v > 10)) return '四个亮度都要在 0 到 10 之间。';
  const [a, b, c, d] = values.map(Number);
  if (!same([a + b, c + d], [10, 10])) return '两份记录都得符合值班表。分别核对两轮的总数。';
  if (Math.max(a, b) >= 8 || Math.max(c, d) < 8) return '让甲完全不亮到 8，乙至少一轮达到 8，看看还剩哪些自由。';
  if (channel !== 1) return '把你造的两对数都送进这个测量。新读数有变化吗？';
  return '';
}

export function peakRange(z: number, gain: number, radius: number) {
  const limit = (d: number) => Math.min(10, 5 + Math.max(0, d));
  return [limit((Math.abs(z) - radius) / gain), limit((Math.abs(z) + radius) / gain)];
}
export const DIM_RANGE = peakRange(.75, .25, .25);
export const BRIGHT_RANGE = peakRange(3.5, 1, .25);
export function lampVerdict(range: string[], action: number, finalRange: string[], verdict: number) {
  if (!sameNumeric(range, DIM_RANGE)) return '先去掉误差的影响，得到无噪读数的两端。再除以倍率，最后把半差换成亮度。';
  if (action !== 2) return '比较区间的两端与 8。你的结论能同时覆盖这两种可能吗？';
  if (!sameNumeric(finalRange, BRIGHT_RANGE)) return '新档的倍率是 1，读数变成了 3.5。误差仍可正可负。';
  if (verdict !== 1) return '范围已算对。即使按最小值算，和门槛 8 比起来如何？先区分“确定发生过”和“算出精确峰值”。';
  return '';
}

export const RECHECK = '复测一台记录鸟鸣的仪器。只分析慢变包络，已知它的最高频率为 6 Hz。可选每秒 12、15、30 点，包络允许任意初相。想用一个窗使时间标准差不超过 0.05 秒、频率标准差不超过 1 Hz。选能稳妥避开临界情况的最低档，再判断单窗要求能否实现。';
export const birdCheck = (rate: string, pick: number) => !!rate.trim() && close(Number(rate), 15) && pick === 1;
