/**
 * 「AI 架构几何透视超级实验室」纯 TypeScript 数值引擎（零 DOM 依赖）
 * 涵盖：
 * 1. 真实反向传播可训练的 2 → 8 → 2 → 1 瓶颈 MLP（流形弯曲折叠 + 降维直线判别）
 * 2. CNN 64×64 局部基卷积 + ReLU 非线性门控 + 2×2 MaxPool 层次降维
 * 3. GNN 12 节点社区图拉普拉斯谱分解 + 低通聚簇与过平滑塌缩
 * 4. Transformer 动态注意力内积 + RoPE 二维旋转位置基 + 多义词语义滑动
 */
import { jacobiEigenSymmetric, makeRng, svdReal } from './common';
import { createRgbImage, generateSceneImage, type SceneName } from './mediaLab';

export type DatasetName = 'circles' | 'moons' | 'xor';
export type ActivationName = 'tanh' | 'relu' | 'linear';

export interface LabeledPoint2D {
  x: number;
  y: number;
  label: 0 | 1;
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export function generate2DDataset(dataset: DatasetName, nPerClass = 36, seed = 202617): LabeledPoint2D[] {
  const rng = makeRng(seed);
  const pts: LabeledPoint2D[] = [];
  if (dataset === 'circles') {
    for (let i = 0; i < nPerClass; i++) {
      const a0 = (i / nPerClass) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const r0 = 0.34 + gaussian(rng) * 0.06;
      pts.push({ x: r0 * Math.cos(a0), y: r0 * Math.sin(a0), label: 0 });
      const a1 = (i / nPerClass) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const r1 = 0.96 + gaussian(rng) * 0.065;
      pts.push({ x: r1 * Math.cos(a1), y: r1 * Math.sin(a1), label: 1 });
    }
    return pts;
  }
  if (dataset === 'moons') {
    for (let i = 0; i < nPerClass; i++) {
      const t = (i / Math.max(1, nPerClass - 1)) * Math.PI;
      pts.push({
        x: Math.cos(t) * 0.72 - 0.28 + gaussian(rng) * 0.07,
        y: Math.sin(t) * 0.72 - 0.14 + gaussian(rng) * 0.07,
        label: 0,
      });
      pts.push({
        x: (1 - Math.cos(t)) * 0.72 - 0.44 + gaussian(rng) * 0.07,
        y: (0.45 - Math.sin(t)) * 0.72 - 0.18 + gaussian(rng) * 0.07,
        label: 1,
      });
    }
    return pts;
  }
  // xor 四象限
  const half = Math.floor(nPerClass / 2);
  for (let i = 0; i < half; i++) {
    pts.push({ x: 0.62 + gaussian(rng) * 0.16, y: 0.62 + gaussian(rng) * 0.16, label: 0 });
    pts.push({ x: -0.62 + gaussian(rng) * 0.16, y: -0.62 + gaussian(rng) * 0.16, label: 0 });
    pts.push({ x: 0.62 + gaussian(rng) * 0.16, y: -0.62 + gaussian(rng) * 0.16, label: 1 });
    pts.push({ x: -0.62 + gaussian(rng) * 0.16, y: 0.62 + gaussian(rng) * 0.16, label: 1 });
  }
  return pts;
}

interface MlpParams {
  w1: Float64Array; // 8 * 2
  b1: Float64Array; // 8
  w2: Float64Array; // 2 * 8
  b2: Float64Array; // 2
  w3: Float64Array; // 2
  b3: number;
  activation: ActivationName;
}

function actFn(z: number, act: ActivationName): number {
  if (act === 'tanh') return Math.tanh(z);
  if (act === 'relu') return z > 0 ? z : 0;
  return z;
}

function actDeriv(z: number, a: number, act: ActivationName): number {
  if (act === 'tanh') return 1 - a * a;
  if (act === 'relu') return z > 0 ? 1 : 0.06; // 轻微漏导防死神经元，前向仍是锐利折纸 ReLU
  return 1;
}

function sigmoid(z: number): number {
  const cz = Math.max(-25, Math.min(25, z));
  return 1 / (1 + Math.exp(-cz));
}

function forwardSingle(p: MlpParams, x: number, y: number) {
  const z1 = new Float64Array(8);
  const h1 = new Float64Array(8);
  for (let i = 0; i < 8; i++) {
    const v = p.w1[i * 2] * x + p.w1[i * 2 + 1] * y + p.b1[i];
    z1[i] = v;
    h1[i] = actFn(v, p.activation);
  }
  const z2 = new Float64Array(2);
  const h2 = new Float64Array(2);
  for (let j = 0; j < 2; j++) {
    let v = p.b2[j];
    for (let i = 0; i < 8; i++) v += p.w2[j * 8 + i] * h1[i];
    z2[j] = v;
    h2[j] = actFn(v, p.activation);
  }
  const logit = p.w3[0] * h2[0] + p.w3[1] * h2[1] + p.b3;
  const prob = sigmoid(logit);
  return { z1, h1, z2, h2, logit, prob };
}

function normalizeCoords2D(coords: [number, number][]): {
  norm: [number, number][];
  cx: number;
  cy: number;
  scale: number;
} {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of coords) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const cx = 0.5 * (minX + maxX);
  const cy = 0.5 * (minY + maxY);
  const span = Math.max(1e-5, maxX - minX, maxY - minY);
  const scale = 1.9 / span;
  return {
    norm: coords.map(([x, y]) => [(x - cx) * scale, (y - cy) * scale]),
    cx,
    cy,
    scale,
  };
}

