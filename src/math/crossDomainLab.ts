/**
 * 原子外层电子轨道（零辐射定态 vs 叠加态偶极跃迁）与「跨学科共基震撼馆」纯 TypeScript 数值引擎
 * 零 DOM 依赖，严格遵循氢原子精确径向波函数与 GB/T 3102.11 物理符号约定。
 */
import { dft, idft, makeRng, realSphericalHarmonic, svdReal, svdReconstruct } from './common';
import { createRgbImage, fftRadix2, synthesizeMusicalAudio } from './mediaLab';
import { dct1D, idct1D } from './u06';
import { haarDwt1D, haarIdwt1D } from './u15';

export type OrbitalPresetId = '1s' | '2p' | '3d' | '4f' | 'superpose' | 'classical';
export type QuantumOrbitalId = '1s' | '2p' | '3d' | '4f';

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export interface OrbitalMeta {
  id: OrbitalPresetId;
  label: string;
  atomExample: string;
  n: number;
  l: number;
  m: number;
  rMax: number;
  tex: string;
  radiates: boolean;
}

export const ORBITAL_METAS: Record<OrbitalPresetId, OrbitalMeta> = {
  '1s': { id: '1s', label: '1s（球对称）', atomExample: '氢 H 最外层', n: 1, l: 0, m: 0, rMax: 4.5, tex: '1\\mathrm{s}\\,(n=1,l=0,m=0)', radiates: false },
  '2p': { id: '2p', label: '2p_z（哑铃）', atomExample: '碳 C / 氧 O 最外层', n: 2, l: 1, m: 0, rMax: 8.8, tex: '2\\mathrm{p}_z\\,(n=2,l=1,m=0)', radiates: false },
  '3d': { id: '3d', label: '3d_z²（环+双瓣）', atomExample: '铁 Fe / 铜 Cu 最外层', n: 3, l: 2, m: 0, rMax: 15.5, tex: '3\\mathrm{d}_{z^2}\\,(n=3,l=2,m=0)', radiates: false },
  '4f': { id: '4f', label: '4f_z³（七瓣家族）', atomExample: '稀土 Nd 最外层', n: 4, l: 3, m: 0, rMax: 24.5, tex: '4\\mathrm{f}_{z^3}\\,(n=4,l=3,m=0)', radiates: false },
  superpose: { id: 'superpose', label: '⚡ 叠加态 1s+2p_z', atomExample: '量子跃迁发光', n: 0, l: 1, m: 0, rMax: 7.4, tex: '\\tfrac{1}{\\sqrt{2}}(\\psi_{1\\mathrm{s}}\\mathrm{e}^{-\\mathrm{j}E_1 t/\\hbar}+\\psi_{2\\mathrm{p}_z}\\mathrm{e}^{-\\mathrm{j}E_2 t/\\hbar})', radiates: true },
  classical: { id: 'classical', label: '💥 经典粒子', atomExample: '卢瑟福模型（崩塌）', n: 0, l: 0, m: 0, rMax: 1.0, tex: '\\boldsymbol{a}\\neq\\boldsymbol{0}\\Rightarrow P\\propto|\\boldsymbol{a}|^2>0', radiates: true },
};

/** 归一化氢原子径向波函数 R_{n,l}(r)（单位：玻尔半径 a_0） */
function radialWave(preset: QuantumOrbitalId, r: number): number {
  if (preset === '1s') return 2.0 * Math.exp(-r);
  if (preset === '2p') return (1 / (2 * Math.sqrt(6))) * r * Math.exp(-r / 2);
  if (preset === '3d') return (4 / (81 * Math.sqrt(30))) * r * r * Math.exp(-r / 3);
  // 4f (n=4, l=3)
  return (1 / (768 * Math.sqrt(35))) * r * r * r * Math.exp(-r / 4);
}

/** 计算氢原子轨道在 x-z 剖面（φ=0/π）处的精确波函数值 */
export function evalOrbitalPoint(preset: QuantumOrbitalId, x: number, z: number): number {
  const r = Math.hypot(x, z);
  const theta = r < 1e-10 ? 0 : Math.acos(Math.max(-1, Math.min(1, z / r)));
  const phi = x >= 0 ? 0 : Math.PI;
  const meta = ORBITAL_METAS[preset];
  return radialWave(preset, r) * realSphericalHarmonic(meta.l, meta.m, theta, phi);
}

