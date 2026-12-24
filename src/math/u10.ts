import { jacobiEigenSymmetric, makeRng, svdReal, svdReconstruct } from './common';

export { svdReal, svdReconstruct };

/** 生成 16×16 灰度几何测试图像（十字+方框+斜渐变），演示 SVD 逐秩压缩 */
export function makeTestImage16(): number[][] {
  const N = 16;
  return Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      let v = 0.08 + 0.14 * ((r + c) / (2 * (N - 1)));
      if (r >= 2 && r <= 13 && c >= 2 && c <= 13) {
        if (r === 2 || r === 13 || c === 2 || c === 13) v = 0.92;
      }
      if (r >= 6 && r <= 9 && c >= 3 && c <= 12) v = 0.85;
      if (c >= 6 && c <= 9 && r >= 3 && r <= 12) v = 0.85;
      return Math.min(1, v);
    }),
  );
}

/** 计算二维矩阵 Frobenius 误差与能量保留比例 */
export function svdErrorStats(orig: readonly (readonly number[])[], rec: readonly (readonly number[])[]) {
  let errSq = 0;
  let totSq = 0;
  for (let i = 0; i < orig.length; i++) {
    for (let j = 0; j < orig[i].length; j++) {
      const d = orig[i][j] - rec[i][j];
      errSq += d * d;
      totSq += orig[i][j] * orig[i][j];
    }
  }
  return {
    frobErr: Math.sqrt(errSq),
    energyKept: Math.max(0, 1 - errSq / Math.max(1e-12, totSq)),
  };
}

export interface Point2 {
  x: number;
  y: number;
  cls?: number;
}

/** 生成相关高斯 2D 点云，用于 PCA 主轴展示 */
export function generateCorrelatedCloud(count = 70, angleDeg = 35, spread = 0.28, seed = 42): Point2[] {
  const rng = makeRng(seed);
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const pts: Point2[] = [];
  for (let i = 0; i < count; i++) {
    const u1 = Math.max(1e-9, rng());
    const u2 = rng();
    const g1 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * 1.4;
    const g2 = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2) * spread;
    pts.push({ x: c * g1 - s * g2, y: s * g1 + c * g2 });
  }
  return pts;
}

/** 生成同心圆（非线性流形，用于展示线性 PCA 失效） */
export function generateConcentricCircles(countPerRing = 36, seed = 7): Point2[] {
  const rng = makeRng(seed);
  const pts: Point2[] = [];
  for (let i = 0; i < countPerRing; i++) {
    const a1 = (2 * Math.PI * i) / countPerRing;
    pts.push({ x: (0.45 + (rng() - 0.5) * 0.08) * Math.cos(a1), y: (0.45 + (rng() - 0.5) * 0.08) * Math.sin(a1), cls: 0 });
    const a2 = (2 * Math.PI * i) / countPerRing;
    pts.push({ x: (1.25 + (rng() - 0.5) * 0.1) * Math.cos(a2), y: (1.25 + (rng() - 0.5) * 0.1) * Math.sin(a2), cls: 1 });
  }
  return pts;
}

/** 计算 2D 点云协方差特征分解（PCA）与方差占比 */
export function pca2D(pts: readonly Point2[]) {
  const n = pts.length || 1;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let cxx = 0;
  let cxy = 0;
  let cyy = 0;
  for (const p of pts) {
    const dx = p.x - mx;
    const dy = p.y - my;
    cxx += dx * dx;
    cxy += dx * dy;
    cyy += dy * dy;
  }
  cxx /= n;
  cxy /= n;
  cyy /= n;
  const eig = jacobiEigenSymmetric([
    [cxx, cxy],
    [cxy, cyy],
  ]);
  // 升序：索引 1 为第一主成分，0 为第二主成分
  const var1 = Math.max(0, eig.values[1]);
  const var2 = Math.max(0, eig.values[0]);
  const pc1 = [eig.vectors[0][1], eig.vectors[1][1]] as const;
  const pc2 = [eig.vectors[0][0], eig.vectors[1][0]] as const;
  const total = Math.max(1e-12, var1 + var2);
  return { mean: { x: mx, y: my }, var1, var2, pc1, pc2, ratio1: var1 / total };
}
