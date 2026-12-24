import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Brain,
  Compass,
  Layers,
  Network,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MathTex } from '../components/MathTex';
import { CHAPTERS, META_IDEAS } from '../data/curriculum';
import {
  COLORS,
  drawCurve,
  drawGridAndAxes,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../viz/canvas2d';
import { useContainerWidth } from '../viz/useContainerWidth';

export interface U00PrefaceChapterProps {
  onNavigateChapter: (id: string) => void;
  onNavigateAnchor: (chapterId: string, anchorId: string) => void;
  onSwitchMode: (mode: 'reader' | 'cards' | 'playbook' | 'graph' | 'theater' | 'ai-lab') => void;
}

type LensMode = 'time' | 'fourier' | 'wavelet' | 'sparse';

interface ActStory {
  id: number;
  shortLabel: string;
  title: string;
  question: string;
  why: string;
  logicRole: string;
  weapons: string;
  capstone: { chapterId: string; anchorId: string; label: string };
}

const ACT_STORIES: ActStory[] = [
  {
    id: 1,
    shortLabel: '第一幕 · U01–U03',
    title: '坐标系、测量与视角',
    question: '怎么把函数当向量？怎么一步量出最优坐标？',
    why: '如果还靠“试凑系数”或硬记公式，信号、通信、线性代数和量子力学永远是四堆互不相关的笔记。必须先把“函数 = 向量、内积 = 测量、正交投影 = 最优解、换基 = 换视角”这四块地基打穿。',
    logicRole: '全书的语法层（对应 M1 表示 + M2 投影）。没有这一幕，后面所有“傅里叶、SVD、特征模、注意力点积”都会像空中楼阁；有了这一幕，后面每一讲只是在回答同一个问题：换哪套坐标系更省力？',
    weapons: '内积投影定理、Parseval 勾股能量守恒、Gram-Schmidt 正交化、匹配滤波器（Cauchy–Schwarz）、相似/酉换基对角化',
    capstone: { chapterId: 'U03', anchorId: 'act1-capstone', label: '第 1 幕综合实验：图像通信链路' },
  },
  {
    id: 2,
    shortLabel: '第二幕 · U04–U07',
    title: '对称性送来的免费好基',
    question: '有没有不用瞎猜、系统自己送上门的好基？',
    why: '第一幕学会了“好基很重要”，但你肯定会问：宇宙里函数无穷多，去哪找那组让矩阵瞬间变对角线的神仙基？答案令人震撼——只要系统存在某种对称性，数学就会把唯一的本征基直接塞进你手里。',
    logicRole: '由“人工选基”升级为“对称群自动指派”（对应 M3 对称 → 解耦）。这一幕沿着四种最常见对称性逐级攀升：平移 → 循环 → 镜像 → 旋转，揭开四大经典变换其实同出一源。',
    weapons: '平移对称 → 傅里叶与相位/幅度分离；循环对称 → DFT 与 OFDM 循环前缀；镜像对称 → 奇偶分解与 JPEG DCT；旋转对称 → Bessel 与 3D 球谐 / 氢原子轨道',
    capstone: { chapterId: 'U07', anchorId: 'act2-capstone', label: '第 2 幕综合实验：音视频与 3D' },
  },
  {
    id: 3,
    shortLabel: '第三幕 · U08–U10',
    title: '边界、谱与无对称退路',
    question: '被关进盒子里会怎样？对称彻底没了怎么办？',
    why: '真实世界哪有无限大又处处完美的对称体？一旦加上墙壁边界（波导/吉他弦/原子势阱），或者遇上歪七扭八的非对称矩阵（异形天线/数据点云），第二幕的“免费午餐”就到期了——必须正面面对边界条件与无对称退路。',
    logicRole: '从理想对称走向真实系统体检（对应 M4 谱）。先把“边界 ⇒ 离散谱”讲透，再看复平面极点位置判生死（稳定/起振/爆炸），最后给出彻底没对称时的万能退路——让算子或数据自己吐出正交基（SVD/PCA/CMA）。',
    weapons: 'Sturm–Liouville 边值离散谱、s/z 平面极点与 Q 值、非正规伪谱与 CFL 稳定边界、EVD vs SVD 三步几何分解、PCA 主轴与 MIMO/特征模',
    capstone: { chapterId: 'U10', anchorId: 'act3-capstone', label: '第 3 幕综合实验：声场与降噪' },
  },
  {
    id: 4,
    shortLabel: '第四幕 · U11–U15',
    title: '离散化、自由度与天花板',
    question: '计算机只能算有限个数，物理极限在哪里？',
    why: '前三幕都在连续数学和完美矩阵里推导，真要落到芯片、雷达、仿真软件和音频图像上，你必须面对四个逃不开的工程问题：采多少点够用？网格怎么选基？噪声下最多能看多清？时宽与带宽能不能全都要？',
    logicRole: '从“怎么拆开看”跨入“有限预算下的工程极限”（对应 M5 自由度 + M6 守恒与权衡）。同时引入介于“全局基”与“网格局部基”之间的变焦桥梁——小波与有限群 Walsh 码，为第五幕非线性铺路。',
    weapons: '时空同构 Nyquist 采样与栅瓣（sinc 基）、FEM/MoM/FDTD 加权余量统一骨架、DPSS 2WT 自由度台阶与 Tikhonov 正则、海森堡/模糊函数/加窗泄漏极限、小波变焦与 CDMA',
    capstone: { chapterId: 'U15', anchorId: 'act4-capstone', label: '第 4 幕综合实验：智驾与复原' },
  },
  {
    id: 5,
    shortLabel: '第五幕 · U16–U20',
    title: '超越线性与方法论合流',
    question: '线性全卡住了，AI 到底和这些基是什么关系？',
    why: '面对同心圆流形、海量高维图像、语言长程依赖和强非线性 PDE，固定线性基彻底遇到天花板。这一幕把整本教材推向智能时代：看懂核方法、神经网络、CNN/GNN/Transformer、压缩感知与 PINN/FNO 并不是推翻前四幕，而是在“基”上完成升级合流。',
    logicRole: '从“固定线性基”跃迁到“升维核、可学习自适应基、对称架构与稀疏先验”（对应 M7 超越线性），最终在 U20 收束成可迁移到任何陌生领域的《五步解剖协议》与同构图谱总台。',
    weapons: '升维抛物面与 RBF 核技巧、偏差–方差权衡、MLP 岭函数与傅里叶预嵌入、CNN 卷积 vs 图谱 GNN vs 注意力动态基（RoPE）、L¹ 压缩感知 / PINN / FNO、陌生领域五步盲测',
    capstone: { chapterId: 'U20', anchorId: 'act5-capstone', label: '第 5 幕综合实验：修复打擂台' },
  },
];

const N_DEMO = 128;
const SPIKE_T = 0.68;

function buildStarterSignal() {
  const xs = Array.from({ length: N_DEMO }, (_, i) => i / N_DEMO);
  const clean = xs.map(
    (t) =>
      0.72 * Math.sin(2 * Math.PI * 3 * t) +
      0.34 * Math.cos(2 * Math.PI * 9 * t) +
      1.55 * Math.exp(-(((t - SPIKE_T) / 0.016) ** 2)),
  );
  const noisy = clean.map(
    (v, i) => v + 0.14 * Math.sin(i * 19.3 + 0.7) + 0.1 * Math.cos(i * 41.7),
  );

  // 实 DFT 幅度谱（0..32）
  const maxBin = 32;
  const specRe = new Array<number>(maxBin + 1).fill(0);
  const specIm = new Array<number>(maxBin + 1).fill(0);
  const specMag = new Array<number>(maxBin + 1).fill(0);
  for (let k = 0; k <= maxBin; k++) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < N_DEMO; n++) {
      const ang = (2 * Math.PI * k * n) / N_DEMO;
      re += noisy[n] * Math.cos(ang);
      im -= noisy[n] * Math.sin(ang);
    }
    specRe[k] = re / N_DEMO;
    specIm[k] = im / N_DEMO;
    specMag[k] = (k === 0 ? 1 : 2) * Math.hypot(specRe[k], specIm[k]);
  }

  // 最细尺度 Haar 细节（用于定位瞬间尖峰）
  const half = N_DEMO / 2;
  const haarTs: number[] = [];
  const haarDetail: number[] = [];
  for (let m = 0; m < half; m++) {
    haarTs.push((2 * m + 0.5) / N_DEMO);
    haarDetail.push((noisy[2 * m] - noisy[2 * m + 1]) / Math.SQRT2);
  }

  // 稀疏重建：仅留 2 个主频余弦/正弦对（k=3, 9）+ 1 处局部尖峰脉冲位置
  const topPairs = [3, 9];
  const baseRecon = xs.map((_, n) => {
    let acc = 0;
    for (const k of topPairs) {
      const ang = (2 * Math.PI * k * n) / N_DEMO;
      acc += 2 * (specRe[k] * Math.cos(ang) - specIm[k] * Math.sin(ang));
    }
    return acc;
  });
  const resid = noisy.map((v, i) => v - baseRecon[i]);
  let peakIdx = 0;
  for (let i = 1; i < N_DEMO; i++) {
    if (Math.abs(resid[i]) > Math.abs(resid[peakIdx])) peakIdx = i;
  }
  const peakAmp = resid[peakIdx];
  const peakT = xs[peakIdx];
  const sparseRecon = xs.map(
    (t, i) => baseRecon[i] + peakAmp * Math.exp(-(((t - peakT) / 0.018) ** 2)),
  );

  // 计算稀疏重建对纯净真值的能量拟合度（1 - 相对误差平方）
  let errSq = 0;
  let cleanSq = 0;
  for (let i = 0; i < N_DEMO; i++) {
    const d = sparseRecon[i] - clean[i];
    errSq += d * d;
    cleanSq += clean[i] * clean[i];
  }
  const fidelityPct = Math.max(0, (1 - errSq / Math.max(1e-9, cleanSq)) * 100);

  return { xs, clean, noisy, specMag, haarTs, haarDetail, sparseRecon, fidelityPct, peakT };
}