function colorQuantumDensity(normVal: number): [number, number, number] {
  // 深空黑蓝 → 青蓝 → 亮金白，清晰呈现电子云分布
  const e = clamp01(Math.pow(normVal, 0.45));
  const r = clamp01(e < 0.55 ? 0.03 + e * 0.25 : 0.17 + ((e - 0.55) / 0.45) * 0.83);
  const g = clamp01(e < 0.45 ? 0.06 + (e / 0.45) * 0.52 : 0.58 + ((e - 0.45) / 0.55) * 0.4);
  const b = clamp01(e < 0.65 ? 0.14 + (e / 0.65) * 0.82 : 0.96 - ((e - 0.65) / 0.35) * 0.22);
  return [r, g, b];
}

function colorWavePhase(signedNorm: number): [number, number, number] {
  // 蓝(+) / 深底(0) / 珊瑚红(-)
  const a = clamp01(Math.pow(Math.abs(signedNorm), 0.55));
  if (signedNorm >= 0) {
    return [0.05 + 0.18 * a, 0.09 + 0.56 * a, 0.16 + 0.82 * a];
  }
  return [0.08 + 0.9 * a, 0.08 + 0.24 * a, 0.14 + 0.18 * a];
}

/** 渲染单帧轨道剖面 + 计算瞬时电偶极矩 d_z(t) 与电磁辐射功率 P(t) */
export function computeOrbitalFrame(
  preset: OrbitalPresetId,
  phaseRad: number,
  viewMode: 'density' | 'wave',
  size = 64,
) {
  const img = createRgbImage(size, size);
  const traceLen = 120;

  if (preset === 'classical') {
    const cycle = ((phaseRad / (2 * Math.PI)) % 1 + 1) % 1;
    const rad = Math.max(0.08, 0.86 * Math.pow(1 - cycle, 0.72));
    const ang = cycle * Math.PI * 10;
    const ex = rad * Math.cos(ang);
    const ez = rad * Math.sin(ang);
    const dipoleTrace = Array.from({ length: traceLen }, (_, i) => {
      const u = i / (traceLen - 1);
      const ru = Math.max(0.08, 0.86 * Math.pow(1 - u, 0.72));
      return ru * Math.sin(u * Math.PI * 10);
    });
    const powerTrace = Array.from({ length: traceLen }, (_, i) => {
      const u = i / (traceLen - 1);
      const ru = Math.max(0.14, 0.86 * Math.pow(1 - u, 0.72));
      return Math.min(2.0, 0.12 / (ru * ru));
    });
    const currentPower = Math.min(2.0, 0.12 / (rad * rad));
    return {
      img,
      currentDipole: ez,
      currentPower,
      dipoleTrace,
      powerTrace,
      electronPos: { x: ex, z: ez, r: rad },
    };
  }

  const rMax = ORBITAL_METAS[preset].rMax;
  const rawVals = new Float64Array(size * size);
  const zCoords = new Float64Array(size * size);
  let maxAbs = 1e-12;
  let sumProb = 0;
  let sumZProb = 0;

  if (preset === 'superpose') {
    // 归一化系数让 1s 与 2p_z 在同一 x-z 视场里形成清晰上下晃动的电子偶极云
    const c1s = new Float64Array(size * size);
    const c2p = new Float64Array(size * size);
    let max1 = 1e-12, max2 = 1e-12;
    for (let py = 0; py < size; py++) {
      const z = rMax * (1 - (2 * (py + 0.5)) / size);
      for (let px = 0; px < size; px++) {
        const x = rMax * ((2 * (px + 0.5)) / size - 1);
        const idx = py * size + px;
        const v1 = evalOrbitalPoint('1s', x, z);
        const v2 = evalOrbitalPoint('2p', x, z);
        c1s[idx] = v1;
        c2p[idx] = v2;
        zCoords[idx] = z;
        max1 = Math.max(max1, Math.abs(v1));
        max2 = Math.max(max2, Math.abs(v2));
      }
    }
    const cosBeat = Math.cos(phaseRad);
    for (let idx = 0; idx < size * size; idx++) {
      const a = c1s[idx];
      const b = c2p[idx];
      if (viewMode === 'density') {
        const prob = 0.5 * (a * a + b * b + 2 * a * b * cosBeat);
        rawVals[idx] = prob;
        maxAbs = Math.max(maxAbs, prob);
        sumProb += prob;
        sumZProb += zCoords[idx] * prob;
      } else {
        // 实部展示：ψ_1s * cos(0.35*phase) + ψ_2p * cos(1.35*phase)（以可视化高能态转得更快）
        const wave = 0.707 * ((a / max1) * Math.cos(phaseRad * 0.4) + (b / max2) * Math.cos(phaseRad * 1.4));
        const prob = 0.5 * (a * a + b * b + 2 * a * b * cosBeat);
        rawVals[idx] = wave;
        maxAbs = Math.max(maxAbs, Math.abs(wave));
        sumProb += prob;
        sumZProb += zCoords[idx] * prob;
      }
    }
    // 统一色标避免拍频闪屏
    const dispScale = viewMode === 'density' ? Math.max(maxAbs, 0.08 * max1 * max1) : 1.1;
    for (let p = 0; p < size * size; p++) {
      const [r, g, b] = viewMode === 'density' ? colorQuantumDensity(rawVals[p] / dispScale) : colorWavePhase(rawVals[p] / dispScale);
      img.data[p * 3] = r;
      img.data[p * 3 + 1] = g;
      img.data[p * 3 + 2] = b;
    }
    // 氢原子精确理论偶极矩振荡振幅 ≈ 0.745 a_0
    const amp = 0.745;
    const currentDipole = sumZProb / Math.max(1e-15, sumProb);
    const currentPower = 0.65 * (cosBeat * cosBeat) + 0.12; // 始终 > 0，随加速度峰值脉动发光
    const dipoleTrace = Array.from({ length: traceLen }, (_, i) => {
      const th = (i / (traceLen - 1)) * Math.PI * 4;
      return amp * Math.cos(th);
    });
    const powerTrace = Array.from({ length: traceLen }, (_, i) => {
      const th = (i / (traceLen - 1)) * Math.PI * 4;
      return 0.65 * Math.cos(th) * Math.cos(th) + 0.12;
    });
    return { img, currentDipole, currentPower, dipoleTrace, powerTrace, electronPos: null };
  }

  // 单一定态本征轨道（1s / 2p / 3d / 4f）：电荷云 |Ψ|² 与时间彻底无关，P ≡ 0！
  const cosP = Math.cos(phaseRad);
  for (let py = 0; py < size; py++) {
    const z = rMax * (1 - (2 * (py + 0.5)) / size);
    for (let px = 0; px < size; px++) {
      const x = rMax * ((2 * (px + 0.5)) / size - 1);
      const idx = py * size + px;
      const psi = evalOrbitalPoint(preset, x, z);
      rawVals[idx] = psi;
      zCoords[idx] = z;
      maxAbs = Math.max(maxAbs, Math.abs(psi));
      const p2 = psi * psi;
      sumProb += p2;
      sumZProb += z * p2;
    }
  }
  for (let p = 0; p < size * size; p++) {
    const [r, g, b] =
      viewMode === 'density'
        ? colorQuantumDensity((rawVals[p] * rawVals[p]) / (maxAbs * maxAbs))
        : colorWavePhase((rawVals[p] * cosP) / maxAbs);
    img.data[p * 3] = r;
    img.data[p * 3 + 1] = g;
    img.data[p * 3 + 2] = b;
  }

  const currentDipole = sumZProb / Math.max(1e-18, sumProb);
  return {
    img,
    currentDipole: Math.abs(currentDipole) < 1e-9 ? 0 : currentDipole,
    currentPower: 0,
    dipoleTrace: new Array<number>(traceLen).fill(0),
    powerTrace: new Array<number>(traceLen).fill(0),
    electronPos: null,
  };
}

