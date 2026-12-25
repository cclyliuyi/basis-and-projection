import React from 'react';
import { U18CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { GraphSpectralLab } from '../components/u18/GraphSpectralLab';
import { ConvVsAttnBasisLab } from '../components/u18/ConvVsAttnBasisLab';
import { RopeAndGapFailureLab } from '../components/u18/RopeAndGapFailureLab';
import { ShiftEquivarianceHook } from '../components/u18/ShiftEquivarianceHook';
import { BASIS_CARDS } from '../data/basisCards';

interface U18ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
  onOpenAiLab?: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '卷积怎样在一个新位置重用旧测量？', hint: <>把同一个局部模板移到每个位置。平移输入时，整排响应同步平移。非周期的端点还要另查。</> },
  { level: 'L2', question: '均匀环图的图拉普拉斯特征向量能怎样选？', hint: <>矩阵是循环的，可以选离散傅里叶基。重根对应的空间内，实值计算可能返回不同的正余弦组合。</> },
  { level: 'L3', question: 'RoPE 的点积还保留内容吗？', hint: <>会。旋转贡献的相位只依赖相对位置，结果仍取决于两个内容向量。</> },
  { level: 'L4', question: '怎样把图拉普拉斯矩阵对照到电路？', hint: <>把无向边权理解为电导，节点电压乘图拉普拉斯矩阵就给出各点净注入电流。</> },
  { level: 'L5', question: '输出应该跟着移动，还是保持不变？', hint: <>定位任务需要保留位置。只检测有无时可以对全局汇总。先看委托人要用结果做什么。</> },
];