function clipLine2D(a: number, b: number, c: number, bound = 1.25): [[number, number], [number, number]] | null {
  const hits: [number, number][] = [];
  if (Math.abs(b) > 1e-6) {
    for (const u of [-bound, bound]) {
      const v = -(a * u + c) / b;
      if (v >= -bound && v <= bound) hits.push([u, v]);
    }
  }
  if (Math.abs(a) > 1e-6) {
    for (const v of [-bound, bound]) {
      const u = -(b * v + c) / a;
      if (u > -bound && u < bound) hits.push([u, v]);
    }
  }
  return hits.length >= 2 ? [hits[0], hits[1]] : null;
}

export interface MlpPointXray {
  x: number;
  y: number;
  label: 0 | 1;
  z1: number[];
  h1: number[];
  z2: [number, number];
  h2: [number, number];
  w3: [number, number];
  b3: number;
  logit: number;
  prob: number;
}

export interface MlpGeometrySnapshot {
  accuracy: number;
  loss: number;
  points: LabeledPoint2D[];
  stages: [
    [number, number][], // 0: 输入 2D
    [number, number][], // 1: 第1层线性投影 z1 (SVD 2D)
    [number, number][], // 2: 第1层非线性 h1 (同 SVD 2D)
    [number, number][], // 3: 第2层线性降维 z2 (2D)
    [number, number][], // 4: 第2层非线性瓶颈 h2 (2D)
    [number, number][], // 5: 1D 判别投影 (x = logit)
  ];
  gridLines: [
    [number, number][][],
    [number, number][][],
    [number, number][][],
    [number, number][][],
    [number, number][][],
    [number, number][][],
  ];
  /** 输入空间里的 8 条学习到的基函数投影超平面 w_{1,i}^T x + b_{1,i} = 0 */
  layer1Lines: [[number, number], [number, number]][];
  /** 瓶颈层 stage4 归一化坐标系里的真实直线决策边界 w·p + b = 0 端点 */
  bottleLine: [[number, number], [number, number]] | null;
  /** 每个样本点的全链路数值解剖数据 */
  perPointXray: MlpPointXray[];
  /** 输入空间 [-1.25, 1.25]^2 上的 28×28 概率决策网格 */
  decisionGrid: { size: number; probs: Float32Array; bound: number };
}

/**
 * 真实训练 2 → 8 → 2 → 1 瓶颈网络并导出 4 阶段几何演化快照
 */
