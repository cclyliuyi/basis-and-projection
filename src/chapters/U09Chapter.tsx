import React from 'react';
import { U09CaseLab } from '../components/cases/Act3Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { FdtdWaveSimLab } from '../components/u09/FdtdWaveSimLab';
import { HippoMambaLabPanel } from '../components/GlobalViews/AiFrontierPanels';
import { NonNormalFailureLab } from '../components/u09/NonNormalFailureLab';
import { PoleDragHook } from '../components/u09/PoleDragHook';

interface U09ChapterProps {
  onNavigateChapter: (id: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '同样每秒振五次，为什么一个声音消失，一个声音增强？', hint: <>时间指数 <MathTex tex="s=\sigma+i\omega" /> 中，转速由 ω 决定，包络由 σ 决定。相同的转速可以配不同的增长率。</> },
  { level: 'L2', question: '极点从 −0.5 + 5j 挪到 −0.05 + 5j，品质因数 Q 怎样变？', hint: <>对这里的稳定二阶模型 <MathTex tex="Q=|s|/(2|\sigma|)" />，代入两组值分别约为 5.02 与 50.00。衰减时间常数从 2 秒增至 20 秒。</> },
  { level: 'L3', question: '发现正实部特征值，能断定每个初态都发散吗？', hint: <>可以找到增长的初态。若初态在稳定子空间里，增长的分量为零，轨迹仍可能衰减。探头也可能看不见增长的方向。</> },
  { level: 'L4', question: '重复同一个推进矩阵与逐步更换矩阵有什么区别？', hint: <>固定 G 可以研究 <MathTex tex="G^n" />。每步不同就要研究有顺序的乘积。分别看各矩阵的特征值通常不够。</> },
  { level: 'L5', question: '特征值全部在左半平面，状态长度会单调下降吗？', hint: <>非正规系统可能先放大再衰减。要检查给定时间内最强的增长，可计算 <MathTex tex="e^{At}" /> 的最大奇异值。</> },
];