/** 展品 1：同一组球谐基 Y_l^m 同时生成「原子电子云」与「5G 天线远场方向图」 */
export function computeShTwinWorld(l: number, m: number, size = 64) {
  const safeM = Math.max(-l, Math.min(l, m));
  const orbital = createRgbImage(size, size);
  let maxAbs = 1e-9;
  const vals = new Float64Array(size * size);
  for (let py = 0; py < size; py++) {
    const z = 1 - (2 * (py + 0.5)) / size;
    for (let px = 0; px < size; px++) {
      const x = (2 * (px + 0.5)) / size - 1;
      const r = Math.hypot(x, z);
      if (r < 0.02 || r > 0.96) continue;
      const theta = Math.acos(Math.max(-1, Math.min(1, z / r)));
      const phi = x >= 0 ? 0 : Math.PI;
      const ylm = realSphericalHarmonic(l, safeM, theta, phi);
      const radialEnv = Math.exp(-(((r - 0.56) / 0.24) ** 2)) * Math.pow(r, 0.35);
      const v = ylm * radialEnv;
      vals[py * size + px] = v;
      maxAbs = Math.max(maxAbs, Math.abs(v));
    }
  }
  for (let p = 0; p < size * size; p++) {
    const [r, g, b] = colorWavePhase(vals[p] / maxAbs);
    orbital.data[p * 3] = r;
    orbital.data[p * 3 + 1] = g;
    orbital.data[p * 3 + 2] = b;
  }

  // 2D 极坐标天线方向图：严格使用同一个 Y_l^m(θ, 0)！
  const nPts = 180;
  const thetaAngles = Array.from({ length: nPts }, (_, i) => (i / (nPts - 1)) * Math.PI * 2);
  let pMax = 1e-9;
  const rawPat = thetaAngles.map((ang) => {
    const th = ang <= Math.PI ? ang : 2 * Math.PI - ang;
    const phi = ang <= Math.PI ? 0 : Math.PI;
    const v = Math.abs(realSphericalHarmonic(l, safeM, th, phi));
    if (v > pMax) pMax = v;
    return v;
  });
  const patternMag = rawPat.map((v) => v / pMax);
  return { orbital, thetaAngles, patternMag };
}

