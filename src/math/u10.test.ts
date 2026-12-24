import { describe, expect, it } from 'vitest';
import { generateConcentricCircles, generateCorrelatedCloud, makeTestImage16, pca2D, svdErrorStats, svdReal, svdReconstruct } from './u10';

describe('U10 SVD/PCA/特征模数值核', () => {
  it('Eckart–Young 定理：SVD 截断误差随秩 K 单调下降且严格等于尾奇异值平方和开根', () => {
    const img = makeTestImage16();
    const svd = svdReal(img);
    let prevErr = Infinity;
    for (const K of [1, 2, 4, 8]) {
      const rec = svdReconstruct(svd, K);
      const st = svdErrorStats(img, rec);
      const tailNorm = Math.sqrt(svd.S.slice(K).reduce((s, v) => s + v * v, 0));
      expect(st.frobErr).toBeCloseTo(tailNorm, 6);
      expect(st.frobErr).toBeLessThanOrEqual(prevErr + 1e-10);
      prevErr = st.frobErr;
    }
  });

  it('线性相关高斯点云的第一主成分解释绝大多数方差并对齐主方向', () => {
    const pts = generateCorrelatedCloud(100, 35, 0.2, 42);
    const res = pca2D(pts);
    expect(res.ratio1).toBeGreaterThan(0.95);
    const ang = (Math.atan2(res.pc1[1], res.pc1[0]) * 180) / Math.PI;
    const normAng = Math.abs(Math.sin(((ang - 35) * Math.PI) / 180));
    expect(normAng).toBeLessThan(0.1);
  });

  it('非线性同心圆上 PCA 方差高度分散（无法用单一线性轴分开）', () => {
    const pts = generateConcentricCircles(36, 7);
    const res = pca2D(pts);
    expect(res.ratio1).toBeLessThan(0.6);
  });
});
