import React from 'react';
import { U14CaseLab } from '../components/cases/Act4Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { ChuBodeFailureLab } from '../components/u14/ChuBodeFailureLab';
import { SqueezeBalloonHook } from '../components/u14/SqueezeBalloonHook';
import { UncertaintyAmbiguityLab } from '../components/u14/UncertaintyAmbiguityLab';
import { WindowLeakageLab } from '../components/u14/WindowLeakageLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U14ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么“捏扁”一个时间脉冲，它的频谱一定会反过来“变胖”？', hint: <>尖锐短脉冲必须靠大量高频余弦一起在中心叠加、在两边抵消才拼得出来——这就是不确定性下界 <MathTex tex="\Delta t\cdot\Delta\omega \ge 1/2" />。</> },
  { level: 'L2', question: '哪种波形刚好卡在 1/2 的理论最省下界上？', hint: <><strong>高斯脉冲</strong> <MathTex tex="\mathrm{e}^{-t^2/(2\sigma^2)}" />，因为它是傅里叶变换的不动点（变换后还是高斯）。</> },
  { level: 'L3', question: '雷达 Woodward 模糊函数总体积守恒说明了什么设计哲学？', hint: <>总模糊面积等于能量平方 <MathTex tex="E^2" />，永远消灭不了——设计波形（LFM、巴克码）只能把模糊“搬到你不关心的地方”。</> },
  { level: 'L4', question: 'Bode–Fano 宽带匹配极限跟海森堡不确定性原理有什么共同点？', hint: <>全都是“守恒积分预算”！一个锁住时宽×带宽，一个锁住全频段反射系数对数积分——把带内做平，带外必定翘起来。</> },
  { level: 'L5', question: '有没有办法合法“绕开”Chu 或 Bode–Fano 极限？', hint: <>可以换前提！加电源做有源非 Foster 电路，或采用时变开关匹配网络，就能跳出无源 LTI 铁笼，但需付出噪声、功耗与稳定性代价。</> },
];

export const U14Chapter: React.FC<U14ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b13 = BASIS_CARDS.find((c) => c.id === 'B13');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U14 · 第四幕</span>
          <span className="meta-chip green">M6 守恒与权衡</span>
          <span className="meta-chip purple">Step 4 · 物理天花板</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">不确定性与积分约束</h1>
        <p className="chapter-subtitle">
          工程设计从来不是“彻底消灭模糊”，而是在宇宙锁死的积分预算里腾挪搬家：
          <strong>压扁这头，那头一定鼓起来！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U14" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 亲手捏一只气球：左右拖动脉冲紫点</h2>
      </section>

      <SqueezeBalloonHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 海森堡不确定性原理：三行分部积分就能证透！</h2>
      </section>

      <ProofBox title="Cauchy–Schwarz + 分部积分完整证明 Δt · Δω ≥ 1/2">
        <div className="proof-step"><strong>1. 设单位能量 <MathTex tex="\|f\|_2 = 1" /> 且均值居中，</strong>由 Parseval 知 <MathTex tex="\Delta\omega = \|f'\|_2" />。</div>
        <div className="proof-step">
          <strong>2. 写出 Cauchy–Schwarz 不等式并用分部积分：</strong>
          <MathTex display tex="\Delta t \cdot \Delta\omega = \|t f(t)\|_2 \|f'(t)\|_2 \ge \left|\mathrm{Re}\int_{-\infty}^{\infty} t f(t) f'^*(t)\,\mathrm{d}t\right| = \frac{1}{2}\left|\int_{-\infty}^{\infty} t \frac{\mathrm{d}}{\mathrm{d}t}|f(t)|^2\,\mathrm{d}t\right| = \frac{1}{2}\int_{-\infty}^{\infty}|f(t)|^2\,\mathrm{d}t = \frac{1}{2}" />
        </div>
        <div className="proof-step"><strong>3. 取等条件：</strong>当且仅当 <MathTex tex="f'(t) = -c t f(t)" />，解出来正是<strong>高斯脉冲</strong> <MathTex tex="\mathrm{e}^{-ct^2/2}" />！</div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：Gabor 原子与生物视觉皮层 V1">
        <p>
          既然高斯包络在时频平面占的砖块面积最小（恰好 1/2），给它乘上载波 <MathTex tex="\mathrm{e}^{\mathrm{j}\omega t}" /> 就得到 <strong>Gabor 原子</strong>。有趣的是，大脑视觉皮层 V1 神经元和 CNN 浅层滤波器都会自发长成 Gabor 模样！
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：悬停探测雷达模糊函数“只能挪不能灭”</h2>
      </section>

      <GuidedContrastCard chapterId="U14" />

      <UncertaintyAmbiguityLab />

      <WindowLeakageLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>互相牵制的一对量</th><th>锁死预算的物理定理</th></tr></thead>
            <tbody>
              <tr><td><strong>时频 / 量子力学</strong></td><td>时间 <MathTex tex="\Delta t" /> vs 频率 <MathTex tex="\Delta\omega" /></td><td>海森堡下界 <MathTex tex="\ge 1/2" /></td></tr>
              <tr><td><strong>雷达波形设计</strong></td><td>测距精度 vs 测速精度</td><td>Woodward 体积守恒 <MathTex tex="= E^2" /></td></tr>
              <tr><td><strong>小天线 / 匹配电路</strong></td><td>体积 <MathTex tex="ka" /> vs 工作带宽</td><td>Chu 极限与 Bode–Fano 积分</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U14" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效与破局：小天线 Chu 极限与非 Foster 电路</h2>
      </section>

      <ChuBodeFailureLab />

      <FailureResolutionDrawer chapterId="U14" onNavigateChapter={onNavigateChapter} />

      <U14CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b13 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b13.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b13.id} · {b13.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b13.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b13.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b13.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b13.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U13')}><ArrowLeft size={15} /> 上一讲：U13 自由度与信息</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 14 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U15')}>下一讲：U15 局部与多尺度基 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
