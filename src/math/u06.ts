import { cAbs, dft, unitaryDft } from './common';

/** 奇偶正交分解：f_e(x) = (f(x)+f(-x))/2, f_o(x) = (f(x)-f(-x))/2 */
export function evenOddDecompose(seq: readonly number[]): {
  even: number[];
  odd: number[];
  dotEvenOdd: number;
  energyDiff: number;
} {
  const N = seq.length;
  const even = new Array<number>(N);
  const odd = new Array<number>(N);
  let dot = 0;
  let eAll = 0;
  let eParts = 0;
  for (let i = 0; i < N; i++) {
    const mirror = seq[N - 1 - i];
    even[i] = 0.5 * (seq[i] + mirror);
    odd[i] = 0.5 * (seq[i] - mirror);
    dot += even[i] * odd[i];
    eAll += seq[i] * seq[i];
    eParts += even[i] * even[i] + odd[i] * odd[i];
  }
  return { even, odd, dotEvenOdd: dot, energyDiff: Math.abs(eAll - eParts) };
}

/** 正交归一化 DCT-II（一维） */
export function dct1D(x: readonly number[]): number[] {
  const N = x.length;
  const out = new Array<number>(N).fill(0);
  for (let k = 0; k < N; k++) {
    const alpha = k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
    let s = 0;
    for (let n = 0; n < N; n++) {
      s += x[n] * Math.cos((Math.PI * (n + 0.5) * k) / N);
    }
    out[k] = alpha * s;
  }
  return out;
}

/** 正交归一化 IDCT-II（一维） */
export function idct1D(X: readonly number[]): number[] {
  const N = X.length;
  const out = new Array<number>(N).fill(0);
  for (let n = 0; n < N; n++) {
    let s = 0;
    for (let k = 0; k < N; k++) {
      const alpha = k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
      s += alpha * X[k] * Math.cos((Math.PI * (n + 0.5) * k) / N);
    }
    out[n] = s;
  }
  return out;
}

/** 对比周期延拓（DFT）与镜像偶延拓（DCT）的截断压缩能量集中度 */
export function compareDftVsDct1D(
  signal: readonly number[],
  keepK: number,
): {
  dftRec: number[];
  dctRec: number[];
  dftRmse: number;
  dctRmse: number;
  dftEnergyRatio: number;
  dctEnergyRatio: number;
} {
  const N = signal.length;
  const kCount = Math.max(1, Math.min(N, Math.round(keepK)));

  // DFT：按幅值保留前 kCount 项（保持共轭对称则按前 kCount/2 低频或能量最大 K 项）
  const Xf = unitaryDft(signal);
  const idxsF = Array.from({ length: N }, (_, i) => i).sort((a, b) => cAbs(Xf[b]) - cAbs(Xf[a]));
  const keptF = new Set(idxsF.slice(0, kCount));
  const XfTrunc = Xf.map((z, i) => (keptF.has(i) ? z : { re: 0, im: 0 }));
  const dftRec = unitaryDft(XfTrunc, true).map((z) => z.re);

  // DCT：按幅值保留前 kCount 项
  const Xc = dct1D(signal);
  const idxsC = Array.from({ length: N }, (_, i) => i).sort((a, b) => Math.abs(Xc[b]) - Math.abs(Xc[a]));
  const keptC = new Set(idxsC.slice(0, kCount));
  const XcTrunc = Xc.map((v, i) => (keptC.has(i) ? v : 0));
  const dctRec = idct1D(XcTrunc);

  const rmse = (rec: number[]) =>
    Math.sqrt(rec.reduce((s, v, i) => s + (v - signal[i]) * (v - signal[i]), 0) / N);
  const totalE = Math.max(1e-12, signal.reduce((s, v) => s + v * v, 0));
  const eF = XfTrunc.reduce((s, z) => s + z.re * z.re + z.im * z.im, 0);
  const eC = XcTrunc.reduce((s, v) => s + v * v, 0);

  return {
    dftRec,
    dctRec,
    dftRmse: rmse(dftRec),
    dctRmse: rmse(dctRec),
    dftEnergyRatio: Math.min(1, eF / totalE),
    dctEnergyRatio: Math.min(1, eC / totalE),
  };
}

