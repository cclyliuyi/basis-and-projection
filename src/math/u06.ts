import { cScale, dft, unitaryDft, type Complex } from './common';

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

// 实信号的酉频谱。每对 k、−k 对应归一化的 cos、sin 两个实方向。
// 直流和自共轭的格点只有一个实方向。二维时同时取两个下标的相反数。
function pairs(rows: number, cols: number) {
  const indices: [number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    const j = ((rows - r) % rows) * cols + (cols - c) % cols;
    if (i <= j) indices.push([i, j]);
  }
  return indices;
}

function packReal(spectrum: Complex[], rows = 1) {
  return pairs(rows, spectrum.length / rows).flatMap(([i, j]) => {
    const { re, im } = spectrum[i];
    return i === j ? [re] : [Math.SQRT2 * re, -Math.SQRT2 * im];
  });
}

function unpackReal(values: readonly number[], rows = 1) {
  const spectrum = new Array<Complex>(values.length);
  let next = 0;
  for (const [i, j] of pairs(rows, values.length / rows)) {
    if (i === j) spectrum[i] = { re: values[next++], im: 0 };
    else {
      const re = values[next++] / Math.SQRT2;
      const im = -values[next++] / Math.SQRT2;
      spectrum[i] = { re, im };
      spectrum[j] = { re, im: -im };
    }
  }
  return spectrum;
}

/** 顺序为直流、cos₁、sin₁、cos₂、sin₂、…（偶数长度以交替项收尾）。 */
export function realFourier(signal: readonly number[]) {
  return packReal(unitaryDft(signal));
}

export function inverseRealFourier(coords: readonly number[]) {
  return unitaryDft(unpackReal(coords), true).map(z => z.re);
}

export function largestIndices(values: readonly number[], count: number) {
  return values.map((_, i) => i)
    .sort((a, b) => Math.abs(values[b]) - Math.abs(values[a])).slice(0, count);
}

function keepLargest(values: number[], count: number) {
  const keep = new Set(largestIndices(values, count));
  return values.map((value, i) => keep.has(i) ? value : 0);
}

/** 同样多的独立实系数，不计索引开销。 */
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

  const XfTrunc = keepLargest(realFourier(signal), kCount);
  const dftRec = inverseRealFourier(XfTrunc);
  const XcTrunc = keepLargest(dct1D(signal), kCount);
  const dctRec = idct1D(XcTrunc);

  const rmse = (rec: number[]) =>
    Math.sqrt(rec.reduce((s, v, i) => s + (v - signal[i]) * (v - signal[i]), 0) / N);
  const totalE = Math.max(1e-12, signal.reduce((s, v) => s + v * v, 0));
  const eF = XfTrunc.reduce((s, v) => s + v * v, 0);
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

  const square = <T>(flat: T[]) => patch.map((_, r) => flat.slice(r * N, (r + 1) * N));
  const dctRec = idct2D(square(keepLargest(dct2D(patch).flat(), K)));
  const f = packReal(dft2D(patch).flat().map(z => cScale(z, 1 / N)), N);
  const restored = unpackReal(keepLargest(f, K), N).map(z => cScale(z, N));
  const dftRec = idft2D(square(restored));

  const rmse = (rec: number[][]) => {
    let s = 0;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) s += (rec[r][c] - patch[r][c]) ** 2;
    return Math.sqrt(s / (N * N));
  };
  return { dctRec, dftRec, dctRmse: rmse(dctRec), dftRmse: rmse(dftRec) };
}