/** 展品 2：同一条傅里叶对偶关系同时控制「激光单缝衍射」与「音乐低通滤波」 */
export function computeFourierOpticsAudio(slitWidthNorm: number) {
  const w = Math.max(0.15, Math.min(1.0, slitWidthNorm));
  // 光学：缝越窄，角谱 sinc² 越宽！
  const nPts = 161;
  const angles = Array.from({ length: nPts }, (_, i) => -1 + (2 * i) / (nPts - 1));
  const intensity = angles.map((a) => {
    const u = w * 6.5 * a;
    if (Math.abs(u) < 1e-6) return 1;
    const s = Math.sin(Math.PI * u) / (Math.PI * u);
    return s * s;
  });
  // 半高宽近似指标
  const fwhm = angles.filter((_, i) => intensity[i] >= 0.5).length / nPts;

  // 音频：同一个「时域窗宽 ↔ 频域带宽」——把时间窗口收窄对应高频被截断的闷声效果！
  const gainsDb = [
    Math.round(4 * (1 - w)),
    Math.round(2 * (1 - w)),
    Math.round(-12 + 16 * w),
    Math.round(-16 + 22 * w),
    Math.round(-18 + 24 * w),
  ];
  const preset = w < 0.32 ? 'lowpass' : 'custom';
  const audio = synthesizeMusicalAudio(gainsDb, preset);
  return { angles, intensity, fwhm, audio };
}

/** 展品 3：同一套循环 DFT 基同时控制「Wi-Fi 16 子载波响应」与「半导体 Bloch 能带」 */
export function computeDftWifiBloch(coupling: number) {
  const N = 16;
  const h = new Array<number>(N).fill(0);
  h[0] = 1.0;
  h[1] = coupling;
  h[N - 1] = coupling; // 循环对称两径 / 一维晶体最近邻跃迁积分 t = coupling
  const H = dft(h);
  const wifiSubcarriers = H.map((z) => Math.hypot(z.re, z.im));
  // 紧束缚能带 E(k) = -2 t cos(2πk/N)
  const blochBand = Array.from({ length: N }, (_, k) => -2 * coupling * Math.cos((2 * Math.PI * k) / N));
  return { ks: Array.from({ length: N }, (_, k) => k), wifiSubcarriers, blochBand, bandwidth: 4 * Math.abs(coupling) };
}

