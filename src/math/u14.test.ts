import { describe, expect, it } from 'vitest';
import { chuQMin, computeAmbiguitySurface, pulseUncertainty } from './u14';

describe('U14 不确定性与积分约束数值核', () => {
  it('高斯脉冲精确取到不确定性下界 Δt·Δω = 0.5，矩形脉冲明显更大', () => {
    const g1 = pulseUncertainty('gaussian', 0.6);
    const g2 = pulseUncertainty('gaussian', 1.8);
    const rect = pulseUncertainty('rect', 1.0);
    expect(g1.product).toBeCloseTo(0.5, 10);
    expect(g2.product).toBeCloseTo(0.5, 10);
    expect(rect.product).toBeGreaterThan(0.8);
  });

  it('Woodward 定理：矩形、LFM、巴克码模糊函数形状截然不同，但总体积均为 E² = 1', () => {
    for (const kind of ['rect', 'lfm', 'barker'] as const) {
      const res = computeAmbiguitySurface(kind);
      expect(res.volumeRatio).toBeCloseTo(1.0, 1);
    }
  });

  it('Chu 极限：电尺寸 ka 越小，小天线最低 Q 值越陡峭飙升（带宽越窄）', () => {
    expect(chuQMin(0.3)).toBeGreaterThan(chuQMin(1.0) * 15);
  });
});
