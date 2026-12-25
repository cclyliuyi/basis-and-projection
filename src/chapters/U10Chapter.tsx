import React from 'react';
import { U10CaseLab } from '../components/cases/Act3Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { Act3CapstoneLab } from '../components/capstones/Act1to3Capstones';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { InteractivePcaCloudLab } from '../components/u10/InteractivePcaCloudLab';
import { EigVsSvdLab } from '../components/u10/EigVsSvdLab';
import { NonlinearManifoldFailureLab } from '../components/u10/NonlinearManifoldFailureLab';
import { SvdCompressHook } from '../components/u10/SvdCompressHook';
import { BASIS_CARDS } from '../data/basisCards';

interface U10ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
  onNavigateAnchor: (id: string, anchor: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '在原矩阵上看不见对称，哪里还有对称？', hint: <>用每一列响应去量其他列，得到 <MathTex tex="H^\mathrm{T}H" />。实矩阵中两列的点积交换顺序不变，所以这张表总是对称。</> },
  { level: 'L2', question: '一张 100 × 100 灰度图保留五层，要存几个实数？', hint: <>逐层存两根单位向量及一个奇异值，需要 <MathTex tex="5(100+100+1)=1005" /> 个数。只比较个数时约为原图的 10%，还没算量化精度、文件头等开销。</> },
  { level: 'L3', question: '截断的最优解一定唯一吗？', hint: <>截断点两侧的正奇异值相等时，可能有多个最优解。二维单位阵只留一层，沿任何一条单位方向正交投影都达到相同误差。</> },
  { level: 'L4', question: '天线特征模与 MIMO 的计算有何不同？', hint: <>MIMO 可把信道分解为并行的奇异通道。经典天线特征模对电抗与电阻矩阵做广义特征分解，正交性涉及辐射功率的度量。</> },
  { level: 'L5', question: '两圈同心圆，直线投影能保住类别吗？', hint: <>理想的完整圆环向任意直线投影，内圈的投影区间都包含在外圈的区间里。若任务是分开两圈，可以先测到圆心的距离。U16 会继续讨论这种方法的前提。</> },
];

