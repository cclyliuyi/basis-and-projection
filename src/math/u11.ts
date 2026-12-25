/** 计算信号频率 f0 在采样率 fs 下混叠后的表观频率（落入 [0, fs/2]） */
export function aliasFrequency(f0: number, fs: number): number {
  const safeFs = Math.max(1e-6, fs);
  const rem = ((f0 % safeFs) + safeFs) % safeFs;
  return rem <= safeFs / 2 ? rem : safeFs - rem;
}

/** 每秒跨过的相同辐条间隔。对应最短位移，正负半步在临界处给同一条记录。 */
export function wheelReading(rps: number, fps: number, marked: boolean) {
  const repeat = marked ? 1 : 4;
  const rate = repeat * rps;
  const rem = ((rate % fps) + fps) % fps;
  const ambiguous = Math.abs(rem - fps / 2) < 1e-9;
  const apparent = rem > fps / 2 ? rem - fps : rem;
  return { rate, ambiguous, apparent, safe: fps > 2 * Math.abs(rate) };
}

/** 标准归一化 sinc(u) = sin(πu)/(πu) */
export function sinc(u: number): number {
  if (Math.abs(u) < 1e-10) return 1;
  return Math.sin(Math.PI * u) / (Math.PI * u);
}

/** 均匀线阵阵因子幅值（d 为阵元间距/波长，steerDeg 为扫描角） */
export function arrayFactor(
  numElements: number,
  dOverLambda: number,
  steerDeg: number,
  thetasRad: readonly number[],
): number[] {
  const steerRad = (steerDeg * Math.PI) / 180;
  return thetasRad.map((th) => {
    const psi = 2 * Math.PI * dOverLambda * (Math.sin(th) - Math.sin(steerRad));
    if (Math.abs(Math.sin(psi / 2)) < 1e-10) return 1;
    return Math.abs(Math.sin((numElements * psi) / 2) / (numElements * Math.sin(psi / 2)));
  });
}

/** 检测主瓣之外是否存在接近 1 的空间栅瓣（含 ±90° 端射临界点） */
export function hasGratingLobe(dOverLambda: number, steerDeg = 0): boolean {
  const limit = 1 / (1 + Math.abs(Math.sin((steerDeg * Math.PI) / 180)));
  return dOverLambda >= limit - 1e-6;
}

/** 带限信号用有限项移位 sinc 正交基重建（演示 sinc 基展开与截断振铃） */
export function sincReconstruct(
  fn: (t: number) => number,
  t: number,
  Ts: number,
  nMin: number,
  nMax: number,
): number {
  let s = 0;
  for (let n = nMin; n <= nMax; n++) {
    s += fn(n * Ts) * sinc((t - n * Ts) / Ts);
  }
  return s;
}
