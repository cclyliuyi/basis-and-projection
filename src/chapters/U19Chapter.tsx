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
  { level: 'L1', question: '把直线转到和菱形的一条边平行，最短的点还是一个吗？', hint: <>在第一象限，x+y=2 整条线段的绝对值和都为 2。端点和中点都达到最小值。</> },
  { level: 'L2', question: '为什么少于未知数的观测有时也够用？', hint: <>先限制允许的记录，再查测量能否区分它们。若两条合格记录之差在零空间里，任何算法都会遇到同一份输入。</> },
  { level: 'L3', question: 'PINN 怎样沿用 U12 的配点想法？', hint: <>一种常见做法是在选定位置计算微分方程的残差并加入损失，同时处理边界和观测。计算网络的导数时也要注意所需的光滑性。</> },
  { level: 'L4', question: '为什么 FNO 有些权重能换网格复用？', hint: <>同一物理区域、频率编号与归一化约定下，可以沿用低频乘子。先检查新网格能否分辨输入，再用保留的数据验证误差。</> },
  { level: 'L5', question: '怎样给自己的模型出一道能推翻它的题？', hint: <>给压缩感知找同样稀疏的双解，给配点找漏掉的波形，给频域乘子一段会混叠的输入。先写下各自预测，再做独立检验。</> },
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
          三路读数有时能找到四格中的一处变化，有时连同样稀疏的两份答案也分不开。
          <strong>先验排除了哪些可能？还剩哪些需要申请新的测量？</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U19" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 从四格的双解退回两个未知数</h2>
        <p>先用一个数读两个未知量。假设读到 2，测量式是 2x + y = 2。满足它的点排成蓝线。从原点往外画圆，第一次碰到蓝线的是 (0.8, 0.4)。若改成绝对值和相等的菱形，先碰到哪里？</p>
        <p>试把横向乘数调成 1。比较两个端点 (2,0)、(0,2) 和中点 (1,1)。哪种规则让三者打平？再调回 2。即使此时只有一个最小点，也要另问<strong>真实记录是否恰好在这里</strong>。</p>
        <p>这会把我们带向三个问题。压缩感知（CS）靠怎样的测量和先验筛选信号？物理信息神经网络（PINN）怎样约束一个函数？傅里叶神经算子（FNO）怎样从一批输入、输出函数中学习共用的映射？</p>
      </section>

      <L1DiamondHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 从尖角的条件，到配点的边界</h2>
        <p>第一幕里，每一行测量都是一个内积。现在把信号写成 <MathTex tex="x=\Psi s" />。若仪器为 M，测量矩阵就是 <MathTex tex="A=M\Psi" />，每列是仪器对一份基的响应。稀疏性约束 s，读数约束 As。二者各起什么作用？</p>
      </section>

      <ProofBox title="绝对值和何时唯一最小？怎样判断一个测量看不见什么？">
        <div className="proof-step">
          <strong>1. 二维下界。设 <MathTex tex="|a|\ge |b|>0,\, c>0" />，约束为 <MathTex tex="as_1+bs_2=c" />。</strong>
          <MathTex display tex="|a|\,(|s_1|+|s_2|) \ge |a s_1 + b s_2| = c \;\Longrightarrow\; \|\boldsymbol{s}\|_1 \ge \frac{c}{|a|}" />
          若 <MathTex tex="|a|>|b|" />，只要第二项非零，上式就是严格不等式，因此唯一最小点为 <MathTex tex="(c/a,0)" />。若绝对值相等，两截点之间的整段都达到下界。
        </div>
        <div className="proof-step">
          <strong>2. 三条读数看不见哪些变化？</strong>
          <p>所有同读数解都形如 <MathTex tex="s+h,\ Ah=0" />。设 s 只在位置集合 S 内非零。由三角不等式</p>
          <MathTex display tex="\|s+h\|_1\ge\|s\|_1-\|h_S\|_1+\|h_{S^c}\|_1" />
          <p>因此每个非零漏测方向 h 若在 S 外的绝对值和都严格大于 S 内，就能保证 s 独自取到最小值。例如用 (1,1,1,1)、(1,1,−1,−1)、(1,−1,1,−1) 量四格。三个方向两两正交，漏测方向 h 是 (1,−1,−1,1) 的倍数。一格对三格时条件成立，两格对两格时打平。试把 (1,0,0,1) 和 (0,1,1,0) 代入，三条读数都是 (2,0,0)。</p>
          <p>更基本的检查是任意两份允许记录不能给出相同读数。若要求所有至多 k 格非零的记录都可辨，零空间就不能含至多 2k 格非零的非零向量。反过来，把这样的向量拆成两组各至多 k 格，其中一组取负，就得到同读数的反例。可辨和指定求解法能找回是两层要求。</p>
        </div>
        <div className="proof-step">
          <strong>3. 配点约束。令试探函数已满足边界条件。</strong>
          <MathTex display tex="\mathcal{J}(\boldsymbol{\theta}) = \sum_{i=1}^{N_{\mathrm{d}}}\bigl(u_{\boldsymbol{\theta}}(x_i) - y_i\bigr)^2 + \mu \sum_{c=1}^{N_{\mathrm{c}}}\bigl(\mathcal{L}u_{\boldsymbol{\theta}}(x_c) - f(x_c)\bigr)^2" />
          <p>第一项比较观测，第二项比较方程在选定点的残差。用神经网络表示试探函数并训练参数，便得到一种 PINN。方程残差参与优化，不保证每个点都满足方程。例如每隔 ¼ 取一个点，从 0 取到 1。给解叠加 sin(4πx)，它和它的二阶导数在这些点都恰好为零，点与点之间却会改变。</p>
        </div>
      </ProofBox>

      <CollapsibleCard title="从测量矩阵读懂欠采样成像">
        <p>用一个简化的 MRI 例子。把理想的傅里叶编码记作 F，挑选若干行记作 P，小波合成记作 Ψ。测到的是 PFΨs。少存的频率能否推回，要看图像在这组基里多稀疏、挑了哪些行、噪声有多大。全变分约束的是相邻差异。下方的合成截面可用来比较不同留存比例，无需预设一个保证无损的百分数。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 压缩感知欠采样恢复与非稀疏失效测试</h2>
        <p>
          32 个时间格，采其中 M 格，已知信号由离散余弦基合成。红线找最小能量解，绿线用 ISTA 迭代减小 <MathTex tex="\tfrac12\|As-y\|_2^2+\lambda\|s\|_1" />。这里带有惩罚，允许少量拟合误差。固定 M 重抽位置，再固定位置把活跃分量从 3 个改成 16 个。对照实测位置和其余位置上的误差。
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
        <h2><span className="sec-num">04</span> 同一条弦的配点与一族信号的频域乘子</h2>
        <p>左图先用固定多项式基隔离出配点约束的作用。右图抽出 FNO 的频域运算。它只保留指定模态，逐频率相乘再逆变换。完整网络还能混合通道、加入局部变换和非线性，并用许多对函数训练权重。</p>
        <p>切换网格时，频率 2 仍表示跨全域振动两次。试着输入 30 周的波，在 32 点与 64 点下比较。低频乘子可以共用，落入该频率的成分却可能不同。</p>
      </section>

      <PinnFnoLab />

      <FailureResolutionDrawer chapterId="U19" onNavigateChapter={onNavigateChapter} />

      <U19CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论</h2></section>

      <div className="insight-callout">
        <strong>下一次手里只有少数观测时，</strong>先写出允许的记录、测量式和希望保证的结论。找一个能骗过现有检查的变化，再决定要加稀疏约束、换配点、补测还是缩小承诺。
      </div>

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U18')}><ArrowLeft size={15} /> 上一讲：U18 对称性决定架构</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 19 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U20')}>收官章：U20 从一次可复核的判断，到陌生领域的研究计划 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
