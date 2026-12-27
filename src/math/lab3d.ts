/**
 * 3D 空间几何实验室（9 组可交互旋转立体模型）纯 TypeScript 数值内核
 * 零 DOM 依赖，覆盖五幕核心几何真相：正交投影/GS、傅里叶复螺旋、膜/鼓驻波、球谐花瓣、
 * SVD 椭球、时频模糊山丘、升维核切面、病态损失峡谷、L¹ 八面体 vs L² 球。
 */
import type { Vec3 } from '../viz/canvas3d';
import { vAdd, vCross, vDot, vNorm, vScale, vSub, vUnit } from '../viz/canvas3d';
import { makeRng, realSphericalHarmonic } from './common';
import { dct1D, idct1D } from './u06';
import { haarDwt1D, haarIdwt1D } from './u15';

export interface ShadedFace {
  verts: readonly Vec3[];
  value: number;
  normal: Vec3;
  isNodal?: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** 1. U01/U02：3D 子空间正交投影 + Gram–Schmidt 实时拉直动画 */
export function computeProjGs3D(vecX: Vec3, tiltRad: number, gsMorph: number) {
  const t = clamp(gsMorph, 0, 1);
  const ct = Math.cos(tiltRad);
  const st = Math.sin(tiltRad);
  const normal = vUnit([st * 0.55, -st * 0.83, ct]);
  const q1 = vUnit(vCross(normal, [0, 1, 0]));
  const q2 = vUnit(vCross(normal, q1));

  // 初始斜交基 a1 = q1, a2 与 q1 夹角约 44°（仍完全落在平面 V 内）
  const a1 = q1;
  const a2 = vUnit(vAdd(vScale(q1, 0.72), vScale(q2, 0.69)));
  const a2ProjOnQ1 = vScale(q1, vDot(a2, q1));
  const b2 = vUnit(vAdd(vScale(a2, 1 - t), vScale(q2, t)));

  const c1 = vDot(vecX, q1);
  const c2 = vDot(vecX, q2);
  const px = vAdd(vScale(q1, c1), vScale(q2, c2));
  const err = vSub(vecX, px);

  const xNormSq = vDot(vecX, vecX);
  const pxNormSq = vDot(px, px);
  const errNormSq = vDot(err, err);

  return {
    a1,
    a2,
    a2ProjOnQ1,
    q1,
    q2,
    b2,
    normal,
    px,
    err,
    dotErrPx: vDot(err, px),
    xNormSq,
    pxNormSq,
    errNormSq,
    pythagorasGap: Math.abs(xNormSq - (pxNormSq + errNormSq)),
    basisCosAngle: vDot(a1, b2),
    basisDeg: (Math.acos(clamp(vDot(a1, b2), -1, 1)) * 180) / Math.PI,
  };
}

/** 2. U04/U05：3D 傅里叶复指数螺旋（t, Re, Im）+ 三面投影影壁 + 扫频指针 */
export function computeFourierHelix3D(freq1: number, freq2: number, amp2: number, cursorT = 0.25) {
  const N = 200;
  const norm = 1 + Math.abs(amp2);
  const evalAt = (t: number) => {
    const x = -1.6 + 3.2 * t;
    const ang1 = 2 * Math.PI * freq1 * t;
    const ang2 = 2 * Math.PI * freq2 * t;
    const re = (Math.cos(ang1) + amp2 * Math.cos(ang2)) / norm;
    const im = (Math.sin(ang1) + amp2 * Math.sin(ang2)) / norm;
    return { x, re, im };
  };

  const helix: Vec3[] = [];
  const wallReal: Vec3[] = [];
  const wallImag: Vec3[] = [];
  const wallComplex: Vec3[] = [];
  let peakAmp = 0;

  for (let i = 0; i <= N; i++) {
    const { x, re, im } = evalAt(i / N);
    peakAmp = Math.max(peakAmp, Math.hypot(re, im));
    helix.push([x, re, im]);
    wallReal.push([x, re, -1.25]);
    wallImag.push([x, -1.25, im]);
    wallComplex.push([-1.65, re, im]);
  }

  const ct = ((cursorT % 1) + 1) % 1;
  const cur = evalAt(ct);

  return {
    helix,
    wallReal,
    wallImag,
    wallComplex,
    peakAmp,
    freq1,
    freq2,
    amp2,
    cursorT: ct,
    cursorPt: [cur.x, cur.re, cur.im] as Vec3,
    cursorReal: [cur.x, cur.re, -1.25] as Vec3,
    cursorImag: [cur.x, -1.25, cur.im] as Vec3,
    cursorComplex: [-1.65, cur.re, cur.im] as Vec3,
  };
}

/** 第一类整数阶 Bessel 函数 J_m(x)（幂级数递推，0<=x<=14 达双精度） */
export function besselJ(m: number, x: number): number {
  const order = Math.abs(Math.round(m));
  if (x === 0) return order === 0 ? 1 : 0;
  const half = x * 0.5;
  let fact = 1;
  for (let i = 2; i <= order; i++) fact *= i;
  let term = Math.pow(half, order) / fact;
  let sum = term;
  const negQ = -(x * x) * 0.25;
  for (let k = 1; k <= 34; k++) {
    term *= negQ / (k * (order + k));
    sum += term;
    if (Math.abs(term) < 1e-15 * Math.max(1, Math.abs(sum))) break;
  }
  return m < 0 && order % 2 === 1 ? -sum : sum;
}

/** Bessel J_m(x)=0 的前 3 个正零点 (m = 0..3, k = 1..3) */
export const BESSEL_ZEROS: Record<number, readonly [number, number, number]> = {
  0: [2.4048255577, 5.5200781103, 8.6537279129],
  1: [3.8317059702, 7.0155866698, 10.1734681351],
  2: [5.1356223018, 8.4172441404, 11.6198411721],
  3: [6.3801618959, 9.7610231299, 13.0152007217],
};

/** 3. U07/U08：3D 矩形膜 & 圆形 Bessel 鼓面高清本征驻波网格（带节线高亮标记） */
export function computeMembraneMesh3D(
  shape: 'rect' | 'disk',
  m: number,
  n: number,
  phaseRad: number,
): { faces: ShadedFace[]; eigenvalue: number; maxAmp: number; label: string } {
  const cosP = Math.cos(phaseRad);
  const faces: ShadedFace[] = [];

  if (shape === 'rect') {
    const mm = Math.max(1, Math.min(4, Math.round(m)));
    const nn = Math.max(1, Math.min(4, Math.round(n)));
    const grid = 24;
    const half = 1.25;
    const pts: { p: Vec3; v: number; spatial: number }[][] = [];
    for (let i = 0; i <= grid; i++) {
      const u = i / grid;
      const row: { p: Vec3; v: number; spatial: number }[] = [];
      for (let j = 0; j <= grid; j++) {
        const w = j / grid;
        const spatial = Math.sin(mm * Math.PI * u) * Math.sin(nn * Math.PI * w);
        row.push({ p: [-half + 2 * half * u, -half + 2 * half * w, spatial * cosP * 0.8], v: spatial * cosP, spatial });
      }
      pts.push(row);
    }
    for (let i = 0; i < grid; i++) {
      for (let j = 0; j < grid; j++) {
        const a = pts[i][j], b = pts[i + 1][j], c = pts[i + 1][j + 1], d = pts[i][j + 1];
        const normal = vCross(vSub(b.p, a.p), vSub(d.p, a.p));
        const avgSpatial = (a.spatial + b.spatial + c.spatial + d.spatial) * 0.25;
        faces.push({
          verts: [a.p, b.p, c.p, d.p],
          value: (a.v + b.v + c.v + d.v) * 0.25,
          normal,
          isNodal: Math.abs(avgSpatial) < 0.055,
        });
      }
    }
    return {
      faces,
      eigenvalue: mm * mm + nn * nn,
      maxAmp: Math.abs(cosP),
      label: `矩形膜 (${mm}, ${nn})`,
    };
  }

  // 圆形鼓面：J_m(α_{m,k} r) cos(mθ)
  const mm = Math.max(0, Math.min(3, Math.round(m)));
  const kk = Math.max(1, Math.min(3, Math.round(n)));
  const alpha = BESSEL_ZEROS[mm][kk - 1];
  const nR = 18;
  const nTh = 40;
  const radScale = 1.3;
  const raw: { p: Vec3; v: number; spatial: number }[][] = [];
  let maxAbs = 1e-6;
  for (let i = 0; i <= nR; i++) {
    const r = i / nR;
    const jv = besselJ(mm, alpha * r);
    const row: { p: Vec3; v: number; spatial: number }[] = [];
    for (let j = 0; j <= nTh; j++) {
      const th = (2 * Math.PI * j) / nTh;
      const v = jv * Math.cos(mm * th);
      maxAbs = Math.max(maxAbs, Math.abs(v));
      row.push({ p: [r * radScale * Math.cos(th), r * radScale * Math.sin(th), v], v, spatial: v });
    }
    raw.push(row);
  }
  const scaleZ = 0.84 / maxAbs;
  for (let i = 0; i <= nR; i++) {
    for (let j = 0; j <= nTh; j++) {
      raw[i][j].spatial = raw[i][j].spatial / maxAbs;
      raw[i][j].v = raw[i][j].spatial * cosP;
      raw[i][j].p[2] = raw[i][j].p[2] * scaleZ * cosP;
    }
  }
  for (let i = 0; i < nR; i++) {
    for (let j = 0; j < nTh; j++) {
      const a = raw[i][j], b = raw[i + 1][j], c = raw[i + 1][j + 1], d = raw[i][j + 1];
      const normal = vCross(vSub(b.p, a.p), vSub(d.p, a.p));
      const avgSpatial = (a.spatial + b.spatial + c.spatial + d.spatial) * 0.25;
      faces.push({
        verts: [a.p, b.p, c.p, d.p],
        value: (a.v + b.v + c.v + d.v) * 0.25,
        normal,
        isNodal: Math.abs(avgSpatial) < 0.055,
      });
    }
  }
  return {
    faces,
    eigenvalue: alpha * alpha,
    maxAmp: Math.abs(cosP),
    label: `圆鼓 J_${mm}(${alpha.toFixed(2)}r)`,
  };
}

/** 4. U07：3D 球谐花瓣 / 电子云轨道曲面（s/p/d/f/g 雕塑光泽 + 节面提示） */
export function computeSphericalHarmonicMesh3D(
  l: number,
  m: number,
  deform: boolean,
  phaseSpinRad = 0,
): {
  faces: ShadedFace[];
  l: number;
  m: number;
  degeneracy: number;
  eigenvalue: number;
  orbitalFamily: string;
} {
  const safeL = Math.max(0, Math.min(4, Math.round(l)));
  const safeM = Math.max(-safeL, Math.min(safeL, Math.round(m)));
  const nTh = 24;
  const nPh = 44;
  const verts: { p: Vec3; v: number }[][] = [];
  let maxAbs = 1e-6;

  const raw: { ux: number; uy: number; uz: number; val: number }[][] = [];
  for (let i = 0; i <= nTh; i++) {
    const th = (Math.PI * i) / nTh;
    const row: { ux: number; uy: number; uz: number; val: number }[] = [];
    for (let j = 0; j <= nPh; j++) {
      const ph = (2 * Math.PI * j) / nPh;
      const val = realSphericalHarmonic(safeL, safeM, th, ph + phaseSpinRad);
      maxAbs = Math.max(maxAbs, Math.abs(val));
      row.push({ ux: Math.sin(th) * Math.cos(ph), uy: Math.sin(th) * Math.sin(ph), uz: Math.cos(th), val });
    }
    raw.push(row);
  }

  for (let i = 0; i <= nTh; i++) {
    const row: { p: Vec3; v: number }[] = [];
    for (let j = 0; j <= nPh; j++) {
      const u = raw[i][j];
      const nv = u.val / maxAbs;
      const rad = deform ? 0.16 + 1.08 * Math.abs(nv) : 1.05;
      row.push({ p: [u.ux * rad, u.uy * rad, u.uz * rad], v: nv });
    }
    verts.push(row);
  }

  const faces: ShadedFace[] = [];
  for (let i = 0; i < nTh; i++) {
    for (let j = 0; j < nPh; j++) {
      const a = verts[i][j], b = verts[i + 1][j], c = verts[i + 1][j + 1], d = verts[i][j + 1];
      const avgV = (a.v + b.v + c.v + d.v) * 0.25;
      const normal = vCross(vSub(b.p, a.p), vSub(d.p, a.p));
      faces.push({
        verts: [a.p, b.p, c.p, d.p],
        value: avgV,
        normal,
        isNodal: Math.abs(avgV) < 0.06,
      });
    }
  }

  return {
    faces,
    l: safeL,
    m: safeM,
    degeneracy: 2 * safeL + 1,
    eigenvalue: -safeL * (safeL + 1),
    orbitalFamily: ['s', 'p', 'd', 'f', 'g'][safeL] ?? `l=${safeL}`,
  };
}

function rotZ(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]];
}
function rotX(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0], c * v[1] - s * v[2], s * v[1] + c * v[2]];
}
function rotY(v: Vec3, a: number): Vec3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [c * v[0] + s * v[2], v[1], -s * v[0] + c * v[2]];
}

