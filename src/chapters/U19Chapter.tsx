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
        <p>
          走到倒数第二讲，我们要见证一场真正激动人心的“大会师”：前四幕的物理方程、采样定理、加权余量法，和第五幕的优化与神经网络撞在一起，直接擦出了当今 AI for Science 与智能成像最耀眼的三朵火花——<strong>压缩感知（CS）、物理信息神经网络（PINN）与傅里叶神经算子（FNO）</strong>。
        </p>
        <p>
          先看第一个奇迹：在 U11 我们刚被 Nyquist 采样定律教做人——“采样点数少于未知数个数时，方程欠定有无穷多组解，常规恢复必混叠”。
          可为什么医院做核磁共振（MRI）只扫 25% 的数据就能拼出毫发毕现的大脑切片？奥秘在于：真实信号在好基（比如小波基）下<strong>绝大多数坐标本来就是 0（高度稀疏）</strong>！
          在下面二维平面上，蓝线代表满足测量方程的所有无穷多组解。你看看代表 <MathTex tex="\mathrm{L}^2" /> 能量的<strong>圆球</strong>膨胀过去，是不是总切在斜线半腰（两个坐标全非零，把能量摊成一团浆糊）？而代表 <MathTex tex="\mathrm{L}^1" /> 绝对值和的<strong>菱形</strong>浑身长在坐标轴上的尖角——一膨胀过去，十有八九<strong>拿坐标轴上的尖角先撞上蓝线</strong>，当场把另一个冗余变量精准拍成 0！拖动直线斜率亲手验证这颗几何心脏：
        </p>
      </section>

      <L1DiamondHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 两条核心证明：L¹ 稀疏 &amp; PINN ≡ 配点法</h2>
        <p>
          再把外衣剥开看另外两大顶流：所谓 <strong>PINN（物理信息神经网络）</strong>，无非是在 U12 的加权余量法里，把“试探基”换成了 U17 的神经网络 <MathTex tex="u_{\boldsymbol{\theta}}(x)" />，把“检验基”选成了撒在空间各处的狄拉克采样针 <MathTex tex="\delta(x-x_c)" />（即<strong>配点加权余量法</strong>）！而 <strong>FNO（傅里叶神经算子）</strong>则是每层先做一次 U04 的 FFT 跳进频域，只在低频截断基上乘一个可学习矩阵再逆变换回来——因为低频傅里叶模态不绑死具体网格点数，所以它在粗糙的 32×32 网格上学完物理规律，直接就能在 256×256 超细网格上零成本推理！
        </p>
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
        <p>
          在下面的实验台里，只用远低于 Nyquist 门槛的随机采样点，对比蓝色 <MathTex tex="\mathrm{L}^2" /> 最小能量解（满屏杂波伪影）与绿色 <MathTex tex="\mathrm{L}^1" /> 稀疏恢复解（分毫不差抓回隐藏窄脉冲）；接着故意把稀疏度破坏掉（让大多数基系数都非零），亲眼看看压缩感知的魔法在什么时候立刻失效：
        </p>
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
