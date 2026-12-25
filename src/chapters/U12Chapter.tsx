import React from 'react';
import { U12CaseLab } from '../components/cases/Act4Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { FdtdDispersionFailureLab } from '../components/u12/FdtdDispersionFailureLab';
import { GalerkinOverlapLab } from '../components/u12/GalerkinOverlapLab';
import { ResidualHook } from '../components/u12/ResidualHook';

interface U12ChapterProps {
  onNavigateChapter: (id: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '比较 MoM、FEM、FDTD 时，可以先问什么？', hint: <>先问用哪些数表示场，再问用什么条件确定这些数。积分方程、弱式和网格差分的耦合与边界处理各不相同。</> },
  { level: 'L2', question: '同样用局部基，为什么也可能出现稠密矩阵？', hint: <>弦的局部微分算子只让相邻的帽函数耦合。若改成带全局格林函数的积分算子，远处的基也可能通过积分核相互作用。</> },
  { level: 'L3', question: '什么叫 Galerkin 法的能量范数最优性（Céa 引理直觉）？', hint: <>当算子自伴正定、且检验基和试探基选成同一套时，投影误差在算子能量内积意义下跟整个子空间正交——勾股定理保证它是全局最优近似！</> },
  { level: 'L4', question: '机器学习里的线性回归，跟加权余量法有什么亲戚关系？', hint: <>完全同构！特征函数 <MathTex tex="\phi_j(\boldsymbol{x})" /> 就是试探基，让残差与所有特征正交直接导出正规方程 <MathTex tex="\boldsymbol{\Phi}^{\mathrm{T}}\boldsymbol{\Phi}\boldsymbol{w}=\boldsymbol{\Phi}^{\mathrm{T}}\boldsymbol{y}" />！</> },
  { level: 'L5', question: '遇到尖锐金属拐角（场强奇异）或电大尺寸目标，网格法为什么吃力？', hint: <>奇异尖端处光滑多项式逼近极慢，需局部加密或嵌入奇异基；电大尺寸目标网格数随频率立方暴涨，需切换到射线渐近基或 FMM 加速。</> },
];

