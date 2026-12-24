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
  { level: 'L1', question: 'MoM、FEM、FDTD 看起来像三门互不相关的课，为什么说骨架是同一个？', hint: <>全都在干一件事：用一组试探基函数凑近似解，把方程残差向一组检验基函数做正交投影（加权余量法）！区别仅仅在于选了哪套基。</> },
  { level: 'L2', question: '为什么 FEM 的刚度矩阵是极度稀疏的，而 MoM 通常是稠密满阵？', hint: <>FEM 的帽函数只在相邻两格里非零，不挨着的两个函数重叠面积为 0；MoM 往往通过全局 Green 函数耦合，任何两个基函数都“隔空互相看得见”。</> },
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
          很多人把计算电磁学里的 MoM、FEM、FDTD 背得晕头转向。今天一次性揭开底牌：
          <strong>它们根本不是三门不同的武功——只是同一套“加权余量法”，换了三副不同的基函数眼镜！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U12" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先手动摁扁方程残差，感受“投影”省多少力</h2>
        <p>
          很多工科同学一听“计算电磁学”“有限元（FEM）”“矩量法（MoM）”“时域有限差分（FDTD）”头就大了三圈：每一门都厚得像砖头，软件操作完全不同，像是几个互不通话的帮派。
        </p>
        <p>
          其实把它们的外衣一扒，底下的动作跟你在 U01 拿 4 个正弦波拼方波<strong>一模一样</strong>！微分方程 <MathTex tex="\mathcal{L}u = f" /> 无非是想找一条未知曲线 <MathTex tex="u(x)" />；因为计算机没法捏出任意连续曲线，我们就挑有限块已知的“试探积木” <MathTex tex="u_h=\sum c_j\varphi_j" /> 去凑。凑不准留下的差额 <MathTex tex="R = \mathcal{L}u_h - f" /> 就叫<strong>残差</strong>。先试着手动拖下面 3 个滑块想把右侧红线（方程残差）全部摁成 0，再点一下「一键 Galerkin 投影」看正交投影怎么一招制敌：
        </p>
      </section>

      <ResidualHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 加权余量法：把 PDE 翻译成矩阵方程</h2>
        <p>
          既然手里只有 <MathTex tex="N" /> 个未知系数 <MathTex tex="c_1,\dots,c_N" />，我们不可能命令残差 <MathTex tex="R(x)" /> 在无穷多个点上全等于 0。
          退而求其次的最聪明办法是什么？回想 U02 的最小二乘投影：<strong>挑 <MathTex tex="N" /> 个“裁判函数”（检验基 <MathTex tex="w_i" />），命令残差跟每一位裁判做内积都严格等于 0！</strong>就这么一句话，吓人的偏微分方程当场变成计算机最拿手的 <MathTex tex="\boldsymbol{A}\boldsymbol{c}=\boldsymbol{b}" />：
        </p>
      </section>

      <ProofBox title="加权余量法矩阵组装与 Galerkin 能量最优性">
        <div className="proof-step">
          <strong>1. 设近似解并写残差：</strong>用试探基 <MathTex tex="u_h = \sum_j c_j \varphi_j" /> 代入方程 <MathTex tex="\mathcal{L}u = f" />，得残差 <MathTex tex="R = \mathcal{L}u_h - f" />。
        </div>
        <div className="proof-step">
          <strong>2. 强迫残差与检验基 <MathTex tex="w_i" /> 垂直：</strong><MathTex tex="\langle R, w_i\rangle = 0" /> 直接变成线性方程组 <MathTex tex="\boldsymbol{A}\boldsymbol{c}=\boldsymbol{b}" />：
          <MathTex display tex="A_{ij} = \langle \mathcal{L}\varphi_j, w_i\rangle,\qquad b_i = \langle f, w_i\rangle" />
          若选 <MathTex tex="w_i=\varphi_i" /> 就是 <strong>Galerkin 法</strong>；若选 <MathTex tex="w_i=\delta(x-x_i)" /> 就是<strong>配点法（U19 的 PINN 正是它！）</strong>。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：如何把本讲直接迁移到机器学习回归？">
        <p>
          把微分算子 <MathTex tex="\mathcal{L}" /> 换成恒等算子 <MathTex tex="I" />，把内积换成样本求和，Galerkin 方程当场变成线性回归正规方程 <MathTex tex="\boldsymbol{\Phi}^{\mathrm{T}}\boldsymbol{\Phi}\boldsymbol{w}=\boldsymbol{\Phi}^{\mathrm{T}}\boldsymbol{y}" />！
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：悬停格子看清稀疏 vs 稠密的成因</h2>
        <p>
          那商业软件 ANSYS HFSS（有限元 FEM）和 FEKO（矩量法 MoM）到底差在哪？<strong>就差在它们挑了不同脾气的积木！</strong>
          FEM 挑的是“只管自家一亩三分地”的局部三角形小帐篷（帽函数），不挨着的两顶帐篷压根不碰面，算出来的内积 99.9% 全是 0，矩阵干干净净只有中间一条细对角带；而全局基或积分核耦合让每两块积木都隔空拉手，矩阵瞬间填满。把鼠标悬停在下方左侧矩阵的任意格子上，右边立刻亮出那两块积木究竟有没有重叠：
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
              <tr><td><strong>矩量法 MoM</strong></td><td>全局 Green 耦合基</td><td>稠密满阵，但只需离散物体表面</td></tr>
              <tr><td><strong>谱方法</strong></td><td>全局正弦/勒让德基</td><td>光滑问题指数收敛，近乎对角</td></tr>
              <tr><td><strong>PINN（U19）</strong></td><td>神经网络 + 内部配点</td><td>无网格，但谱偏差难啃高频</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U12" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：粗网格波包赛跑与数值色散</h2>
        <p>
          既然局部网格基这么好用，把网格划粗一点省点内存行不行？千万小心！结合上一讲 U11 的空间采样眼光来看：网格太粗（每波长不足 10 个点）时，高频成分和低频成分在离散网格上跑得不再一样快——本来干脆利落的一个脉冲波包，跑着跑着身后就会拖出一条长长的虚假小尾巴，这叫<strong>数值色散</strong>。点下面播放键，看粗网格是怎么把干净波包跑散架的：
        </p>
      </section>

      <FdtdDispersionFailureLab />

      <FailureResolutionDrawer chapterId="U12" onNavigateChapter={onNavigateChapter} />

      <U12CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论</h2></section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 4 · 数值算法本质也是选基：</strong>
        看到任何求解器，问两句话就透亮：<strong>它把解拆成什么基？它用哪组检验基把残差按下去？</strong>这直接决定了矩阵是稀疏还是稠密、收敛快还是慢。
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
