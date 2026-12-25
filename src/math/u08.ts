import { jacobiEigenSymmetric } from './common';

export const C_LIGHT = 299792458.0;

/** 理想均匀波导，只看一个横向模式。z 以 1/k_c 为单位，取向前波的一帧实部。 */
export function axialField(ratio: number, z: number) {
  const b2 = ratio * ratio - 1;
  return b2 > 0 ? Math.cos(z * Math.sqrt(b2)) : Math.exp(-z * Math.sqrt(-b2));
}

/** 一维 Dirichlet 弦/势阱的离散本征值 λ_n = (nπ/L)² */
export function slabEigen(L: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return ((n * Math.PI) / L) * ((n * Math.PI) / L);
  });
}

/** 矩形波导截止波数与频率 */
export function rectModeList(a: number, b: number, maxM = 3, maxN = 3) {
  const modes: { type: 'TE' | 'TM'; m: number; n: number; kc: number; fcGHz: number }[] = [];
  for (let m = 0; m <= maxM; m++) {
    for (let n = 0; n <= maxN; n++) {
      if (m === 0 && n === 0) continue;
      const kc = Math.hypot((m * Math.PI) / a, (n * Math.PI) / b);
      const fcGHz = (C_LIGHT * kc) / (2 * Math.PI * 1e9);
      modes.push({ type: 'TE', m, n, kc, fcGHz });
      if (m >= 1 && n >= 1) modes.push({ type: 'TM', m, n, kc, fcGHz });
    }
  }
  return modes.sort((p, q) => p.fcGHz - q.fcGHz);
}

/** 矩形波导模式场分布（Dirichlet TM: sin*sin; Neumann TE: cos*cos） */
export function rectModeField(
  type: 'TE' | 'TM',
  m: number,
  n: number,
  nx = 32,
  ny = 20,
  aspect = 0.5,
): number[][] {
  return Array.from({ length: ny }, (_, iy) => {
    const v = iy / (ny - 1);
    return Array.from({ length: nx }, (_, ix) => {
      const u = ix / (nx - 1);
      void aspect;
      return type === 'TM'
        ? Math.sin(m * Math.PI * u) * Math.sin(n * Math.PI * v)
        : Math.cos(m * Math.PI * u) * Math.cos(n * Math.PI * v);
    });
  });
}

/** 二维 L 形腔体（10×10 网格去右上角，小矩阵 Jacobi 精确解）低阶 Dirichlet 本征模 */
export function lShapeEigenModes(gridN = 10, count = 4): { values: number[]; fields: number[][][] } {
  const coords: { r: number; c: number }[] = [];
  const idxMap: number[][] = Array.from({ length: gridN }, () => new Array<number>(gridN).fill(-1));
  const half = Math.floor(gridN / 2);

  for (let r = 1; r < gridN - 1; r++) {
    for (let c = 1; c < gridN - 1; c++) {
      // 去掉右上角象限形成 L 形腔体
      if (r < half && c >= half) continue;
      idxMap[r][c] = coords.length;
      coords.push({ r, c });
    }
  }

  const M = coords.length;
  const h = 1 / (gridN - 1);
  const invH2 = 1 / (h * h);
  const A: number[][] = Array.from({ length: M }, () => new Array<number>(M).fill(0));
  for (let i = 0; i < M; i++) {
    const { r, c } = coords[i];
    A[i][i] = 4 * invH2;
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nb = idxMap[r + dr]?.[c + dc] ?? -1;
      if (nb >= 0) A[i][nb] = -invH2;
    }
  }

  const eig = jacobiEigenSymmetric(A, 90);
  const fields: number[][][] = [];
  for (let k = 0; k < Math.min(count, M); k++) {
    const grid: number[][] = Array.from({ length: gridN }, () => new Array<number>(gridN).fill(NaN));
    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        if (r < half && c >= half) continue;
        grid[r][c] = 0;
      }
    }
    let maxAbs = 1e-9;
    for (let i = 0; i < M; i++) maxAbs = Math.max(maxAbs, Math.abs(eig.vectors[i][k]));
    for (let i = 0; i < M; i++) {
      const { r, c } = coords[i];
      grid[r][c] = eig.vectors[i][k] / maxAbs;
    }
    fields.push(grid);
  }
  return { values: eig.values.slice(0, count), fields };
}

/** 自定义墙体掩码腔体（true = 空气腔内，false = 金属墙）的 Dirichlet 本征模求解（推荐 8×8 网格实时求解） */
export function solveCustomCavityModes(
  openMask: readonly (readonly boolean[])[],
  count = 4,
): { values: number[]; fields: number[][][] } {
  const rows = openMask.length;
  const cols = openMask[0].length;
  const coords: { r: number; c: number }[] = [];
  const idxMap: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(-1));

  // 外围一圈强制视为边界墙（Dirichlet=0）
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (!openMask[r][c]) continue;
      idxMap[r][c] = coords.length;
      coords.push({ r, c });
    }
  }

  const M = coords.length;
  if (M === 0) return { values: [], fields: [] };
  const h = 1 / (Math.max(rows, cols) - 1);
  const invH2 = 1 / (h * h);
  const A: number[][] = Array.from({ length: M }, () => new Array<number>(M).fill(0));
  for (let i = 0; i < M; i++) {
    const { r, c } = coords[i];
    A[i][i] = 4 * invH2;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nb = idxMap[r + dr]?.[c + dc] ?? -1;
      if (nb >= 0) A[i][nb] = -invH2;
    }
  }

  const eig = jacobiEigenSymmetric(A, 90);
  const kMax = Math.min(count, M);
  const fields: number[][][] = [];
  for (let k = 0; k < kMax; k++) {
    const grid: number[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => (openMask[r][c] && r > 0 && r < rows - 1 && c > 0 && c < cols - 1 ? 0 : NaN)),
    );
    let maxAbs = 1e-9;
    for (let i = 0; i < M; i++) maxAbs = Math.max(maxAbs, Math.abs(eig.vectors[i][k]));
    for (let i = 0; i < M; i++) {
      const { r, c } = coords[i];
      grid[r][c] = eig.vectors[i][k] / maxAbs;
    }
    fields.push(grid);
  }
  return { values: eig.values.slice(0, kMax), fields };
}
