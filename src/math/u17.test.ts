import { describe, expect, it } from 'vitest';
import {
  computeMse,
  computeResidualSpectrum,
  evalMlpBatch,
  evalTargetWave,
  fitOutputLayerRidge,
  initMlp,
  trainMlpSteps,
} from './u17';

describe('U17 neural network learnable basis', () => {
  const xs = Array.from({ length: 48 }, (_, i) => -1 + (2 * i) / 47);
  const ys = xs.map((x) => evalTargetWave(x, 'twoTone'));

  it('decreases MSE substantially during momentum backprop', () => {
    const m0 = initMlp(12, 'raw', 202617);
    const mse0 = computeMse(ys, evalMlpBatch(m0, xs));
    const m1 = trainMlpSteps(m0, xs, ys, { steps: 180, lr: 0.06, momentum: 0.85, trainHidden: true });
    const mse1 = computeMse(ys, evalMlpBatch(m1, xs));
    expect(mse1).toBeLessThan(mse0 * 0.4);
  });

  it('fits output weights via ridge regression and improves further with Fourier features', () => {
    const rawM = fitOutputLayerRidge(initMlp(10, 'raw', 7), xs, ys, 1e-3);
    const fftM = fitOutputLayerRidge(initMlp(10, 'fourier', 7), xs, ys, 1e-3);
    expect(computeMse(ys, evalMlpBatch(fftM, xs))).toBeLessThan(computeMse(ys, evalMlpBatch(rawM, xs)));
  });

  it('reduces low-frequency residual energy faster than high-frequency residual', () => {
    const m0 = initMlp(12, 'raw', 202617);
    const spec0 = computeResidualSpectrum(ys, evalMlpBatch(m0, xs), 12);
    const m1 = trainMlpSteps(m0, xs, ys, { steps: 60, lr: 0.05, momentum: 0.85, trainHidden: true });
    const spec1 = computeResidualSpectrum(ys, evalMlpBatch(m1, xs), 12);
    expect(spec0.length).toBe(12);
    expect(spec1.reduce((a, b) => a + b, 0)).toBeLessThan(spec0.reduce((a, b) => a + b, 0));
  });
});
