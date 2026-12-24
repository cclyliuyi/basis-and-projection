import { describe, expect, it } from 'vitest';
import {
  buildHippoLegSMatrix,
  simulateDiffusionSpectral2D,
  simulateHippoLegendreMemory,
  simulateQuantumVsClassicalMeasurement,
} from './aiFrontiers';

describe('aiFrontiers: HiPPO/Mamba, Spectral Diffusion & Quantum Collapse', () => {
  it('constructs left-half-plane stable HiPPO-LegS matrix and remembers early pulse via Legendre basis', () => {
    const { eigenvalues } = buildHippoLegSMatrix(8);
    expect(eigenvalues).toEqual([-1, -2, -3, -4, -5, -6, -7, -8]);

    const lowOrder = simulateHippoLegendreMemory(3, 1.0, 'earlyCode');
    const highOrder = simulateHippoLegendreMemory(14, 1.0, 'earlyCode');
    expect(highOrder.hippoMse).toBeLessThan(lowOrder.hippoMse);
    expect(highOrder.hippoMse).toBeLessThan(highOrder.naiveMse);
    expect(highOrder.earlyPulseRetainedPct).toBeGreaterThan(75);
  });

  it('demonstrates coarse-to-fine frequency SNR unlocking in 2D Diffusion denoising', () => {
    const highNoise = simulateDiffusionSpectral2D('citySunset', 0.86, 42);
    const midNoise = simulateDiffusionSpectral2D('citySunset', 0.45, 42);
    const lowNoise = simulateDiffusionSpectral2D('citySunset', 0.12, 42);

    // 随去噪推进 (t: 0.86 -> 0.45 -> 0.12)，跨过 SNR>=1 门槛的频率壳由低频向高频递增
    expect(lowNoise.unlockedShellCount).toBeGreaterThanOrEqual(midNoise.unlockedShellCount);
    expect(midNoise.unlockedShellCount).toBeGreaterThanOrEqual(highNoise.unlockedShellCount);
    // 低频第 1 壳信噪比显著高于最高频第 16 壳（自然图像 1/f^α 功率谱铁律）
    expect(midNoise.shells[0].snr).toBeGreaterThan(midNoise.shells[15].snr * 5);
    // 频域维纳条件期望重建 PSNR 显著优于带噪图 x_t
    expect(midNoise.denoisedPsnr).toBeGreaterThan(midNoise.noisyPsnr + 3);
  });

  it('captures Born probability conservation and Hadamard basis phase interference', () => {
    // α = 45° 等权叠加：Z 基下相位 φ=0° 与 φ=180° 概率均为 0.5/0.5
    const z0 = simulateQuantumVsClassicalMeasurement(45, 0, 'Z', 1000, 7);
    const z180 = simulateQuantumVsClassicalMeasurement(45, 180, 'Z', 1000, 7);
    expect(z0.prob0 + z0.prob1).toBeCloseTo(1, 10);
    expect(z0.prob0).toBeCloseTo(0.5, 6);
    expect(z180.prob0).toBeCloseTo(0.5, 6);

    // 切到 Hadamard X 基 {|+⟩, |−⟩} 后，φ=0° 相长干涉 100% 落在 |+⟩，φ=180° 相消干涉 100% 落在 |−⟩！
    const x0 = simulateQuantumVsClassicalMeasurement(45, 0, 'X', 500, 7);
    const x180 = simulateQuantumVsClassicalMeasurement(45, 180, 'X', 500, 7);
    expect(x0.prob0).toBeCloseTo(1.0, 6);
    expect(x180.prob1).toBeCloseTo(1.0, 6);
  });
});
