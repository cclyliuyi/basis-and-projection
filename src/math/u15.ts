import { inverseRealFourier, largestIndices, realFourier } from './u06';

/** 快速 1D 正交 Haar 小波多分辨分解（长度需为 2 的幂） */
export function haarDwt1D(sig: readonly number[]): number[] {
  const out = [...sig];
  let len = out.length;
  const invSqrt2 = Math.SQRT1_2;
  const temp = new Array<number>(len);
  while (len >= 2) {
    const half = len / 2;
    for (let i = 0; i < half; i++) {
      temp[i] = (out[2 * i] + out[2 * i + 1]) * invSqrt2;
      temp[half + i] = (out[2 * i] - out[2 * i + 1]) * invSqrt2;
    }
    for (let i = 0; i < len; i++) out[i] = temp[i];
    len = half;
  }
  return out;
}

export function haarIdwt1D(coeffs: readonly number[]): number[] {
  const out = [...coeffs];
  const N = out.length;
  const invSqrt2 = Math.SQRT1_2;
  const temp = new Array<number>(N);
  let len = 2;
  while (len <= N) {
    const half = len / 2;
    for (let i = 0; i < half; i++) {
      const a = out[i];
      const d = out[half + i];
      temp[2 * i] = (a + d) * invSqrt2;
      temp[2 * i + 1] = (a - d) * invSqrt2;
    }
    for (let i = 0; i < len; i++) out[i] = temp[i];
    len *= 2;
  }
  return out;
}

/** 构造 2^n 阶 Walsh–Hadamard 矩阵（正交且仅含 ±1，零乘法！） */
export function hadamardMatrix(orderPow2: number): number[][] {
  let H: number[][] = [[1]];
  while (H.length < orderPow2) {
    const n = H.length;
    const next: number[][] = Array.from({ length: 2 * n }, () => new Array<number>(2 * n));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        next[i][j] = H[i][j];
        next[i][j + n] = H[i][j];
        next[i + n][j] = H[i][j];
        next[i + n][j + n] = -H[i][j];
      }
    }
    H = next;
  }
  return H;
}

/** 只循环移动一个用户的码。接收端仍用原模板，不模拟跨符号或多条路径。 */
export function simulateCdma(bits: readonly number[], delaySamples = 0, shiftedUser = 1) {
  const codes = hadamardMatrix(4);
  const shifted = codes[shiftedUser].map((_, i, row) => row[((i - delaySamples) % 4 + 4) % 4]);
  const combined = shifted.map((_, i) =>
    codes.reduce((s, code, u) => s + bits[u] * (u === shiftedUser ? shifted : code)[i], 0));
  const project = (samples: number[]) => codes.map(code =>
    code.reduce((s, v, i) => s + v * samples[i], 0) / 4);
  return { codes, combined, recovered: project(combined), shifted, projection: project(shifted) };
}

/** 同样多的实数坐标。用 U06 的实正交傅里叶基，避免只留复频率对的一半。 */
export function compareHaarFourier(signal: readonly number[], count: number) {
  const keep = (values: number[]) => {
    const indices = new Set(largestIndices(values, count));
    return values.map((v, i) => indices.has(i) ? v : 0);
  };
  const wRec = haarIdwt1D(keep(haarDwt1D(signal)));
  const fRec = inverseRealFourier(keep(realFourier(signal)));
  const rms = (rec: number[]) => Math.sqrt(rec.reduce((s, v, i) => s + (v - signal[i]) ** 2, 0) / signal.length);
  return { wRec, fRec, wRmse: rms(wRec), fRmse: rms(fRec) };
}