/** 展品 4：同一套正弦驻波基同时驱动「吉他弦泛音（可听！）」与「量子一维势阱能级」 */
export function computeStandingWaveDual(n: number, phaseRad: number) {
  const N = 120;
  const xs = Array.from({ length: N }, (_, i) => i / (N - 1));
  const stringY = xs.map((x) => Math.sin(n * Math.PI * x) * Math.cos(phaseRad));
  const quantumProb = xs.map((x) => {
    const s = Math.sin(n * Math.PI * x);
    return 2 * s * s;
  });
  return { xs, stringY, quantumProb, freqHz: n * 220, energyRatio: n * n };
}

export function synthesizePluckedHarmonic(n: number): { sampleRate: number; base: Float32Array; harmonic: Float32Array } {
  const sampleRate = 16000;
  const len = Math.round(sampleRate * 1.1);
  const makeTone = (f0: number) => {
    const out = new Float32Array(len);
    const fade = Math.round(sampleRate * 0.015);
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const att = i < fade ? i / fade : 1;
      const dec = Math.exp(-t * 3.0);
      const val = Math.sin(2 * Math.PI * f0 * t) + 0.25 * Math.sin(4 * Math.PI * f0 * t) + 0.08 * Math.sin(6 * Math.PI * f0 * t);
      out[i] = Math.max(-0.26, Math.min(0.26, val * att * dec * 0.18));
    }
    return out;
  };
  return { sampleRate, base: makeTone(220), harmonic: makeTone(220 * n) };
}

/** 展品 5：同一个正交内积 ⟨s, φ⟩ 同时驱动「GPS 同步相关峰」与「量子马吕斯偏振测量概率」 */
export function computeInnerProductDual(misalignDeg: number) {
  const rad = (misalignDeg * Math.PI) / 180;
  const overlap = Math.max(0, Math.cos(rad));
  const quantumProb = overlap * overlap; // |⟨φ_θ|ψ_0⟩|² = cos²θ
  // 模拟 GPS 31 码片局部失准时的相关曲线
  const corrCurve = Array.from({ length: 31 }, (_, d) => {
    if (d === 15) return Math.max(0.08, overlap);
    return 0.06 * Math.sin(d * 2.1 + 0.5) - 0.04;
  });
  // 确保供对比试听或频率分析的纯数值输出一致
  return { overlap, quantumProb, gpsPeak: corrCurve[15], corrCurve, snrDropDb: overlap < 0.01 ? -30 : 20 * Math.log10(overlap) };
}

/** 展品 6：同一套奇异值分解 SVD 同时完成「夜景照片去噪」与「电影推荐系统补全」 */
export function computeMovieRecommenderSvd(rankK: number) {
  const users = ['科幻迷小陈', '科幻迷小周', '动作控老王', '动作控阿强', '文艺青年林', '文艺青年苏', '全能观众李', '全能观众张'];
  const movies = ['星际穿越', '三体', '谍影重重', '疾速追杀', '花样年华', '海边的曼彻斯特'];

  // 3 类隐含题材（真实低秩 = 3！）
  const cleanRatings = [
    [5.0, 4.8, 2.2, 1.8, 2.4, 2.1],
    [4.9, 4.7, 2.0, 2.0, 2.6, 2.3],
    [2.5, 2.2, 4.9, 4.7, 1.5, 1.4],
    [2.4, 2.0, 4.8, 4.9, 1.4, 1.6],
    [2.6, 2.8, 1.5, 1.3, 4.9, 4.8],
    [2.7, 2.5, 1.4, 1.6, 4.8, 4.9],
    [4.2, 4.0, 4.1, 3.9, 3.4, 3.3],
    [4.1, 3.9, 4.0, 4.0, 3.5, 3.4],
  ];

  const rng = makeRng(2026108);
  const noisyRatings = cleanRatings.map((row) =>
    row.map((v) => Math.max(1, Math.min(5, v + (rng() - 0.5) * 1.6))),
  );

  const svd = svdReal(noisyRatings);
  const predRatings = svdReconstruct(svd, rankK).map((row) =>
    row.map((v) => Math.max(1, Math.min(5, v))),
  );

  let errSum = 0;
  let total = 0;
  for (let r = 0; r < cleanRatings.length; r++) {
    for (let c = 0; c < cleanRatings[0].length; c++) {
      errSum += Math.abs(predRatings[r][c] - cleanRatings[r][c]);
      total++;
    }
  }
  return {
    users,
    movies,
    cleanRatings,
    noisyRatings,
    predRatings,
    singularValues: svd.S,
    mae: errSum / total,
  };
}