/** 5. U03/U10：3D SVD 椭球三步变形（单位球参考影 + Vᵀ → Σ → U） */
export function computeSvdEllipsoid3D(s1: number, s2: number, s3: number, morphT: number) {
  const t = clamp(morphT, 0, 3);
  const tV = clamp(t, 0, 1);
  const tS = clamp(t - 1, 0, 1);
  const tU = clamp(t - 2, 0, 1);

  const sx = 1 + (s1 - 1) * tS;
  const sy = 1 + (s2 - 1) * tS;
  const sz = 1 + (s3 - 1) * tS;

  const transform = (p: Vec3): Vec3 => {
    let v = rotX(rotZ(p, 0.55 * tV), 0.38 * tV);
    v = [v[0] * sx, v[1] * sy, v[2] * sz];
    return rotZ(rotY(v, -0.52 * tU), 0.42 * tU);
  };

  const nTh = 16;
  const nPh = 28;
  const grid: Vec3[][] = [];
  for (let i = 0; i <= nTh; i++) {
    const th = (Math.PI * i) / nTh;
    const row: Vec3[] = [];
    for (let j = 0; j <= nPh; j++) {
      const ph = (2 * Math.PI * j) / nPh;
      const p: Vec3 = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
      row.push(transform(p));
    }
    grid.push(row);
  }
  const faces: ShadedFace[] = [];
  for (let i = 0; i < nTh; i++) {
    for (let j = 0; j < nPh; j++) {
      const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
      const normal = vCross(vSub(b, a), vSub(d, a));
      faces.push({ verts: [a, b, c, d], value: (i / nTh) * 2 - 1, normal });
    }
  }

  // 原始单位球幽灵参考环（方便看清哪个方向被拉长、哪个方向被压扁）
  const unitSphereRings: Vec3[][] = [];
  for (const phi of [-Math.PI / 4, 0, Math.PI / 4]) {
    unitSphereRings.push(
      Array.from({ length: 32 }, (_, i) => {
        const th = (2 * Math.PI * i) / 32;
        return [Math.cos(phi) * Math.cos(th), Math.cos(phi) * Math.sin(th), Math.sin(phi)];
      }),
    );
  }
  for (let k = 0; k < 2; k++) {
    const th = (k * Math.PI) / 2;
    unitSphereRings.push(
      Array.from({ length: 32 }, (_, i) => {
        const phi = (2 * Math.PI * i) / 32;
        return [Math.cos(phi) * Math.cos(th), Math.cos(phi) * Math.sin(th), Math.sin(phi)];
      }),
    );
  }

  const axes: [Vec3, Vec3, Vec3] = [transform([1, 0, 0]), transform([0, 1, 0]), transform([0, 0, 1])];
  const minS = Math.min(Math.abs(s1), Math.abs(s2), Math.abs(s3));
  const maxS = Math.max(Math.abs(s1), Math.abs(s2), Math.abs(s3));
  const effectiveRank = [s1, s2, s3].filter((s) => Math.abs(s) > 0.08).length;

  return {
    faces,
    unitSphereRings,
    axes,
    detVolume: Math.abs(s1 * s2 * s3),
    condNumber: minS < 1e-3 ? Infinity : maxS / minS,
    effectiveRank,
    stage: t < 1 ? 'Vᵀ 对齐' : t < 2 ? 'Σ 伸缩' : 'U 旋转',
  };
}