/** 2D 8×8 图像块预设 */
export type PatchKey = 'gradient' | 'blob' | 'edge';

export function makePatch8x8(key: PatchKey): number[][] {
  const N = 8;
  return Array.from({ length: N }, (_, r) =>
    Array.from({ length: N }, (_, c) => {
      if (key === 'gradient') return (r + c) / 14;
      if (key === 'blob') {
        const d = Math.hypot(r - 3.5, c - 3.5);
        return Math.exp(-(d * d) / 6.5);
      }
      // 陡峭非对称斜边（DCT 也会出现轻微振铃）
      return r + c >= 7 ? 0.95 : 0.08;
    }),
  );
}

/** 2D DCT-II / IDCT-II（可分离行列变换） */
export function dct2D(mat: readonly (readonly number[])[]): number[][] {
  const rows = mat.map((r) => dct1D(r));
  const N = mat.length;
  const cols = Array.from({ length: N }, (_, c) => dct1D(rows.map((r) => r[c])));
  return Array.from({ length: N }, (_, r) => cols.map((col) => col[r]));
}

export function idct2D(coeff: readonly (readonly number[])[]): number[][] {
  const N = coeff.length;
  const cols = Array.from({ length: N }, (_, c) => idct1D(coeff.map((r) => r[c])));
  const rows = Array.from({ length: N }, (_, r) => cols.map((col) => col[r]));
  return rows.map((r) => idct1D(r));
}

export function dft2D(mat: readonly (readonly number[])[]) {
  const rows = mat.map((r) => dft(r));
  const N = mat.length;
  const cols = Array.from({ length: N }, (_, c) => dft(rows.map((r) => r[c])));
  return Array.from({ length: N }, (_, r) => cols.map((col) => col[r]));
}

export function idft2D(spec: ReturnType<typeof dft2D>): number[][] {
  const N = spec.length;
  const cols = Array.from({ length: N }, (_, c) => dft(spec.map((r) => r[c]), true));
  const rows = Array.from({ length: N }, (_, r) => cols.map((col) => col[r]));
  return rows.map((r) => dft(r, true).map((z) => z.re));
}

export function compressPatch2D(
  patch: readonly (readonly number[])[],
  keepCount: number,
): { dctRec: number[][]; dftRec: number[][]; dctRmse: number; dftRmse: number } {
  const N = patch.length;
  const K = Math.max(1, Math.min(N * N, keepCount));

  // DCT 截断
  const C = dct2D(patch);
  const flatC = C.flatMap((row, r) => row.map((v, c) => ({ r, c, mag: Math.abs(v) })));
  flatC.sort((a, b) => b.mag - a.mag);
  const keepC = new Set(flatC.slice(0, K).map((it) => `${it.r},${it.c}`));
  const Ctrunc = C.map((row, r) => row.map((v, c) => (keepC.has(`${r},${c}`) ? v : 0)));
  const dctRec = idct2D(Ctrunc);

  // DFT 截断
  const F = dft2D(patch);
  const flatF = F.flatMap((row, r) => row.map((z, c) => ({ r, c, mag: cAbs(z) })));
  flatF.sort((a, b) => b.mag - a.mag);
  const keepF = new Set(flatF.slice(0, K).map((it) => `${it.r},${it.c}`));
  const Ftrunc = F.map((row, r) =>
    row.map((z, c) => (keepF.has(`${r},${c}`) ? z : { re: 0, im: 0 })),
  );
  const dftRec = idft2D(Ftrunc);

  const rmse = (rec: number[][]) => {
    let s = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += (rec[r][c] - patch[r][c]) ** 2;
    return Math.sqrt(s / (N * N));
  };
  return { dctRec, dftRec, dctRmse: rmse(dctRec), dftRmse: rmse(dftRec) };
}