export function trainAndInspectMlp(
  dataset: DatasetName,
  activation: ActivationName,
  seed = 202617,
): MlpGeometrySnapshot {
  const pts = generate2DDataset(dataset, 36, 202617);
  const rng = makeRng(seed);
  const w1 = new Float64Array(16);
  const b1 = new Float64Array(8);
  const w2 = new Float64Array(16);
  const b2 = new Float64Array(2);
  const w3 = new Float64Array(2);
  let b3 = 0;

  for (let i = 0; i < 16; i++) w1[i] = gaussian(rng) * 1.15;
  for (let i = 0; i < 8; i++) b1[i] = activation === 'relu' ? 0.15 + (rng() - 0.5) * 0.35 : (rng() - 0.5) * 0.4;
  for (let i = 0; i < 16; i++) w2[i] = gaussian(rng) * 0.65;
  for (let i = 0; i < 2; i++) b2[i] = activation === 'relu' ? 0.2 + (rng() - 0.5) * 0.25 : 0;
  w3[0] = gaussian(rng) * 0.8;
  w3[1] = gaussian(rng) * 0.8;

  const params: MlpParams = { w1, b1, w2, b2, w3, b3, activation };

  // Adam 缓冲
  const flatLen = 16 + 8 + 16 + 2 + 2 + 1;
  const m = new Float64Array(flatLen);
  const v = new Float64Array(flatLen);
  const lr = activation === 'linear' ? 0.03 : 0.055;
  const epochs = activation === 'linear' ? 140 : 320;
  const beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
  const N = pts.length;

  for (let ep = 1; ep <= epochs; ep++) {
    const g = new Float64Array(flatLen);
    for (let s = 0; s < N; s++) {
      const pt = pts[s];
      const fw = forwardSingle(params, pt.x, pt.y);
      const dLogit = (fw.prob - pt.label) / N;

      // 输出层
      g[42] += dLogit * fw.h2[0];
      g[43] += dLogit * fw.h2[1];
      g[44] += dLogit;

      // 瓶颈层 2D
      const dZ2 = [0, 0];
      for (let j = 0; j < 2; j++) {
        dZ2[j] = dLogit * params.w3[j] * actDeriv(fw.z2[j], fw.h2[j], activation);
        g[40 + j] += dZ2[j];
        for (let i = 0; i < 8; i++) g[24 + j * 8 + i] += dZ2[j] * fw.h1[i];
      }

      // 隐层 8D
      for (let i = 0; i < 8; i++) {
        const dH1 = dZ2[0] * params.w2[i] + dZ2[1] * params.w2[8 + i];
        const dZ1 = dH1 * actDeriv(fw.z1[i], fw.h1[i], activation);
        g[16 + i] += dZ1;
        g[i * 2] += dZ1 * pt.x;
        g[i * 2 + 1] += dZ1 * pt.y;
      }
    }

    const b1c = 1 - Math.pow(beta1, ep);
    const b2c = 1 - Math.pow(beta2, ep);
    const step = (idx: number, val: number) => {
      const gi = g[idx] + 0.002 * val; // 轻微 L2 权重衰减防数值爆炸
      m[idx] = beta1 * m[idx] + (1 - beta1) * gi;
      v[idx] = beta2 * v[idx] + (1 - beta2) * gi * gi;
      return val - (lr * (m[idx] / b1c)) / (Math.sqrt(v[idx] / b2c) + eps);
    };
    for (let i = 0; i < 16; i++) params.w1[i] = step(i, params.w1[i]);
    for (let i = 0; i < 8; i++) params.b1[i] = step(16 + i, params.b1[i]);
    for (let i = 0; i < 16; i++) params.w2[i] = step(24 + i, params.w2[i]);
    for (let i = 0; i < 2; i++) params.b2[i] = step(40 + i, params.b2[i]);
    params.w3[0] = step(42, params.w3[0]);
    params.w3[1] = step(43, params.w3[1]);
    params.b3 = step(44, params.b3);
  }

  // 评估精度、损失与隐层 8D -> 2D 主轴（SVD）
  let correct = 0;
  let lossSum = 0;
  const z1Rows: number[][] = [];
  const h1Rows: number[][] = [];
  const rawZ2: [number, number][] = [];
  const rawH2: [number, number][] = [];
  const logits: number[] = [];
  const perPointXray: MlpPointXray[] = [];
  for (let i = 0; i < N; i++) {
    const fw = forwardSingle(params, pts[i].x, pts[i].y);
    if ((fw.prob >= 0.5 ? 1 : 0) === pts[i].label) correct++;
    lossSum += -(pts[i].label * Math.log(Math.max(1e-7, fw.prob)) + (1 - pts[i].label) * Math.log(Math.max(1e-7, 1 - fw.prob)));
    const z1Arr = Array.from(fw.z1);
    const h1Arr = Array.from(fw.h1);
    z1Rows.push(z1Arr);
    h1Rows.push(h1Arr);
    rawZ2.push([fw.z2[0], fw.z2[1]]);
    rawH2.push([fw.h2[0], fw.h2[1]]);
    logits.push(fw.logit);
    perPointXray.push({
      x: pts[i].x,
      y: pts[i].y,
      label: pts[i].label,
      z1: z1Arr,
      h1: h1Arr,
      z2: [fw.z2[0], fw.z2[1]],
      h2: [fw.h2[0], fw.h2[1]],
      w3: [params.w3[0], params.w3[1]],
      b3: params.b3,
      logit: fw.logit,
      prob: fw.prob,
    });
  }

  // 对 8D 隐层做去中心化 SVD 取出前 2 条正交主方向；z1 和 h1 共用该轴以便肉眼直看线性→非线性折叠！
  const meanH1 = new Float64Array(8);
  for (const row of h1Rows) for (let j = 0; j < 8; j++) meanH1[j] += row[j] / N;
  const centeredH1 = h1Rows.map((row) => row.map((v, j) => v - meanH1[j]));
  const svdH1 = svdReal(centeredH1);
  const pc1 = svdH1.V.map((r) => r[0]);
  const pc2 = svdH1.V.map((r) => r[1]);
  const proj8To2 = (h: Float64Array | readonly number[]): [number, number] => {
    let a = 0, b = 0;
    for (let j = 0; j < 8; j++) {
      const dj = h[j] - meanH1[j];
      a += dj * pc1[j];
      b += dj * pc2[j];
    }
    return [a, b];
  };

  // 构建 11×11 橡皮膜背景坐标网格
  const gN = 11;
  const bound = 1.25;
  const gridS0: [number, number][][] = [];
  const gridZ1Raw: [number, number][][] = [];
  const gridH1Raw: [number, number][][] = [];
  const gridZ2Raw: [number, number][][] = [];
  const gridH2Raw: [number, number][][] = [];
  const gridLogits: number[][] = [];
  const sampleGridPt = (gx: number, gy: number) => {
    const fw = forwardSingle(params, gx, gy);
    return {
      p0: [gx, gy] as [number, number],
      pz1: proj8To2(fw.z1),
      ph1: proj8To2(fw.h1),
      pz2: [fw.z2[0], fw.z2[1]] as [number, number],
      ph2: [fw.h2[0], fw.h2[1]] as [number, number],
      logit: fw.logit,
    };
  };
  for (let r = 0; r < gN; r++) {
    const y = -bound + (2 * bound * r) / (gN - 1);
    const l0: [number, number][] = [], lz1: [number, number][] = [], lh1: [number, number][] = [], lz2: [number, number][] = [], lh2: [number, number][] = [], lg: number[] = [];
    for (let c = 0; c < gN; c++) {
      const x = -bound + (2 * bound * c) / (gN - 1);
      const sp = sampleGridPt(x, y);
      l0.push(sp.p0); lz1.push(sp.pz1); lh1.push(sp.ph1); lz2.push(sp.pz2); lh2.push(sp.ph2); lg.push(sp.logit);
    }
    gridS0.push(l0); gridZ1Raw.push(lz1); gridH1Raw.push(lh1); gridZ2Raw.push(lz2); gridH2Raw.push(lh2); gridLogits.push(lg);
  }
  for (let c = 0; c < gN; c++) {
    const x = -bound + (2 * bound * c) / (gN - 1);
    const l0: [number, number][] = [], lz1: [number, number][] = [], lh1: [number, number][] = [], lz2: [number, number][] = [], lh2: [number, number][] = [], lg: number[] = [];
    for (let r = 0; r < gN; r++) {
      const y = -bound + (2 * bound * r) / (gN - 1);
      const sp = sampleGridPt(x, y);
      l0.push(sp.p0); lz1.push(sp.pz1); lh1.push(sp.ph1); lz2.push(sp.pz2); lh2.push(sp.ph2); lg.push(sp.logit);
    }
    gridS0.push(l0); gridZ1Raw.push(lz1); gridH1Raw.push(lh1); gridZ2Raw.push(lz2); gridH2Raw.push(lh2); gridLogits.push(lg);
  }

  // 归一化到一致视窗 [-0.95, 0.95]；z1/h1 共享尺度，z2/h2 共享尺度，防止切换非线性前后坐标跳飞
  const stage0Pts: [number, number][] = pts.map((p) => [p.x * 0.85, p.y * 0.85]);
  const gridS0Norm = gridS0.map((line) => line.map(([x, y]) => [x * 0.85, y * 0.85] as [number, number]));

  const ptsZ1Raw = z1Rows.map((row) => proj8To2(row));
  const ptsH1Raw = h1Rows.map((row) => proj8To2(row));
  const shared1 = normalizeCoords2D([...ptsZ1Raw, ...ptsH1Raw]);
  const normBy = (arr: [number, number][], s: typeof shared1): [number, number][] =>
    arr.map(([x, y]) => [(x - s.cx) * s.scale, (y - s.cy) * s.scale]);
  const gridZ1Norm = gridZ1Raw.map((line) => normBy(line, shared1));
  const gridH1Norm = gridH1Raw.map((line) => normBy(line, shared1));

  const shared2 = normalizeCoords2D([...rawZ2, ...rawH2]);
  const gridZ2Norm = gridZ2Raw.map((line) => normBy(line, shared2));
  const gridH2Norm = gridH2Raw.map((line) => normBy(line, shared2));

  // 输入空间里的 8 条学习投影线 w_{1,i}·x + b_{1,i} = 0
  const layer1Lines: [[number, number], [number, number]][] = [];
  for (let i = 0; i < 8; i++) {
    const seg = clipLine2D(params.w1[i * 2], params.w1[i * 2 + 1], params.b1[i], bound);
    if (seg) layer1Lines.push(seg);
  }

  // stage4 瓶颈直线边界 w3 · h2 + b3 = 0 映射到归一化坐标系
  const maxLogit = Math.max(1.5, ...logits.map(Math.abs));
  const bottleLine = clipLine2D(
    params.w3[0] / shared2.scale,
    params.w3[1] / shared2.scale,
    params.w3[0] * shared2.cx + params.w3[1] * shared2.cy + params.b3,
    1.25,
  );

  // stage5 一维判别空间：x = 归一化 logit，y = 温和分布避免叠成一条线
  const stage5Pts: [number, number][] = logits.map((lg, i) => [
    Math.max(-1.05, Math.min(1.05, lg / maxLogit)),
    ((i % 12) / 11 - 0.5) * 1.15,
  ]);
  const gridS5Norm = gridLogits.map((row, ri) =>
    row.map((lg) => [Math.max(-1.05, Math.min(1.05, lg / maxLogit)), ((ri % gN) / (gN - 1) - 0.5) * 0.9] as [number, number]),
  );

  // 输入空间 28×28 决策概率网格
  const dSize = 28;
  const probs = new Float32Array(dSize * dSize);
  for (let r = 0; r < dSize; r++) {
    const gy = bound - (2 * bound * (r + 0.5)) / dSize;
    for (let c = 0; c < dSize; c++) {
      const gx = -bound + (2 * bound * (c + 0.5)) / dSize;
      probs[r * dSize + c] = forwardSingle(params, gx, gy).prob;
    }
  }

  return {
    accuracy: correct / N,
    loss: lossSum / N,
    points: pts,
    stages: [stage0Pts, normBy(ptsZ1Raw, shared1), normBy(ptsH1Raw, shared1), normBy(rawZ2, shared2), normBy(rawH2, shared2), stage5Pts],
    gridLines: [gridS0Norm, gridZ1Norm, gridH1Norm, gridZ2Norm, gridH2Norm, gridS5Norm],
    layer1Lines,
    bottleLine,
    perPointXray,
    decisionGrid: { size: dSize, probs, bound },
  };
}