/** 6. U14：3D 雷达/时频高斯-Chirp 模糊函数山丘（体积恒等于 1 的 Moyal 守恒） */
export function computeAmbiguitySurface3D(sigmaT: number, chirpBeta: number) {
  const st = clamp(sigmaT, 0.35, 1.35);
  const beta = clamp(chirpBeta, -1.6, 1.6);
  const evalChiSq = (tau: number, f: number) =>
    Math.exp(-(tau * tau) / (2 * st * st) - 2 * Math.PI * Math.PI * st * st * (f - beta * tau) ** 2);

  const grid = 26;
  const tauMax = 2.0;
  const fMax = 1.2;
  const scaleXY = 1.3;
  const verts: { p: Vec3; v: number }[][] = [];
  for (let i = 0; i <= grid; i++) {
    const tau = -tauMax + (2 * tauMax * i) / grid;
    const x = (tau / tauMax) * scaleXY;
    const row: { p: Vec3; v: number }[] = [];
    for (let j = 0; j <= grid; j++) {
      const f = -fMax + (2 * fMax * j) / grid;
      const y = (f / fMax) * scaleXY;
      const v = evalChiSq(tau, f);
      row.push({ p: [x, y, 1.28 * v - 0.34], v });
    }
    verts.push(row);
  }

  const faces: ShadedFace[] = [];
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const a = verts[i][j], b = verts[i + 1][j], c = verts[i + 1][j + 1], d = verts[i][j + 1];
      const normal = vCross(vSub(b.p, a.p), vSub(d.p, a.p));
      const val = (a.v + b.v + c.v + d.v) * 0.25;
      faces.push({ verts: [a.p, b.p, c.p, d.p], value: val, normal, isNodal: val > 0.48 && val < 0.54 });
    }
  }

  // 在剪切坐标 (τ, f' = f - βτ) 上做高精度 Riemann 积分（雅可比行列式为 1），严格验证 Moyal 体积守恒 = 1
  const nInt = 48;
  const tSpan = 4.2 * st;
  const fSpan = 4.2 / (2 * Math.PI * st);
  const dt = (2 * tSpan) / nInt;
  const df = (2 * fSpan) / nInt;
  let vol = 0;
  for (let i = 0; i < nInt; i++) {
    const tau = -tSpan + (i + 0.5) * dt;
    for (let j = 0; j < nInt; j++) {
      const fPrime = -fSpan + (j + 0.5) * df;
      vol += evalChiSq(tau, fPrime + beta * tau) * dt * df;
    }
  }

  const delayWidth = st;
  const dopplerWidth = Math.sqrt(1 / (4 * Math.PI * Math.PI * st * st) + (beta * st) ** 2);

  return {
    faces,
    sigmaT: st,
    chirpBeta: beta,
    volumeIntegral: vol,
    delayWidth,
    dopplerWidth,
  };
}