export const U18Chapter: React.FC<U18ChapterProps> = ({ onNavigateChapter, onOpenBasisCards, onOpenAiLab }) => {
  const b16 = BASIS_CARDS.find((c) => c.id === 'B16');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U18 · 第五幕</span>
          <span className="meta-chip green">M3 对称 → 解耦 · M1 表示 · M4 谱</span>
          <span className="meta-chip purple">Step 5 · 对称性定架构</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">对称性决定架构</h1>
        <p className="chapter-subtitle">
          同一束灯光移了一格，问“哪里亮”和“有没有亮”需要不同的回答。
          <strong>先规定答案应该怎样变，再决定哪些参数可以共用。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U18" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 左右拖动脉冲：CNN vs 全连接的平移等变实测</h2>
        <p>
          把四扇环窗的探头展开。每个位置都要找到中心比邻居亮多少。若给每个位置单独一套参数，恰好只在第二格见过亮斑，其他格还缺少约束。共用一把尺就能把第二格的计算搬到第三格。
        </p>
        <p>
          U04 的推导给出了具体条件。在周期网格上，若一个线性映射与每次循环移位交换，矩阵每行必须是上一行的移位，因此可以写成循环卷积。
          逐点取正部也保持这种等变性，却已经是非线性的。全局最大值会抹去位置。局部池化、步长和边界填充还可能破坏逐格平移等变，需要单独检查图像边缘的处理规则。
        </p>
      </section>

      <ShiftEquivarianceHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 同一把尺、随内容改变的权重与相对位置</h2>
        <p>
          把“参数何时确定”和“对谁求和”分开问，就能对照四类表示。
        </p>
        <ul>
          <li><strong>已知形状。</strong>傅里叶、DCT、球谐和小波都给出明确的分析与合成规则。先核对域、边界和尺度。</li>
          <li><strong>数据中的主轴。</strong>用 SVD 或 PCA 找到样本变化集中的方向。换一批样本，保留的方向还好用吗？</li>
          <li><strong>训练出的模板。</strong>卷积核可以在训练中学习，在每个位置共用。图上的邻域由连边指定。两种情形都要先定义什么算相邻。</li>
          <li><strong>随输入改变的组合。</strong>点积注意力先由查询 Q 和键 K 计算匹配分数，再对值 V 加权。常见的一种形式为
            <MathTex display tex="\mathrm{softmax}(QK^\top/\sqrt d)V" />
            这里的 d 是键向量长度，softmax 沿每行进行。例如给匹配项 ln 2 分、其余 0 分，取指数后就是 2 票和 1 票，再除以总票数。权重和为 1 只说明做了加权平均，无法推出这些值彼此正交或投影算子满足幂等。</li>
        </ul>
        <p>
          若没有位置项、顺序掩码或其他顺序线索，把输入的各行一起换序，标准自注意力的输出各行也跟着换序。这叫置换等变。若保留一个固定查询，只交换成对的键和值，汇总结果甚至完全不动。要读出最后一次，还得引入顺序。旋转位置编码（RoPE）提供一种相对位置线索。
        </p>
      </section>

      <ProofBox title="周期线性层的权重共享与旋转位置编码">
        <div className="proof-step"><strong>1. 卷积从哪里来？</strong>设 T 是循环右移，W 是线性层。把只在第 j 格为 1 的输入右移 s 格。由 <MathTex tex="WT^s=T^sW" />，第 j+s 列恰好是第 j 列右移 s 格。把下标按周期取余，就有
          <MathTex display tex="W_{i,j}=W_{i-s,j-s}=W_{i-j,0}\equiv h[i-j]" />
          因而 <MathTex tex="(Wx)_i=\sum_j h[i-j]x_j" />。反过来，循环卷积也确实与移位交换。
        </div>
        <div className="proof-step">
          <strong>2. 点积中的绝对角度如何消去？</strong>同一二维平面上，正交旋转的转置就是反向旋转。先转 −mω 再转 nω，合起来只剩下 (n−m)ω。
          <MathTex display tex="\langle \boldsymbol{R}(m\omega)\boldsymbol{q},\, \boldsymbol{R}(n\omega)\boldsymbol{k} \rangle = \boldsymbol{q}^{\mathrm{T}}\boldsymbol{R}\!\bigl((n-m)\omega\bigr)\boldsymbol{k}" />
          <p>固定 q、k 时，两个位置一起挪动不会改变上式。换一个词使 q 或 k 改变，点积仍可能改变。能表示相对次序也不保证模型一定会选出末条。</p>
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：从环图到任意不规则分子图（ChebNet）">
        <p>每次拓扑变动都做一次特征分解太慢！ChebNet 用拉普拉斯矩阵的 <MathTex tex="K" /> 阶切比雪夫多项式局部近似谱滤波器，既保留了谱意义又免去 <MathTex tex="O(N^3)" /> 分解。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：自己连边/删边体验图傅里叶谱基</h2>
        <p>
          先选闭合环图，把常数向量代入图拉普拉斯 L=D−A。每个点都减去邻居的贡献，结果为零。再检查正余弦对。若特征值重复，重点比较它们张成的空间。删一条边后，哪些相邻关系和低频模式改变了？
        </p>
      </section>

      <GuidedContrastCard chapterId="U18" />

      <GraphSpectralLab />

      <ConvVsAttnBasisLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>结构</th><th>测量与表示</th><th>架构中的应用</th></tr></thead>
            <tbody>
              <tr><td><strong>平移群 ℝ</strong></td><td>LTI 卷积 &amp; 傅里叶（U04）</td><td>CNN 卷积网络</td></tr>
              <tr><td><strong>循环群 ℤₙ / 图</strong></td><td>DFT（U05）/ 导纳矩阵</td><td>图神经网络 GNN</td></tr>
              <tr><td><strong>旋转群 SO(2)/SO(3)</strong></td><td>圆周/球谐基（U07）</td><td>RoPE / 球面 CNN / e3nn</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U18" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 旋转群 RoPE &amp; 过度对称失效实验室</h2>
        <p>
          如果任务是报告展厅出口处的亮度，出口位置是固定的。把所有位置的亮度汇成一个最大值，连“亮斑是否在出口”也回答不了。
          再想一想，若一套字形中的 6 和 9 旋转半圈后完全相同，强制旋转不变会使哪两个答案冲突？
        </p>
      </section>

      <RopeAndGapFailureLab />

      <FailureResolutionDrawer chapterId="U18" onNavigateChapter={onNavigateChapter} />

      <U18CaseLab />

      {onOpenAiLab && (
        <div className="shock-callout" style={{ maxWidth: 940, margin: '0 auto 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div><strong>把 CNN 平移卷积、GNN 图谱滤波与 Transformer 动态注意力放在同一座几何实验室里对比！</strong></div>
          <button type="button" className="lab-btn primary" onClick={onOpenAiLab}>🧠 打开 AI 架构几何透视超级实验室</button>
        </div>
      )}

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b16 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b16.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b16.id} · {b16.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b16.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b16.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b16.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b16.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U17')}><ArrowLeft size={15} /> 上一讲：U17 学出来的基</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 18 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U19')}>下一讲：U19 物理遇见学习 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
