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
  { level: 'L1', question: '为什么电影里高速旋转的车轮看起来像在倒转？这跟天线“半波长间距”有什么关系？', hint: <>都是<strong>采样太稀</strong>惹的祸！时间上低于 2 倍最高频率会伪装成低频；空间上阵元间距大于半波长（扫描时更严）就会冒出空间假峰（栅瓣）。</> },
  { level: 'L2', question: '如果采样率 fs = 100 Hz，输入一个 75 Hz 的余弦波，采样后看起来像多少 Hz？', hint: <><MathTex tex="100 - 75 = 25\;\mathrm{Hz}" />，这就是混叠折叠。</> },
  { level: 'L3', question: '为什么说“理想低通重建”其实就是把采样值当系数，往 sinc 正交基上展开？', hint: <>移位 sinc 函数族在带限空间里两两正交，且在采样点满足 <MathTex tex="\mathrm{sinc}(k-n)=\delta_{kn}" />，所以系数直接就是采样值本身！</> },
  { level: 'L4', question: '有限元/FDTD 网格划分跟采样定理有什么关系？', hint: <>网格间距就是空间采样间隔！每波长至少摆 10～20 个点（PPW），不然空间高频波形会在网格上混叠色散。</> },
  { level: 'L5', question: '如果信号本身不是带限的，或者采样率实在不够怎么办？', hint: <>常规做法是采样前先加“抗混叠低通滤波器”；但如果信号在某组基下<strong>高度稀疏</strong>，就能用 U19 的<strong>压缩感知</strong>打破 Nyquist 限制！</> },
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
          你以为采样是“狠心扔掉中间的点”？其实不是——
          <strong>在带限信号的世界里，一排均匀离散的采样点本身就是完整的 sinc 正交基坐标，一个比特都没丢！</strong>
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
          先别急着下结论！在下面的频闪仪实验里，车轮正以每秒 8 圈高速顺时针飞转。你先切到「7 FPS」和「8 FPS」，看看快照拍太慢时眼睛是怎么被骗出“倒转”假象的；再切到「20 FPS」，体会跨过某条神秘门槛后，离散快照为什么就能锁死真实运动：
        </p>
      </section>

      <WagonWheelHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 泊松求和：为什么采样点就是 sinc 基系数？</h2>
        <p>
          为什么只要波形抖动得不算太快（最高频率不超过采样率的一半，即带限信号），离散的几个点就能<strong>一滴信息都不漏地还原出整条连续光滑曲线</strong>？
          用我们第一幕学的“基函数与正交投影”眼光一看，窗户纸一捅就破：在带限函数组成的小天地里，<strong>平移的 <MathTex tex="\mathrm{sinc}" /> 函数族恰好是一套标准正交基，而你在每个时刻采到的电压数值 <MathTex tex="f(nT_{\mathrm{s}})" />，分毫不差就是这套正交基上的投影坐标！</strong>
        </p>
      </section>

      <ProofBox title="泊松求和与移位 sinc 正交基重建（零跳步）">
        <div className="proof-step">
          <strong>1. 时域采样 = 乘以冲激串：</strong><MathTex tex="f_{\mathrm{s}}(t)=f(t)\sum_n \delta(t-nT_{\mathrm{s}})" />。频域变成周期复制叠加（间隔 <MathTex tex="\omega_{\mathrm{s}}=2\pi/T_{\mathrm{s}}" />）：
          <MathTex display tex="F_{\mathrm{s}}(\omega) = \frac{1}{T_{\mathrm{s}}}\sum_{k=-\infty}^{\infty} F(\omega - k\omega_{\mathrm{s}})" />
        </div>
        <div className="proof-step">
          <strong>2. 互不撞车就能无损还原：</strong>只要频谱不越界 <MathTex tex="[-\omega_{\mathrm{s}}/2,\omega_{\mathrm{s}}/2]" />，用矩形窗抠出 <MathTex tex="k=0" /> 份再逆变换，正好得到：
          <MathTex display tex="f(t) = \sum_{n=-\infty}^{\infty} f(nT_{\mathrm{s}})\,\mathrm{sinc}\!\left(\frac{t-nT_{\mathrm{s}}}{T_{\mathrm{s}}}\right)" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：为什么相控阵扫描到 ±90° 时必须 d ≤ λ/2？">
        <p>空间频率是 <MathTex tex="u = \sin\theta" />，扫描角为 <MathTex tex="\theta_0" /> 时总偏移宽度可达 <MathTex tex="1 + |\sin\theta_0| \le 2" />。要保证不出现栅瓣，必须 <MathTex tex="d/\lambda &lt; 1/(1+|\sin\theta_0|)" />——最苛刻的端射扫描正好给出教科书铁律 <MathTex tex="d \le \lambda/2" />！</p>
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
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U10')}><ArrowLeft size={15} /> 上一讲：U10 对角化算子本身</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 11 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U12')}>下一讲：U12 数值方法即选基 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
