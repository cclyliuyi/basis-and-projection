import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Box,
  Brain,
  CircleHelp,
  Compass,
  Layers,
  Network,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MathTex } from '../components/MathTex';
import { ACT_LABS, CHAPTERS, META_IDEAS } from '../data/curriculum';
import { QUESTION_GUIDES, guideHash } from '../data/questionGuides';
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
  onSwitchMode: (mode: 'cards' | 'playbook' | 'graph' | 'theater' | 'ai-lab' | 'lab-3d') => void;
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
}

const ACT_STORIES: ActStory[] = [
  {
    id: 1,
    shortLabel: '第一幕 · U01–U03',
    title: '坐标系、测量与视角',
    question: '怎么把函数当向量？怎么一步量出最优坐标？',
    why: '信号、通信、线性代数和量子力学各自有一套名词，但底层都在做同样的事：定义测量方向，从读数还原对象，再判断哪些差异被忽略了。',
    logicRole: '全书的共同语言层（对应 M1 表示 + M2 投影）。先把内积、正交投影、能量分解与换基讲清楚，后面每一讲只是在回答：换哪一套坐标系更省力？',
    weapons: '内积投影定理、Parseval 勾股能量守恒、Gram-Schmidt 正交化、匹配滤波器（Cauchy–Schwarz）、相似/酉换基对角化',
  },
  {
    id: 2,
    shortLabel: '第二幕 · U04–U07',
    title: '对称性怎样帮我们选基',
    question: '面对平移、循环、镜像与旋转，哪些不变结构能帮我们省力？',
    why: '函数空间无穷大，盲目试基效率极低。检查系统是否具备某种对称性，常常能先把相互耦合的问题拆成互不干扰的独立部分或不变子空间。',
    logicRole: '由人工选基升级为“对称 → 解耦”（对应 M3）。沿着平移、循环、镜像、旋转四种常见结构递进，串起信号与物理里最经典的四大变换；具体选定基向量还要结合算子与边界等条件。',
    weapons: '平移与复指数/傅里叶变换、循环与 DFT/OFDM、镜像与 DCT/JPEG、旋转与 Bessel/球谐。综合实验覆盖音视频压缩、传输故障与 3D 光照。',
  },
  {
    id: 3,
    shortLabel: '第三幕 · U08–U10',
    title: '边界、谱与无对称退路',
    question: '系统被边界框住，或者彻底没有对称性时怎么办？',
    why: '真实腔体、吉他弦、电路网络和数据矩阵往往带着边界或不规则形状。边界会筛出离散振动模式；即使所有模式长期衰减，短期内也可能因非正规耦合而瞬态放大。',
    logicRole: '从理想对称走向真实系统体检（对应 M4 谱）。先看边值问题与极点演化，再在看不出对称性时用 SVD/PCA 让算子或数据本身给出输入与输出的正交尺。',
    weapons: '边值问题与驻波、s/z 平面极点、非正规瞬态、奇异值分解与主成分分析。综合实验检查礼堂漏听、啸叫抑制与夜景降噪。',
  },
  {
    id: 4,
    shortLabel: '第四幕 · U11–U15',
    title: '采样、复原与时频取舍',
    question: '只能测有限个点时，哪些细节能算回来，物理极限在哪里？',
    why: '测点上的读数全对，两点之间仍可能藏着不同答案。反演放大细节的同时也会放大噪声，而时宽与带宽、主瓣与旁瓣之间存在绕不开的积分权衡。',
    logicRole: '从理想数学迈向有限预算的工程极限（对应 M5 自由度 + M6 守恒与权衡）。引入局部多尺度的小波与有限群码，为第五幕的非线性表示铺路。',
    weapons: '采样定理与 sinc/栅瓣、有限元弱式选基、奇异值与 Tikhonov 正则、DPSS、时频不确定性、Haar 小波与 Walsh 码。综合实验覆盖智驾雷达与影像复原。',
  },
  {
    id: 5,
    shortLabel: '第五幕 · U16–U20',
    title: '超越线性与方法论合流',
    question: '固定线性基遇上瓶颈后，现代 AI 怎样延续“选基与检验”？',
    why: '面对非线性流形、复杂图像、长程语义和偏微分方程，预先写死的线性基往往力不从心。核方法、神经网络、卷积、图网络、注意力与稀疏先验，其实都在用不同方式升级“基”和“约束”。',
    logicRole: '从固定基迈向升维核、可学习基与对称架构（对应 M7 超越线性），并在 U20 收束成可迁移到任何陌生课题的《五步解剖协议》与独立盲测验收。',
    weapons: '特征映射与核技巧、神经网络、CNN/GNN/Transformer 与 RoPE、压缩感知、PINN/FNO、独立盲测。综合实验审查修图泄漏并完成星点仪接线验收。',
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

  const haarPeak = haarDetail.map(Math.abs).indexOf(Math.max(...haarDetail.map(Math.abs)));

  // 预先指定两个频点和脉冲宽度，再从残差估计尖峰位置与幅度。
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

  return { xs, clean, noisy, specMag, haarTs, haarDetail, haarPeak, sparseRecon, fidelityPct, peakT };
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
  const lab = ACT_LABS.find(l => l.act === actStory.id)!;
  const guide = QUESTION_GUIDES.find(g => g.id === actStory.id)!;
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
        yLabel: '② 幅度谱 · 看哪些频率突出',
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
        yLabel: '③ Haar 细节 · 相邻两点的差异',
      });
      const bw = Math.max(2.5, (r2.width / absD.length) * 0.72);
      absD.forEach((v, m) => {
        const t = STARTER_DATA.haarTs[m];
        const isSpike = m === STARTER_DATA.haarPeak;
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
        yLabel: `④ 重建 · 拟合度 ${STARTER_DATA.fidelityPct.toFixed(1)}%`,
      });
      drawCurve(ctx2, STARTER_DATA.xs, STARTER_DATA.clean, mx2, my2, COLORS.signal, { lineWidth: 1.8, dashed: true });
      drawCurve(ctx2, STARTER_DATA.xs, STARTER_DATA.sparseRecon, mx2, my2, COLORS.proj, { lineWidth: 2.3 });
    }
  }, [lens, width]);

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U00 · 序言与全书导读</span>
          <span className="meta-chip purple">五幕 20 讲 · 7 大元思想</span>
          <span className="meta-chip green">互动实验 · 双路线自学</span>
        </div>
        <h1 className="chapter-title">基与投影：换一把尺子，看穿信号、物理与 AI 的共同骨架</h1>
        <p className="chapter-subtitle">
          傅里叶变换、特征值、匹配滤波、波导模式、球谐函数、小波、SVD/PCA，还有核方法、CNN、GNN 与 Transformer 注意力——
          它们平时散落在十几门课里，各自背一套术语。这本书把外壳剥掉，露出底下共同的一套思路：
          <strong>选一套好基，做投影测量，用残差与反例检验结论。</strong>
          花两分钟看完这页前言，再去左侧目录挑你想进的章节或实验。
        </p>
      </header>

      {/* 首屏导览：先说明左侧目录怎么用，再给出三条清晰入口 */}
      <section className="preface-start-box" aria-label="如何开始阅读">
        <div className="preface-start-head">
          <strong>不知从哪点起？先看左侧目录结构</strong>
          <span>左侧自上而下是「序言导读」「五幕问题导学」「U01–U20 正文」「★ 进阶实验」，上方是 7 个全局工具与搜索（Ctrl+K）。</span>
        </div>
        <div className="preface-start-grid">
          <div className="preface-start-card" style={{ borderTopColor: '#0f766e' }}>
            <div className="preface-pillar-tag" style={{ color: '#0f766e' }}>
              <CircleHelp size={13} style={{ verticalAlign: -2, marginRight: 4 }} />问题导学路线 · 零基础
            </div>
            <h4>边猜边做，从直觉长出概念</h4>
            <p>
              无需先学微积分和线性代数。从最直观的四格亮度小实验出发，亲手猜、算、找反例，一路走到独立验收。
            </p>
            <div className="preface-start-actions">
              <a className="lab-btn primary" href={guideHash(QUESTION_GUIDES[0])}>
                进入第一幕 · 问题导学 <ArrowRight size={14} />
              </a>
              <a className="lab-btn" href="#/notebook">我的手记</a>
            </div>
          </div>

          <div className="preface-start-card" style={{ borderTopColor: '#2563eb' }}>
            <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>
              <BookOpen size={13} style={{ verticalAlign: -2, marginRight: 4 }} />正文 20 讲路线 · 系统精读
            </div>
            <h4>查推导、玩反例、看工程案例</h4>
            <p>
              适合有工科、物理或编程基础的读者。按五幕 20 讲精读证明与实验，也可以直接从左侧目录点进任意 U 编号章节。
            </p>
            <div className="preface-start-actions">
              <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U01')}>
                从 U01 函数也是向量开始 <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="preface-start-card" style={{ borderTopColor: '#7c3aed' }}>
            <div className="preface-pillar-tag" style={{ color: '#7c3aed' }}>
              <Zap size={13} style={{ verticalAlign: -2, marginRight: 4 }} />全景与超级实验 · 先看大场面
            </div>
            <h4>一眼看清跨学科共基奇迹</h4>
            <p>
              想先感受同一套数学如何同步驱动原子轨道、5G 天线、音视频压缩与现代 AI 架构，可以直接打开两个全局体验馆。
            </p>
            <div className="preface-start-actions">
              <button type="button" className="lab-btn" onClick={() => onSwitchMode('theater')}>
                <Zap size={14} /> 跨学科共基震撼馆
              </button>
              <button type="button" className="lab-btn" onClick={() => onSwitchMode('ai-lab')}>
                <Brain size={14} /> AI 架构几何透视
              </button>
              <button type="button" className="lab-btn" onClick={() => onSwitchMode('lab-3d')}>
                <Box size={14} /> 3D 空间几何实验室
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 01 这本书讲什么 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 这本书讲什么？三条贯穿全书的底层观念
        </h2>
        <p>
          传统教材常按学科分地盘：信号课讲卷积，电磁场讲波导，量子课讲波函数，AI 课讲注意力。学完之后每门课都像一座孤岛。
          这本教材换一条线索——只要剥开名词外壳，它们都在反复使用下面三句话：
        </p>
      </section>

      <div className="preface-pillars">
        <div className="preface-pillar-card" style={{ borderTopColor: '#2563eb' }}>
          <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>观念 1 · 视角</div>
          <h4>万物皆向量，选基即选视角</h4>
          <p>
            一段音频、一张照片、一道电磁场或一条特征表示，都可以写进向量空间。很多看似棘手的问题，换一套坐标系就立刻解耦。
          </p>
        </div>
        <div className="preface-pillar-card" style={{ borderTopColor: '#059669' }}>
          <div className="preface-pillar-tag" style={{ color: '#059669' }}>观念 2 · 动作</div>
          <h4>内积即测量，投影即逼近与检验</h4>
          <p>
            内积用模板量出某个方向的读数；选定允许的形状后，正交投影给出平方误差最小的重建，再用残差与同读数反例检查遗漏。
          </p>
        </div>
        <div className="preface-pillar-card" style={{ borderTopColor: '#7c3aed' }}>
          <div className="preface-pillar-tag" style={{ color: '#7c3aed' }}>观念 3 · 演进</div>
          <h4>对称指路，边界定谱，线性卡住就学基</h4>
          <p>
            有对称性时先分出不变子空间，加边界条件筛出离散谱，无对称就用 SVD 兜底；线性表达受限时，再升维用核、小波与神经网络学基。
          </p>
        </div>
      </div>

      {/* 02 全书逻辑架构：五幕递进（上移到实验之前） */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 全书怎么排？五幕 20 讲全景地图
        </h2>
        <p>
          五幕各自从前一幕没解决的问题出发。点开任意一幕，查看这一幕要回答的核心问题，以及直达问题导学、正文和综合实验的入口。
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
              <a className="context-jump-btn" href={guideHash(guide)}>{guide.name}问题导学 · {guide.subject}</a>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>本幕正文</span>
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
                onClick={() => onNavigateAnchor(lab.chapterId, lab.anchorId)}
              >
                ★ 进阶实验 · {lab.short}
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
                <td>平移、反射或旋转后，什么保持不变？</td>
                <td>检验交换关系，找出独立方向或不变子空间</td>
                <td>Fourier、DFT/OFDM、DCT、Bessel/球谐</td>
              </tr>
              <tr>
                <td><strong>第三幕 U08–U10</strong></td>
                <td>哪种形状能振，怎样追踪，又怎样测到它？</td>
                <td>查边界、分开短期与长期，按测量目标选基</td>
                <td>弦和声场、极点、奇异值、PCA 与低秩逼近</td>
              </tr>
              <tr>
                <td><strong>第四幕 U11–U15</strong></td>
                <td>要测多少点？丢掉的细节还能找回来吗？</td>
                <td>构造同读数的反例，检查误差、尺度与复验结果</td>
                <td>采样、网格、DPSS、时频下界与小波</td>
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

      {/* 03 5 秒开胃交互实验：同一信号四副眼镜 */}
      <section className="prose">
        <h2>
          <span className="sec-num">03</span> 直观体验：同一份信号，换四把“尺子”看到什么？
        </h2>
        <p>
          下面是一段 128 个采样点的混合信号，里面藏着两股持续周期振动、一处短暂尖峰和模拟干扰。点切换按钮，感受一下：
          <strong>数据一个数都没变，只是换了“基函数眼镜”，看见的信息就完全不同。</strong>
        </p>
      </section>

      <div className="lab-card" id="u00-lens-demo" style={{ marginTop: 14 }}>
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge" style={{ background: '#4f46e5' }}>对照实验</span>
            <h4 className="lab-title">同一份记录，怎样找频率，又怎样找突变？</h4>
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
                <strong>先从原始记录猜。</strong>两张图画的是同一串 128 个数。里面叠加了两条周期波、一处短暂的尖峰和模拟干扰。试着估计哪一段变化最快，再切换到小波视角。
              </>
            ) : lens === 'fourier' ? (
              <>
                <strong>在幅度谱里找频率。</strong>两根绿柱对应一秒内振动 3 次和 9 次的成分。这张图只画部分频点的幅度，难以读出尖峰时刻。完整傅里叶系数还保留相位，可以还原原始记录。
              </>
            ) : lens === 'wavelet' ? (
              <>
                <strong>用相邻差找突变。</strong>把相邻两点相减再除以 √2，红柱标出绝对值最大的一对，中点在 <code>t ≈ {STARTER_DATA.haarTs[STARTER_DATA.haarPeak].toFixed(3)}</code> 秒。与预设峰顶 0.68 秒比较，变化最快的位置和最高点相同吗？
              </>
            ) : (
              <>
                <strong>对照已知的干净信号。</strong>预先选定 3、9 两个频点，估计四个正余弦系数。再从残差估计尖峰位置（{STARTER_DATA.peakT.toFixed(3)} 秒）和幅度，脉冲宽度事先给定。这里的拟合度为 <strong>{STARTER_DATA.fidelityPct.toFixed(1)}%</strong>，按 1 减去误差平方和与干净信号平方和的比值计算。真实测量可能没有这样的参照。
              </>
            )}
          </div>
        </div>
      </div>

      {/* 04 学完能带走什么 & 三条推荐路线 */}
      <section className="prose">
        <h2>
          <span className="sec-num">04</span> 学完能带走什么？与三条推荐路线
        </h2>
        <p>
          合上这本教材后，希望你带走的不只是一堆变换名字，而是四样在实验室、面试和工程排查中都能立刻用上的能力：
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

      <section className="prose" style={{ marginTop: 14 }}>
        <p>
          想从一个现象动手入门，点左侧每幕的<strong>问题导学</strong>；想查推导证明或按章通读，点左侧的 <strong>U 编号</strong>；两条路线完全独立，随时互跳。
          正文公式用斜体表示变量，用正体表示微分算子 <MathTex tex="\mathrm{d}" />、虚数单位 <MathTex tex="\mathrm{j}" />、自然底数 <MathTex tex="\mathrm{e}" /> 与矩阵转置 <MathTex tex="\mathrm{T}" />。
        </p>
      </section>

      <div className="preface-paths">
        <div className="preface-path-card">
          <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>路线 A · 零基础互动上手</div>
          <h4>从问题导学走到独立验收</h4>
          <p>无需先学高等数学。先在第一幕用简单数字理解投影与换基，再沿着平移对称、鼓面振动、采样话筒与核方法/神经网络一路做实验，最后独立完成盲测验收。</p>
          <div className="preface-path-pills">
            {QUESTION_GUIDES.map(g => (
              <a key={g.id} href={guideHash(g)} className="context-jump-btn">
                {g.name} · {g.subject}
              </a>
            ))}
            <a href="#/notebook" className="context-jump-btn">我的手记</a>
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
        <strong>带走一个检验办法。</strong>每次看到重建结果，都先挑一个自己在意的细节。试着改变这个细节，同时保持读数不变。若能做到，下一步就是说明需要补测什么。
      </div>

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onSwitchMode('graph')}>
          <Network size={15} /> 先逛全书同构图谱
        </button>
        <div className="preface-footer-actions">
          <a className="lab-btn" href={guideHash(QUESTION_GUIDES[0])}>
            <CircleHelp size={15} /> 第一幕 · 问题导学
          </a>
          <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U01')}>
            U01 · 函数也是向量 <ArrowRight size={15} />
          </button>
        </div>
      </footer>
    </article>
  );
};