export const U12Chapter: React.FC<U12ChapterProps> = ({ onNavigateChapter }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U12 · 第四幕</span>
          <span className="meta-chip green">M1 表示 · M2 投影 · M4 谱</span>
          <span className="meta-chip purple">Step 4 · 数值求解统一观</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">数值方法即选基</h1>
        <p className="chapter-subtitle">
          在弦上选几个节点，每个节点放一个三角形的“帽子”函数。它在自己的节点取 1，在别的节点取 0。每加一顶帽子就多一个未知数。要算出它的高度，还得多写一条独立条件。<strong>从这两步看有限元、矩量法和网格差分各自怎样离散问题。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U12" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先手动摁扁方程残差，感受“投影”省多少力</h2>
        <p>
          把这些三角形加起来只能拼出折线。换一组正弦做基，在一个有解析解的例子上，我们可以直接看到近似形状和方程误差。
        </p>
        <p>
          先用 <MathTex tex="u_h=\sum c_j\varphi_j" /> 近似 <MathTex tex="u" />。代回方程 <MathTex tex="\mathcal{L}u=f" />，得到残差 <MathTex tex="R=\mathcal{L}u_h-f" />。拖动三个系数，再点「一键 Galerkin 投影」。本例的真解恰好在这组基里。换成不包含真解的基，红线还会处处变成零吗？
        </p>
      </section>

      <ResidualHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 加权余量法：把 PDE 翻译成矩阵方程</h2>
        <p>
          有 <MathTex tex="N" /> 个未知系数，通常很难让误差处处为零。用 <MathTex tex="N" /> 个检验函数 <MathTex tex="w_i" />，要求每次检测到的残差为零。只要这些条件对未知数相互独立，就能解出一组系数。
        </p>
      </section>

      <ProofBox title="加权余量法矩阵组装与 Galerkin 能量最优性">
        <div className="proof-step">
          <strong>1. 设近似解并写残差：</strong>用试探基 <MathTex tex="u_h = \sum_j c_j \varphi_j" /> 代入方程 <MathTex tex="\mathcal{L}u = f" />，得残差 <MathTex tex="R = \mathcal{L}u_h - f" />。
        </div>
        <div className="proof-step">
          <strong>2. 强迫残差与检验基 <MathTex tex="w_i" /> 垂直：</strong><MathTex tex="\langle R, w_i\rangle = 0" /> 直接变成线性方程组 <MathTex tex="\boldsymbol{A}\boldsymbol{c}=\boldsymbol{b}" />：
          <MathTex display tex="A_{ij} = \langle \mathcal{L}\varphi_j, w_i\rangle,\qquad b_i = \langle f, w_i\rangle" />
          若选 <MathTex tex="w_i=\varphi_i" /> 就得到 Galerkin 法。若残差在点上有意义，取点值检验就是配点法。U19 里的 PINN 常在一组配点上惩罚残差，通常允许有误差。
        </div>
        <div className="proof-step">
          <strong>3. 帽子有折角，怎样处理二阶导数？</strong>先把方程乘检验函数并分部积分。对两端为零的弦，<MathTex tex="-u''=32" /> 给出 <MathTex tex="a(u,v)=\int u'v'=\int 32v" />。每顶帽子的斜率分段为常数，只有相邻帽子的斜坡会重叠，所以矩阵只在主对角线和紧邻的两条线上有非零项。
        </div>
        <div className="proof-step">
          <strong>4. 哪个意义下最优？</strong>若双线性型 a 对称正定，取 <MathTex tex="\|v\|_a^2=a(v,v)" />。精确解和离散解对所有试探空间中的 v 满足同一弱式，相减得到 <MathTex tex="a(u-u_h,v)=0" />。任取同一空间里的 w，用 v = uₕ − w 作检验，勾股分解给出
          <MathTex display tex="\|u-w\|_a^2=\|u-u_h\|_a^2+\|u_h-w\|_a^2." />
          因此 uₕ 在能量范数下最好。这是对称强制情形的最佳逼近结论。对一般连续且强制的双线性型，Céa 引理给出带常数的上界。若算子不再正定，就要另查稳定性。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：如何把本讲直接迁移到机器学习回归？">
        <p>
          把微分算子 <MathTex tex="\mathcal{L}" /> 换成恒等算子 <MathTex tex="I" />，把内积换成样本求和，Galerkin 方程当场变成线性回归正规方程 <MathTex tex="\boldsymbol{\Phi}^{\mathrm{T}}\boldsymbol{\Phi}\boldsymbol{w}=\boldsymbol{\Phi}^{\mathrm{T}}\boldsymbol{y}" />！
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 两个形状有重叠，方程里就一定有这一项吗？</h2>
        <p>
          刚才那根弦只看斜率。这里给方程多加一项，解 <MathTex tex="-u''-u=\sin(\pi x)+0.5\sin(5\pi x)" />，两端仍固定为零。先看两顶相隔很远的帽子，再换成覆盖整根弦的正弦和多项式。
          <strong>选一对有重叠的形状，猜它们的矩阵元会不会为零。</strong>阴影只表示两者都有数值。实际计算还包括斜率相乘、减去函数乘积、再对整根弦积分。
        </p>
      </section>

      <GuidedContrastCard chapterId="U12" />

      <GalerkinOverlapLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>方法</th><th>试探基 / 检验基</th><th>矩阵长相与强项</th></tr></thead>
            <tbody>
              <tr><td><strong>有限元 FEM</strong></td><td>局部帽函数（Galerkin）</td><td>三对角/带状稀疏阵，贴合复杂几何</td></tr>
              <tr><td><strong>矩量法 MoM</strong></td><td>用基展开未知量，再用检验函数取矩</td><td>带全局核的表面积分方程通常产生稠密矩阵</td></tr>
              <tr><td><strong>谱方法</strong></td><td>全局正弦或多项式</td><td>匹配算子时可能出现对角阵或带状阵</td></tr>
              <tr><td><strong>PINN（U19）</strong></td><td>神经网络 + 内部配点</td><td>无网格，但谱偏差难啃高频</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U12" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：粗网格波包赛跑与数值色散</h2>
        <p>
          网格够不够，要看相位能差多少。即使每个波长的点数足以区分不同的波，差分公式也可能让它们以错误的速度前进，产生<strong>数值色散</strong>。比较粗细两档的波包，再结合传播距离检查累计误差。
        </p>
      </section>

      <FdtdDispersionFailureLab />

      <FailureResolutionDrawer chapterId="U12" onNavigateChapter={onNavigateChapter} />

      <U12CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论</h2></section>

      <div className="insight-callout">
        <strong>读求解器时，先查三件事。</strong>它拿哪些数表示解？用什么规律确定这些数？网格加密后，真正关心的物理量变了多少？矩阵是否稠密还取决于算子本身的作用范围。
      </div>

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U11')}><ArrowLeft size={15} /> 上一讲：U11 采样：时间与空间</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 12 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U13')}>下一讲：U13 自由度与信息 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