export const U10Chapter: React.FC<U10ChapterProps> = ({ onNavigateChapter, onOpenBasisCards, onNavigateAnchor }) => {
  const b10 = BASIS_CARDS.find((c) => c.id === 'B10');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U10 · 第三幕</span>
          <span className="meta-chip green">M4 谱 · M7 超越线性</span>
          <span className="meta-chip purple">Step 3 · 依任务选基</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">从输入输出的两套基到最优低秩逼近</h1>
        <p className="chapter-subtitle">
          有些装置只有两个输入旋钮，却有三路输出。输入方向只有两个坐标，输出却有三个，没法要求输出沿着原来的输入方向。
          <strong>我们可以换一个问题。长度相同的输入，哪些最容易被放大，哪些最容易被漏掉？</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U10" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 把矩阵当作一组响应，再逐层拆开</h2>
        <p>
          把 <MathTex tex="H" /> 的第 j 列看成只拨动第 j 个旋钮 1 格时的所有读数。输入方向 v 的读数是 Hv。现在取一对单位输入 v、w，两次输出能不能互相分开，取决于它们的内积。
        </p>
        <p>
          对实矩阵，<MathTex tex="(Hv)^\mathrm{T}(Hw)=v^\mathrm{T}(H^\mathrm{T}H)w" />。三窗例子里，两列分别为 (2, 1, 0) 与 (2, 0, 1)。每列量自己得 5，互相量得 4。
          所以哪怕 H 是长方形，<strong>用响应互相测量所得的表仍是对称方阵</strong>。这里重新用上 U03 的特征方向。
        </p>
        <MathTex display tex="H^\mathrm{T}H=\begin{bmatrix}5&amp;4\\4&amp;5\end{bmatrix},\qquad \lambda_1=9,\quad\lambda_2=1." />
        <p>
          同向输入对应 9，反向对应 1。这是长度倍率的平方，开根号正好得到 3 和 1。下面在 16 × 16 网格上画一幅图，把奇异值依次打开。再试一次剪切，比较特征分解与 SVD 依次在做什么。
        </p>
      </section>

      <SvdCompressHook />

      <EigVsSvdLab />

      <section className="prose">
        <h2><span className="sec-num">02</span> 为什么保留最大的 K 层能达到最小误差？</h2>
        <p>
          先固定比较规则。允许任意秩不超过 K 的矩阵 B，给每个格子相同的权重，求误差平方和最小。平方和的平方根叫 Frobenius 范数。改变权重、单独检测一盏灯，或比较同样字节数下的图像，都是别的问题。
        </p>
      </section>

      <ProofBox title="从内积表构造 SVD，再证明 Eckart–Young 的误差下界">
        <div className="proof-step">
          <strong>1. 找输入方向。</strong>令 <MathTex tex="G=H^\mathrm{H}H" />，上标 H 表示共轭转置。G 为厄米矩阵，且 <MathTex tex="x^\mathrm{H}Gx=\|Hx\|^2\ge 0" />。取它的一组标准正交特征向量 <MathTex tex="v_i" />，从大到小写特征值 <MathTex tex="\sigma_i^2" />。
        </div>
        <div className="proof-step">
          <strong>2. 配输出方向。</strong>设 H 的秩为 r，对前 r 个正奇异值取 <MathTex tex="u_i=Hv_i/\sigma_i" />。因为
          <MathTex display tex="u_i^\mathrm{H}u_j=\frac{v_i^\mathrm{H}Gv_j}{\sigma_i\sigma_j}=\delta_{ij}," />
          这些输出方向也标准正交。零特征值对应的输入被送到零。把输出方向补成一组基，在任意输入上先用 V 量，再按倍率用 U 拼回来。
          <MathTex display tex="\boldsymbol{H} = \boldsymbol{U}\boldsymbol{\Sigma}\boldsymbol{V}^{\mathrm{H}} = \sum_{i=1}^{r}\sigma_i \boldsymbol{u}_i \boldsymbol{v}_i^{\mathrm{H}}" />
        </div>
        <div className="proof-step">
          <strong>3. 任何方案都有下界。</strong>令 P 为到 B 的列空间的正交投影。在 B 的每一列允许到达的空间里，PH 是逐列最近点，故
          <MathTex display tex="\|H-B\|_F^2\ge\|(I-P)H\|_F^2=\|H\|_F^2-\sum_i \sigma_i^2\|Pu_i\|^2." />
          最后一项用了输入方向的正交性。每个权重 <MathTex tex="\|Pu_i\|^2" /> 在 0 和 1 之间，求和至多为 P 的秩，因为把完整正交基投到一个 K 维以内的子空间，投影长度平方和就是该空间维数。
        </div>
        <div className="proof-step">
          <strong>4. 截断达到下界。</strong>把权重从小奇异值挪给大奇异值，保留的平方和只增不减。于是最多保住最大的 K 个平方。用前 K 对方向重建正好做到这一点。
          <MathTex display tex="\|\boldsymbol{H} - \boldsymbol{H}_K\|_{\mathrm{F}} = \sqrt{\sum_{i=K+1}^{r}\sigma_i^2} = \min_{\mathrm{rank}(\boldsymbol{B})\le K}\|\boldsymbol{H}-\boldsymbol{B}\|_{\mathrm{F}}" />
        </div>
        <p>这里 <MathTex tex="0\le K\le r" />。若截断处有并列，达到最小值的近似可能不唯一。该等式比较的是被分解的矩阵。它本身若有噪声，不能据此直接决定去噪该留几层。</p>
      </ProofBox>

      <CollapsibleCard title="主成分分析怎样从中心化数据的 SVD 得到？">
        <p>
          把零均值数据排成矩阵 <MathTex tex="\boldsymbol{X}" />，做 SVD 得 <MathTex tex="\boldsymbol{X}=\boldsymbol{U}\boldsymbol{\Sigma}\boldsymbol{V}^{\mathrm{T}}" />。
          用 1/N 作归一化，协方差矩阵为 <MathTex tex="C=X^\mathrm{T}X/N=V\Sigma^\mathrm{T}\Sigma V^\mathrm{T}/N" />。右奇异向量给出主轴，样本在轴上的读数排成 <MathTex tex="XV=U\Sigma" />。若改用 1/(N−1)，方向不变。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 加入几个离群点，主轴会怎样转动？</h2>
        <p>
          在下面这批数据中，先把试探轴转到投影方差最大的位置。再远远地添一个点，观察平均点和主轴怎样移动。这里“保留比例”指中心化后的平方和占比，与分类正确率、识别小目标的能力需要分开评估。
        </p>
      </section>

      <GuidedContrastCard chapterId="U10" />

      <InteractivePcaCloudLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>被分解的矩阵是谁？</th><th>得到的“专属好基”</th></tr></thead>
            <tbody>
              <tr><td><strong>MIMO 多天线通信</strong></td><td>无线信道矩阵 <MathTex tex="\boldsymbol{H}" /></td><td>互不干扰的并行本征波束通道</td></tr>
              <tr><td><strong>天线特征模 CMA</strong></td><td>异形导体阻抗矩阵 <MathTex tex="\boldsymbol{X},\boldsymbol{R}" /></td><td>远场正交辐射特征电流模</td></tr>
              <tr><td><strong>大模型 LoRA（U20）</strong></td><td>权重微调增量 <MathTex tex="\Delta\boldsymbol{W}" /></td><td>仅存低秩因子 <MathTex tex="\boldsymbol{B}\boldsymbol{A}" /> 省爆显存</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U10" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 区分同心圆，只量直线上的投影够吗？</h2>
        <p>
          若数据来自两个完整的同心圆环，只记一条直线上的位置，中心附近的读数会同时来自两个圆。试着转轴，再比较半径这个量。保留总方差与辨认内外圈是两个目标。
        </p>
      </section>

      <NonlinearManifoldFailureLab />

      <FailureResolutionDrawer chapterId="U10" onNavigateChapter={onNavigateChapter} />

      <U10CaseLab />

      <Act3CapstoneLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 第三幕总复盘与选型身份证</h2>
      </section>

      <div className="insight-callout">
        <strong>从鼓面到礼堂。</strong>查边界，判断哪些空间形状合格。追踪份数，分清长期衰减与短时放大。设计测量时还要看最弱方向，做压缩时要问遗漏的细节会不会改变决定。
        <div><button type="button" className="lab-btn primary" onClick={() => onNavigateAnchor('U10', 'hall')}>第三幕问题导学 · 礼堂与夜景 <ArrowRight size={15} /></button></div>
      </div>

      {b10 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b10.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b10.id} · {b10.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b10.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b10.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b10.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b10.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U09')}><ArrowLeft size={15} /> 上一讲 · U09 振幅、极点与稳定性</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第三幕 · 第 10 / 20 讲（已收官）</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U11')}>下一幕：U11 采样：时间与空间 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
