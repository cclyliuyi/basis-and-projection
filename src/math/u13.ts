import { jacobiEigenSymmetric, matVec, svdReal } from './common';

/** 构造离散长球波函数（DPSS / Slepian）算子矩阵并求本征值谱（呈现陡峭 2NW 台阶！） */
export function dpssEigenvalues(N: number, W: number): number[] {
  const mat: number[][] = Array.from({ length: N }, (_, m) =>
    Array.from({ length: N }, (_, n) => {
      const d = m - n;
      if (d === 0) return 2 * W;
      return Math.sin(2 * Math.PI * W * d) / (Math.PI * d);
    }),
  );
  const { values } = jacobiEigenSymmetric(mat, 80);
  // 转为降序并夹紧到 [0, 1]
  return [...values].reverse().map((v) => Math.max(0, Math.min(1, v)));
}

/** 返回 DPSS 降序本征值及对应 Slepian 窗本征序列 tapers[k][n] */
export function dpssSpectrumAndTapers(N: number, W: number): { values: number[]; tapers: number[][] } {
  const mat: number[][] = Array.from({ length: N }, (_, m) =>
    Array.from({ length: N }, (_, n) => {
      const d = m - n;
      if (d === 0) return 2 * W;
      return Math.sin(2 * Math.PI * W * d) / (Math.PI * d);
    }),
  );
  const eig = jacobiEigenSymmetric(mat, 80);
  const order = Array.from({ length: N }, (_, i) => N - 1 - i);
  return {
    values: order.map((idx) => Math.max(0, Math.min(1, eig.values[idx]))),
    tapers: order.map((idx) => eig.vectors.map((row) => row[idx])),
  };
}

/** 构造 1D 高斯模糊卷积矩阵（用于截断 SVD 反卷积失效实验） */
export function gaussianBlurMatrix(N: number, sigma = 2.0): number[][] {
  const H: number[][] = Array.from({ length: N }, (_, i) => {
    const row = Array.from({ length: N }, (_, j) => {
      const d = i - j;
      return Math.exp(-(d * d) / (2 * sigma * sigma));
    });
    const sum = row.reduce((s, v) => s + v, 0);
    return row.map((v) => v / sum);
  });
  return H;
}

/** 截断 SVD 反卷积：演示 K 过小欠分辨、K 过大噪声炸屏 */
export function truncatedSvdDeconvolve(
  H: readonly (readonly number[])[],
  y: readonly number[],
  K: number,
  precomputedSvd?: { U: number[][]; S: number[]; V: number[][] },
): { xhat: number[]; singularValues: number[]; rmsErrVsTrue?: number } {
  const N = H.length;
  const svd = precomputedSvd ?? svdReal(H);
  const xhat = new Array<number>(N).fill(0);
  const rank = Math.max(1, Math.min(K, svd.S.length));
  for (let k = 0; k < rank; k++) {
    const s = svd.S[k];
    if (s < 1e-12) continue;
    let uty = 0;
    for (let i = 0; i < N; i++) uty += svd.U[i][k] * y[i];
    const coeff = uty / s;
    for (let j = 0; j < N; j++) xhat[j] += coeff * svd.V[j][k];
  }
  return { xhat, singularValues: svd.S };
}

/** MIMO 信道注水功率分配（最大化 ∑ log₂(1 + p_i * g_i) s.t. ∑ p_i = P_total, p_i >= 0） */
export function waterfilling(gains: readonly number[], totalPower: number): { powers: number[]; waterLevel: number; capacity: number } {
  const n = gains.length;
  const invG = gains.map((g) => 1 / Math.max(1e-9, g));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => invG[a] - invG[b]);

  let activeCount = n;
  let waterLevel = 0;
  for (let k = n; k >= 1; k--) {
    const sumInv = order.slice(0, k).reduce((s, idx) => s + invG[idx], 0);
    const mu = (totalPower + sumInv) / k;
    const worstInv = invG[order[k - 1]];
    if (mu > worstInv || k === 1) {
      waterLevel = mu;
      activeCount = k;
      break;
    }
  }

  const powers = new Array<number>(n).fill(0);
  let capacity = 0;
  for (let i = 0; i < activeCount; i++) {
    const idx = order[i];
    powers[idx] = Math.max(0, waterLevel - invG[idx]);
    capacity += Math.log2(1 + powers[idx] * gains[idx]);
  }
  return { powers, waterLevel, capacity };
}

export { matVec };