export const U09Chapter: React.FC<U09ChapterProps> = ({ onNavigateChapter }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U09 · 第三幕</span>
          <span className="meta-chip green">M4 谱</span>
          <span className="meta-chip purple">Step 3 · 查边界与谱</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">振幅、极点与稳定性</h1>
        <p className="chapter-subtitle">
          确定一种空间形状以后，它每秒转多少圈，大小又乘多少？在有限维线性定常系统中，
          <strong>特征值能判定所有初态最终会不会归零。某段时间内最多能放大多少，还要看方向。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U09" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 同一对极点的两种画法</h2>
        <p>
          把模式的振幅看作指针的长度，把相位看作指针的角度。若自由运动的时间因子是 <MathTex tex="e^{(\sigma+i\omega)t}" />，实部 σ 表示增长率，虚部 ω 表示角频率。实系数方程的非实特征值成共轭对，所以实坐标里可以看到正弦振动。
        </p>
        <p>
          下面选择传递函数 <MathTex tex="H(s)=1/((s-\sigma)^2+\omega^2)" />。它的两个极点都出现在冲激响应里。先在左半平面保持频率不变，拖近虚轴，比较衰减时间和共振峰。切到 z 平面，检查这两个点离单位圆多远。
          一般系统中，输入激发不到、输出测不到的状态可能不在传递函数的极点里。
        </p>
      </section>

      <PoleDragHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 为什么连续时间看实部，离散时间看模长？</h2>
        <p>
          这里的判据讨论撤去外部输入后，是否每个初始状态都最终回到零。先看一条特征方向，再推广到整个状态空间。
        </p>
      </section>

      <ProofBox title="复平面稳定性判据与离散单位圆映射">
        <div className="proof-step">
          <strong>1. 沿一条方向求解。</strong>若 <MathTex tex="Av=\lambda v" />，把 <MathTex tex="x(t)=a(t)v" /> 代入 <MathTex tex="\dot x=Ax" />，得到 <MathTex tex="\dot a=\lambda a" />。初态能按特征向量展开时，各项分别演化。
          <MathTex display tex="x(t)=\sum_i c_i\,e^{\lambda_i t}v_i,\quad |e^{\lambda_i t}|=e^{\operatorname{Re}(\lambda_i)t}." />
        </div>
        <div className="proof-step">
          <strong>2. 精确采样。</strong>每隔 <MathTex tex="\Delta t>0" /> 观察一次，同一模式每步乘 <MathTex tex="z=e^{\lambda\Delta t}" />。
          <MathTex display tex="\operatorname{Re}\lambda<0\iff |z|=e^{\operatorname{Re}\lambda\,\Delta t}<1." />
          若直接给出离散更新矩阵 G，就看 G 自己的特征值，数值近似构造的 G 不一定等于精确的矩阵指数。
        </div>
        <div className="proof-step">
          <strong>3. 特征方向不够时。</strong>Jordan 块 <MathTex tex="\lambda I+N" /> 中，某次幂 <MathTex tex="N^m=0" />。展开可得
          <MathTex display tex="e^{(\lambda I+N)t}=e^{\lambda t}\sum_{j=0}^{m-1}\frac{t^j N^j}{j!}." />
          负实部的指数最终压过任意固定次数的多项式。离散情形对 Jordan 块作二项展开，模长小于 1 的块也都趋零。反过来，取一条不衰减的特征方向就能否定“所有初态归零”。
        </div>
        <div className="proof-step">
          <strong>4. 正好在边界上。</strong>单个旋转模式可以等幅，但边界上的非平凡 Jordan 块会产生多项式增长。例如每步执行 <MathTex tex="(x,y)\mapsto(x+y,y)" />，从 (0, 1) 出发，n 步后成为 (n, 1)。两个特征值都是 1。
        </div>
      </ProofBox>

      <CollapsibleCard title="RNN 反向传播中，为什么会出现梯度爆炸或消失？">
        <p>
          循环神经网络的反向传播涉及一串雅可比矩阵的乘积。若各步最大奇异值一致小于某个小于 1 的常数，梯度就会衰减。瞬间存在放大方向，仍要看下一步能否继续沿这个方向放大。门控改变传播路径，梯度裁剪限制更新前的幅度。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 模拟出来的振动越来越大，哪里出了问题？</h2>
        <p>在下面的一维 FDTD 实验里，先点「稳定 S=0.90」，再点「越界 S=1.06」。两次从同一个波包出发。若只改时间步长，锯齿的增长就消失了，能把它归因于弦本身吗？</p>
        <p>把一根弦切成等距的点，每个点根据左右邻居的高度差更新，和 U08 两珠实验一样。这里用下一式近似运动。位置编号为 j，时间步为 n，<MathTex tex="S=c\Delta t/\Delta x" />。</p>
        <MathTex display tex="u_j^{n+1}=2u_j^n-u_j^{n-1}+S^2(u_{j-1}^n-2u_j^n+u_{j+1}^n)" />
        <p>试入单个空间波 <MathTex tex="u_j^n=z^n e^{ij\theta}" />，相邻点移一格分别乘 <MathTex tex="e^{\pm i\theta}" />，于是 <MathTex tex="z+z^{-1}=2-4S^2\sin^2(\theta/2)" />。当 S 超过 1，足够接近逐点翻面的高频会让右边小于 −2，两个互为倒数的实根中就有一个模大于 1。这个步长约束是此一维格式的 CFL 条件。</p>
      </section>

      <GuidedContrastCard chapterId="U09" />

      <FdtdWaveSimLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>稳定性地图</th><th>越界后果</th></tr></thead>
            <tbody>
              <tr><td><strong>RLC 谐振回路</strong></td><td>s 平面的虚轴</td><td>进入右半平面后，小扰动可能增长</td></tr>
              <tr><td><strong>此处的一维 FDTD</strong></td><td>离散推进矩阵的单位圆</td><td>步长过大时，网格尺度的误差放大</td></tr>
              <tr><td><strong>循环神经网络</strong></td><td>雅可比乘积的奇异值</td><td>部分方向的梯度放大或消失</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U09" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 非正规瞬态与非线性限幅</h2>
        <p>
          小振幅时的线性增长不能外推到任意振幅。有些振荡器借助非线性反馈形成稳定的周期轨道，也就是极限环。仅仅把仪表显示的数值限制在某个范围内，无法证明系统出现了极限环。
        </p>
        <p>
          反过来，<strong>所有特征值实部都为负，长度也可能暂时变大。</strong>下面把“乙送给甲”换成连续时间。取相同的衰减率，初态仍为 (0, 1)。解是 <MathTex tex="e^{-0.2t}(bt,1)" />。先把 b 调到零，再调大，检查 t 这一因子如何改变峰值。
        </p>
      </section>

      <NonNormalFailureLab />

      <FailureResolutionDrawer chapterId="U09" onNavigateChapter={onNavigateChapter} />

      <U09CaseLab />

      <div className="lab-card capstone-card" id="u09-hippo-mamba">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">状态空间模型 · Mamba / HiPPO</span>
            <h4 className="lab-title">表示过去的信号时，怎样控制记忆的更新和衰减？</h4>
          </div>
        </div>
        <div className="lab-body">
          <HippoMambaLabPanel />
        </div>
      </div>

      <section className="prose">
        <h2><span className="sec-num">05</span> 带走的方法论</h2>
      </section>

      <div className="insight-callout">
        <strong>先说观察时长。</strong>对固定线性系统，查长期衰减可看演化矩阵的谱。查某一段时间内最强的变化，就把这段时间的输入到输出当作一台新机器。U10 会教你找出它拉得最长的方向。
      </div>

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U08')}><ArrowLeft size={15} /> 上一讲 · U08 从边界条件到离散的振动模式</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第三幕 · 第 9 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U10')}>下一讲 · U10 从输入输出的两套基到最优低秩逼近 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