export interface LiftedPoint3D {
  pos: Vec3;
  groundPos: Vec3;
  label: 1 | -1;
  correct: boolean;
}

/** 7. U16/U17：3D 核升维曲面（抛物面 / 马鞍面 / RBF 高斯峰）与水平切面 + 垂线投影杆 */
export function computeKernelLift3D(mode: 'circles' | 'xor' | 'rbf', lift: number, zCut: number) {
  const s = clamp(lift, 0, 1);
  const phi = (x: number, y: number): number => {
    if (mode === 'circles') return 0.72 * (x * x + y * y) - 0.52;
    if (mode === 'xor') return 0.92 * x * y;
    return 1.55 * Math.exp(-1.85 * (x * x + y * y)) - 0.55;
  };

  const rng = makeRng(mode === 'xor' ? 2026171 : 2026172);
  const pts2d: { x: number; y: number; label: 1 | -1 }[] = [];
  if (mode === 'xor') {
    for (let i = 0; i < 44; i++) {
      const qx = i % 2 === 0 ? 1 : -1;
      const qy = i % 4 < 2 ? 1 : -1;
      const x = qx * (0.28 + rng() * 0.85);
      const y = qy * (0.28 + rng() * 0.85);
      pts2d.push({ x, y, label: qx * qy > 0 ? 1 : -1 });
    }
  } else {
    for (let i = 0; i < 22; i++) {
      const ang = (2 * Math.PI * i) / 22 + (rng() - 0.5) * 0.14;
      const rIn = 0.22 + rng() * 0.3;
      const rOut = 0.92 + rng() * 0.28;
      pts2d.push({ x: rIn * Math.cos(ang), y: rIn * Math.sin(ang), label: 1 });
      pts2d.push({ x: rOut * Math.cos(ang), y: rOut * Math.sin(ang), label: -1 });
    }
  }

  const points: LiftedPoint3D[] = pts2d.map((pt) => {
    const z = s * phi(pt.x, pt.y);
    const pred: 1 | -1 = mode === 'circles' ? (z < zCut ? 1 : -1) : z >= zCut ? 1 : -1;
    return {
      pos: [pt.x, pt.y, z],
      groundPos: [pt.x, pt.y, -0.68],
      label: pt.label,
      correct: pred === pt.label,
    };
  });

  const correctCount = points.filter((p) => p.correct).length;
  const grid = 20;
  const bound = 1.25;
  const verts: Vec3[][] = [];
  for (let i = 0; i <= grid; i++) {
    const x = -bound + (2 * bound * i) / grid;
    const row: Vec3[] = [];
    for (let j = 0; j <= grid; j++) {
      const y = -bound + (2 * bound * j) / grid;
      row.push([x, y, s * phi(x, y)]);
    }
    verts.push(row);
  }
  const faces: ShadedFace[] = [];
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const a = verts[i][j], b = verts[i + 1][j], c = verts[i + 1][j + 1], d = verts[i][j + 1];
      const normal = vCross(vSub(b, a), vSub(d, a));
      faces.push({ verts: [a, b, c, d], value: (a[2] + b[2] + c[2] + d[2]) * 0.25, normal });
    }
  }

  return {
    faces,
    points,
    accuracy: (correctCount / points.length) * 100,
    zCut,
    lift: s,
    mode,
  };
}

