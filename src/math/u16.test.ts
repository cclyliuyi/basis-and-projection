import { describe, expect, it } from 'vitest';
import {
  computeRffConvergence,
  curseOfDimStats,
  fitKernelRidge,
  generateConcentricData,
  paraboloidLift,
  rbfKernel,
} from './u16';

describe('U16 kernel lift and RFF', () => {
  it('lifts concentric rings into linearly separable z coordinate', () => {
    const data = generateConcentricData(20, 42);
    const lifted = data.map(paraboloidLift);
    const innerMaxZ = Math.max(...lifted.filter((p) => p.label === 1).map((p) => p.z));
    const outerMinZ = Math.min(...lifted.filter((p) => p.label === -1).map((p) => p.z));
    expect(innerMaxZ).toBeLessThan(outerMinZ);
  });

  it('classifies concentric rings accurately with RBF kernel ridge regression', () => {
    const data = generateConcentricData(18, 202616);
    const model = fitKernelRidge(data, 1.8, 0.05);
    const correct = data.filter((p) => (model.predict(p.x, p.y) >= 0 ? 1 : -1) === p.label).length;
    expect(correct).toBe(data.length);
    expect(rbfKernel([0, 0], [0, 0], 1.8)).toBe(1);
  });

  it('reduces RFF approximation error as D grows and demonstrates curse of dimensionality', () => {
    const curve = computeRffConvergence(1.5, [8, 64, 256], 99);
    expect(curve[2].rmse).toBeLessThan(curve[0].rmse);
    const d10 = curseOfDimStats(10, 10, 3);
    expect(d10.gridPoints).toBe(1e10);
    expect(d10.polyFeatures).toBe(286);
  });
});
