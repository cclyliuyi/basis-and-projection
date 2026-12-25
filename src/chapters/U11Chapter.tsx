import React from 'react';
import { U11CaseLab } from '../components/cases/Act4Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { AliasingFailureLab } from '../components/u11/AliasingFailureLab';
import { SamplingGratingLab } from '../components/u11/SamplingGratingLab';
import { WagonWheelHook } from '../components/u11/WagonWheelHook';
import { BASIS_CARDS } from '../data/basisCards';

interface U11ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '电影里车轮倒转，跟阵列的半波长间距有什么关系？', hint: <>相位每多转一整圈读数不变。时间上可有不同的转速给出相同快照，空间上可有两个方向给出相同阵元相位。是否出现栅瓣还要看扫描角。</> },
  { level: 'L2', question: '如果采样率 fs = 100 Hz，输入一个 75 Hz 的余弦波，采样后看起来像多少 Hz？', hint: <><MathTex tex="100 - 75 = 25\;\mathrm{Hz}" />，这就是混叠折叠。</> },
  { level: 'L3', question: '为什么说“理想低通重建”其实就是把采样值当系数，往 sinc 正交基上展开？', hint: <>移位 sinc 函数族在带限空间里两两正交，且在采样点满足 <MathTex tex="\mathrm{sinc}(k-n)=\delta_{kn}" />，所以系数直接就是采样值本身！</> },
  { level: 'L4', question: '有限元和 FDTD 网格跟采样定理有什么关系？', hint: <>网格也在空间取点。即使没有空间混叠，离散方程也可能给出错误的波速。每波长多少点要按离散格式、传播距离和误差要求做收敛检查。</> },
  { level: 'L5', question: '不带限或采样预算不够怎么办？', hint: <>先确定要保留的频带，在采样前滤去带外分量。若还有可靠的稀疏先验且测量能区分这些候选，再看 U19 的压缩感知。只有稀疏性也分不开同一串样本对应的两种单音。</> },
];

