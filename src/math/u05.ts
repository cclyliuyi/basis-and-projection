import { cAbs, cDiv, cExp, cMul, dft, makeRng, type Complex } from './common';

/** 构造带状 Toeplitz 线性卷积矩阵（无 CP 时的单符号等效信道） */
export function buildToeplitzMatrix(h: readonly number[], N: number): number[][] {
  const M: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const lag = i - j;
      if (lag >= 0 && lag < h.length) M[i][j] = h[lag];
    }
  }
  return M;
}

/** 构造循环矩阵（加上足够长 CP 并去 CP 后的等效信道） */
export function buildCirculantMatrix(h: readonly number[], N: number): number[][] {
  const M: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const lag = ((i - j) % N + N) % N;
      if (lag < h.length) M[i][j] = h[lag];
    }
  }
  return M;
}

/** 去前缀后本块各输入对本块输出的贡献。超出前缀的项来自上一块，要在数据流中另算。 */
export function prefixMatrix(h: readonly number[], size: number, prefix: number) {
  return Array.from({ length: size }, (_, n) => {
    const row = Array<number>(size).fill(0);
    h.forEach((weight, lag) => {
      if (n - lag >= -prefix) row[((n - lag) % size + size) % size] += weight;
    });
    return row;
  });
}

/** 计算酉 DFT 变换后的频域等效矩阵 H_freq = F H F^H（返回每个元素的模值） */
export function dftSimilarityMag(H: readonly (readonly number[])[], cfoBins = 0): number[][] {
  const N = H.length;
  const invN = 1 / N;
  const out: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));

  // 先对 H 的每一行施加右乘 F^H，再施加左乘 F（及可选 CFO 载波频偏 diag(e^{j 2π ε n / N})）
  const temp: Complex[][] = Array.from({ length: N }, () => new Array<Complex>(N));
  for (let r = 0; r < N; r++) {
    const phaseCfo = cExp((2 * Math.PI * cfoBins * r) / N);
    for (let k = 0; k < N; k++) {
      let re = 0;
      let im = 0;
      for (let j = 0; j < N; j++) {
        const ej = cExp((2 * Math.PI * k * j) / N);
        re += H[r][j] * ej.re;
        im += H[r][j] * ej.im;
      }
      temp[r][k] = cMul({ re, im }, phaseCfo);
    }
  }

  for (let m = 0; m < N; m++) {
    for (let k = 0; k < N; k++) {
      let re = 0;
      let im = 0;
      for (let r = 0; r < N; r++) {
        const em = cExp((-2 * Math.PI * m * r) / N);
        re += em.re * temp[r][k].re - em.im * temp[r][k].im;
        im += em.re * temp[r][k].im + em.im * temp[r][k].re;
      }
      out[m][k] = Math.hypot(re * invN, im * invN);
    }
  }
  return out;
}

/** 测量频域等效矩阵的非对角泄漏比例（0 表示完美对角解耦） */
export function offDiagonalLeakRatio(magMat: readonly (readonly number[])[]): number {
  let diagSq = 0;
  let offSq = 0;
  for (let i = 0; i < magMat.length; i++) {
    for (let j = 0; j < magMat[i].length; j++) {
      const v = magMat[i][j] * magMat[i][j];
      if (i === j) diagSq += v;
      else offSq += v;
    }
  }
  return offSq / Math.max(1e-15, diagSq + offSq);
}

/** 完整 OFDM 链路仿真：QPSK 符号 → IFFT → 加 CP → 多径 + CFO → 去 CP → FFT → 单抽头均衡 */
export function simulateOfdmLink(
  h: readonly number[],
  N: number,
  cpLen: number,
  cfoBins = 0,
): { tx: Complex[]; rxEq: Complex[]; berEvm: number; Hmag: number[] } {
  // 确定性宽带伪随机 QPSK 符号（前一个符号的尾巴会在 CP 不足时砸进来形成真实 ISI）
  const rng = makeRng(202605);
  const prevTx: Complex[] = Array.from({ length: N }, () => ({
    re: (rng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
    im: (rng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
  }));
  const tx: Complex[] = Array.from({ length: N }, () => ({
    re: (rng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
    im: (rng() >= 0.5 ? 1 : -1) * Math.SQRT1_2,
  }));

  // IFFT 得到前后两个时域符号，并各自加 CP 拼成连续流
  const prevTime = dft(prevTx, true);
  const timeSym = dft(tx, true);
  const prevWithCp = [...prevTime.slice(N - cpLen), ...prevTime];
  const currWithCp = [...timeSym.slice(N - cpLen), ...timeSym];
  const stream = [...prevWithCp, ...currWithCp];
  const currStart = prevWithCp.length;

  // 通过多径线性卷积 + CFO（只对当前符号施加 CFO 便于观察泄漏）
  const rxRaw: Complex[] = Array.from({ length: stream.length }, (_, n) => {
    let re = 0;
    let im = 0;
    for (let k = 0; k < h.length; k++) {
      if (n - k >= 0) {
        re += h[k] * stream[n - k].re;
        im += h[k] * stream[n - k].im;
      }
    }
    const cfo = cExp((2 * Math.PI * cfoBins * (n - currStart - cpLen)) / N);
    return cMul({ re, im }, cfo);
  });

  // 去掉当前符号的 CP 并做 FFT
  const rxNoCp = rxRaw.slice(currStart + cpLen, currStart + cpLen + N);
  const rxFreq = dft(rxNoCp);

  // 计算频域信道响应 H[k] = FFT(h 补零到 N)
  const hPad = Array.from({ length: N }, (_, i) => (i < h.length ? h[i] : 0));
  const H = dft(hPad);

  // 单抽头均衡（每个子载波只除一个复数！）
  // 频谱零点处不能相除，用零占位，EVM 会保留该项的完整误差。
  const rxEq = rxFreq.map((y, k) => cAbs(H[k]) < 1e-10 ? { re: 0, im: 0 } : cDiv(y, H[k]));

  let errSq = 0;
  let refSq = 0;
  for (let k = 0; k < N; k++) {
    const dr = rxEq[k].re - tx[k].re;
    const di = rxEq[k].im - tx[k].im;
    errSq += dr * dr + di * di;
    refSq += tx[k].re * tx[k].re + tx[k].im * tx[k].im;
  }

  return {
    tx,
    rxEq,
    berEvm: Math.sqrt(errSq / Math.max(1e-12, refSq)),
    Hmag: H.map(cAbs),
  };
}
