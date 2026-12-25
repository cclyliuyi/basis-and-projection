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
  { level: 'L1', question: '把同一个脉冲在时间上缩到一半，频率标准差怎么变？', hint: <>由傅里叶伸缩性质，频率标准差变为两倍。换一种形状，乘积也可改变，但不能小于 <MathTex tex="1/2" />（用角频率）。</> },
  { level: 'L2', question: '哪个脉冲能取到等号？', hint: <>中心化后，取等要求导数和 t 倍原函数成固定负比例。解出来是高斯脉冲。</> },
  { level: 'L3', question: '雷达模糊函数的积分固定，能改的是什么？', hint: <>用普通频率时，积分 <MathTex tex="\iint|\chi(\tau,\nu)|^2\,\mathrm{d}\tau\,\mathrm{d}\nu=E^2" />。能量 E 给定后，可按任务重新分配主瓣、旁瓣与耦合。</> },
  { level: 'L4', question: '匹配极限与时频下界有什么共同点？', hint: <>都要求先写清约束和度量。一个限制特定负载与匹配网络的带宽表现，另一个给出时间、频率能量标准差的乘积下界。两者的乘积或积分不必处处取等。</> },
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
          同一个窗怎样兼顾短响与音高？<strong>先用标准差算时频下界，再区分下界、守恒等式和依赖模型的设计限制。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U14" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 亲手捏一只气球：左右拖动脉冲紫点</h2>
        <p>
          若每秒振动 f 圈，频率是 f Hz，角频率就是 ω=2πf。矩形窗在特定频率可以实现零串音，远处的频谱尾巴却很长。比较它与平滑的高斯窗，看宽度的定义为什么重要。
        </p>
        <p>
          左图拖动紫色手柄，先保持形状只改时长，再换形状。对同一波形做时间伸缩，频谱会按相反比例伸缩。改形状时，宽度乘积也可以变。
        </p>
      </section>

      <SqueezeBalloonHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 海森堡不确定性原理：三行分部积分就能证透！</h2>
        <p>
          这里证明傅里叶变换的时频不确定性。先将窗函数归一化，再移时、调频，把时间和频率的能量中心移到零。假设两边的能量二阶矩都有限。以下先对光滑且足够快衰减的函数推导，一般情形可用逼近得到。
        </p>
      </section>

      <ProofBox title="Cauchy–Schwarz + 分部积分完整证明 Δt · Δω ≥ 1/2">
        <div className="proof-step"><strong>1. 设单位能量 <MathTex tex="\|f\|_2 = 1" /> 且均值居中，</strong>由 Parseval 知 <MathTex tex="\Delta\omega = \|f'\|_2" />。</div>
        <div className="proof-step">
          <strong>2. 先算内积的实部。</strong>对复函数，<MathTex tex="(|f|^2)'=2\,\mathrm{Re}(f\overline{f'})" />。分部积分时边界项为零。
          <MathTex display tex="2\,\mathrm{Re}\int t f\overline{f'}\,\mathrm{d}t=\int t(|f|^2)'\,\mathrm{d}t=-\int |f|^2\,\mathrm{d}t=-1." />
          <strong>3. 比较长度。</strong>由 Cauchy–Schwarz 不等式，
          <MathTex display tex="\Delta t\,\Delta\omega=\|tf\|_2\|f'\|_2\geq|\langle tf,f'\rangle|\geq|\mathrm{Re}\langle tf,f'\rangle|=\tfrac12." />
        </div>
        <div className="proof-step">
          <strong>4. 检查等号。</strong>两次不等式同时取等要求 <MathTex tex="f'=-ctf" />，c 为正实数。积分得 <MathTex tex="f(t)=A\mathrm{e}^{-ct^2/2}" />。移回时间和频率中心，仍是高斯包络。用 Hz 表示时 <MathTex tex="\Delta t\,\Delta f\ge 1/(4\pi)" />。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：Gabor 原子与生物视觉皮层 V1">
        <p>
          既然高斯包络在时频平面占的砖块面积最小（恰好 1/2），给它乘上载波 <MathTex tex="\mathrm{e}^{\mathrm{j}\omega t}" /> 就得到 <strong>Gabor 原子</strong>。有趣的是，大脑视觉皮层 V1 神经元和 CNN 浅层滤波器都会自发长成 Gabor 模样！
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：悬停探测雷达模糊函数“只能挪不能灭”</h2>
        <p>
          既然总模糊体积（或总频谱泄漏能量）消灭不掉，那顶尖雷达和信号工程师靠什么吃饭？靠的是<strong>“精准搬家”</strong>！
          切换下面的矩形脉冲、线性调频（LFM）和巴克码，盯紧右上角那个纹丝不动的“总体积仪表盘”——好波形只是把主峰脚下碍事的肥肉铲平，摊薄铺到远处低矮的旁瓣草坪上；下方的加窗实验室也是一样，用汉宁/Blackman 窗稍微放宽半格主瓣，就能换回旁瓣暴降 40 dB 的清净天空！
        </p>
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
        <p>
          每条物理天花板底下都刻着一行小字前提。电小天线的 Chu 极限和宽带匹配的 Bode–Fano 极限，靠的是<strong>“无源 + 线性 + 时不变 + 因果”</strong>四根柱子。
          如果你在天线端口接上一个自带电池供电的有源负电容/负电感电路（非 Foster 电路），或者用高速电子开关做时变调制，相当于悄悄抽掉了“无源”或“时不变”这根柱子，带宽确实能跳出旧天花板——但宇宙依然公平，你立刻得在额外功耗、有源热噪声和极点起振风险（U09）上补交学费！
        </p>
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