const STARTER_DATA = buildStarterSignal();

export const U00PrefaceChapter: React.FC<U00PrefaceChapterProps> = ({
  onNavigateChapter,
  onNavigateAnchor,
  onSwitchMode,
}) => {
  const [lens, setLens] = useState<LensMode>('fourier');
  const [selectedAct, setSelectedAct] = useState<number>(1);

  const wrapRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const actStory = ACT_STORIES.find((a) => a.id === selectedAct) ?? ACT_STORIES[0];
  const actChapters = useMemo(
    () => CHAPTERS.filter((c) => c.act === selectedAct),
    [selectedAct],
  );

  useEffect(() => {
    const c1 = leftRef.current;
    const c2 = rightRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 210;

    // 左图：同一份原始混合信号（128 点）
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([-1.6, 2.35], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: SPIKE_T, label: '0.68' }, { value: 1, label: '1.0' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }],
      yLabel: '同一份混合信号（3Hz + 9Hz + 尖峰 + 噪声）',
    });
    ctx1.save();
    ctx1.fillStyle = 'rgba(220, 38, 38, 0.12)';
    ctx1.fillRect(mx1(SPIKE_T - 0.03), r1.top, mx1(SPIKE_T + 0.03) - mx1(SPIKE_T - 0.03), r1.height);
    ctx1.restore();
    drawCurve(ctx1, STARTER_DATA.xs, STARTER_DATA.noisy, mx1, my1, COLORS.signal, { lineWidth: 1.7 });

    // 右图：切换 4 副“基函数眼镜”看到的世界
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });

    if (lens === 'time') {
      const mx2 = linearScale([0, 1], [r2.left, r2.right]);
      const my2 = linearScale([-1.6, 2.35], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1.0' }],
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
        yLabel: '① 原始时域：128 个数全挤在一起',
      });
      drawCurve(ctx2, STARTER_DATA.xs, STARTER_DATA.noisy, mx2, my2, COLORS.error, { lineWidth: 1.6 });
    } else if (lens === 'fourier') {
      const maxM = Math.max(...STARTER_DATA.specMag, 0.8) * 1.15;
      const mx2 = linearScale([0, 32], [r2.left, r2.right]);
      const my2 = linearScale([0, maxM], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: '0' }, { value: 3, label: 'k=3' }, { value: 9, label: 'k=9' }, { value: 20, label: '20' }, { value: 32, label: '32' }],
        yTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }],
        yLabel: '② 傅里叶基：k=3 与 k=9 一目了然，尖峰时刻却丢了！',
      });
      const bw = Math.max(3, (r2.width / 33) * 0.68);
      STARTER_DATA.specMag.forEach((m, k) => {
        const isMain = k === 3 || k === 9;
        ctx2.fillStyle = isMain ? COLORS.proj : 'rgba(217, 119, 6, 0.55)';
        const yTop = my2(m);
        ctx2.fillRect(mx2(k) - bw / 2, yTop, bw, Math.max(1.5, r2.bottom - yTop));
      });
    } else if (lens === 'wavelet') {
      const absD = STARTER_DATA.haarDetail.map(Math.abs);
      const maxD = Math.max(...absD, 0.6) * 1.15;
      const mx2 = linearScale([0, 1], [r2.left, r2.right]);
      const my2 = linearScale([0, maxD], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: SPIKE_T, label: '0.68' }, { value: 1, label: '1.0' }],
        yTicks: [{ value: 0, label: '0' }, { value: maxD * 0.5, label: (maxD * 0.5).toFixed(1) }],
        yLabel: '③ 哈尔小波细节：一针钉死 t=0.68 的突变尖峰！',
      });
      const bw = Math.max(2.5, (r2.width / absD.length) * 0.72);
      absD.forEach((v, m) => {
        const t = STARTER_DATA.haarTs[m];
        const isSpike = Math.abs(t - SPIKE_T) < 0.05;
        ctx2.fillStyle = isSpike ? COLORS.error : 'rgba(124, 58, 237, 0.5)';
        const yTop = my2(v);
        ctx2.fillRect(mx2(t) - bw / 2, yTop, bw, Math.max(1.5, r2.bottom - yTop));
      });
    } else {
      const mx2 = linearScale([0, 1], [r2.left, r2.right]);
      const my2 = linearScale([-1.6, 2.35], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: SPIKE_T, label: '0.68' }, { value: 1, label: '1.0' }],
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }],
        yLabel: `④ 稀疏合体（仅留 5 系数）：去噪拟合 ${STARTER_DATA.fidelityPct.toFixed(1)}%！`,
      });
      drawCurve(ctx2, STARTER_DATA.xs, STARTER_DATA.clean, mx2, my2, COLORS.signal, { lineWidth: 1.8, dashed: true });
      drawCurve(ctx2, STARTER_DATA.xs, STARTER_DATA.sparseRecon, mx2, my2, COLORS.proj, { lineWidth: 2.3 });
    }
  }, [lens, width]);

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">第〇章 · 序言与导论</span>
          <span className="meta-chip purple">全书总纲</span>
          <span className="meta-chip green">五幕 20 讲 · 7 大元思想</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">序言：换一把尺子，看穿所有理工科的共同骨架</h1>
        <p className="chapter-subtitle">
          你可能学过傅里叶、拉普拉斯、矩阵特征值、波导模式、匹配滤波、球谐函数、小波、PCA、SVM 和 Transformer——
          它们在传统教材里散落在十门课里，各自背一套黑话。
          <strong>这本数字教材只干一件事：把这些“外衣”剥掉，露出底下那具一模一样的骨架——基函数与投影。</strong>
        </p>
      </header>

      {/* 01 核心观念 + 5 秒直觉体验 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 这本数字教材想表达什么观念？
        </h2>
        <p>
          大多数理工科教材喜欢按“学科地盘”分章：信号与系统讲卷积，电磁场讲波导模式，量子力学讲波函数，AI 课讲注意力矩阵。
          学完之后大家普遍有个困惑：<strong>好像每门课都听懂了一点，但换个新领域，脑子还是空白一片。</strong>
        </p>
        <p>
          其实，真正能让你一生受用的不是背下 50 条变换公式，而是学会三句朴素却极度锋利的观念：
        </p>
      </section>

      <div className="preface-pillars">
        <div className="preface-pillar-card" style={{ borderTopColor: '#2563eb' }}>
          <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>观念 1 · 视角</div>
          <h4>万物皆向量，选基即选视角</h4>
          <p>
            一段音频、一张照片、一道电磁场、一条股价曲线、一个词的语义，本质上都是高维空间里的点。所谓“解题难”，常常只是你站歪了坐标系。
          </p>
        </div>
        <div className="preface-pillar-card" style={{ borderTopColor: '#059669' }}>
          <div className="preface-pillar-tag" style={{ color: '#059669' }}>观念 2 · 动作</div>
          <h4>内积即测量，投影即最优</h4>
          <p>
            从求傅里叶系数、雷达抗噪捞暗号，到最小二乘拟合、有限元解方程，底层都在重复同一个几何动作：做内积、找垂直投影、保住能量不重复记账。
          </p>
        </div>
        <div className="preface-pillar-card" style={{ borderTopColor: '#7c3aed' }}>
          <div className="preface-pillar-tag" style={{ color: '#7c3aed' }}>观念 3 · 演进</div>
          <h4>对称性送好基，无对称也有退路</h4>
          <p>
            有平移/循环/镜像/旋转对称时，数学免费送你对角化基；边界逼出离散谱，无对称就用 SVD，线性卡住了就升维用核、小波与神经网络“学基”。
          </p>
        </div>
      </div>

      {/* 5 秒开胃交互实验：同一信号四副眼镜 */}
      <div className="lab-card" id="u00-lens-demo" style={{ marginTop: 18 }}>
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge" style={{ background: '#4f46e5' }}>5 秒开胃体验</span>
            <h4 className="lab-title">同一份信号，换 4 副“基函数眼镜”看到的完全不同！</h4>
          </div>
        </div>
        <div className="lab-body" ref={wrapRef}>
          <div className="lab-controls" style={{ marginBottom: 10 }}>
            <div className="seg-group" role="tablist" aria-label="切换基函数眼镜">
              <button type="button" className={`seg-btn ${lens === 'time' ? 'active' : ''}`} onClick={() => setLens('time')}>
                ① 原始时域视角
              </button>
              <button type="button" className={`seg-btn ${lens === 'fourier' ? 'active' : ''}`} onClick={() => setLens('fourier')}>
                ② 傅里叶频域视角
              </button>
              <button type="button" className={`seg-btn ${lens === 'wavelet' ? 'active' : ''}`} onClick={() => setLens('wavelet')}>
                ③ 小波变焦视角
              </button>
              <button type="button" className={`seg-btn ${lens === 'sparse' ? 'active' : ''}`} onClick={() => setLens('sparse')}>
                ④ 稀疏去噪视角
              </button>
            </div>
          </div>

          <div className="grid-2">
            <div className="canvas-frame"><canvas ref={leftRef} /></div>
            <div className="canvas-frame"><canvas ref={rightRef} /></div>
          </div>

          <div className={`live-narrator-bar${lens === 'time' ? ' warn' : ''}`}>
            {lens === 'time' ? (
              <>
                <strong>为什么不能只停留在原始视角？</strong>左图和右图是同一串 128 个数字：两条周期波、一个发生在 <code>t = 0.68</code> 的瞬态尖峰和随机噪声全糊在一起，肉眼既数不清频率，也甩不掉噪声。
              </>
            ) : lens === 'fourier' ? (
              <>
                <strong>换上傅里叶眼镜（第二幕 U04–U05）：</strong>两根绿柱瞬间揪出了隐藏的 <code>k = 3</code> 和 <code>k = 9</code> 周期波！但你看——它把 <code>t = 0.68</code> 的尖峰信息摊平到全场底噪里，<strong>看清了“有哪些频率”，却丢了“什么时候发生”</strong>。
              </>
            ) : lens === 'wavelet' ? (
              <>
                <strong>换上哈尔小波眼镜（第四幕 U15）：</strong>平滑的周期波和杂乱小噪声几乎全静默了，一根高耸的红柱在 <code>t = {STARTER_DATA.peakT.toFixed(2)}</code> 精准报警！这就是心电 R 波、轴承裂纹和图像边缘检测离不开小波的原因。
              </>
            ) : (
              <>
                <strong>合体后的稀疏思维（第五幕 U19）：</strong>既然周期部分在傅里叶下极简（2 个频点 = 4 个数）、尖峰部分在局部基下极简（1 个位置），只用 <strong>5 个核心自由度</strong> 就以 <strong>{STARTER_DATA.fidelityPct.toFixed(1)}%</strong> 能量保真度还原了纯净信号并顺手滤掉了噪声！——这就是整本书从 U01 一路走到 U20 的缩影。
              </>
            )}
          </div>
        </div>
      </div>

      {/* 02 全书逻辑架构：五幕递进 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 全书逻辑架构：五幕 20 讲为什么要这样排？
        </h2>
        <p>
          这本书不是把 20 个知识点平铺成一张清单，而是按<strong>“碰壁 → 升级 → 再碰壁 → 再升级”</strong>的侦探路线串起来的五幕剧。
          点击下面任意一幕，看看它为什么必须出现在这里、承接了什么、又为下一幕埋下了什么伏笔：
        </p>
      </section>

      <div className="lab-card" id="u00-arch-map">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge">交互式全书地图</span>
            <h4 className="lab-title">点击五幕卡片，拆解全书的因果递进层次与直达入口</h4>
          </div>
        </div>
        <div className="lab-body">
          <div className="preface-act-strip" role="tablist" aria-label="五幕架构导航">
            {ACT_STORIES.map((act) => (
              <button
                key={act.id}
                type="button"
                role="tab"
                aria-selected={selectedAct === act.id}
                className={`preface-act-btn ${selectedAct === act.id ? 'active' : ''}`}
                onClick={() => setSelectedAct(act.id)}
              >
                <span className="preface-act-num">{act.shortLabel}</span>
                <strong className="preface-act-name">{act.title}</strong>
                <span className="preface-act-q">{act.question}</span>
              </button>
            ))}
          </div>

          <div className="preface-act-panel">
            <div className="preface-act-grid">
              <div>
                <div className="preface-field-label">为什么必须有这一幕？（解决什么痛点）</div>
                <p>{actStory.why}</p>
              </div>
              <div>
                <div className="preface-field-label">逻辑层次与承前启后</div>
                <p>{actStory.logicRole}</p>
              </div>
            </div>
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--border-strong)', fontSize: 13.2 }}>
              <strong>本幕解锁的关键武器：</strong>{actStory.weapons}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>直达本幕章节：</span>
              {actChapters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="lab-btn"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => onNavigateChapter(c.id)}
                >
                  {c.id} {c.title}
                </button>
              ))}
              <button
                type="button"
                className="lab-btn primary"
                style={{ padding: '4px 11px', fontSize: 12 }}
                onClick={() => onNavigateAnchor(actStory.capstone.chapterId, actStory.capstone.anchorId)}
              >
                ★ {actStory.capstone.label}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table" style={{ fontSize: 13.2 }}>
            <thead>
              <tr>
                <th style={{ width: 130 }}>幕次</th>
                <th style={{ width: 185 }}>这一幕只追问一句话</th>
                <th>为什么接在上一幕后面？</th>
                <th>代表基与跨学科落地</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>第一幕 U01–U03</strong></td>
                <td>怎么定义“向量、测量与好视角”？</td>
                <td>打地基：建立内积、投影与换基语言</td>
                <td>三角/Legendre/Haar、I/Q、雷达匹配滤波</td>
              </tr>
              <tr>
                <td><strong>第二幕 U04–U07</strong></td>
                <td>有对称性时，好基从哪免费掉出来？</td>
                <td>不再瞎猜：靠群对称自动推出本征基</td>
                <td>Fourier、DFT/OFDM、DCT、Bessel/球谐</td>
              </tr>
              <tr>
                <td><strong>第三幕 U08–U10</strong></td>
                <td>加了边界或没对称时怎么退路？</td>
                <td>对称性失效后的体检与万能保底方案</td>
                <td>波导驻波、极点/Q 值、SVD/PCA/CMA</td>
              </tr>
              <tr>
                <td><strong>第四幕 U11–U15</strong></td>
                <td>有限算力与物理噪音的极限在哪？</td>
                <td>落地工程约束：采样、网格、正则与变焦</td>
                <td>sinc 栅瓣、FEM/MoM、DPSS、小波/CDMA</td>
              </tr>
              <tr>
                <td><strong>第五幕 U16–U20</strong></td>
                <td>线性彻底卡住，AI 如何升级“基”？</td>
                <td>合流收官：从固定基走向学基与方法论闭环</td>
                <td>RBF 核、MLP、CNN/GNN/TF、CS/PINN/FNO</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ marginBottom: 8 }}>
          贯穿这五幕的，是 <strong>7 条反复重逢的底层元思想（M1–M7）</strong>——你在不同章节里看到不同公式，其实都在重复调用这 7 张牌：
        </p>
        <div className="preface-meta-strip">
          {META_IDEAS.map((m) => (
            <span
              key={m.id}
              className="preface-meta-chip"
              style={{ borderColor: `${m.color}55`, background: `${m.color}12` }}
            >
              <strong style={{ color: m.color }}>{m.id} {m.name}</strong>：{m.tagline}
            </span>
          ))}
        </div>
      </div>

      {/* 03 学到最后能获得什么 */}
      <section className="prose">
        <h2>
          <span className="sec-num">03</span> 学完这本教材，你最后能获得什么？
        </h2>
        <p>
          我们不想让你合上页面只记住一堆名词，而是实打实带走四样能跟着你走进实验室、考研面试和研发岗位的硬能力：
        </p>
      </section>

      <div className="preface-outcomes">
        <div className="preface-outcome-card">
          <div className="preface-outcome-head">
            <Zap size={18} color="#4f46e5" />
            <h4>1. 一双跨学科“同构翻译眼”</h4>
          </div>
          <p>
            看到无线通信里的 OFDM、量子里的氢原子轨道、力学里的简正模或电路里的导纳矩阵，能立刻认出它们共用了哪一套基函数与方程骨架。
          </p>
          <button type="button" className="lab-btn" style={{ padding: '5px 11px', fontSize: 12.5 }} onClick={() => onSwitchMode('theater')}>
            先睹为快：⚡ 跨学科共基震撼馆
          </button>
        </div>

        <div className="preface-outcome-card">
          <div className="preface-outcome-head">
            <Compass size={18} color="#059669" />
            <h4>2. 一套《陌生系统五步解剖协议》</h4>
          </div>
          <p>
            面对没学过的新课题（LoRA、扩散去噪、脑电或故障诊断），不再发懵：按“定空间 → 找对称 → 查边界与谱 → 算自由度 → 诊断换基”五步拆解。
          </p>
          <button type="button" className="lab-btn" style={{ padding: '5px 11px', fontSize: 12.5 }} onClick={() => onSwitchMode('playbook')}>
            直达工具：五步方法论手册
          </button>
        </div>

        <div className="preface-outcome-card">
          <div className="preface-outcome-head">
            <Layers size={18} color="#d97706" />
            <h4>3. 一本 16 张“基函数选型身份证”</h4>
          </div>
          <p>
            不只知道怎么算，更清楚每套基<strong>擅长什么、什么时候亮红灯失效</strong>（例如 Gibbs 振铃、频谱泄漏、欠采样混叠、非正交病态与维数灾难）。
          </p>
          <button type="button" className="lab-btn" style={{ padding: '5px 11px', fontSize: 12.5 }} onClick={() => onSwitchMode('cards')}>
            翻阅卡片：16 张基函数身份证
          </button>
        </div>

        <div className="preface-outcome-card">
          <div className="preface-outcome-head">
            <Brain size={18} color="#0e7490" />
            <h4>4. 一套看穿现代 AI 的几何直觉</h4>
          </div>
          <p>
            亲手走完 MLP 非线性逐层降维、CNN 局部平移卷积、GNN 图谱滤波与 Transformer 动态注意力的几何与算术透视，明白“深度学习”本质上是在学基。
          </p>
          <button type="button" className="lab-btn" style={{ padding: '5px 11px', fontSize: 12.5 }} onClick={() => onSwitchMode('ai-lab')}>
            进入超级实验：AI 架构几何透视
          </button>
        </div>
      </div>

      {/* 04 阅读指南与三条路线 */}
      <section className="prose">
        <h2>
          <span className="sec-num">04</span> 怎么高效读完这本互动数字教材？
        </h2>
        <p>
          每一讲都配备了统一的学习脚手架：<strong>承前启后导读条</strong>（点按钮随时回看或预告）、
          <strong>3 步对照实验与 A vs B 对比表</strong>、带<strong>一键对比预设 + 实时现象解说条</strong>的核心实验室、
          <strong>关键细节与误区卡片</strong>、<strong>失效实验</strong>与<strong>日常工程实用案例</strong>；
          所有数学符号严格遵守国家标准 <strong>GB/T 3102.11</strong>（变量斜体，微分算子 <MathTex tex="\mathrm{d}" />、虚数单位 <MathTex tex="\mathrm{j}" />、自然底数 <MathTex tex="\mathrm{e}" /> 与矩阵转置 <MathTex tex="\mathrm{T}" /> 一律正体）。
        </p>
      </section>

      <div className="preface-paths">
        <div className="preface-path-card">
          <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>路线 A · 本科 / 零基础通读</div>
          <h4>按顺序打通关（推荐）</h4>
          <p>从 U01 一路顺读到 U20，每讲先点“一键对比预设”看现象，再回头读两行证明，体验最丝滑。</p>
          <div className="preface-path-pills">
            {['U01', 'U02', 'U03', 'U04', 'U10', 'U20'].map((id) => (
              <button key={id} type="button" className="context-jump-btn" onClick={() => onNavigateChapter(id)}>
                {id}
              </button>
            ))}
          </div>
        </div>

        <div className="preface-path-card">
          <div className="preface-pillar-tag" style={{ color: '#0f766e' }}>路线 B · 信号 · 通信 · 电磁</div>
          <h4>工程物理直通车</h4>
          <p>重点刷透对称性、波导边界、采样栅瓣、正则超分辨与模糊函数积分极限，每讲配有直观对比图。</p>
          <div className="preface-path-pills">
            {['U04', 'U05', 'U06', 'U07', 'U08', 'U11', 'U12', 'U14'].map((id) => (
              <button key={id} type="button" className="context-jump-btn next-btn" onClick={() => onNavigateChapter(id)}>
                {id}
              </button>
            ))}
          </div>
        </div>

        <div className="preface-path-card">
          <div className="preface-pillar-tag" style={{ color: '#7c3aed' }}>路线 C · AI 与算法工程</div>
          <h4>从线性代数直奔大模型</h4>
          <p>打完 SVD 与 PCA 的底子，直接切进核技巧、可学习基、CNN/GNN/Attention 与压缩感知/PINN。</p>
          <div className="preface-path-pills">
            {['U03', 'U10', 'U16', 'U17', 'U18', 'U19'].map((id) => (
              <button key={id} type="button" className="context-jump-btn" style={{ borderColor: 'rgba(124,58,237,0.35)', background: '#f5f3ff', color: '#6d28d9' }} onClick={() => onNavigateChapter(id)}>
                {id}
              </button>
            ))}
            <button type="button" className="context-jump-btn" style={{ borderColor: 'rgba(14,116,144,0.35)', background: '#ecfeff', color: '#0e7490' }} onClick={() => onSwitchMode('ai-lab')}>
              AI 透视馆
            </button>
          </div>
        </div>
      </div>

      <div className="insight-callout" style={{ marginTop: 22 }}>
        <Sparkles size={15} style={{ verticalAlign: -2, marginRight: 6, color: 'var(--math-accent)' }} />
        <strong>准备好了吗？</strong>读这本教材最好的姿势不是“把每行公式背下来”，而是<strong>大胆拉动滑块、故意把前提弄坏、看它什么时候失效</strong>。一旦你亲手把系统弄崩溃一次，你就永远不会忘记它的边界在哪。
      </div>

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onSwitchMode('graph')}>
          <Network size={15} /> 先逛全书同构图谱
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第〇章 · 序言与全书导论
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U01')}>
          正式启程：U01 函数也是向量 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
