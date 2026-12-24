import { cExp, dft, type Complex } from './common';

export type ImpulseKey = 'expDecay' | 'boxcar' | 'oscillatory' | 'edge';
export type InputWaveKind = 'sine' | 'square' | 'triangle';

/** 比较不同输入波形通过 LTI 系统后的保形性（只有正弦波不变形） */
export function convolveWaveform(
  kind: InputWaveKind,
  h: readonly number[],
  omega: number,
  len = 180,
): { input: number[]; output: number[]; shapeError: number } {
  const input = Array.from({ length: len }, (_, n) => {
    const phase = omega * n;
    if (kind === 'sine') return Math.cos(phase);
    if (kind === 'square') return Math.sin(phase) >= 0 ? 1 : -1;
    // triangle wave in [-1, 1]
    return (2 / Math.PI) * Math.asin(Math.sin(phase));
  });
  const output = linearConvolve(input, h);
  const H = freqResponseAt(h, omega);
  const gain = Math.max(1e-6, Math.hypot(H.re, H.im));
  const phaseRad = Math.atan2(H.im, H.re);
  // 对比“理想只改幅相（延迟 φ/ω）”与实际输出波形的稳态偏差
  let errSq = 0;
  let refSq = 0;
  const start = Math.min(len - 1, Math.max(h.length, 40));
  for (let n = start; n < len; n++) {
    const idealShift = n + phaseRad / Math.max(1e-4, omega);
    const refVal =
      kind === 'sine'
        ? Math.cos(omega * idealShift)
        : kind === 'square'
          ? Math.sin(omega * idealShift) >= 0 ? 1 : -1
          : (2 / Math.PI) * Math.asin(Math.sin(omega * idealShift));
    const expected = gain * refVal;
    errSq += (output[n] - expected) ** 2;
    refSq += expected ** 2;
  }
  return { input, output, shapeError: Math.sqrt(errSq / Math.max(1e-9, refSq)) };
}

export const IMPULSE_META: Record<ImpulseKey, { label: string; desc: string }> = {
  expDecay: { label: '指数衰减（RC 低通）', desc: '高频被压扁，低频顺利通过' },
  boxcar: { label: '滑动平均（矩形窗）', desc: '平滑毛刺，频响呈 sinc 形状' },
  oscillatory: { label: '阻尼振铃（LC 选频）', desc: '专门挑出某个共振频率放大' },
  edge: { label: '差分检边（高通）', desc: '压掉慢变化，突出跳变和尖峰' },
};

export function makeImpulseResponse(key: ImpulseKey, len = 48): number[] {
  const h = new Array<number>(len).fill(0);
  if (key === 'expDecay') {
    let s = 0;
    for (let n = 0; n < len; n++) {
      h[n] = Math.exp(-n / 6.5);
      s += h[n];
    }
    return h.map((v) => v / s);
  }
  if (key === 'boxcar') {
    const w = 8;
    for (let n = 0; n < w; n++) h[n] = 1 / w;
    return h;
  }
  if (key === 'oscillatory') {
    let s = 0;
    for (let n = 0; n < len; n++) {
      h[n] = Math.exp(-n / 12) * Math.cos(0.65 * n);
      s += Math.abs(h[n]);
    }
    return h.map((v) => (2.5 * v) / s);
  }
  // edge (high-pass)
  h[0] = 0.65;
  h[1] = -0.65;
  return h;
}

/** 离散时间线性卷积 y = x * h（长度 len(x)） */
export function linearConvolve(x: readonly number[], h: readonly number[]): number[] {
  const N = x.length;
  const M = h.length;
  const y = new Array<number>(N).fill(0);
  for (let n = 0; n < N; n++) {
    let acc = 0;
    for (let k = 0; k < M; k++) {
      if (n - k >= 0) acc += h[k] * x[n - k];
    }
    y[n] = acc;
  }
  return y;
}

/** 频率响应 H(e^{jω}) = ∑ h[k] e^{-jkω} */
export function freqResponseAt(h: readonly number[], omega: number): Complex {
  let re = 0;
  let im = 0;
  for (let k = 0; k < h.length; k++) {
    const e = cExp(-omega * k);
    re += h[k] * e.re;
    im += h[k] * e.im;
  }
  return { re, im };
}

