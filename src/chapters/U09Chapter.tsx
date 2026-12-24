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
  { level: 'L1', question: '为什么说无源“谐振腔”和有源“振荡器”数学上是同一个东西？', hint: <>因为两者都由一对共轭复极点决定！谐振腔有一点损耗，极点蹲在虚轴左边一点点（衰减）；振荡器靠放大电路补回损耗，极点刚好推到虚轴上（等幅起振）。</> },
  { level: 'L2', question: '极点从 p = −0.5 + 5j 挪到 p = −0.05 + 5j，品质因数 Q 变大了大约几倍？', hint: <><MathTex tex="Q = |p|/(2|\sigma|)" />。实部缩小 10 倍，所以 <strong>Q 暴涨约 10 倍</strong>——衰减慢 10 倍，选频峰也尖锐 10 倍！</> },
  { level: 'L3', question: '为什么不需要任何对称性，只看本征值落在复平面哪里就能断定系统生死？', hint: <>线性系统解是 <MathTex tex="\boldsymbol{x}(t)=\sum_i c_i \mathrm{e}^{\lambda_i t}\boldsymbol{v}_i" />，长度按 <MathTex tex="\mathrm{e}^{\mathrm{Re}(\lambda_i)t}" /> 缩放：只要有一个 <MathTex tex="\mathrm{Re}(\lambda_i)&gt;0" />，这一项迟早指数爆炸！</> },
  { level: 'L4', question: '电磁仿真的 FDTD 步长限制（CFL 条件）和深度学习 RNN 的梯度爆炸有什么共同点？', hint: <>都是“一步乘一个矩阵”的离散迭代 <MathTex tex="\boldsymbol{x}_{n+1}=\boldsymbol{G}\boldsymbol{x}_n" />。只要 <MathTex tex="\boldsymbol{G}" /> 有一个特征值跑到<strong>单位圆外</strong>，反复相乘就会指数爆炸！</> },
  { level: 'L5', question: '特征值全部在左半平面，就绝对不会出问题吗？', hint: <>不绝对！<strong>非正规矩阵</strong>（特征向量近乎平行）半路上能量可能先暴涨几十倍（瞬态增长 / 伪谱效应）。</> },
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
        <h1 className="chapter-title">没有对称性时：本征值的位置</h1>
        <p className="chapter-subtitle">
          找不到对称性、算不出漂亮解析基时怎么办？没关系——
          <strong>直接看特征值（极点）落在复平面哪里，一个系统的全部性格（稳、震、爆）全写在地图坐标上。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U09" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 动手拖一颗极点：切换 s 平面与 z 平面单位圆</h2>
        <p>
          在第二幕里，我们享受够了对称性白送的漂亮解析基；到了上一讲，没了平移对称还有封闭边界帮我们锁住正弦驻波。
          你肯定会问：<strong>如果一个现实电路、机械结构或神经网络，既歪七扭八毫无对称性，又带着损耗甚至外部放大电源，我们还能看透它吗？</strong>
        </p>
        <p>
          完全可以！这时候我们退一步，不再强求特征向量长得像正弦波那么标致，而是紧盯每个本征模式的<strong>特征值（工程上常叫“极点”）落在复平面地图的哪个坐标上</strong>。
          按住下面复平面里的小叉叉往右拖，同时盯紧右上角的时域冲激响应和下面的频域共振峰——越贴近虚轴（或离散 <MathTex tex="z" /> 平面的单位圆），品质因数 <MathTex tex="Q" /> 越高、选频峰越尖锐；一旦跨过那条生死线，系统当场自激爆炸！
        </p>
      </section>

      <PoleDragHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 为什么“左边稳、右边爆，圆内稳、圆外爆”是铁律？</h2>
        <p>
          很多同学在《信号与系统》里考前死记硬背：“拉普拉斯变换极点在左半平面稳定，Z 变换极点在单位圆内稳定”，考完试两天就混了。
          其实只要写出一行本征展开，这两条铁律根本不用背——因为<strong>连续微分是加法变指数 <MathTex tex="\mathrm{e}^{\lambda t}" />，离散迭代是一步乘一次 <MathTex tex="z^n" /></strong>：
        </p>
      </section>

      <ProofBox title="复平面稳定性判据与离散单位圆映射">
        <div className="proof-step">
          <strong>1. 连续时间系统：</strong><MathTex tex="\dot{\boldsymbol{x}}=\boldsymbol{A}\boldsymbol{x}" /> 的解是 <MathTex tex="\sum_i c_i\,\mathrm{e}^{\lambda_i t}\,\boldsymbol{v}_i" />，幅值按 <MathTex tex="\mathrm{e}^{\mathrm{Re}(\lambda_i)t}" /> 缩放：<MathTex tex="\mathrm{Re}(\lambda_i) &lt; 0" /> 必然衰减。
        </div>
        <div className="proof-step">
          <strong>2. 离散时间迭代映射：</strong>按步长 <MathTex tex="\Delta t" /> 采样得到 <MathTex tex="z = \mathrm{e}^{\lambda\Delta t}" />，于是 <MathTex tex="|z| = \mathrm{e}^{\mathrm{Re}(\lambda)\Delta t}" />：
          <MathTex display tex="\mathrm{Re}(\lambda) &lt; 0 \;\Longleftrightarrow\; |z| &lt; 1\text{（单位圆内稳定）}" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：RNN 反向传播为什么动不动梯度爆炸/消失？">
        <p>
          循环神经网络展开 <MathTex tex="T" /> 个时间步后，梯度要连乘 <MathTex tex="T" /> 次雅可比矩阵 <MathTex tex="\boldsymbol{J}_t" />。若其谱半径持续大于 1 就指数爆炸，持续小于 1 就指数归零——这催生了 LSTM/GRU 的加性门控和梯度裁剪，本质都在把本征值拉回单位圆附近。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：亲手播放 FDTD 波包过线爆炸！</h2>
        <p>点一下「爆炸 S=1.06」再播放，看看超过 CFL 临界线的那 0.06 是怎么把平滑波包炸成高频锯齿的。</p>
      </section>

      <GuidedContrastCard chapterId="U09" />

      <FdtdWaveSimLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>稳定性地图</th><th>越界后果</th></tr></thead>
            <tbody>
              <tr><td><strong>RLC 谐振腔 / 振荡器</strong></td><td>s 平面虚轴</td><td>右半平面指数起振（需限幅成极限环）</td></tr>
              <tr><td><strong>电磁 FDTD 仿真</strong></td><td>z 平面单位圆（S ≤ 1）</td><td>高频网格锯齿爆炸成 NaN</td></tr>
              <tr><td><strong>深度学习 RNN</strong></td><td>雅可比谱半径相对 1</td><td>梯度爆炸或长程记忆消失</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U09" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：非正规瞬态暴涨与非线性限幅</h2>
        <p>
          学到这里，最容易产生两个危险的盲区：第一，“既然右半平面会指数爆炸，为什么手机里的射频本振电路没有炸成烟花？”——因为晶体管电压升到电源轨就会饱和变钝（非线性限幅把无限发散摁成了稳定的<strong>极限环</strong>）。
        </p>
        <p>
          第二，也是无数资深工程师翻过车的暗礁：<strong>“所有极点都在左半平面，系统能量就一定乖乖往下掉吗？”</strong>
          错！如果矩阵本身拧巴（非正规矩阵，两个特征向量几乎挤成平行线），起初一正一负抵消得很安静的两个巨大模式，一旦衰减速度稍有快慢没对齐，半路上就会突然露出一截高达几十倍的<strong>瞬态能量洪峰（伪谱效应）</strong>，先把芯片烧穿再慢慢归零！在下面亲手拉开非正规剪切角看看这惊险一幕：
        </p>
      </section>

      <NonNormalFailureLab />

      <FailureResolutionDrawer chapterId="U09" onNavigateChapter={onNavigateChapter} />

      <U09CaseLab />

      <div className="lab-card capstone-card" id="u09-hippo-mamba">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">AI 时代王炸回响 · Mamba / HiPPO</span>
            <h4 className="lab-title">信号与系统在大模型时代的复活：左半平面状态矩阵 + U01 勒让德正交基 = Mamba 长序列记忆！</h4>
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
        <strong>《五步解剖协议》Step 3 深化：</strong>
        不管是电路运放、数值迭代还是循环神经网络，只要写成演化算子，<strong>第一眼永远先查本征值相对虚轴（或单位圆）的位置</strong>——顺手别忘了警惕非正规矩阵的“先飙再跌”。
      </div>

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U08')}><ArrowLeft size={15} /> 上一讲：U08 边界带来离散</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第三幕 · 第 9 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U10')}>下一讲：U10 对角化算子本身 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