/** 2. CNN 空间层次降维与平移等变/不变透视镜 */
export const CNN_KERNELS: { name: string; mat: number[][] }[] = [
  { name: '水平边缘', mat: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]] },
  { name: '垂直边缘', mat: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]] },
  { name: '斜向纹理', mat: [[2, 1, 0], [1, 0, -1], [0, -1, -2]] },
  { name: '中心对比', mat: [[0, -1, 0], [-1, 4, -1], [0, -1, 0]] },
];

export interface CnnMicroscope {
  probeX: number;
  probeY: number;
  patch3x3: number[][];
  kernel3x3: number[][];
  products3x3: number[][];
  rawDot: number;
  reluOut: number;
  pool2x2: number[][];
  poolMax: number;
}

export function runCnnPipeline64(
  scene: SceneName,
  kernelIdx: number,
  reluOn: boolean,
  shiftX: number,
  probeX = 24,
  probeY = 28,
) {
  const size = 64;
  const orig = generateSceneImage(size, size, scene);
  const shiftedInput = createRgbImage(size, size);
  const lum = new Float32Array(size * size);
  const sh = ((Math.round(shiftX) % size) + size) % size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx = (x - sh + size) % size;
      const si = (y * size + sx) * 3;
      const di = (y * size + x) * 3;
      const r = orig.data[si], g = orig.data[si + 1], b = orig.data[si + 2];
      shiftedInput.data[di] = r;
      shiftedInput.data[di + 1] = g;
      shiftedInput.data[di + 2] = b;
      lum[y * size + x] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }

  const evalKernel = (ki: number) => {
    const K = CNN_KERNELS[ki].mat;
    const raw = new Float32Array(size * size);
    let active = 0;
    for (let y = 0; y < size; y++) {
      const ym = (y - 1 + size) % size, yp = (y + 1) % size;
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size, xp = (x + 1) % size;
        const rows = [ym, y, yp], cols = [xm, x, xp];
        let s = 0;
        for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) {
          s += K[dr][dc] * lum[rows[dr] * size + cols[dc]];
        }
        const v = reluOn ? Math.max(0, s) : s;
        raw[y * size + x] = v;
        if (s > 0) active++;
      }
    }
    // 两级 2×2 MaxPool: 64→32→16
    const p32 = new Float32Array(32 * 32);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      p32[y * 32 + x] = Math.max(
        raw[y * 2 * size + x * 2],
        raw[y * 2 * size + x * 2 + 1],
        raw[(y * 2 + 1) * size + x * 2],
        raw[(y * 2 + 1) * size + x * 2 + 1],
      );
    }
    const p16 = new Float32Array(16 * 16);
    let gap = 0;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const mv = Math.max(
        p32[y * 2 * 32 + x * 2],
        p32[y * 2 * 32 + x * 2 + 1],
        p32[(y * 2 + 1) * 32 + x * 2],
        p32[(y * 2 + 1) * 32 + x * 2 + 1],
      );
      p16[y * 16 + x] = mv;
      gap += mv;
    }
    return { raw, p16, gap: gap / 256, activeRatioPct: (active / (size * size)) * 100 };
  };

  const all = CNN_KERNELS.map((_, ki) => evalKernel(ki));
  const picked = all[kernelIdx] ?? all[0];

  const convMap = createRgbImage(size, size);
  for (let p = 0; p < size * size; p++) {
    const v = picked.raw[p];
    if (reluOn) {
      const e = clamp01(v * 0.9);
      convMap.data[p * 3] = e * 0.2 + (e > 0.45 ? (e - 0.45) * 1.4 : 0);
      convMap.data[p * 3 + 1] = e * 0.95;
      convMap.data[p * 3 + 2] = e * 0.85;
    } else {
      const e = clamp01(Math.abs(v) * 0.9);
      convMap.data[p * 3] = v < 0 ? e : 0.08;
      convMap.data[p * 3 + 1] = 0.1 + 0.35 * e;
      convMap.data[p * 3 + 2] = v >= 0 ? e : 0.12;
    }
  }

  const pool16Map = createRgbImage(16, 16);
  for (let p = 0; p < 256; p++) {
    const e = clamp01(picked.p16[p] * 0.72);
    pool16Map.data[p * 3] = e * 0.18 + (e > 0.5 ? (e - 0.5) * 1.5 : 0);
    pool16Map.data[p * 3 + 1] = e * 0.92;
    pool16Map.data[p * 3 + 2] = e;
  }

  // 单像素 3×3 卷积核 + ReLU + 2×2 MaxPool 显微逐格算术解剖
  const px = Math.max(1, Math.min(size - 2, Math.round(probeX)));
  const py = Math.max(1, Math.min(size - 2, Math.round(probeY)));
  const Kcur = (CNN_KERNELS[kernelIdx] ?? CNN_KERNELS[0]).mat;
  const patch3x3: number[][] = [];
  const products3x3: number[][] = [];
  let rawDot = 0;
  for (let dr = -1; dr <= 1; dr++) {
    const rowP: number[] = [];
    const rowM: number[] = [];
    for (let dc = -1; dc <= 1; dc++) {
      const lv = lum[(py + dr) * size + (px + dc)];
      const pr = lv * Kcur[dr + 1][dc + 1];
      rowP.push(lv);
      rowM.push(pr);
      rawDot += pr;
    }
    patch3x3.push(rowP);
    products3x3.push(rowM);
  }
  const reluOut = reluOn ? Math.max(0, rawDot) : rawDot;
  const bx = Math.floor(px / 2) * 2;
  const by = Math.floor(py / 2) * 2;
  const pool2x2 = [
    [picked.raw[by * size + bx], picked.raw[by * size + bx + 1]],
    [picked.raw[(by + 1) * size + bx], picked.raw[(by + 1) * size + bx + 1]],
  ];
  const poolMax = Math.max(pool2x2[0][0], pool2x2[0][1], pool2x2[1][0], pool2x2[1][1]);
  const microscope: CnnMicroscope = {
    probeX: px,
    probeY: py,
    patch3x3,
    kernel3x3: Kcur,
    products3x3,
    rawDot,
    reluOut,
    pool2x2,
    poolMax,
  };

  return {
    shiftedInput,
    convMap,
    pool16Map,
    semanticVec4: all.map((a) => a.gap),
    activeRatioPct: picked.activeRatioPct,
    microscope,
  };
}

