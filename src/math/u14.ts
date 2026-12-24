import { cExp } from './common';
import { BARKER13 } from './u02';

/** 脉冲形状的时域/频域二阶矩乘积 Δt · Δω（理论下限 0.5，高斯取等） */
export function pulseUncertainty(kind: 'gaussian' | 'rect', sigma = 1.0): {
  dt: number;
  dw: number;
  product: number;
  ts: number[];
  ft: number[];
  ws: number[];
  fw: number[];
} {
  if (kind === 'gaussian') {
    const dt = sigma / Math.SQRT2;
    const dw = 1 / (Math.SQRT2 * sigma);
    const ts = Array.from({ length: 160 }, (_, i) => -4 + (8 * i) / 159);
    const ft = ts.map((t) => Math.exp(-(t * t) / (2 * sigma * sigma)));
    const ws = Array.from({ length: 160 }, (_, i) => -6 + (12 * i) / 159);
    const fw = ws.map((w) => Math.exp(-(w * w * sigma * sigma) / 2));
    return { dt, dw, product: dt * dw, ts, ft, ws, fw };
  }
  // 矩形脉冲（宽度 2T = 2*sigma）频谱为 sinc，二阶矩理论发散；此处以有限截断带 [-W, W] 计算显示明显 > 0.5
  const T = sigma;
  const ts = Array.from({ length: 160 }, (_, i) => -4 + (8 * i) / 159);
  const ft = ts.map((t) => (Math.abs(t) <= T ? 1 : 0));
  const ws = Array.from({ length: 240 }, (_, i) => -12 + (24 * i) / 239);
  const fw = ws.map((w) => {
    const arg = w * T;
    return Math.abs(arg) < 1e-8 ? 1 : Math.sin(arg) / arg;
  });
  const dt = T / Math.sqrt(3);
  // 用数值积分计算截断带内频域标准差
  let normW = 0;
  let varW = 0;
  const dwStep = ws[1] - ws[0];
  for (let i = 0; i < ws.length; i++) {
    const p = fw[i] * fw[i];
    normW += p * dwStep;
    varW += ws[i] * ws[i] * p * dwStep;
  }
  const dw = Math.sqrt(varW / Math.max(1e-12, normW));
  return { dt, dw, product: dt * dw, ts, ft, ws, fw };
}

export type RadarWaveKey = 'rect' | 'lfm' | 'barker';

/** 离散雷达模糊函数 |χ(τ, ν)|² 与总体积验证（Woodward 定理：总体积 = E²） */
export function computeAmbiguitySurface(kind: RadarWaveKey): {
  grid: number[][]; // nNu × nTau（归一化 [0,1]）
  volumeRatio: number; // 数值体积 / E²
  taus: number[];
  nus: number[];
} {
  const N = 26;
  const sig: { re: number; im: number }[] = [];
  if (kind === 'rect') {
    for (let n = 0; n < N; n++) sig.push({ re: 1, im: 0 });
  } else if (kind === 'lfm') {
    for (let n = 0; n < N; n++) {
      const u = (n - (N - 1) / 2) / (N / 2);
      sig.push(cExp(Math.PI * 3.8 * u * u * 0.5));
    }
  } else {
    // 巴克码-13 过采样 2 倍 → 26 点
    for (let n = 0; n < N; n++) sig.push({ re: BARKER13[Math.floor(n / 2)], im: 0 });
  }

  // 能量归一到 E = 1
  const eRaw = sig.reduce((s, z) => s + z.re * z.re + z.im * z.im, 0);
  const norm = Math.sqrt(eRaw);
  const s = sig.map((z) => ({ re: z.re / norm, im: z.im / norm }));

  const nTau = 2 * N - 1;
  const nNu = 41;
  const taus = Array.from({ length: nTau }, (_, i) => i - (N - 1));
  const nus = Array.from({ length: nNu }, (_, i) => -0.5 + i / (nNu - 1));
  const dNu = 1 / (nNu - 1);

  const grid: number[][] = Array.from({ length: nNu }, () => new Array<number>(nTau).fill(0));
  let volume = 0;
  for (let vi = 0; vi < nNu; vi++) {
    const nu = nus[vi];
    for (let ti = 0; ti < nTau; ti++) {
      const tau = taus[ti];
      let re = 0;
      let im = 0;
      for (let n = 0; n < N; n++) {
        const m = n + tau;
        if (m < 0 || m >= N) continue;
        // s[n] * s*[m] * e^{-j 2π ν n}
        const pr = s[n].re * s[m].re + s[n].im * s[m].im;
        const pi = s[n].im * s[m].re - s[n].re * s[m].im;
        const ph = cExp(-2 * Math.PI * nu * n);
        re += pr * ph.re - pi * ph.im;
        im += pr * ph.im + pi * ph.re;
      }
      const val = re * re + im * im;
      grid[vi][ti] = val;
      volume += val * dNu;
    }
  }
  return { grid, volumeRatio: volume, taus, nus };
}

/** Chu 小天线辐射 Q 值下限：Q_min = 1/(ka)³ + 1/(ka) */
export function chuQMin(ka: number): number {
  const x = Math.max(0.15, ka);
  return 1 / (x * x * x) + 1 / x;
}
