import React from 'react';
import { U19CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { CsRecoveryLab } from '../components/u19/CsRecoveryLab';
import { L1DiamondHook } from '../components/u19/L1DiamondHook';
import { PinnFnoLab } from '../components/u19/PinnFnoLab';

interface U19ChapterProps {
  onNavigateChapter: (id: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么最小化 L¹ 长度容易得到稀疏解，而 L² 却把能量摊平？', hint: <><MathTex tex="\mathrm{L}^1" /> 等值线是带尖角的菱形，膨胀时大概率率先用尖角撞到解直线——而尖角就在坐标轴上（另一分量严格归零）！</> },
  { level: 'L2', question: '压缩感知真的推翻 Nyquist 采样定律了吗？', hint: <>没有！它多加了一条强先验——信号在已知基里极度稀疏，活跃自由度远小于维度 <MathTex tex="N" />。</> },
  { level: 'L3', question: 'PINN 和 U12 的加权余量法是什么关系？', hint: <>PINN 把试探基换成了神经网络、检验基选成 Dirac 冲击函数 <MathTex tex="\delta(x-x_c)" />，本质就是配点加权余量法！</> },
  { level: 'L4', question: '为什么 FNO 不怕换网格分辨率？', hint: <>因为乘子权重写在截断低频傅里叶基上——不管是 32 还是 128 个点，前几个低频模态表达的物理意义一模一样！</> },
  { level: 'L5', question: '三大前沿各自最怕什么红灯场景？', hint: <>CS 怕不稀疏/高相干；PINN 怕高频刚性 PDE 撞上谱偏差；FNO 怕强不规则几何与极尖激波。</> },
];

export const U19Chapter: React.FC<U19ChapterProps> = ({ onNavigateChapter }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U19 · 第五幕 补全章</span>
          <span className="meta-chip green">M7 超越线性 · M2 投影 · M5 自由度</span>
          <span className="meta-chip purple">Step 5 · 物理与学习合流</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">物理遇见学习：稀疏基、PINN 与神经算子</h1>
        <p className="chapter-subtitle">
          今天科学计算最火的三大前沿——压缩感知、PINN、FNO——剥开论文外壳，
          <strong>全是在“基函数与余量投影”的老舞台上合流！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U19" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 拖拽解直线：感受 L¹ 菱形尖角的稀疏魔法</h2>
      </section>

      <L1DiamondHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 两条核心证明：L¹ 稀疏 &amp; PINN ≡ 配点法</h2>
      </section>

      <ProofBox title="为什么 L¹ 最小化必然命中稀疏尖角 &amp; PINN ≡ 配点加权余量法">
        <div className="proof-step">
          <strong>1. 二维 <MathTex tex="\mathrm{L}^1" /> 几何放缩（设 <MathTex tex="|a|\ge|b|&gt;0,\, c&gt;0" />）：</strong>
          <MathTex display tex="|a|\,(|s_1|+|s_2|) \ge |a s_1 + b s_2| = c \;\Longrightarrow\; \|\boldsymbol{s}\|_1 \ge \frac{c}{|a|}" />
          当且仅当 <MathTex tex="s_2=0,\, s_1=c/a" /> 时取等！
        </div>
        <div className="proof-step">
          <strong>2. PINN 损失函数与配点法等价：</strong>
          <MathTex display tex="\mathcal{J}(\boldsymbol{\theta}) = \sum_{i=1}^{N_{\mathrm{d}}}\bigl(u_{\boldsymbol{\theta}}(x_i) - y_i\bigr)^2 + \mu \sum_{c=1}^{N_{\mathrm{c}}}\bigl(\mathcal{L}u_{\boldsymbol{\theta}}(x_c) - f(x_c)\bigr)^2" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：欠采样 MRI 为何能把扫描时间缩短好几倍？">
        <p>医学核磁共振成像在傅里叶空间（k 空间）逐行采集数据。由于人体器官切片在小波/全变分（TV）基下高度稀疏，用压缩感知只需采集 20%–30% 的 k 空间采样线就能无损重建清晰影像！</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 压缩感知欠采样恢复与非稀疏失效测试</h2>
      </section>

      <GuidedContrastCard chapterId="U19" />

      <CsRecoveryLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>前沿方法</th><th>继承了前四幕哪一招？</th><th>加上了什么新武器？</th></tr></thead>
            <tbody>
              <tr><td><strong>压缩感知 CS</strong></td><td>采样与稀疏基（U11/U15）</td><td><MathTex tex="\mathrm{L}^1" /> 菱形稀疏先验</td></tr>
              <tr><td><strong>PINN</strong></td><td>配点加权余量法（U12）</td><td>神经网络试探基</td></tr>
              <tr><td><strong>FNO 神经算子</strong></td><td>傅里叶频域乘子（U04）</td><td>可训练低频复权重</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U19" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 跨域与失效：PINN 配点补空白 &amp; FNO 跨分辨率验证</h2>
        <p>把 <code>N=32 / 64 / 128</code> 来回切换，观察 FNO 保留相同低频模态数时波形完全不变——这就是分辨率无关性！</p>
      </section>

      <PinnFnoLab />

      <FailureResolutionDrawer chapterId="U19" onNavigateChapter={onNavigateChapter} />

      <U19CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论</h2></section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 5 终章前哨：</strong>不要在“纯物理公式”和“纯数据黑箱”之间二选一！把对称性、守恒律、稀疏基和 PDE 残差塞进可学习模型，才是 AI for Science 的正道。
      </div>

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U18')}><ArrowLeft size={15} /> 上一讲：U18 对称性决定架构</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 19 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U20')}>收官章：U20 世界观与盲测 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