/** 3. GNN 图拉普拉斯谱分解与低通聚类/过平滑引擎 */
export interface GnnState {
  nodes: { id: number; label: 0 | 1; layoutX: number; layoutY: number }[];
  edges: [number, number][];
  features: [number, number][];
  spectrumEnergy: number[];
  highFreqRatio: number;
  accuracy: number;
  clusterVariance: number;
}

const GNN_NODES = [
  { id: 0, label: 0 as const, layoutX: 0.18, layoutY: 0.25 },
  { id: 1, label: 0 as const, layoutX: 0.34, layoutY: 0.17 },
  { id: 2, label: 0 as const, layoutX: 0.43, layoutY: 0.38 },
  { id: 3, label: 0 as const, layoutX: 0.14, layoutY: 0.56 },
  { id: 4, label: 0 as const, layoutX: 0.28, layoutY: 0.76 },
  { id: 5, label: 0 as const, layoutX: 0.42, layoutY: 0.68 },
  { id: 6, label: 1 as const, layoutX: 0.58, layoutY: 0.34 },
  { id: 7, label: 1 as const, layoutX: 0.72, layoutY: 0.18 },
  { id: 8, label: 1 as const, layoutX: 0.85, layoutY: 0.3 },
  { id: 9, label: 1 as const, layoutX: 0.58, layoutY: 0.64 },
  { id: 10, label: 1 as const, layoutX: 0.74, layoutY: 0.82 },
  { id: 11, label: 1 as const, layoutX: 0.87, layoutY: 0.62 },
];