/** 展品 7（U06）：同一套余弦 DCT 基同时完成「JPEG 图像扫描线压缩」与「绝热金属棒导热演化」 */
export function computeDctDual(keepModes: number) {
  const N = 32;
  const K = Math.max(1, Math.min(16, Math.round(keepModes)));
  const xs = Array.from({ length: N }, (_, i) => i);

  // 非周期亮度扫描线（阶梯平台 + 斜坡 + 亮边），避免边界跳变伪影
  const jpegOrig = xs.map((i) => {
    if (i < 8) return 0.16;
    if (i < 16) return 0.16 + ((i - 8) / 8) * 0.62;
    if (i < 24) return 0.88;
    return 0.34;
  });
  const jpegDct = dct1D(jpegOrig);
  const jpegTrunc = jpegDct.map((v, k) => (k < K ? v : 0));
  const jpegRec = idct1D(jpegTrunc);
  const jpegRmse = Math.sqrt(jpegRec.reduce((s, v, i) => s + (v - jpegOrig[i]) ** 2, 0) / N);

  // 绝热端点金属棒初温：左端高温、右端低温 + 一处局部热点
  const heatInit = xs.map((i) => {
    const base = i < 12 ? 0.96 : 0.08;
    const spot = 0.62 * Math.exp(-(((i - 23) / 2.2) ** 2));
    return Math.min(1.0, base + spot);
  });
  const tau = 0.002 + (((16 - K) / 15) ** 2) * 0.42;
  const heatDct = dct1D(heatInit);
  const heatDecayed = heatDct.map((v, k) => v * Math.exp(-k * k * tau));
  const heatTemp = idct1D(heatDecayed);

  return { xs, jpegOrig, jpegRec, jpegRmse, keptPct: (K / N) * 100, heatInit, heatTemp, tau, keepModes: K };
}

/** 展品 8（U09）：同一对复平面共轭极点同时控制「KTV 啸叫失控」与「无人机闭环震荡」 */
export function computePolesDual(poleRadius: number) {
  const r = Math.max(0.7, Math.min(1.06, poleRadius));
  const omega = 0.42;
  const a1 = 2 * r * Math.cos(omega);
  const a2 = -r * r;
  const N = 64;
  const ns = Array.from({ length: N }, (_, i) => i);

  const ktvImpulse = new Array<number>(N).fill(0);
  ktvImpulse[0] = 1;
  ktvImpulse[1] = a1;
  for (let n = 2; n < N; n++) {
    ktvImpulse[n] = a1 * ktvImpulse[n - 1] + a2 * ktvImpulse[n - 2];
  }

  // 直流增益归一的二阶闭环阶跃响应（当 r >= 0.99 时固定分母，便于看清临界振荡与发散）
  const refR = Math.min(r, 0.99);
  const u = Math.max(0.05, 1 - 2 * refR * Math.cos(omega) + refR * refR);
  const droneStep = new Array<number>(N).fill(0);
  droneStep[0] = 0;
  droneStep[1] = u;
  for (let n = 2; n < N; n++) {
    droneStep[n] = a1 * droneStep[n - 1] + a2 * droneStep[n - 2] + u;
  }

  return {
    ns,
    ktvImpulse,
    droneStep,
    poleRadius: r,
    omega,
    unstable: r >= 1.0,
    maxKtv: Math.max(...ktvImpulse.map(Math.abs)),
    maxDrone: Math.max(...droneStep.map(Math.abs)),
  };
}

