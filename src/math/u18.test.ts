import { describe, expect, it } from 'vitest';
import {
  decomposeGraphLaplacian,
  globalAveragePool,
  makeRandomFcMatrix,
  measureTranslationEquivariance,
  ropeDotProduct,
  spectralGraphFilter,
} from './u18';

describe('U18 symmetry-driven architectures', () => {
  it('enforces exact translation equivariance for 1D circular conv unlike random FC', () => {
    const x = [0, 0.2, 1.0, -0.5, 0.3, 0, 0, -0.2, 0.1, 0];
    const kernel = [0.25, 0.8, -0.35];
    const W = makeRandomFcMatrix(x.length, 42);
    const res = measureTranslationEquivariance(x, kernel, W, 3);
    expect(res.convError).toBeLessThan(1e-12);
    expect(res.fcError).toBeGreaterThan(0.2);
  });

  it('matches analytic ring graph Laplacian eigenvalues 2 - 2cos(2πk/N)', () => {
    const N = 8;
    const spec = decomposeGraphLaplacian('ring', N);
    const expected = Array.from({ length: N }, (_, k) => 2 - 2 * Math.cos((2 * Math.PI * k) / N)).sort(
      (a, b) => a - b,
    );
    spec.values.forEach((v, i) => {
      expect(v).toBeCloseTo(expected[i], 6);
    });
    const out = spectralGraphFilter(spec, [1, -1, 1, -1, 1, -1, 1, -1], 0.5);
    expect(Math.abs(out.filtered[0])).toBeLessThan(0.1);
  });

  it('keeps RoPE dot product dependent only on relative offset m - n', () => {
    const q: [number, number] = [1.2, -0.7];
    const k: [number, number] = [0.4, 1.5];
    const a = ropeDotProduct(q, k, 2, 7, 0.45);
    const b = ropeDotProduct(q, k, 15, 20, 0.45);
    expect(a.dot).toBeCloseTo(b.dot, 10);
    expect(a.dot).toBeCloseTo(a.expected, 10);
    expect(globalAveragePool([1, 0, 0, 0])).toBe(globalAveragePool([0, 0, 0, 1]));
  });
});