export const U11Chapter: React.FC<U11ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b11 = BASIS_CARDS.find((c) => c.id === 'B11');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U11 · 第四幕</span>
          <span className="meta-chip green">M5 自由度 · M4 谱</span>
          <span className="meta-chip purple">Step 4 · 算自由度与天花板</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">采样：时间与空间</h1>
        <p className="chapter-subtitle">
          礼堂里若只有三种已知的振动形状，可以用三条独立读数解出它们的份数。若要恢复一段连续的声音，又该隔多久量一次？<strong>当频带已知、采样够密时，为什么每个读数恰好是一个移位 sinc 的份数？</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U11" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先玩一台频闪仪：亲眼看车轮倒转与冻住</h2>
        <p>
          欢迎来到第四幕！前三幕我们在优雅的连续积分和理想矩阵里畅游，但只要你想把算法装进手机芯片、雷达处理器或电脑仿真软件，就必须迈过一道铁门槛：<strong>计算机装不下无穷多个连续点，它只能每隔一小段时间（或一小段距离）咔嚓拍一张离散快照。</strong>
        </p>
        <p>
          直觉很容易骗你说：“每隔 <MathTex tex="T_{\mathrm{s}}" /> 秒才采一个点，中间没看的那段波形岂不是永远丢掉了？”
          下面的车轮每秒转 2 圈，四根相同的辐条让图案每秒重复 8 次。比较 7、8、16 和 20 FPS。相邻两帧，哪一次会恰好差半格，让顺转和倒转无法区分？
        </p>
      </section>

      <WagonWheelHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 泊松求和：为什么采样点就是 sinc 基系数？</h2>
        <p>
          如果信号由有限个已知的周期模板叠成，一个周期内足够多的独立读数就能确定各自的份数。现在去掉周期假设，改用<strong>整条双向、等距、无噪的样本序列</strong>。设信号有有限能量，频谱支撑在 <MathTex tex="[-2\pi B,2\pi B]" />，取 <MathTex tex="f_{\mathrm{s}}=1/T_{\mathrm{s}}>2B" />。这也避开了纯正弦恰在临界频率时的相位歧义。
        </p>
      </section>

      <ProofBox title="泊松求和与移位 sinc 正交基重建（零跳步）">
        <div className="proof-step">
          <strong>1. 时域采样 = 乘以冲激串：</strong><MathTex tex="f_{\mathrm{s}}(t)=f(t)\sum_n \delta(t-nT_{\mathrm{s}})" />。频域变成周期复制叠加（间隔 <MathTex tex="\omega_{\mathrm{s}}=2\pi/T_{\mathrm{s}}" />）：
          <MathTex display tex="F_{\mathrm{s}}(\omega) = \frac{1}{T_{\mathrm{s}}}\sum_{k=-\infty}^{\infty} F(\omega - k\omega_{\mathrm{s}})" />
        </div>
        <div className="proof-step">
          <strong>2. 选出中央副本。</strong>频谱副本相隔 <MathTex tex="\omega_{\mathrm{s}}" />，互不重叠。在 <MathTex tex="|\omega|\leq\pi/T_{\mathrm{s}}" /> 内乘以 <MathTex tex="T_{\mathrm{s}}" />，区间外置零。这个滤波器的冲激响应是 <MathTex tex="\mathrm{sinc}(t/T_{\mathrm{s}})" />，其中 <MathTex tex="\mathrm{sinc}(x)=\sin(\pi x)/(\pi x)" />。每一个带权冲激都变成一份平移后的响应。
          <MathTex display tex="f(t) = \sum_{n=-\infty}^{\infty} f(nT_{\mathrm{s}})\,\mathrm{sinc}\!\left(\frac{t-nT_{\mathrm{s}}}{T_{\mathrm{s}}}\right)" />
        </div>
        <div className="proof-step">
          <strong>3. 回到第一幕的一份值多少。</strong>记 <MathTex tex="s_n(t)=\mathrm{sinc}(t/T_{\mathrm{s}}-n)" />。在上述通带内，它的频谱是 <MathTex tex="T_{\mathrm{s}}\mathrm{e}^{-\mathrm{j}n\omega T_{\mathrm{s}}}" />，带外为零。通带上的整圈指数正交且完备。由 Parseval 得
          <MathTex display tex="\langle s_n,s_m\rangle=T_{\mathrm{s}}\delta_{nm},\qquad \langle f,s_n\rangle=T_{\mathrm{s}}f(nT_{\mathrm{s}})." />
          内积除以平方长度，份数正好是采样值。若改用单位长度的基 <MathTex tex="s_n/\sqrt{T_{\mathrm{s}}}" />，系数就要乘 <MathTex tex="\sqrt{T_{\mathrm{s}}}" />。这套基张成整个采样通带，若信号实际带宽更窄，样本还可能有冗余。屏幕只能画有限项，所以还会看到截断误差。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士 · 扫描到端射方向，半波长为什么是临界值？">
        <p>空间坐标取 <MathTex tex="u=\sin\theta" />。两个方向的相邻阵元相位差若相差整圈，阵列无法区分。扫描到 <MathTex tex="\theta_0" /> 时，可见区间内最大偏移为 <MathTex tex="1+|\sin\theta_0|" />。连端点也要排除等高栅瓣，就取 <MathTex tex="d/\lambda &lt; 1/(1+|\sin\theta_0|)" />。正侧向扫描时上界是 1，全角扫描时最严是 ½。恰好半波长时，两端射方向的相位序列相同。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：时间混叠 ↔ 空间栅瓣 + 悬停看单朵 sinc</h2>
        <p>把鼠标滑过底图任意紫色采样点，亮起的橙色曲线就是那一颗采样值贡献的独立 <MathTex tex="\mathrm{sinc}" /> 积木！</p>
      </section>

      <GuidedContrastCard chapterId="U11" />

      <SamplingGratingLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>采样间隔</th><th>采太稀的后果</th></tr></thead>
            <tbody>
              <tr><td><strong>数字音频 / ADC</strong></td><td>采样周期 <MathTex tex="T_{\mathrm{s}}" /></td><td>高频折叠成假低频（混叠杂音）</td></tr>
              <tr><td><strong>相控阵天线</strong></td><td>阵元间距 <MathTex tex="d" /></td><td>冒出等高空间假波束（栅瓣）</td></tr>
              <tr><td><strong>有限元 / FDTD</strong></td><td>网格步长 <MathTex tex="\Delta x" /></td><td>相速度失真色散拖尾（U12 详见）</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U11" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：非带限阶跃与抗混叠预滤波</h2>
        <p>
          采样定理最容易让人栽跟头的地方，是忘了它头顶悬着四个大字前提：<strong>“严格带限”</strong>。
          真实世界里的方波跳变、开关毛刺、衣服上的细密条纹，频谱尾巴拖得老长。如果你不做任何处理就直接送进 ADC 采样，超标的高频并不会体面地消失，而是折叠回来<strong>乔装打扮成低频假信号</strong>混进真信号里，事后神仙也拆不出来！下面亲手开关“抗混叠前置低通滤波器”，看为什么这一刀必须在采样之前切下去：
        </p>
      </section>

      <AliasingFailureLab />

      <FailureResolutionDrawer chapterId="U11" onNavigateChapter={onNavigateChapter} />

      <U11CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b11 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b11.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b11.id} · {b11.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b11.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b11.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b11.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b11.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U10')}><ArrowLeft size={15} /> 上一讲：U10 从输入输出的两套基到最优低秩逼近</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 11 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U12')}>下一讲：U12 数值方法即选基 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
