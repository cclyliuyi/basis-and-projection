import { legendreP, realSphericalHarmonic, sphericalBesselJ, type Complex } from './common';

export { realSphericalHarmonic, sphericalBesselJ };

/** 平面波的球面波展开（Rayleigh 展开）：e^{j ka cosθ} ≈ ∑_{l=0}^N j^l (2l+1) j_l(ka) P_l(cosθ) */
export function planeWaveExpansion(ka: number, cosTheta: number, maxN: number): Complex {
  let re = 0;
  let im = 0;
  for (let l = 0; l <= maxN; l++) {
    const coeff = (2 * l + 1) * sphericalBesselJ(l, ka) * legendreP(l, cosTheta);
    const mod = l % 4;
    if (mod === 0) re += coeff;
    else if (mod === 1) im += coeff;
    else if (mod === 2) re -= coeff;
    else im -= coeff;
  }
  return { re, im };
}

/** 计算不同截断阶数 N = 0..maxPlotN 下的展开误差 |近似 - 精确| */
export function rayleighErrorCurve(ka: number, cosTheta = 0.6, maxPlotN = 28): { N: number; error: number }[] {
  const exactRe = Math.cos(ka * cosTheta);
  const exactIm = Math.sin(ka * cosTheta);
  const out: { N: number; error: number }[] = [];
  for (let N = 0; N <= maxPlotN; N++) {
    const approx = planeWaveExpansion(ka, cosTheta, N);
    out.push({ N, error: Math.hypot(approx.re - exactRe, approx.im - exactIm) });
  }
  return out;
}

/** 球面数值内积 ∫ Y_l1^{m1} Y_l2^{m2} sinθ dθ dφ */
export function sphereInnerProduct(
  l1: number,
  m1: number,
  l2: number,
  m2: number,
  nTheta = 48,
  nPhi = 48,
): number {
  let sum = 0;
  const dTh = Math.PI / nTheta;
  const dPh = (2 * Math.PI) / nPhi;
  for (let i = 0; i < nTheta; i++) {
    const theta = (i + 0.5) * dTh;
    const sinTh = Math.sin(theta);
    for (let j = 0; j < nPhi; j++) {
      const phi = (j + 0.5) * dPh;
      sum +=
        realSphericalHarmonic(l1, m1, theta, phi) *
        realSphericalHarmonic(l2, m2, theta, phi) *
        sinTh *
        dTh *
        dPh;
    }
  }
  return sum;
}

/** 模拟外场/椭球破缺对 (2l+1) 重简并能级的分裂效果 */
export function degeneracySplitLevels(l: number, baseEnergy: number, breakStrength: number): { m: number; energy: number }[] {
  const out: { m: number; energy: number }[] = [];
  for (let m = -l; m <= l; m++) {
    // 线性 Zeeman 效应 + 二次微扰分裂
    out.push({
      m,
      energy: baseEnergy + breakStrength * (m * 0.25 + 0.04 * (m * m - (l * (l + 1)) / 3)),
    });
  }
  return out;
}
