/** 二阶共轭极点 p = σ ± jω_D 的品质因数 Q = |p| / (2|σ|) */
export function poleQualityFactor(sigma: number, omegaD: number): number {
  const absSigma = Math.abs(sigma);
  if (absSigma < 1e-9) return Infinity;
  return Math.hypot(sigma, omegaD) / (2 * absSigma);
}

/** 单位冲激响应 h(t) = e^{σt} sin(ω_D t) / ω_D（或实极点近似） */
export function poleImpulseResponse(sigma: number, omegaD: number, tMax = 12, steps = 240): { ts: number[]; ys: number[] } {
  const ts: number[] = [];
  const ys: number[] = [];
  const safeW = Math.max(1e-3, Math.abs(omegaD));
  for (let i = 0; i <= steps; i++) {
    const t = (tMax * i) / steps;
    ts.push(t);
    const val = Math.abs(omegaD) < 0.05 ? t * Math.exp(sigma * t) : (Math.exp(sigma * t) * Math.sin(safeW * t)) / safeW;
    ys.push(Math.max(-25, Math.min(25, val)));
  }
  return { ts, ys };
}

/** 一维 FDTD 波动推进（测试 Courant 数 S = c Δt / Δx：S ≤ 1 稳定，S > 1 谱半径越界爆炸） */
export function simulateFdtd1D(
  courantS: number,
  nx = 80,
  steps = 160,
): { finalField: number[]; maxAmp: number; diverged: boolean } {
  const uPrev = new Array<number>(nx).fill(0);
  const uCurr = new Array<number>(nx).fill(0);
  const uNext = new Array<number>(nx).fill(0);

  // 初始高斯波包置于中间
  const c0 = nx / 2;
  for (let i = 1; i < nx - 1; i++) {
    const d = (i - c0) / 5.0;
    uCurr[i] = Math.exp(-d * d);
    uPrev[i] = uCurr[i];
  }

  const s2 = courantS * courantS;
  let maxAmp = 1;
  let diverged = false;
  for (let n = 0; n < steps; n++) {
    for (let i = 1; i < nx - 1; i++) {
      uNext[i] = 2 * uCurr[i] - uPrev[i] + s2 * (uCurr[i + 1] - 2 * uCurr[i] + uCurr[i - 1]);
    }
    uNext[0] = 0;
    uNext[nx - 1] = 0;
    for (let i = 0; i < nx; i++) {
      uPrev[i] = uCurr[i];
      uCurr[i] = uNext[i];
      const a = Math.abs(uCurr[i]);
      if (a > maxAmp) maxAmp = a;
      if (!Number.isFinite(a) || a > 1e3) diverged = true;
    }
    if (diverged) break;
  }
  return {
    finalField: uCurr.map((v) => (Number.isFinite(v) ? Math.max(-5, Math.min(5, v)) : 0)),
    maxAmp: Number.isFinite(maxAmp) ? maxAmp : Infinity,
    diverged,
  };
}

/** 非正规上三角矩阵 A = [[a, b], [0, a]] 的解析矩阵指数 e^{At} 作用在初始向量 [0, 1] 上的范数（验证特征值全负仍会瞬态暴涨！） */
export function nonNormalTransientCurve(
  eigReal: number,
  coupling: number,
  tMax = 20,
  steps = 200,
): { ts: number[]; norms: number[]; peakNorm: number } {
  const ts: number[] = [];
  const norms: number[] = [];
  let peakNorm = 0;
  for (let i = 0; i <= steps; i++) {
    const t = (tMax * i) / steps;
    const e = Math.exp(eigReal * t);
    // e^{At} [0, 1]^T = [b t e^{at}, e^{at}]^T
    const norm = Math.hypot(coupling * t * e, e);
    ts.push(t);
    norms.push(norm);
    if (norm > peakNorm) peakNorm = norm;
  }
  return { ts, norms, peakNorm };
}
