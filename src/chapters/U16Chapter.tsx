import React from 'react';
import { U16CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { DrawLineFailHook } from '../components/u16/DrawLineFailHook';
import { KernelLiftLab } from '../components/u16/KernelLiftLab';
import { BiasVarianceBasisLab } from '../components/u16/BiasVarianceBasisLab';
import { RffAndCurseLab } from '../components/u16/RffAndCurseLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U16ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '两个同心圆为什么能用一列平方和分开？', hint: <>圆心取为原点时，同一圆周的点具有相同的平方和。若两个半径不同，在两份平方和中间放一条门槛即可。</> },
  { level: 'L2', question: '什么时候能省去显式展开？', hint: <>算法只需要特征内积时，可以直接计算 <MathTex tex="k(x,z)" />。若要解释某个具体特征的贡献，仍要说明特征怎样定义。</> },
  { level: 'L3', question: '为什么惩罚范数会把解留在样本张成的空间？', hint: <>垂直部分对每个训练读数都贡献零，却增大了平方长度。若去掉范数惩罚，最优解未必唯一。</> },
  { level: 'L4', question: '为什么随机傅里叶特征要连相位一起平均？', hint: <>余弦乘积含一个角度和、一个角度差。对均匀相位平均，把和角项消掉，留下只依赖相对位移的一项。</> },
  { level: 'L5', question: '升维能消除测量盲点吗？', hint: <>如果两份记录的输入完全相同，给它们算同一组特征仍会得到同一个向量。回到传感器前找差异。</> },
];

