import { legendreP, solveLinearSystem } from './common';

export type GalerkinBasis = 'hat' | 'sine' | 'legendre';

/** 目标右端项 f(x) = sin(πx) + 0.5 sin(5πx)，u(0)=u(1)=0 精确解可解析算出 */
export function galerkinExactSolution(x: number, k = 1.0): number {
  const c1 = 1 / (Math.PI * Math.PI - k * k);
  const c5 = 0.5 / (25 * Math.PI * Math.PI - k * k);
  return c1 * Math.sin(Math.PI * x) + c5 * Math.sin(5 * Math.PI * x);
}

export function galerkinRhs(x: number): number {
  return Math.sin(Math.PI * x) + 0.5 * Math.sin(5 * Math.PI * x);
}

function makeBasisFn(type: GalerkinBasis, idx: number, N: number): { fn: (x: number) => number; dfn: (x: number) => number } {
  if (type === 'sine') {
    const n = idx + 1;
    const s = Math.SQRT2;
    return {
      fn: (x) => s * Math.sin(n * Math.PI * x),
      dfn: (x) => s * n * Math.PI * Math.cos(n * Math.PI * x),
    };
  }
  if (type === 'hat') {
    const h = 1 / (N + 1);
    const xc = (idx + 1) * h;
    return {
      fn: (x) => {
        const d = Math.abs(x - xc) / h;
        return d >= 1 ? 0 : 1 - d;
      },
      dfn: (x) => {
        if (x <= xc - h || x >= xc + h) return 0;
        return x < xc ? 1 / h : -1 / h;
      },
    };
  }
  // legendre bubble basis satisfying u(0)=u(1)=0: φ_n(x) = x(1-x) P_n(2x-1)
  return {
    fn: (x) => x * (1 - x) * legendreP(idx, 2 * x - 1),
    dfn: (x) => {
      const eps = 1e-5;
      const xL = Math.max(0, x - eps);
      const xR = Math.min(1, x + eps);
      return (xR * (1 - xR) * legendreP(idx, 2 * xR - 1) - xL * (1 - xL) * legendreP(idx, 2 * xL - 1)) / (xR - xL);
    },
  };
}

export function getGalerkinBasisFn(type: GalerkinBasis, idx: number, N: number) {
  return makeBasisFn(type, idx, N).fn;
}

/** 求解 -u'' - k² u = f, u(0)=u(1)=0 */
export function galerkinSolve1D(type: GalerkinBasis, N: number, k = 1.0) {
  const A: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const b = new Array<number>(N).fill(0);

  if (type === 'sine') {
    for (let i = 0; i < N; i++) {
      const n = i + 1;
      A[i][i] = n * n * Math.PI * Math.PI - k * k;
      if (n === 1) b[i] = 1 / Math.SQRT2;
      else if (n === 5) b[i] = 0.5 / Math.SQRT2;
      else b[i] = 0;
    }
  } else if (type === 'hat') {
    const h = 1 / (N + 1);
    for (let i = 0; i < N; i++) {
      A[i][i] = 2 / h - (k * k * 2 * h) / 3;
      if (i + 1 < N) {
        const off = -1 / h - (k * k * h) / 6;
        A[i][i + 1] = off;
        A[i + 1][i] = off;
      }
      const xc = (i + 1) * h;
      const phi = makeBasisFn('hat', i, N).fn;
      // 分段细积分算 b_i
      const segs = 24;
      let acc = 0;
      const x0 = xc - h;
      const dx = (2 * h) / segs;
      for (let s = 0; s < segs; s++) {
        const xm = x0 + (s + 0.5) * dx;
        acc += phi(xm) * galerkinRhs(xm) * dx;
      }
      b[i] = acc;
    }
  } else {
    // 勒让德全局气泡基：复化中点积分组装稠密刚度阵
    const basis = Array.from({ length: N }, (_, i) => makeBasisFn('legendre', i, N));
    const segs = 120;
    const dx = 1 / segs;
    const vals: number[][] = Array.from({ length: N }, () => new Array<number>(segs));
    const dvals: number[][] = Array.from({ length: N }, () => new Array<number>(segs));
    const rhsVals = new Array<number>(segs);
    for (let s = 0; s < segs; s++) {
      const xm = (s + 0.5) * dx;
      rhsVals[s] = galerkinRhs(xm);
      for (let i = 0; i < N; i++) {
        vals[i][s] = basis[i].fn(xm);
        dvals[i][s] = basis[i].dfn(xm);
      }
    }
    for (let i = 0; i < N; i++) {
      let bi = 0;
      for (let s = 0; s < segs; s++) bi += vals[i][s] * rhsVals[s] * dx;
      b[i] = bi;
      for (let j = i; j < N; j++) {
        let aij = 0;
        for (let s = 0; s < segs; s++) aij += (dvals[i][s] * dvals[j][s] - k * k * vals[i][s] * vals[j][s]) * dx;
        A[i][j] = aij;
        A[j][i] = aij;
      }
    }
  }

  const coeffs = solveLinearSystem(A, b);
  return { A, b, coeffs };
}

export function galerkinReconstruct(type: GalerkinBasis, N: number, coeffs: readonly number[], xs: readonly number[]): number[] {
  const fns = Array.from({ length: N }, (_, i) => makeBasisFn(type, i, N).fn);
  return xs.map((x) => {
    let s = 0;
    for (let i = 0; i < N; i++) s += coeffs[i] * fns[i](x);
    return s;
  });
}

/** 1D FDTD 数值相速度比 v_num / c */
export function fdtd1DDispersionRatio(S: number, ppw: number): number {
  const theta = (2 * Math.PI) / ppw;
  const arg = Math.min(1, Math.max(-1, S * Math.sin(theta / 2)));
  return (2 * Math.asin(arg)) / (theta * S);
}