/** 8. U10/U17：3D 病态条件数损失峡谷 vs 特征基白化碗（梯度下降轨迹对比） */
export function computeLossLandscape3D(kappa: number, lr: number, preconditioned: boolean) {
  const k = clamp(kappa, 1, 16);
  const step = clamp(lr, 0.1, 1.95);
  const theta = (28 * Math.PI) / 180;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e1 = 1.0;
  const e2 = preconditioned ? 1.0 : 1 / k;

  const lossAt = (x: number, y: number) => {
    const u1 = c * x + s * y;
    const u2 = -s * x + c * y;
    return 0.5 * (e1 * u1 * u1 + e2 * u2 * u2);
  };
  const heightOf = (loss: number) => Math.min(1.02, loss * 0.92) - 0.36;

  // 28 步梯度下降轨迹
  let wx = 0.95;
  let wy = 0.82;
  const effLr = preconditioned ? Math.min(step, 0.85) : step;
  const trail: Vec3[] = [[wx, wy, heightOf(lossAt(wx, wy)) + 0.03]];
  const startLoss = lossAt(wx, wy);
  let diverged = false;

  for (let it = 0; it < 28; it++) {
    const u1 = c * wx + s * wy;
    const u2 = -s * wx + c * wy;
    const gu1 = e1 * u1;
    const gu2 = e2 * u2;
    const gx = c * gu1 - s * gu2;
    const gy = s * gu1 + c * gu2;
    wx -= effLr * gx;
    wy -= effLr * gy;
    const l = lossAt(wx, wy);
    if (!Number.isFinite(l) || Math.hypot(wx, wy) > 2.2) {
      diverged = true;
      trail.push([clamp(wx, -1.25, 1.25), clamp(wy, -1.25, 1.25), heightOf(l) + 0.03]);
      break;
    }
    trail.push([clamp(wx, -1.25, 1.25), clamp(wy, -1.25, 1.25), heightOf(l) + 0.03]);
  }
  const finalLoss = lossAt(wx, wy);

  const grid = 22;
  const bound = 1.25;
  const verts: { p: Vec3; v: number }[][] = [];
  for (let i = 0; i <= grid; i++) {
    const x = -bound + (2 * bound * i) / grid;
    const row: { p: Vec3; v: number }[] = [];
    for (let j = 0; j <= grid; j++) {
      const y = -bound + (2 * bound * j) / grid;
      const l = lossAt(x, y);
      row.push({ p: [x, y, heightOf(l)], v: Math.min(1, l / 1.1) });
    }
    verts.push(row);
  }
  const faces: ShadedFace[] = [];
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const a = verts[i][j], b = verts[i + 1][j], cPt = verts[i + 1][j + 1], d = verts[i][j + 1];
      const normal = vCross(vSub(b.p, a.p), vSub(d.p, a.p));
      faces.push({ verts: [a.p, b.p, cPt.p, d.p], value: (a.v + b.v + cPt.v + d.v) * 0.25, normal });
    }
  }

  return {
    faces,
    trail,
    startLoss,
    finalLoss,
    kappa: k,
    lr: step,
    effLr,
    preconditioned,
    diverged,
    eig1: [c * 1.15, s * 1.15, -0.34] as Vec3,
    eig2: [-s * 1.15, c * 1.15, -0.34] as Vec3,
  };
}