/** 展品 9（U11）：同一个 Nyquist 采样比率 α = f₀/(f_s/2) = d/(λ/2) 同步诱发「倒转车轮混叠」与「雷达栅瓣假目标」 */
export function computeSamplingDual(ratio: number) {
  const alpha = Math.max(0.4, Math.min(1.8, ratio));
  const f0 = 1.0;
  const fs = (2 * f0) / alpha;

  const ts = Array.from({ length: 181 }, (_, i) => (i / 180) * 3.0);
  const trueWave = ts.map((t) => Math.cos(2 * Math.PI * f0 * t));
  const sampleTs: number[] = [];
  for (let k = 0; k / fs <= 3.0001; k++) {
    sampleTs.push(k / fs);
  }
  const sampleYs = sampleTs.map((t) => Math.cos(2 * Math.PI * f0 * t));
  const fAlias = f0 - Math.round(f0 / fs) * fs;
  const aliasWave = ts.map((t) => Math.cos(2 * Math.PI * fAlias * t));
  const isAliased = alpha > 1.001;

  // 相控阵 10 阵元空间采样：d/λ = α/2，主波束指向 20°
  const M = 10;
  const dOverLambda = alpha / 2;
  const theta0Deg = 20;
  const sin0 = Math.sin((theta0Deg * Math.PI) / 180);
  const anglesDeg = Array.from({ length: 181 }, (_, i) => -90 + i);
  const arrayFactor = anglesDeg.map((deg) => {
    const u = Math.sin((deg * Math.PI) / 180) - sin0;
    let re = 0;
    let im = 0;
    for (let m = 0; m < M; m++) {
      const psi = 2 * Math.PI * m * dOverLambda * u;
      re += Math.cos(psi);
      im += Math.sin(psi);
    }
    return Math.hypot(re, im) / M;
  });

  let gratingPeak = 0;
  let gratingAngleDeg = -90;
  for (let i = 0; i < anglesDeg.length; i++) {
    if (Math.abs(anglesDeg[i] - theta0Deg) > 24 && arrayFactor[i] > gratingPeak) {
      gratingPeak = arrayFactor[i];
      gratingAngleDeg = anglesDeg[i];
    }
  }

  return {
    alpha,
    fs,
    fAlias,
    isAliased,
    ts,
    trueWave,
    aliasWave,
    sampleTs,
    sampleYs,
    anglesDeg,
    arrayFactor,
    dOverLambda,
    gratingPeak,
    gratingAngleDeg,
  };
}

/** 展品 10（U15）：同一套 Haar 小波软阈值同时完成「心电图 R 波去噪」与「地震初至波定位」 */
export function computeWaveletDual(threshold: number) {
  const N = 64;
  const xs = Array.from({ length: N }, (_, i) => i);
  const tau = Math.max(0, Math.min(0.65, threshold));

  const denoiseHaar = (noisy: readonly number[], th: number) => {
    const coeffs = haarDwt1D(noisy);
    for (let i = 4; i < coeffs.length; i++) {
      const v = coeffs[i];
      coeffs[i] = Math.sign(v) * Math.max(Math.abs(v) - th, 0);
    }
    return haarIdwt1D(coeffs);
  };

  const snrDb = (clean: readonly number[], est: readonly number[]) => {
    const sig = clean.reduce((s, v) => s + v * v, 0);
    const err = est.reduce((s, v, i) => s + (v - clean[i]) ** 2, 0);
    return 10 * Math.log10(sig / Math.max(1e-9, err));
  };

  const ecgClean = xs.map((i) => {
    let val = 0;
    for (const c of [12, 32, 52]) {
      const d = i - c;
      val += 1.65 * Math.exp(-(d * d) / 0.85);
      val -= 0.35 * Math.exp(-(((d + 1.8) ** 2) / 0.9));
      val -= 0.32 * Math.exp(-(((d - 1.8) ** 2) / 0.9));
      val += 0.28 * Math.exp(-(((d - 6.2) ** 2) / 3.8));
    }
    return val;
  });
  const rngEcg = makeRng(2026151);
  const ecgNoisy = ecgClean.map((v) => v + (rngEcg() - 0.5) * 0.52);
  const ecgDenoised = denoiseHaar(ecgNoisy, tau);

  const quakeClean = xs.map((i) => {
    if (i < 26 || i > 45) return 0;
    return 1.65 * Math.sin((i - 26) * 1.15) * Math.exp(-(((i - 33) / 5.5) ** 2));
  });
  const rngQuake = makeRng(2026152);
  const quakeNoisy = quakeClean.map((v) => v + (rngQuake() - 0.5) * 0.52);
  const quakeDenoised = denoiseHaar(quakeNoisy, tau);

  return {
    xs,
    ecgClean,
    ecgNoisy,
    ecgDenoised,
    ecgSnrIn: snrDb(ecgClean, ecgNoisy),
    ecgSnrOut: snrDb(ecgClean, ecgDenoised),
    quakeClean,
    quakeNoisy,
    quakeDenoised,
    quakeSnrIn: snrDb(quakeClean, quakeNoisy),
    quakeSnrOut: snrDb(quakeClean, quakeDenoised),
  };
}

