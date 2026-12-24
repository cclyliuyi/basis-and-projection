import { describe, expect, it } from 'vitest';
import {
  compareDataOnlyVsPinn,
  minL1OnLine,
  minL2OnLine,
  runCompressedSensingDemo,
  runFnoLayerDemo,
} from './u19';

describe('U19 compressed sensing, PINN and FNO', () => {
  it('hits coordinate axis corner under L1 norm while L2 stays dense', () => {
    const l1 = minL1OnLine(2, 1, 2);
    const l2 = minL2OnLine(2, 1, 2);
    expect(l1.y).toBe(0);
    expect(l1.x).toBeCloseTo(1, 10);
    expect(Math.abs(l2.x)).toBeGreaterThan(0);
    expect(Math.abs(l2.y)).toBeGreaterThan(0);
  });

  it('recovers sparse signal accurately via ISTA L1, outperforming L2 pseudoinverse', () => {
    const sparse = runCompressedSensingDemo({ denseMode: false, M: 10, lambda: 0.03, iters: 320 });
    expect(sparse.l1Error).toBeLessThan(sparse.l2Error);
    expect(sparse.l1Error).toBeLessThan(0.25);

    const dense = runCompressedSensingDemo({ denseMode: true, M: 10, lambda: 0.03, iters: 260 });
    expect(dense.l1Error).toBeGreaterThan(0.25);
  });

  it('lets PINN collocation cut middle-gap error vs data-only fit and FNO filters high modes', () => {
    const res = compareDataOnlyVsPinn({ freqK: 1, physicsWeight: 1.0, basisCount: 6 });
    expect(res.pinnErr).toBeLessThan(res.dataOnlyErr * 0.25);
    expect(res.pinnResidualRms).toBeLessThan(res.dataOnlyResidualRms * 0.1);

    const sig = Array.from({ length: 32 }, (_, n) => Math.sin((2 * Math.PI * 2 * n) / 32) + 0.5 * Math.sin((2 * Math.PI * 10 * n) / 32));
    const fno = runFnoLayerDemo(sig, 3, 0.2);
    expect(fno.filteredMag[10]).toBe(0);
    expect(fno.filteredMag[2]).toBeGreaterThan(0.2);
  });
});