/** 9. U19：3D L¹ 八面体 vs L² 球面（含实体透明球面网格 + 稀疏顶点对比） */
export function computeL1L2Ball3D(azDeg: number, elDeg: number) {
  const az = (azDeg * Math.PI) / 180;
  const el = (elDeg * Math.PI) / 180;
  const normal = vUnit([Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]);
  const b = 0.85;

  const absN = [Math.abs(normal[0]), Math.abs(normal[1]), Math.abs(normal[2])];
  let maxIdx = 0;
  if (absN[1] > absN[maxIdx]) maxIdx = 1;
  if (absN[2] > absN[maxIdx]) maxIdx = 2;
  const r1 = b / Math.max(1e-6, absN[maxIdx]);
  const xL1: Vec3 = [0, 0, 0];
  xL1[maxIdx] = b / normal[maxIdx];

  const r2 = b;
  const xL2: Vec3 = vScale(normal, b);

  const px: Vec3 = [r1, 0, 0], nx: Vec3 = [-r1, 0, 0];
  const py: Vec3 = [0, r1, 0], ny: Vec3 = [0, -r1, 0];
  const pz: Vec3 = [0, 0, r1], nz: Vec3 = [0, 0, -r1];
  const octaFaces: ShadedFace[] = [
    [px, py, pz],
    [py, nx, pz],
    [nx, ny, pz],
    [ny, px, pz],
    [py, px, nz],
    [nx, py, nz],
    [ny, nx, nz],
    [px, ny, nz],
  ].map((tri) => ({
    verts: tri,
    value: tri[2][2] >= 0 ? 1 : -1,
    normal: vCross(vSub(tri[1], tri[0]), vSub(tri[2], tri[0])),
  }));

  // 实体透明 L² 球面网格
  const nTh = 12;
  const nPh = 22;
  const sGrid: Vec3[][] = [];
  for (let i = 0; i <= nTh; i++) {
    const th = (Math.PI * i) / nTh;
    const row: Vec3[] = [];
    for (let j = 0; j <= nPh; j++) {
      const ph = (2 * Math.PI * j) / nPh;
      row.push([r2 * Math.sin(th) * Math.cos(ph), r2 * Math.sin(th) * Math.sin(ph), r2 * Math.cos(th)]);
    }
    sGrid.push(row);
  }
  const sphereFaces: ShadedFace[] = [];
  for (let i = 0; i < nTh; i++) {
    for (let j = 0; j < nPh; j++) {
      const a = sGrid[i][j], bPt = sGrid[i + 1][j], cPt = sGrid[i + 1][j + 1], d = sGrid[i][j + 1];
      sphereFaces.push({
        verts: [a, bPt, cPt, d],
        value: 0,
        normal: vCross(vSub(bPt, a), vSub(d, a)),
      });
    }
  }

  const ref: Vec3 = Math.abs(normal[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0];
  const u1 = vUnit(vCross(normal, ref));
  const u2 = vUnit(vCross(normal, u1));
  const half = 1.45;
  const planeCorners: [Vec3, Vec3, Vec3, Vec3] = [
    vAdd(xL2, vAdd(vScale(u1, -half), vScale(u2, -half))),
    vAdd(xL2, vAdd(vScale(u1, half), vScale(u2, -half))),
    vAdd(xL2, vAdd(vScale(u1, half), vScale(u2, half))),
    vAdd(xL2, vAdd(vScale(u1, -half), vScale(u2, half))),
  ];

  return {
    normal,
    b,
    r1,
    r2,
    xL1,
    xL2,
    l1NonZero: xL1.filter((v) => Math.abs(v) > 1e-4).length,
    l2NonZero: xL2.filter((v) => Math.abs(v) > 1e-4).length,
    l1Norm: Math.abs(xL1[0]) + Math.abs(xL1[1]) + Math.abs(xL1[2]),
    l2NormOfL2: vNorm(xL2),
    octaFaces,
    sphereFaces,
    planeCorners,
    dominantAxis: ['x₁', 'x₂', 'x₃'][maxIdx],
  };
}

/** 10. U02/U12/U19：3D 交替投影（POCS）—— 迭代反弹收敛到两平面交线或平面与球面的交圆 */
export function computePocs3D(mode: 'planes' | 'sphere', param: number, steps: number) {
  const K = Math.max(0, Math.min(24, Math.round(steps)));

  if (mode === 'planes') {
    const thetaDeg = clamp(param, 12, 90);
    const theta = (thetaDeg * Math.PI) / 180;
    const e1 = vUnit([0.85, 0.42, 0.31]);
    const e2 = vUnit(vCross([0, 0, 1], e1));
    const e3 = vCross(e1, e2);

    const n1 = e3;
    const u2 = vAdd(vScale(e2, Math.cos(theta)), vScale(e3, Math.sin(theta)));
    const n2 = vUnit(vAdd(vScale(e2, -Math.sin(theta)), vScale(e3, Math.cos(theta))));

    const x0 = vAdd(vScale(e1, 0.45), vAdd(vScale(e2, 0.95), vScale(e3, 0.95)));
    const trail: Vec3[] = [x0];
    let cur = x0;
    for (let k = 0; k < K; k++) {
      const n = k % 2 === 0 ? n1 : n2;
      cur = vSub(cur, vScale(n, vDot(cur, n)));
      trail.push(cur);
    }

    const limitPt = vScale(e1, vDot(x0, e1));
    const distToSet = vNorm(vSub(cur, limitPt));
    const R = 1.38;
    const quad = (a: Vec3, b: Vec3): [Vec3, Vec3, Vec3, Vec3] => [
      vAdd(vScale(a, -R), vScale(b, -R)),
      vAdd(vScale(a, R), vScale(b, -R)),
      vAdd(vScale(a, R), vScale(b, R)),
      vAdd(vScale(a, -R), vScale(b, R)),
    ];

    return {
      mode: 'planes' as const,
      param: thetaDeg,
      steps: K,
      plane1Corners: quad(e1, e2),
      plane2Corners: quad(e1, u2),
      targetLine: [vScale(e1, -R * 1.1), vScale(e1, R * 1.1)] as [Vec3, Vec3],
      sphereFaces: [] as ShadedFace[],
      targetRing: [] as Vec3[],
      trail,
      limitPt,
      distToSet,
      contraction: Math.abs(Math.cos(theta)),
      circleRadius: 0,
    };
  }

  // 曲面交集：倾斜平面 ∩ 球面 → 交圆
  const R = 1.05;
  const d = clamp(param, 0, 0.82);
  const n = vUnit([0.28, -0.35, 0.89]);
  const ref: Vec3 = Math.abs(n[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0];
  const u1 = vUnit(vCross(n, ref));
  const u2 = vUnit(vCross(n, u1));
  const center = vScale(n, d);
  const half = 1.4;
  const plane1Corners: [Vec3, Vec3, Vec3, Vec3] = [
    vAdd(center, vAdd(vScale(u1, -half), vScale(u2, -half))),
    vAdd(center, vAdd(vScale(u1, half), vScale(u2, -half))),
    vAdd(center, vAdd(vScale(u1, half), vScale(u2, half))),
    vAdd(center, vAdd(vScale(u1, -half), vScale(u2, half))),
  ];

  const circleRadius = Math.sqrt(Math.max(0, R * R - d * d));
  const targetRing: Vec3[] = Array.from({ length: 48 }, (_, i) => {
    const a = (2 * Math.PI * i) / 48;
    return vAdd(center, vAdd(vScale(u1, circleRadius * Math.cos(a)), vScale(u2, circleRadius * Math.sin(a))));
  });

  const nTh = 12;
  const nPh = 22;
  const grid: Vec3[][] = [];
  for (let i = 0; i <= nTh; i++) {
    const th = (Math.PI * i) / nTh;
    const row: Vec3[] = [];
    for (let j = 0; j <= nPh; j++) {
      const ph = (2 * Math.PI * j) / nPh;
      row.push([R * Math.sin(th) * Math.cos(ph), R * Math.sin(th) * Math.sin(ph), R * Math.cos(th)]);
    }
    grid.push(row);
  }
  const sphereFaces: ShadedFace[] = [];
  for (let i = 0; i < nTh; i++) {
    for (let j = 0; j < nPh; j++) {
      const a = grid[i][j], bPt = grid[i + 1][j], cPt = grid[i + 1][j + 1], dPt = grid[i][j + 1];
      sphereFaces.push({ verts: [a, bPt, cPt, dPt], value: 0, normal: vCross(vSub(bPt, a), vSub(dPt, a)) });
    }
  }

  let cur: Vec3 = [1.28, 0.95, -0.65];
  const trail: Vec3[] = [cur];
  for (let k = 0; k < K; k++) {
    if (k % 2 === 0) {
      // 正交投影到平面 nᵀx = d
      cur = vSub(cur, vScale(n, vDot(cur, n) - d));
    } else {
      // 径向投影到球面 ||x|| = R
      cur = vScale(vUnit(cur), R);
    }
    trail.push(cur);
  }
  const distToSet = Math.hypot(vDot(cur, n) - d, vNorm(cur) - R);

  return {
    mode: 'sphere' as const,
    param: d,
    steps: K,
    plane1Corners,
    plane2Corners: plane1Corners,
    targetLine: [center, center] as [Vec3, Vec3],
    sphereFaces,
    targetRing,
    trail,
    limitPt: cur,
    distToSet,
    contraction: 0,
    circleRadius,
  };
}

/** 11. U03/U09/U10：3D 算子幂迭代 —— 整团球面点云在反复映射下塌缩到主本征平面/直线 */
export function computePowerCollapse3D(
  lam2: number,
  lam3: number,
  spiralDeg: number,
  iterStep: number,
) {
  const l1 = 1.0;
  const l2 = clamp(lam2, 0.12, 1.0);
  const l3 = clamp(lam3, 0.05, 0.95);
  const phi = (spiralDeg * Math.PI) / 180;
  const K = Math.max(0, Math.min(16, Math.round(iterStep)));
  const c = Math.cos(phi);
  const s = Math.sin(phi);

  const q1 = vUnit([0.82, -0.45, 0.35]);
  const q2 = vUnit(vCross([0, 0, 1], q1));
  const q3 = vCross(q1, q2);

  const stepOp = (p: Vec3): Vec3 => {
    const c1 = vDot(p, q1);
    const c2 = vDot(p, q2);
    const c3 = vDot(p, q3);
    const n1 = l1 * c * c1 - l2 * s * c2;
    const n2 = l1 * s * c1 + l2 * c * c2;
    const n3 = l3 * c3;
    return vUnit(vAdd(vScale(q1, n1), vAdd(vScale(q2, n2), vScale(q3, n3))));
  };

  // Fibonacci 球面均匀采 32 点
  const count = 32;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const initPts: Vec3[] = Array.from({ length: count }, (_, i) => {
    const y = 1 - ((2 * i + 1) / count);
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i;
    return [rad * Math.cos(th), rad * Math.sin(th), y];
  });

  const currentPts: Vec3[] = [];
  const trails: Vec3[][] = [];
  let sumPlane = 0;
  let sumLine = 0;

  initPts.forEach((p0, idx) => {
    let cur = p0;
    const track = idx % 3 === 0;
    const path: Vec3[] = track ? [p0] : [];
    for (let k = 0; k < K; k++) {
      cur = stepOp(cur);
      if (track) path.push(cur);
    }
    currentPts.push(cur);
    if (track) trails.push(path);
    sumPlane += Math.abs(vDot(cur, q3));
    sumLine += Math.hypot(vDot(cur, q2), vDot(cur, q3));
  });

  const R = 1.25;
  const planeCorners: [Vec3, Vec3, Vec3, Vec3] = [
    vAdd(vScale(q1, -R), vScale(q2, -R)),
    vAdd(vScale(q1, R), vScale(q2, -R)),
    vAdd(vScale(q1, R), vScale(q2, R)),
    vAdd(vScale(q1, -R), vScale(q2, R)),
  ];

  return {
    initPts,
    currentPts,
    trails,
    planeCorners,
    q1,
    q2,
    q3,
    meanPlaneDist: sumPlane / count,
    meanLineDist: sumLine / count,
    steps: K,
    lam2: l2,
    lam3: l3,
    spiralDeg,
  };
}

/** 12. U01/U06/U07/U15：3D 曲面正交基逐项叠加逼近（2D DCT vs 2D Haar） */
export function computeSurfaceApprox3D(
  target: 'peaks' | 'mesa' | 'hat',
  basis: 'dct' | 'haar',
  keepK: number,
) {
  const N = 16;
  const K = Math.max(1, Math.min(64, Math.round(keepK)));
  const bound = 1.25;
  const coords = Array.from({ length: N }, (_, i) => -bound + (2 * bound * i) / (N - 1));

  const targetGrid: number[][] = coords.map((x) =>
    coords.map((y) => {
      const r2 = x * x + y * y;
      if (target === 'peaks') {
        return (
          0.95 * Math.exp(-((x - 0.42) ** 2 + (y - 0.35) ** 2) / 0.28) -
          0.78 * Math.exp(-((x + 0.45) ** 2 + (y + 0.32) ** 2) / 0.32) +
          0.26 * Math.cos(1.8 * x) * Math.sin(1.4 * y)
        );
      }
      if (target === 'mesa') {
        return Math.sqrt(r2) < 0.65 ? 0.78 : -0.22;
      }
      return (1 - 2.6 * r2) * Math.exp(-1.8 * r2);
    }),
  );

  const fwd = basis === 'dct' ? dct1D : haarDwt1D;
  const inv = basis === 'dct' ? idct1D : haarIdwt1D;

  // 可分离 2D 正交变换：先行后列
  const rowT = targetGrid.map((row) => fwd(row));
  const coeffs: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let c = 0; c < N; c++) {
    const col = fwd(rowT.map((r) => r[c]));
    for (let r = 0; r < N; r++) coeffs[r][c] = col[r];
  }

  // 按能量 |c| 排序保留前 K 项
  const flat: { r: number; c: number; v: number; mag: number }[] = [];
  let totalEnergy = 0;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = coeffs[r][c];
      totalEnergy += v * v;
      flat.push({ r, c, v, mag: Math.abs(v) });
    }
  }
  flat.sort((a, b) => b.mag - a.mag);

  const trunc: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  let keptEnergy = 0;
  for (let i = 0; i < K; i++) {
    const item = flat[i];
    trunc[item.r][item.c] = item.v;
    keptEnergy += item.v * item.v;
  }

  // 逆变换：先列后行
  const colInv: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let c = 0; c < N; c++) {
    const col = inv(trunc.map((r) => r[c]));
    for (let r = 0; r < N; r++) colInv[r][c] = col[r];
  }
  const approxGrid = colInv.map((row) => inv(row));

  let errSq = 0;
  let maxErr = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const d = Math.abs(approxGrid[i][j] - targetGrid[i][j]);
      errSq += d * d;
      if (d > maxErr) maxErr = d;
    }
  }

  const approxFaces: ShadedFace[] = [];
  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < N - 1; j++) {
      const a: Vec3 = [coords[i], coords[j], approxGrid[i][j]];
      const bPt: Vec3 = [coords[i + 1], coords[j], approxGrid[i + 1][j]];
      const cPt: Vec3 = [coords[i + 1], coords[j + 1], approxGrid[i + 1][j + 1]];
      const dPt: Vec3 = [coords[i], coords[j + 1], approxGrid[i][j + 1]];
      const avg = (a[2] + bPt[2] + cPt[2] + dPt[2]) * 0.25;
      approxFaces.push({
        verts: [a, bPt, cPt, dPt],
        value: avg,
        normal: vCross(vSub(bPt, a), vSub(dPt, a)),
      });
    }
  }

  const sliceIdx = [0, 4, 8, 12, 15];
  const targetContours: Vec3[][] = [];
  for (const i of sliceIdx) {
    targetContours.push(coords.map((y, j) => [coords[i], y, targetGrid[i][j]] as Vec3));
  }
  for (const j of sliceIdx) {
    targetContours.push(coords.map((x, i) => [x, coords[j], targetGrid[i][j]] as Vec3));
  }

  const errorStems: { approx: Vec3; target: Vec3 }[] = [];
  for (let i = 1; i < N; i += 3) {
    for (let j = 1; j < N; j += 3) {
      errorStems.push({
        approx: [coords[i], coords[j], approxGrid[i][j]],
        target: [coords[i], coords[j], targetGrid[i][j]],
      });
    }
  }

  return {
    approxFaces,
    targetContours,
    errorStems,
    energyPct: (keptEnergy / Math.max(1e-12, totalEnergy)) * 100,
    rmse: Math.sqrt(errSq / (N * N)),
    maxErr,
    keepK: K,
    target,
    basis,
  };
}