/** 展品 11（U19）：同一套频域欠采样掩码 + L¹ 稀疏复原同时驱动「MRI 加速扫描」与「射电星空稀疏成像」 */
export function computeSparseCsDual(samplePct: number) {
  const N = 64;
  const xs = Array.from({ length: N }, (_, i) => i);
  const pct = Math.max(25, Math.min(90, Math.round(samplePct)));
  const targetCount = Math.max(16, Math.round((pct / 100) * N));

  // 共轭对称频域采样掩码（保证逆变换严格为实信号）
  const mask = new Array<boolean>(N).fill(false);
  mask[0] = true;
  let sampledCount = 1;
  const pairs = Array.from({ length: N / 2 - 1 }, (_, i) => i + 1);
  const rng = makeRng(2026190);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  for (const k of pairs) {
    if (sampledCount + 2 > targetCount) break;
    mask[k] = true;
    mask[N - k] = true;
    sampledCount += 2;
  }
  if (sampledCount + 1 <= targetCount) {
    mask[N / 2] = true;
    sampledCount += 1;
  }

  const recoverSparseFourier = (clean: readonly number[]) => {
    const fullSpec = dft(clean);
    const ySpec = fullSpec.map((z, k) => (mask[k] ? z : { re: 0, im: 0 }));
    const zeroFill = idft(ySpec).map((z) => z.re);

    // 90 步非负 ISTA（L¹ 稀疏先验 + 实测频点一致性）
    let x = [...zeroFill];
    for (let it = 0; it < 90; it++) {
      const curSpec = dft(x);
      const rSpec = curSpec.map((z, k) =>
        mask[k] ? { re: ySpec[k].re - z.re, im: ySpec[k].im - z.im } : { re: 0, im: 0 },
      );
      const grad = idft(rSpec);
      x = x.map((v, i) => Math.max(0, v + 0.85 * grad[i].re - 0.032));
    }

    const rmse = (est: readonly number[]) =>
      Math.sqrt(est.reduce((s, v, i) => s + (v - clean[i]) ** 2, 0) / N);
    return { zeroFill, l1Rec: x, zeroRmse: rmse(zeroFill), l1Rmse: rmse(x) };
  };

  const makePeaks = (specs: [number, number][]) =>
    xs.map((i) => specs.reduce((s, [pos, amp]) => s + amp * Math.exp(-(((i - pos) ** 2) / 0.8)), 0));

  const mriClean = makePeaks([
    [10, 1.0],
    [23, 0.78],
    [39, 0.92],
    [53, 0.65],
  ]);
  const radioClean = makePeaks([
    [15, 1.0],
    [34, 0.85],
    [49, 0.72],
  ]);

  const mri = recoverSparseFourier(mriClean);
  const radio = recoverSparseFourier(radioClean);

  return {
    xs,
    sampledCount,
    actualPct: (sampledCount / N) * 100,
    mriClean,
    mriZero: mri.zeroFill,
    mriL1: mri.l1Rec,
    mriZeroRmse: mri.zeroRmse,
    mriL1Rmse: mri.l1Rmse,
    radioClean,
    radioZero: radio.zeroFill,
    radioL1: radio.l1Rec,
    radioZeroRmse: radio.zeroRmse,
    radioL1Rmse: radio.l1Rmse,
  };
}

/** 保持 fftRadix2 在模块中被类型检查引用（方便未来扩展） */
export const _reexportFft = fftRadix2;