const GNN_EDGES: [number, number][] = [
  // 社区 A（蓝）
  [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [2, 5], [3, 4], [4, 5], [0, 4],
  // 社区 B（红）
  [6, 7], [6, 8], [6, 9], [7, 8], [7, 11], [8, 11], [9, 10], [9, 11], [10, 11], [6, 10],
  // 跨社区弱桥边（导致深层过平滑！）
  [2, 6], [5, 9],
];

const GNN_MATS = (() => {
  const N = 12;
  const A = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const Ahat = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i === j ? 1 : 0)));
  for (const [u, v] of GNN_EDGES) {
    A[u][v] = 1; A[v][u] = 1;
    Ahat[u][v] = 1; Ahat[v][u] = 1;
  }
  const d = A.map((row) => row.reduce<number>((s, v) => s + v, 0));
  const dHat = Ahat.map((row) => row.reduce<number>((s, v) => s + v, 0));

  const Anorm = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => Ahat[i][j] / Math.sqrt(dHat[i] * dHat[j])),
  );
  const Lnorm = Array.from({ length: N }, (_, i) =>
    Array.from({ length: N }, (_, j) => (i === j ? 1 : 0) - A[i][j] / Math.sqrt(d[i] * d[j])),
  );
  const eig = jacobiEigenSymmetric(Lnorm);

  // 初始带噪混乱节点特征（红蓝点交织在一起！）
  const rng = makeRng(202618);
  const X0: [number, number][] = GNN_NODES.map((nd) => {
    const sign = nd.label === 0 ? -1 : 1;
    return [sign * 0.28 + gaussian(rng) * 0.58, sign * 0.16 + gaussian(rng) * 0.52];
  });
  return { N, Anorm, eig, X0 };
})();

