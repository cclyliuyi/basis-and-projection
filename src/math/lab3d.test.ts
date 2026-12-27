import { describe, expect, it } from 'vitest';
import { LAB3D_GUIDES, LAB3D_THEMES } from '../data/lab3dGuides';
import { vDot } from '../viz/canvas3d';
import {
  BESSEL_ZEROS,
  besselJ,
  computeAmbiguitySurface3D,
  computeFourierHelix3D,
  computeKernelLift3D,
  computeL1L2Ball3D,
  computeLossLandscape3D,
  computeMembraneMesh3D,
  computePocs3D,
  computePowerCollapse3D,
  computeProjGs3D,
  computeSphericalHarmonicMesh3D,
  computeSurfaceApprox3D,
  computeSvdEllipsoid3D,
} from './lab3d';

describe('lab3d pure-TS 3D geometry & physics engines', () => {
  it('projGs3D preserves orthogonality, Pythagoras, and morphs basis to 90 degrees', () => {
    const skewed = computeProjGs3D([1.5, 1.0, 1.8], 0.35, 0);
    const ortho = computeProjGs3D([1.5, 1.0, 1.8], 0.35, 1);
    expect(Math.abs(skewed.dotErrPx)).toBeLessThan(1e-10);
    expect(skewed.pythagorasGap).toBeLessThan(1e-10);
    expect(skewed.basisDeg).toBeLessThan(65);
    expect(ortho.basisDeg).toBeCloseTo(90, 5);
  });

  it('fourierHelix3D satisfies unit circle radius for a single pure tone and tracks cursor', () => {
    const single = computeFourierHelix3D(3, 5, 0, 0.25);
    expect(single.helix.length).toBe(201);
    expect(single.peakAmp).toBeCloseTo(1.0, 6);
    for (const [, re, im] of single.helix) {
      expect(Math.hypot(re, im)).toBeCloseTo(1.0, 6);
    }
    expect(Math.hypot(single.cursorPt[1], single.cursorPt[2])).toBeCloseTo(1.0, 6);
  });

  it('besselJ vanishes accurately at tabulated zeros and membrane nodes stay clamped', () => {
    for (const m of [0, 1, 2, 3] as const) {
      for (const z of BESSEL_ZEROS[m]) {
        expect(Math.abs(besselJ(m, z))).toBeLessThan(1e-8);
      }
    }
    const rect = computeMembraneMesh3D('rect', 2, 3, 0);
    expect(rect.eigenvalue).toBe(13);
    expect(rect.faces.length).toBe(24 * 24);
    expect(rect.faces.some((f) => f.isNodal)).toBe(true);

    const disk = computeMembraneMesh3D('disk', 1, 2, 0);
    expect(disk.faces.length).toBe(18 * 40);
    expect(Math.max(...disk.faces.flatMap((f) => f.verts.map((v) => Math.abs(v[2]))))).toBeGreaterThan(0.5);
  });

  it('sphericalHarmonicMesh3D computes exact degeneracy and Laplacian eigenvalue', () => {
    const d = computeSphericalHarmonicMesh3D(2, 1, true);
    expect(d.degeneracy).toBe(5);
    expect(d.eigenvalue).toBe(-6);
    expect(d.orbitalFamily).toBe('d');
    expect(d.faces.length).toBe(24 * 44);
  });

  it('svdEllipsoid3D tracks volume, condition number, unit sphere ghost rings, and rank collapse', () => {
    const full = computeSvdEllipsoid3D(1.6, 0.9, 0.5, 2.0);
    expect(full.detVolume).toBeCloseTo(1.6 * 0.9 * 0.5, 6);
    expect(full.condNumber).toBeCloseTo(3.2, 6);
    expect(full.effectiveRank).toBe(3);
    expect(full.unitSphereRings.length).toBe(5);

    const flat = computeSvdEllipsoid3D(1.6, 0.8, 0.0, 2.0);
    expect(flat.effectiveRank).toBe(2);
    expect(flat.detVolume).toBe(0);
  });

  it('ambiguitySurface3D conserves Moyal volume ≈ 1 across pulse widths and chirp rates', () => {
    const narrow = computeAmbiguitySurface3D(0.45, 0);
    const wide = computeAmbiguitySurface3D(1.05, 0);
    const chirp = computeAmbiguitySurface3D(0.85, 1.2);
    expect(narrow.volumeIntegral).toBeCloseTo(1.0, 1);
    expect(wide.volumeIntegral).toBeCloseTo(1.0, 1);
    expect(chirp.volumeIntegral).toBeCloseTo(1.0, 1);
    expect(narrow.dopplerWidth).toBeGreaterThan(wide.dopplerWidth);
  });

  it('kernelLift3D lifts inseparable 2D circles and XOR into linearly separable 3D spaces', () => {
    const flatCircles = computeKernelLift3D('circles', 0, 0);
    const liftedCircles = computeKernelLift3D('circles', 1, -0.05);
    expect(flatCircles.accuracy).toBeLessThan(65);
    expect(liftedCircles.accuracy).toBeGreaterThan(95);

    const liftedXor = computeKernelLift3D('xor', 1, 0);
    expect(liftedXor.accuracy).toBe(100);
  });

  it('lossLandscape3D shows eigenbasis preconditioning converges dramatically faster than high-kappa ravine', () => {
    const raw = computeLossLandscape3D(12, 1.5, false);
    const white = computeLossLandscape3D(12, 1.5, true);
    expect(white.finalLoss).toBeLessThan(raw.finalLoss * 0.05);
    expect(white.diverged).toBe(false);
  });

  it('l1L2Ball3D hits a 1-sparse vertex while L2 hits a dense 3-component point on the same plane', () => {
    const res = computeL1L2Ball3D(32, 26);
    expect(res.l1NonZero).toBe(1);
    expect(res.l2NonZero).toBe(3);
    expect(res.sphereFaces.length).toBe(12 * 22);
    expect(vDot(res.normal, res.xL1)).toBeCloseTo(res.b, 8);
    expect(vDot(res.normal, res.xL2)).toBeCloseTo(res.b, 8);
  });

  it('pocs3D converges onto plane intersection line and sphere-plane intersection circle', () => {
    const ortho = computePocs3D('planes', 90, 2);
    expect(ortho.distToSet).toBeLessThan(1e-10);

    const early = computePocs3D('planes', 25, 2);
    const late = computePocs3D('planes', 25, 20);
    expect(late.distToSet).toBeLessThan(early.distToSet * 0.25);

    const sphere = computePocs3D('sphere', 0.35, 20);
    expect(sphere.circleRadius).toBeGreaterThan(0.9);
    expect(sphere.distToSet).toBeLessThan(0.02);
  });

  it('powerCollapse3D collapses Fibonacci sphere onto dominant eigenplane with or without spiral', () => {
    const p0 = computePowerCollapse3D(0.9, 0.35, 0, 0);
    const p12 = computePowerCollapse3D(0.9, 0.35, 0, 12);
    expect(p12.meanPlaneDist).toBeLessThan(0.02);
    expect(p12.meanPlaneDist).toBeLessThan(p0.meanPlaneDist * 0.05);

    const spiral = computePowerCollapse3D(1.0, 0.4, 30, 12);
    expect(spiral.meanPlaneDist).toBeLessThan(0.02);
  });

  it('surfaceApprox3D increases Parseval energy and decreases RMSE monotonically for DCT and Haar', () => {
    for (const basis of ['dct', 'haar'] as const) {
      const a = computeSurfaceApprox3D('peaks', basis, 2);
      const b = computeSurfaceApprox3D('peaks', basis, 12);
      const c = computeSurfaceApprox3D('peaks', basis, 48);
      expect(b.energyPct).toBeGreaterThan(a.energyPct);
      expect(c.energyPct).toBeGreaterThan(b.energyPct);
      expect(b.rmse).toBeLessThan(a.rmse);
      expect(c.rmse).toBeLessThan(b.rmse);
    }
  });

  it('lab3dGuides covers all 12 3D scenes with complete explanations and unique themes', () => {
    const ids = Object.keys(LAB3D_GUIDES);
    expect(ids.length).toBe(12);
    for (const id of ids) {
      const g = LAB3D_GUIDES[id as keyof typeof LAB3D_GUIDES];
      expect(g.headline.length).toBeGreaterThan(8);
      expect(g.whatYouSee.length).toBeGreaterThanOrEqual(3);
      expect(g.trySteps.length).toBeGreaterThanOrEqual(3);
      expect(g.corePrinciple.length).toBeGreaterThan(20);
      expect(g.realWorld.length).toBeGreaterThan(10);
    }
    const themed = LAB3D_THEMES.flatMap((t) => t.ids);
    expect(themed.length).toBe(12);
    expect(new Set(themed).size).toBe(12);
  });
});
