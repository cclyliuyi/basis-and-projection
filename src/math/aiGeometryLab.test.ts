import { describe, expect, it } from 'vitest';
import {
  inspectGnnNodeStep,
  runCnnPipeline64,
  runGnnLayers,
  runTransformerDemo,
  trainAndInspectMlp,
} from './aiGeometryLab';

describe('aiGeometryLab (MLP, CNN, GNN, Transformer)', () => {
  it('MLP nonlinear activations solve circles/moons/xor while linear collapses', () => {
    for (const ds of ['circles', 'moons', 'xor'] as const) {
      const tanhRes = trainAndInspectMlp(ds, 'tanh', 202617);
      const reluRes = trainAndInspectMlp(ds, 'relu', 202617);
      expect(tanhRes.accuracy).toBeGreaterThanOrEqual(0.92);
      expect(reluRes.accuracy).toBeGreaterThanOrEqual(0.9);
    }
    const linCircles = trainAndInspectMlp('circles', 'linear', 202617);
    const linXor = trainAndInspectMlp('xor', 'linear', 202617);
    expect(linCircles.accuracy).toBeLessThanOrEqual(0.65);
    expect(linXor.accuracy).toBeLessThanOrEqual(0.65);
  });

  it('CNN global semantic vector stays nearly invariant under circular horizontal shift', () => {
    const a = runCnnPipeline64('citySunset', 1, true, 0);
    const b = runCnnPipeline64('citySunset', 1, true, 16);
    expect(a.pool16Map.width).toBe(16);
    for (let i = 0; i < 4; i++) {
      expect(Math.abs(a.semanticVec4[i] - b.semanticVec4[i])).toBeLessThan(0.06);
    }
  });

  it('GNN acts as graph low-pass filter: separates at L=2..3 and over-smooths by L=10', () => {
    const l0 = runGnnLayers(0);
    const l2 = runGnnLayers(2);
    const l10 = runGnnLayers(10);
    expect(l2.highFreqRatio).toBeLessThan(l0.highFreqRatio);
    expect(l2.accuracy).toBeGreaterThanOrEqual(0.9);
    expect(l10.clusterVariance).toBeLessThan(l2.clusterVariance * 0.5);
  });

  it('Transformer shifts ambiguous token "苹果" into opposite semantic clusters by context', () => {
    const tech = runTransformerDemo({ context: 'tech', queryIdx: 1, temp: 0.4, useRope: true, layerStep: 2 });
    const fruit = runTransformerDemo({ context: 'fruit', queryIdx: 4, temp: 0.4, useRope: true, layerStep: 2 });
    const appleTech = tech.positionsCur[tech.appleIdx];
    const appleFruit = fruit.positionsCur[fruit.appleIdx];
    expect(appleTech[0]).toBeGreaterThan(0.25);
    expect(appleTech[1]).toBeGreaterThan(0.2);
    expect(appleFruit[0]).toBeLessThan(-0.25);
    expect(appleFruit[1]).toBeLessThan(-0.2);
  });

  it('exposes exact step-by-step arithmetic X-rays across all 4 architectures', () => {
    const mlpRelu = trainAndInspectMlp('circles', 'relu', 202617);
    expect(mlpRelu.stages.length).toBe(6);
    expect(mlpRelu.gridLines.length).toBe(6);
    expect(mlpRelu.perPointXray.length).toBe(mlpRelu.points.length);
    for (const pt of mlpRelu.perPointXray) {
      for (let i = 0; i < 8; i++) {
        if (pt.z1[i] < 0) expect(pt.h1[i]).toBe(0);
      }
    }

    const cnn = runCnnPipeline64('stripeBoard', 1, true, 0, 18, 22);
    let dotSum = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      dotSum += cnn.microscope.patch3x3[r][c] * cnn.microscope.kernel3x3[r][c];
    }
    expect(cnn.microscope.rawDot).toBeCloseTo(dotSum, 6);
    expect(cnn.microscope.reluOut).toBeCloseTo(Math.max(0, dotSum), 6);

    const gStep = inspectGnnNodeStep(1, 2);
    const gNext = runGnnLayers(2).features[2];
    expect(gStep.nextFeat[0]).toBeCloseTo(gNext[0], 9);
    expect(gStep.nextFeat[1]).toBeCloseTo(gNext[1], 9);

    const tf = runTransformerDemo({ context: 'tech', queryIdx: 1, temp: 0.4, useRope: true, layerStep: 1 });
    const wSum = tf.stepBreakdown.rows.reduce((s, r) => s + r.weight, 0);
    expect(wSum).toBeCloseTo(1, 5);
    const cSumX = tf.stepBreakdown.rows.reduce((s, r) => s + r.contribVec[0], 0);
    const cSumY = tf.stepBreakdown.rows.reduce((s, r) => s + r.contribVec[1], 0);
    expect(cSumX).toBeCloseTo(tf.stepBreakdown.aggregatedVec[0], 6);
    expect(cSumY).toBeCloseTo(tf.stepBreakdown.aggregatedVec[1], 6);
  });
});