export function runGnnLayers(numLayers: number): GnnState {
  const { N, Anorm, eig, X0 } = GNN_MATS;
  let H: [number, number][] = X0.map(([x, y]) => [x, y]);
  const L = Math.max(0, Math.min(12, Math.round(numLayers)));

  for (let l = 0; l < L; l++) {
    const next: [number, number][] = Array.from({ length: N }, () => [0, 0]);
    for (let i = 0; i < N; i++) {
      let sx = 0, sy = 0;
      for (let j = 0; j < N; j++) {
        const w = Anorm[i][j];
        if (w === 0) continue;
        sx += w * H[j][0];
        sy += w * H[j][1];
      }
      // 轻度阻尼确保 L=2~3 聚类清晰、L=10 真实呈现过平滑塌缩
      next[i] = [sx, sy];
    }
    H = next;
  }

  // 计算图傅里叶谱能量 E_k = |u_k^T x|^2 + |u_k^T y|^2
  const spectrumEnergy: number[] = [];
  let totalE = 1e-9;
  let highE = 0;
  for (let k = 0; k < N; k++) {
    let cx = 0, cy = 0;
    for (let i = 0; i < N; i++) {
      const ui = eig.vectors[i][k];
      cx += ui * H[i][0];
      cy += ui * H[i][1];
    }
    const ek = cx * cx + cy * cy;
    spectrumEnergy.push(ek);
    totalE += ek;
    if (k >= 2) highE += ek;
  }

  // 质心线性分类准确率与类间方差
  let m0x = 0, m0y = 0, m1x = 0, m1y = 0;
  for (let i = 0; i < 6; i++) { m0x += H[i][0] / 6; m0y += H[i][1] / 6; }
  for (let i = 6; i < 12; i++) { m1x += H[i][0] / 6; m1y += H[i][1] / 6; }
  let ok = 0;
  let varSum = 0;
  const gx = 0.5 * (m0x + m1x), gy = 0.5 * (m0y + m1y);
  for (let i = 0; i < N; i++) {
    const d0 = Math.hypot(H[i][0] - m0x, H[i][1] - m0y);
    const d1 = Math.hypot(H[i][0] - m1x, H[i][1] - m1y);
    const pred = d0 <= d1 ? 0 : 1;
    if (pred === GNN_NODES[i].label) ok++;
    varSum += (H[i][0] - gx) ** 2 + (H[i][1] - gy) ** 2;
  }

  return {
    nodes: GNN_NODES,
    edges: GNN_EDGES,
    features: H,
    spectrumEnergy,
    highFreqRatio: highE / totalE,
    accuracy: ok / N,
    clusterVariance: varSum / N,
  };
}

export interface GnnNodeXray {
  nodeId: number;
  label: 0 | 1;
  currentFeat: [number, number];
  nextFeat: [number, number];
  neighbors: { id: number; label: 0 | 1; weight: number; feat: [number, number]; isSelf: boolean }[];
}

export function inspectGnnNodeStep(numLayers: number, nodeId: number): GnnNodeXray {
  const safeId = Math.max(0, Math.min(GNN_MATS.N - 1, Math.round(nodeId)));
  const curState = runGnnLayers(numLayers);
  const neighbors: GnnNodeXray['neighbors'] = [];
  let nx = 0, ny = 0;
  for (let j = 0; j < GNN_MATS.N; j++) {
    const w = GNN_MATS.Anorm[safeId][j];
    if (w === 0) continue;
    const f = curState.features[j];
    nx += w * f[0];
    ny += w * f[1];
    neighbors.push({ id: j, label: GNN_NODES[j].label, weight: w, feat: f, isSelf: j === safeId });
  }
  return {
    nodeId: safeId,
    label: GNN_NODES[safeId].label,
    currentFeat: curState.features[safeId],
    nextFeat: [nx, ny],
    neighbors,
  };
}

/** 4. Transformer 动态内积核注意力 + RoPE 位置旋转基 */
export type SentenceContext = 'tech' | 'fruit';

export interface TransformerStepRow {
  token: string;
  keyVec: [number, number];
  keyRot: [number, number];
  rawDot: number;
  scaledDot: number;
  weight: number;
  contribVec: [number, number];
}

export interface TransformerStepBreakdown {
  queryToken: string;
  queryIdx: number;
  queryVec: [number, number];
  queryRot: [number, number];
  rows: TransformerStepRow[];
  aggregatedVec: [number, number];
  residualStart: [number, number];
  nextVec: [number, number];
}

export interface TransformerState {
  tokens: string[];
  attn: number[][];
  queryWeights: number[];
  positions0: [number, number][];
  positionsCur: [number, number][];
  appleIdx: number;
  stepBreakdown: TransformerStepBreakdown;
}

const CONTEXT_DATA: Record<SentenceContext, { tokens: string[]; appleIdx: number; pos0: [number, number][] }> = {
  tech: {
    tokens: ['新款', '苹果', '手机', '系统', '非常', '流畅'],
    appleIdx: 1,
    pos0: [[0.55, 0.35], [0, 0], [0.85, 0.72], [0.72, 0.85], [0.22, 0.14], [0.64, 0.58]],
  },
  fruit: {
    tokens: ['我', '咬了', '一口', '红甜', '苹果', '真脆'],
    appleIdx: 4,
    pos0: [[-0.08, 0.08], [-0.52, -0.45], [-0.36, -0.32], [-0.82, -0.68], [0, 0], [-0.72, -0.82]],
  },
};

