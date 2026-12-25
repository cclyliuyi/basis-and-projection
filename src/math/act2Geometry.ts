import { besselJ, realSphericalHarmonic } from './common';
import { rad } from './shiftDiscovery';

// 固定边界圆膜的前两个 m=2 径向根，区间由 J₂ 的异号值给出。
function findRoot(a: number, b: number) {
  const sign = Math.sign(besselJ(2, a));
  for (let i = 0; i < 44; i++) {
    const c = (a + b) / 2;
    if (Math.sign(besselJ(2, c)) === sign) a = c;
    else b = c;
  }
  return (a + b) / 2;
}

export const DISK_ROOTS = [findRoot(5, 6), findRoot(8, 9)];
export const EXTRA_NODE = DISK_ROOTS[0] / DISK_ROOTS[1];
export const diskRadial = (scale: number, r: number) => besselJ(2, scale * r);

export function angularPattern(turns: number, rotation: number, steps = 120) {
  return Array.from({ length: steps + 1 }, (_, i) => Math.cos(turns * rad(360 * i / steps - rotation)));
}

// 图案主动旋转 Rz(spin) Ry(tilt)。在固定观察点读数，须把点反向旋转。
export function rotatedHarmonic(l: number, m: number, spin: number, tilt: number) {
  const azimuth = rad(spin), c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt));
  return (z: number, phi: number) => {
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const x = r * Math.cos(phi - azimuth), y = r * Math.sin(phi - azimuth);
    const z0 = Math.max(-1, Math.min(1, s * x + c * z));
    return realSphericalHarmonic(l, m, Math.acos(z0), Math.atan2(y, c * x - s * z));
  };
}

// 演示只用 ℓ ≤ 3。两球谐相乘至多六次，8 个经度消掉所有非零的角向项，
// 再以 4 点 Gauss–Legendre 求积对 z=cosθ 上剩余的多项式积分。
export function sphereProjections(l: number, m: number, spin: number, tilt: number) {
  const rotated = rotatedHarmonic(l, m, spin, tilt);
  const coords = Array<number>(2 * l + 1).fill(0);
  for (const [absZ, weight] of [[.8611363115940526, .34785484513745385], [.3399810435848563, .6521451548625461]]) {
    for (const z of [-absZ, absZ]) for (let j = 0; j < 8; j++) {
      const phi = j * Math.PI / 4;
      const contribution = rotated(z, phi) * weight * Math.PI / 4;
      for (let q = -l; q <= l; q++) {
        coords[q + l] += contribution * realSphericalHarmonic(l, q, Math.acos(z), phi);
      }
    }
  }
  return coords;
}
