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

/** 4 用户 CDMA 正交扩频发射与解扩（支持引入多径非同步延迟以展示正交性破缺） */
export function simulateCdma(bits: readonly number[], delaySamples = 0): {
  codes: number[][];
  combined: number[];
  recovered: number[];
} {
  const H4 = hadamardMatrix(4);
  const codes = H4.slice(0, 4);
  const combined = new Array<number>(4).fill(0);

  for (let u = 0; u < 4; u++) {
    for (let chip = 0; chip < 4; chip++) {
      // 用户 1 人为引入非同步多径移位（模拟失去同步）
      const srcChip = u === 1 ? (chip - delaySamples + 4) % 4 : chip;
      combined[chip] += bits[u] * codes[u][srcChip];
    }
  }

  const recovered = codes.map((code) => {
    let acc = 0;
    for (let chip = 0; chip < 4; chip++) acc += combined[chip] * code[chip];
    return acc / 4;
  });
  return { codes, combined, recovered };
}
