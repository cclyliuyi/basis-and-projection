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
import { ACT_LABS, CHAPTERS, META_IDEAS, PREFACE_TITLE } from '../data/curriculum';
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
  onSwitchMode: (mode: 'cards' | 'playbook' | 'graph' | 'theater' | 'ai-lab') => void;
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
    why: '四格照片只留两个数时，原始细节会丢失。用哪些方向去量、怎样从读数恢复、依据哪种误差评价结果，是三件需要分开考虑的事。',
    logicRole: '从向量和内积出发，先验证最近的重建，再比较同一个对象在不同坐标中的形状。',
    weapons: '内积投影定理、Parseval 勾股能量守恒、Gram-Schmidt 正交化、匹配滤波器（Cauchy–Schwarz）、相似/酉换基对角化',
  },
  {
    id: 2,
    shortLabel: '第二幕 · U04–U07',
    title: '对称性怎样帮我们选基',
    question: '四格照片右移一格，原来的左右读数去哪了？',
    why: '左右从 8 变成 0，两端却从 0 变成 8。把两项合成指针，能不能给每一种平移找到简单的乘法规则？',
    logicRole: '亲自检验机器的线性和平移对称，再从四种闭合的走法找到傅里叶基。换成镜面、圆膜和球面，检查还需哪些条件。',
    weapons: '平移与复指数、DFT 与循环前缀、镜像与 DCT、圆膜与球谐。综合实验检验同预算压缩、传输故障和采样混叠。',
  },
  {
    id: 3,
    shortLabel: '第三幕 · U08–U10',
    title: '边界、演化与选基',
    question: '给鼓面多加一道固定圈，哪些形状还能原样振动？',
    why: '同样的旋转对称，换一条边界就会筛掉一些形状。即使能判定每个模式最终会衰减，下一拍的总读数仍可能放大。',
    logicRole: '从固定圈走到弦的两种端点，再用两支探头算份数、追踪翻面和增长。把输入转一圈，找到最长和最短的输出，给输入、输出各配一组尺。',
    weapons: '边值问题、驻波、极点、非正规瞬态、奇异值分解与主成分分析。综合实验检查礼堂漏听、夜景判灯和验管报告。',
  },
  {
    id: 4,
    shortLabel: '第四幕 · U11–U15',
    title: '采样、复原与时频取舍',
    question: '两支话筒能分清两种振动。多出第三种，在哪里再量一次？',
    why: '测点全对，两点之间仍可能有不同答案。把读数放大能看清细节，也会放大误差。有些变化连一个痕迹都没留下。',
    logicRole: '从声场布点和丢失的一拍出发，区分插值、方程和补测。用两盏灯检查复原的证据，再给短响和慢变化配不同长度的尺。',
    weapons: '采样定理与 sinc、有限元、奇异值与正则化、DPSS、时频不确定性、Haar 小波与 Walsh 码。验车后，独立审查一份灯光记录。',
  },
  {
    id: 5,
    shortLabel: '第五幕 · U16–U20',
    title: '超越线性与方法论合流',
    question: '只看总和会漏掉什么？什么时候换一种打分就够，什么时候非得重新量？',
    why: '从第四幕验灯留下的半差出发，试着让两端报警、中间安静。再去学折点、移动亮斑、读日志。面对只有三路读数的装置，亲手构造两份同样稀疏的解。',
    logicRole: '先查可用信息，再选表示、训练和检验。审查高分修图程序后，独立为天文馆的星点仪接线，给出经得起误差检验的结论。',
    weapons: '特征映射与核技巧、神经网络、卷积与注意力、压缩感知、物理约束、独立盲测。进阶可继续探索随机傅里叶特征、GNN、RoPE、PINN 和 FNO。',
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
          <span className="meta-chip blue">U00 · 序言与导论</span>
          <span className="meta-chip purple">全书总纲</span>
          <span className="meta-chip green">五幕 20 讲 · 7 大元思想</span>
        </div>
        <h1 className="chapter-title">{PREFACE_TITLE}</h1>
        <p className="chapter-subtitle">
          两张照片的四格亮度分别为 (2, 4, 6, 8) 和 (8, 6, 4, 2)，平均都是 5。改算右两格之和减左两格之和，读数就成了 8 和 −8。
          <strong>一把尺子能区分什么，又把哪些差异当成了零？</strong>带着这句话，来读一段有 128 个采样点的信号。
        </p>
      </header>

      {/* 01 核心观念 + 5 秒直觉体验 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 换个问题，先做哪三个决定？
        </h2>
        <p>
          假如这是一台机器振动一秒钟的记录。工程师要找持续振动的频率，巡检员要知道哪一刻发生冲击。
          他们拿着同一列数，应该画同一张图吗？先选一个问题，再到实验里检查你的判断。
        </p>
      </section>

      <div className="preface-pillars">
        <div className="preface-pillar-card" style={{ borderTopColor: '#2563eb' }}>
          <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>观念 1 · 视角</div>
          <h4>一格代表什么？</h4>
          <p>
            照片按位置排，每格记亮度。振动按时间排，每格记振幅。把测到的量、单位和顺序说清楚，才能把记录当作向量来算。
          </p>
        </div>
        <div className="preface-pillar-card" style={{ borderTopColor: '#059669' }}>
          <div className="preface-pillar-tag" style={{ color: '#059669' }}>观念 2 · 动作</div>
          <h4>希望哪种变化能被读到？</h4>
          <p>
            左减右加消掉了共同亮度。测持续振动可以拿一条正弦作模板，找突变可以比较相邻两点。换模板前，先预测它会忽略什么。
          </p>
        </div>
        <div className="preface-pillar-card" style={{ borderTopColor: '#7c3aed' }}>
          <div className="preface-pillar-tag" style={{ color: '#7c3aed' }}>观念 3 · 演进</div>
          <h4>怎样判断重建够好？</h4>
          <p>
            指定可用的形状后，正交投影让误差平方和最小。如果只关心是否发生过冲击，还要检查峰值和时间。可以用两份读数相同的记录考验结论。
          </p>
        </div>
      </div>

      {/* 5 秒开胃交互实验：同一信号四副眼镜 */}
      <div className="lab-card" id="u00-lens-demo" style={{ marginTop: 18 }}>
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

      {/* 02 全书逻辑架构：五幕递进 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 全书逻辑架构：五幕 20 讲为什么要这样排？
        </h2>
        <p>
          这五幕各自从前一幕没解决的问题出发。点开一幕，可以查看需要解决的问题、用到的方法和对应的综合实验。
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
          想从一个现象开始，点每幕的<strong>问题导学</strong>，先猜、动手、再换题检验。
          想查证明或按章通读，点目录里的 <strong>U 编号</strong>。正文中的上一讲和下一讲沿章节顺序翻页，星号直达该幕的进阶实验。
          两条路线都能单独走。做过的导学实验可以在<strong>我的手记</strong>里回看。
        </p>
        <p>
          正文配有对照实验、推导、误区辨析和工程案例。公式用斜体表示变量，用正体表示微分算子 <MathTex tex="\mathrm{d}" />、虚数单位 <MathTex tex="\mathrm{j}" />、自然底数 <MathTex tex="\mathrm{e}" /> 与矩阵转置 <MathTex tex="\mathrm{T}" />。
        </p>
      </section>

      <div className="preface-paths">
        <div className="preface-path-card">
          <div className="preface-pillar-tag" style={{ color: '#2563eb' }}>路线 A · 会算平均数就能开始</div>
          <h4>从一张照片到一次独立验收</h4>
          <p>从四格照片算投影、换基。平移一格找出傅里叶基，再从鼓面走向振动模式、稳定性和 SVD。到礼堂布置话筒，追查采样和复原的限度，动手造小波。从验灯走向核方法、神经网络和压缩感知。最后审查 AI 修图，给星点仪接线，导出自己的实验方案。</p>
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
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第〇章 · 序言与全书导论
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U01')}>
          U01 · 函数也是向量 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