function rope2d(v: [number, number], pos: number, omega = 0.32): [number, number] {
  const th = pos * omega;
  const c = Math.cos(th), s = Math.sin(th);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1]];
}

export function runTransformerDemo(opts: {
  context: SentenceContext;
  queryIdx: number;
  temp: number;
  useRope: boolean;
  layerStep: 0 | 1 | 2;
}): TransformerState {
  const data = CONTEXT_DATA[opts.context];
  const N = data.tokens.length;
  const pos0 = data.pos0;
  let posCur: [number, number][] = pos0.map(([x, y]) => [x, y]);
  const tau = Math.max(0.15, opts.temp);

  let lastAttn: number[][] = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i === j ? 1 : 0)));

  const computeAttn = (vecs: [number, number][]) => {
    const mat: number[][] = [];
    for (let i = 0; i < N; i++) {
      // 给 "苹果"（歧义词）赋予强上下文检索 query，其他词也有合理注意力权重
      const qi: [number, number] =
        i === data.appleIdx
          ? opts.context === 'tech'
            ? [0.9, 0.85]
            : [-0.9, -0.85]
          : vecs[i];
      const qRot = opts.useRope ? rope2d(qi, i) : qi;
      const scores: number[] = [];
      let maxS = -Infinity;
      for (let j = 0; j < N; j++) {
        const kj = opts.useRope ? rope2d(vecs[j], j) : vecs[j];
        let dot = (qRot[0] * kj[0] + qRot[1] * kj[1]) / tau;
        if (i === data.appleIdx && j === data.appleIdx) dot -= 0.4; // 鼓励向邻词借语义
        scores.push(dot);
        if (dot > maxS) maxS = dot;
      }
      const exps = scores.map((s) => Math.exp(s - maxS));
      const sum = exps.reduce((a, b) => a + b, 0);
      mat.push(exps.map((e) => e / sum));
    }
    return mat;
  };

  let posAtAttn: [number, number][] = posCur.map(([x, y]) => [x, y]);
  lastAttn = computeAttn(posCur);
  for (let step = 0; step < opts.layerStep; step++) {
    posAtAttn = posCur.map(([x, y]) => [x, y]);
    const attn = computeAttn(posCur);
    lastAttn = attn;
    const next: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      let vx = 0, vy = 0;
      for (let j = 0; j < N; j++) {
        vx += attn[i][j] * posCur[j][0];
        vy += attn[i][j] * posCur[j][1];
      }
      // 残差连接 + 轻度 FFN 非线性拉开语义簇
      const rx = 0.28 * posCur[i][0] + 0.72 * vx;
      const ry = 0.28 * posCur[i][1] + 0.72 * vy;
      next.push([Math.tanh(rx * 1.15), Math.tanh(ry * 1.15)]);
    }
    posCur = next;
  }

  const safeQ = Math.max(0, Math.min(N - 1, opts.queryIdx));
  const qRaw: [number, number] =
    safeQ === data.appleIdx
      ? opts.context === 'tech'
        ? [0.9, 0.85]
        : [-0.9, -0.85]
      : posAtAttn[safeQ];
  const qRot = opts.useRope ? rope2d(qRaw, safeQ) : qRaw;
  let aggX = 0, aggY = 0;
  const rows: TransformerStepRow[] = data.tokens.map((tok, j) => {
    const kRaw = posAtAttn[j];
    const kRot = opts.useRope ? rope2d(kRaw, j) : kRaw;
    const rawDot = qRot[0] * kRot[0] + qRot[1] * kRot[1];
    let scaledDot = rawDot / tau;
    if (safeQ === data.appleIdx && j === data.appleIdx) scaledDot -= 0.4;
    const w = lastAttn[safeQ][j];
    const cx = w * kRaw[0];
    const cy = w * kRaw[1];
    aggX += cx;
    aggY += cy;
    return { token: tok, keyVec: kRaw, keyRot: kRot, rawDot, scaledDot, weight: w, contribVec: [cx, cy] };
  });
  const resStart = posAtAttn[safeQ];
  const nextVec: [number, number] = [
    Math.tanh((0.28 * resStart[0] + 0.72 * aggX) * 1.15),
    Math.tanh((0.28 * resStart[1] + 0.72 * aggY) * 1.15),
  ];

  return {
    tokens: data.tokens,
    attn: lastAttn,
    queryWeights: lastAttn[safeQ],
    positions0: pos0,
    positionsCur: posCur,
    appleIdx: data.appleIdx,
    stepBreakdown: {
      queryToken: data.tokens[safeQ],
      queryIdx: safeQ,
      queryVec: qRaw,
      queryRot: qRot,
      rows,
      aggregatedVec: [aggX, aggY],
      residualStart: resStart,
      nextVec,
    },
  };
}