/** 衡量正弦信号经过系统后的幅值/相位以及与纯正弦的拟合残差（越接近 0 越像纯正弦） */
export function sineEigenCheck(
  h: readonly number[],
  omega: number,
  mode: 'lti' | 'timeVarying' | 'nonlinear',
  len = 220,
): { input: number[]; output: number[]; predicted: number[]; maxErrAfterTransient: number; gain: number; phaseRad: number } {
  const input = Array.from({ length: len }, (_, n) => Math.cos(omega * n));
  const output = new Array<number>(len).fill(0);
  const H = freqResponseAt(h, omega);
  const gain = Math.hypot(H.re, H.im);
  const phaseRad = Math.atan2(H.im, H.re);
  const predicted = Array.from({ length: len }, (_, n) => gain * Math.cos(omega * n + phaseRad));

  if (mode === 'lti') {
    const conv = linearConvolve(input, h);
    for (let n = 0; n < len; n++) output[n] = conv[n];
  } else if (mode === 'timeVarying') {
    // 模拟多普勒/时变调制：增益随时间摆动，破坏平移对称
    const conv = linearConvolve(input, h);
    for (let n = 0; n < len; n++) output[n] = conv[n] * (1 + 0.55 * Math.sin(0.08 * n));
  } else {
    // 非线性（软饱和 + 平方谐波），破坏线性叠加
    const conv = linearConvolve(input, h);
    for (let n = 0; n < len; n++) output[n] = 0.72 * conv[n] + 0.45 * conv[n] * conv[n];
  }

  let maxErr = 0;
  for (let n = h.length; n < len; n++) {
    maxErr = Math.max(maxErr, Math.abs(output[n] - predicted[n]));
  }
  return { input, output, predicted, maxErrAfterTransient: maxErr, gain, phaseRad };
}

/** 有限截断窗的频谱泄漏计算（对比矩形窗 vs 汉宁窗） */
export function windowedSpectrum(
  freqBins: number,
  windowType: 'rect' | 'hann',
  N = 128,
): { freqs: number[]; magsDb: number[] } {
  const sig = Array.from({ length: N }, (_, n) => {
    const w = windowType === 'hann' ? 0.5 * (1 - Math.cos((2 * Math.PI * n) / (N - 1))) : 1;
    return w * Math.cos((2 * Math.PI * freqBins * n) / N);
  });
  const spec = dft(sig);
  const half = N / 2;
  const mags = spec.slice(0, half).map((z) => Math.hypot(z.re, z.im));
  const peak = Math.max(1e-9, ...mags);
  return {
    freqs: Array.from({ length: half }, (_, k) => k),
    magsDb: mags.map((m) => Math.max(-65, 20 * Math.log10(Math.max(1e-9, m / peak)))),
  };
}

/** 均匀天线口径场的角谱传播（近场 → 远场，含传播波与倏逝波衰减） */
export function aperturePropagate(
  apertureWidthLambda: number,
  steerDeg: number,
  zLambda: number,
  numPts = 160,
): { xs: number[]; fieldAmp: number[]; farPatternAmp: number[]; angleDegs: number[]; evanescentCutoff: number } {
  const L = 24; // 计算域宽度（λ）
  const dx = L / numPts;
  const steerRad = (steerDeg * Math.PI) / 180;
  const k0 = 2 * Math.PI; // 以 λ=1 归一化，故 k0 = 2π

  // 构造口径场 a(x) = rect(x/D) * exp(-j k0 x sin θ_0)
  const field0: Complex[] = Array.from({ length: numPts }, (_, i) => {
    const x = -L / 2 + i * dx;
    if (Math.abs(x) <= apertureWidthLambda / 2) {
      return cExp(-k0 * x * Math.sin(steerRad));
    }
    return { re: 0, im: 0 };
  });

  // DFT -> 角谱（带 kx 中心搬移）
  const spec = dft(field0);
  const propagatedSpec: Complex[] = spec.map((s, m) => {
    const signedM = m < numPts / 2 ? m : m - numPts;
    const kx = (2 * Math.PI * signedM) / L;
    const diff = k0 * k0 - kx * kx;
    if (diff >= 0) {
      // 传播波：纯相位旋转
      const kz = Math.sqrt(diff);
      const p = cExp(-kz * zLambda);
      return { re: s.re * p.re - s.im * p.im, im: s.re * p.im + s.im * p.re };
    }
    // 倏逝波：沿 z 指数衰减
    const alpha = Math.sqrt(-diff);
    const atten = Math.exp(-alpha * Math.max(0, zLambda));
    return { re: s.re * atten, im: s.im * atten };
  });

  // IDFT 回到空间域
  const fieldZ = dft(propagatedSpec, true);
  const fieldAmp = fieldZ.map((z) => Math.hypot(z.re, z.im));
  const maxField = Math.max(1e-9, ...fieldAmp);

  // 远场角度方向图（-80° .. +80°）
  const angleDegs: number[] = [];
  const farPatternAmp: number[] = [];
  for (let deg = -80; deg <= 80; deg += 2) {
    const rad = (deg * Math.PI) / 180;
    const u = Math.sin(rad) - Math.sin(steerRad);
    const arg = Math.PI * apertureWidthLambda * u;
    const sincVal = Math.abs(arg) < 1e-8 ? 1 : Math.sin(arg) / arg;
    angleDegs.push(deg);
    farPatternAmp.push(Math.abs(sincVal));
  }

  return {
    xs: Array.from({ length: numPts }, (_, i) => -L / 2 + i * dx),
    fieldAmp: fieldAmp.map((v) => v / maxField),
    farPatternAmp,
    angleDegs,
    evanescentCutoff: 1, // |kx / k0| = 1
  };
}
