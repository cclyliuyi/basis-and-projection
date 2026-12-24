export type Vec2 = readonly [number, number];
export type Mat2 = readonly [readonly [number, number], readonly [number, number]];

export function dot2(u: Vec2, v: Vec2): number {
  return u[0] * v[0] + u[1] * v[1];
}

export function matVec2(A: Mat2, v: Vec2): Vec2 {
  return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
}

export function matMul2(A: Mat2, B: Mat2): Mat2 {
  return [
    [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
    [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
  ];
}

export function transpose2(A: Mat2): Mat2 {
  return [
    [A[0][0], A[1][0]],
    [A[0][1], A[1][1]],
  ];
}

export function trace2(A: Mat2): number {
  return A[0][0] + A[1][1];
}

export function det2(A: Mat2): number {
  return A[0][0] * A[1][1] - A[0][1] * A[1][0];
}

export function rotationMatrix2(theta: number): Mat2 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [
    [c, -s],
    [s, c],
  ];
}

/** 正交相似变换：A' = Q^T A Q（旋转坐标基到角度 theta） */
export function orthogonalTransform2(A: Mat2, theta: number): Mat2 {
  const Q = rotationMatrix2(theta);
  return matMul2(matMul2(transpose2(Q), A), Q);
}

export interface EigenSymmetric2Result {
  lambda1: number;
  lambda2: number;
  q1: Vec2;
  q2: Vec2;
  thetaOpt: number;
}

/** 2×2 实对称矩阵的解析正交特征分解 */
export function eigenSymmetric2(A: Mat2): EigenSymmetric2Result {
  const a = A[0][0];
  const b = 0.5 * (A[0][1] + A[1][0]);
  const d = A[1][1];
  const thetaOpt = 0.5 * Math.atan2(2 * b, a - d);
  const Q = rotationMatrix2(thetaOpt);
  const diag = orthogonalTransform2(A, thetaOpt);
  return {
    lambda1: diag[0][0],
    lambda2: diag[1][1],
    q1: [Q[0][0], Q[1][0]],
    q2: [Q[0][1], Q[1][1]],
    thetaOpt,
  };
}

/** 非对角耦合能量：M_01² + M_10² */
export function offDiagonalEnergy(M: Mat2): number {
  return M[0][1] * M[0][1] + M[1][0] * M[1][0];
}

/** 亏损非对称剪切矩阵 [[1, s], [0, 1]] */
export function shearMatrix(s: number): Mat2 {
  return [
    [1, s],
    [0, 1],
  ];
}

export interface CoupledState {
  x1: number;
  x2: number;
  u1: number;
  u2: number;
  w1: number;
  w2: number;
  energy: number;
}

/** 耦合双振子（等价于互感耦合双 LC 回路）的精确解析解与能量 */
export function simulateCoupledSystem(
  x1Init: number,
  x2Init: number,
  k: number,
  kc: number,
  t: number,
): CoupledState {
  const invSqrt2 = 1 / Math.SQRT2;
  const u1Init = (x1Init + x2Init) * invSqrt2;
  const u2Init = (x1Init - x2Init) * invSqrt2;
  const w1 = Math.sqrt(Math.max(1e-6, k));
  const w2 = Math.sqrt(Math.max(1e-6, k + 2 * kc));

  const u1 = u1Init * Math.cos(w1 * t);
  const u2 = u2Init * Math.cos(w2 * t);
  const du1 = -u1Init * w1 * Math.sin(w1 * t);
  const du2 = -u2Init * w2 * Math.sin(w2 * t);

  const x1 = (u1 + u2) * invSqrt2;
  const x2 = (u1 - u2) * invSqrt2;
  const dx1 = (du1 + du2) * invSqrt2;
  const dx2 = (du1 - du2) * invSqrt2;

  const energy =
    0.5 * (dx1 * dx1 + dx2 * dx2) +
    0.5 * k * (x1 * x1 + x2 * x2) +
    0.5 * kc * (x1 - x2) * (x1 - x2);

  return { x1, x2, u1, u2, w1, w2, energy };
}