export const U16Chapter: React.FC<U16ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b14 = BASIS_CARDS.find((c) => c.id === 'B14');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U16 · 第五幕</span>
          <span className="meta-chip green">M7 超越线性 · M2 投影 · M4 谱</span>
          <span className="meta-chip purple">Step 5 · 升维与核</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">升维与核：固定的非线性基</h1>
        <p className="chapter-subtitle">
          一盏灯两次读数为 (2, 8) 或 (8, 2)。用前一次减后一次再除以 2，分别得 −3 和 3。只要有一次达到 8 就报警，顺序却无关紧要。
          <strong>从这个小矛盾出发，看看怎样把一种新读数变成一个新坐标。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U16" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 为什么转动直线救不了同心圆？</h2>
        <p>
          把外圈相对的两点写成 x、−x。任意仿射打分 <MathTex tex="g(x)=w^\top x+b" /> 满足 <MathTex tex="g(0)=(g(x)+g(-x))/2" />。若两端都过门槛，中心也过。更一般地，内外两圈各取一对相对点，两对的平均分都为 b，无法让一圈全过、另一圈全不过。这与验灯时的中点障碍相同。
        </p>
        <p>
          现在给每个点添上 <MathTex tex="z=x_1^2+x_2^2" />。一圈点升到同一高度，可以按高度分组。<strong>在新坐标里读 z 是线性的，从原坐标算 z 是非线性的。</strong>若只给出两路总和，(2,0) 与 (1,1) 已经混在一起，再把总和平方也分不开。
        </p>
      </section>

      <DrawLineFailHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 表示定理 &amp; Bochner 随机傅里叶特征无偏性</h2>
        <p>
          例如给二维向量添上所有二次乘积，取 <MathTex tex="\phi(x)=(x_1^2,x_1x_2,x_2x_1,x_2^2)" />。两排逐项相乘再相加，正是 <MathTex tex="(x^\top z)^2" />。其中两项相同，说明特征可以冗余。核读数是内积，除以参考尺量自己的读数才得到单方向投影的系数。
        </p>
        <p>
          若后续只需要这些内积，直接用 <MathTex tex="k(x,z)=\langle\phi(x),\phi(z)\rangle" /> 即可。用每个标定点作参考尺，把两两读数排成 Gram 矩阵 K。参考尺一般不正交，即使用五个标定点，也得联立求出五个权重。插值时要求 Kα = y。数据含噪时，可以给过长的解加一点代价。
        </p>
      </section>

      <ProofBox title="表示定理（Representer Theorem）&amp; Bochner RFF 无偏性证明">
        <div className="proof-step">
          <strong>1. 核岭回归的解在哪里？</strong>
          <p>设损失为训练残差平方和加 <MathTex tex="\lambda\|w\|^2,\ \lambda>0" />。像 U01 那样把 w 分成样本特征张成空间内的投影和垂直残差。</p>
          <MathTex display tex="w=w_\parallel+w_\perp,\quad \langle w_\perp,\phi(x_i)\rangle=0" />
          <p>去掉垂直部分不改变任何训练预测，却能少付 <MathTex tex="\lambda\|w_\perp\|^2" />。因此最优解的垂直部分一定为零。这个论证同样适用于只依赖训练预测的损失加严格递增的范数惩罚。</p>
          <p>对这里的平方损失求导并令梯度为零，得到 <MathTex tex="\lambda w=\sum_i(y_i-f(x_i))\phi(x_i)" />。把括号内的差除以 λ 记作 αᵢ，代回训练点就得到</p>
          <MathTex display tex="f(\boldsymbol{x}) = \sum_{j=1}^{N}\alpha_j k(\boldsymbol{x}_j, \boldsymbol{x}),\qquad (\boldsymbol{K} + \lambda \boldsymbol{I})\boldsymbol{\alpha} = \boldsymbol{y}" />
        </div>
        <div className="proof-step">
          <strong>2. 随机余弦怎样算出一个核？</strong>
          <p>对于实值、连续、平移不变且 k(0)=1 的正定核，Bochner 定理给出一个频率分布，满足 <MathTex tex="k(x-y)=\mathbb{E}_\omega\cos(\omega^\top(x-y))" />。以高斯核为例，<MathTex tex="e^{-\gamma\|x-y\|^2}" /> 对应 <MathTex tex="\omega\sim\mathcal N(0,2\gamma I)" />。</p>
          <p>独立抽取 <MathTex tex="b\sim U[0,2\pi]" />，取 <MathTex tex="z(x)=\sqrt{2}\cos(\omega^\top x+b)" />。用积化和差式展开。</p>
          <MathTex display tex="z(x)z(y)=\cos(\omega^\top(x-y))+\cos(\omega^\top(x+y)+2b)" />
          <p>先对 b 平均，第二项为零。再对频率平均得到 k。抽取 D 对独立的频率和相位，拼成向量时除以 √D，内积就是 D 个乘积的平均。对固定点对，估计无偏，标准差按 <MathTex tex="1/\sqrt D" /> 缩小。某一次增加特征后误差仍可能变大。</p>
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶 · 核岭回归与高斯过程在何时给出相同的均值？">
        <p>取零均值高斯过程、相同的协方差核与独立同方差高斯观测噪声。把噪声方差设为上式的 λ，后验均值同样为 <MathTex tex="k_x^\top(K+\lambda I)^{-1}y" />。后验方差还依赖这些概率假设，使用前应检查是否校准。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：旋转 3D 抛物面 + 点击热力图动态加点</h2>
        <p>
          转动抛物面，看水平切面在原平面对应哪条曲线。再在热力图里加一个与邻居不同类的点，试着缩短作用范围。训练点附近的边界变得多复杂？要选范围，请先留出一组不参加拟合的点。
        </p>
      </section>

      <GuidedContrastCard chapterId="U16" />

      <KernelLiftLab />

      <BiasVarianceBasisLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>方法</th><th>本质视角</th><th>复杂度瓶颈</th></tr></thead>
            <tbody>
              <tr><td><strong>匹配滤波（U02）</strong></td><td>原始空间内积 + 门限</td><td>只能划超平面</td></tr>
              <tr><td>SVM / 核岭回归</td><td>用核计算特征内积</td><td>完整核矩阵含 N² 个数</td></tr>
              <tr><td><strong>RFF 随机特征</strong></td><td>显式采样 <MathTex tex="D" /> 个余弦基</td><td>固定频率分布，高维仍吃力</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U16" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 近似与失效实验室：重抽 RFF 种子与维数灾难</h2>
        <p>
          先区分三种成本。每轴均匀放 10 个点，d 维网格要 <MathTex tex="10^d" /> 个位置。精确核方法常受样本数 N 限制。随机傅里叶特征则要权衡特征数、计算量和近似误差。<strong>网格的指数增长不能直接套用到所有核算法。</strong>
          回想调光曲线。如果五个点刚好落在两段直线上，能不能只学一个转折的位置和斜率？这就是 U17 要手算的第一步。
        </p>
      </section>

      <RffAndCurseLab />

      <FailureResolutionDrawer chapterId="U16" onNavigateChapter={onNavigateChapter} />

      <U16CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b14 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b14.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b14.id} · {b14.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b14.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b14.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b14.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b14.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U15')}><ArrowLeft size={15} /> 上一讲：U15 局部与多尺度基</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 16 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U17')}>下一讲：U17 学出来的基 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
