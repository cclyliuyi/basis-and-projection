import React from 'react';
import { U15CaseLab } from '../components/cases/Act4Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { Act4CapstoneLab } from '../components/capstones/Act4to5Capstones';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { CdmaWalshLab } from '../components/u15/CdmaWalshLab';
import { QuantumCollapseDividerLab } from '../components/GlobalViews/AiFrontierPanels';
import { FreehandWaveletLab } from '../components/u15/FreehandWaveletLab';
import { TimeFreqZoomHook } from '../components/u15/TimeFreqZoomHook';
import { BASIS_CARDS } from '../data/basisCards';
import { LiveVoiceWaveletFftLab } from '../viz/UserMediaInputs';

interface U15ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
  onNavigateAnchor: (id: string, anchor: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么说小波是“变焦显微镜”，而 STFT 只是固定放大镜？', hint: <>STFT 全频段用一样宽的窗；小波在高频压窄（抓瞬态时刻）、低频拉宽（看准频率），刚好匹配真实世界。</> },
  { level: 'L2', question: '把相邻采样值 [5, 1] 做一次 Haar 平均与细节分解，得到什么？', hint: <>平均系数 <MathTex tex="(5+1)/\sqrt{2}" />，细节系数 <MathTex tex="(5-1)/\sqrt{2}" />。平缓区细节直接为 0——极度稀疏！</> },
  { level: 'L3', question: '为什么 Walsh–Hadamard 矩阵 H₂ⁿ 一定两两正交？', hint: <>分块归纳法：<MathTex tex="\boldsymbol{H}_{2m}\boldsymbol{H}_{2m}^{\mathrm{T}} = 2m\boldsymbol{I}_{2m}" />，非对角块正负抵消归零！</> },
  { level: 'L4', question: 'Walsh–Hadamard 矩阵在量子计算里叫什么名字？', hint: <>大名鼎鼎的 <strong>Hadamard 门</strong>——最小有限群 <MathTex tex="\mathbb{Z}_2" /> 上的傅里叶变换！</> },
  { level: 'L5', question: '把记录或码挪一格，哪些读数会变？', hint: <>逐层配对的 Haar 会改变系数分布。Walsh 码错位后要重新投影，有的只变号，有的会串到别人那一行。</> },
];

export const U15Chapter: React.FC<U15ChapterProps> = ({ onNavigateChapter, onOpenBasisCards, onNavigateAnchor }) => {
  const b15 = BASIS_CARDS.find((c) => c.id === 'B15');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U15 · 第四幕 补全章</span>
          <span className="meta-chip green">M1 表示 · M3 对称 · M5 自由度</span>
          <span className="meta-chip purple">Step 5 · 多尺度与有限群</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">局部与多尺度基：小波、Gabor 与有限群正交基</h1>
        <p className="chapter-subtitle">
          把相邻两拍的数相加、相减，分别除以 2，就得到均值和半差。逐层配对能分出不同尺度的细节。<strong>为什么写成标准正交的 Haar 小波时，要改成除以 √2？再把正负模板铺满整段，看看 Walsh 码如何分离同步用户。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U15" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 点击任意时频砖块：亲眼看固定窗 vs 变焦小波原子</h2>
        <p>
          U14 用能量标准差给同一个连续窗的时频宽度乘积设了下界。下面的砖块是分析范围的示意图。时频分布往往有尾部，并没有硬边框。
        </p>
        <p>
          短时傅里叶变换（STFT）移动同一扇窗，在窗内切换频率。小波改变一个局部模板的位置与长短。下面各点一块高频和低频的砖，比较波形持续了多久、包含几次起伏。把整段看作八拍，哪一块像全段半差，哪一块像最后两拍的半差？
        </p>
      </section>

      <TimeFreqZoomHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 多分辨正交分解与 ±1 归纳正交</h2>
        <p>
          对 (8, 0) 用 (1, 1)、(1, −1) 投影，每个内积都是 8，除以模板的长度平方 2，两个份数都是 4。这两把尺的长度都是 √2。先把尺归一化，再做内积，两个系数就都变成 <MathTex tex="4\sqrt{2}" />。平方和恰好是 64。另一条路是让所有正负模板都覆盖全段，按二进制分组构造 Walsh–Hadamard 矩阵。
        </p>
      </section>

      <ProofBox title="多分辨分析正交直和 &amp; Walsh–Hadamard 归纳正交证明">
        <div className="proof-step">
          <strong>1. Haar 多分辨分解（<MathTex tex="V_j \oplus W_j = V_{j+1}" />）：</strong>
          在每一对上改用单位长度的模板，得到 <MathTex tex="a_i=(x_{2i}+x_{2i+1})/\sqrt{2}" /> 与 <MathTex tex="d_i=(x_{2i}-x_{2i+1})/\sqrt{2}" />。两行垂直，逆变换是同一个加减步骤。对实数输入，<MathTex tex="a_i^2+d_i^2=x_{2i}^2+x_{2i+1}^2" />。
          不同对的支撑互不重叠，同一对的均值与细节垂直。每类各有原维数的一半，合起来张成整个细层。只对均值重复，得到嵌套的正交分解。
        </div>
        <div className="proof-step">
          <strong>2. Hadamard 矩阵归纳正交。</strong>从 <MathTex tex="H_1=[1]" /> 出发，下一阶按块写成
          <MathTex display tex="H_{2m}=\begin{bmatrix}H_m &amp; H_m\\ H_m &amp; -H_m\end{bmatrix}." />
          若 <MathTex tex="H_m H_m^{\mathrm{T}}=m I_m" />，两块交叉项正负抵消，得到
          <MathTex display tex="\boldsymbol{H}_{2m}\boldsymbol{H}_{2m}^{\mathrm{T}} = \begin{bmatrix}2\boldsymbol{H}_m\boldsymbol{H}_m^{\mathrm{T}} &amp; \boldsymbol{0} \\ \boldsymbol{0} &amp; 2\boldsymbol{H}_m\boldsymbol{H}_m^{\mathrm{T}}\end{bmatrix} = 2m\,\boldsymbol{I}_{2m}" />
          因此每行长度为 <MathTex tex="\sqrt{2m}" />，整体除以这个数才得到正交归一矩阵。同步接收时，可用相关读数除以码长找回每一路的份数。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：从 Haar 小波到 JPEG2000 的光滑小波">
        <p>
          Haar 用一段段常数表示信号。边缘恰好对齐时少量项就很有效，错开后同一个边缘可能需要多层细节。换用支撑更长、更光滑的小波，往往能以更少系数近似平滑段。JPEG2000 的双正交小波也是这种多尺度思路的应用。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 手绘 PK 实验室：小波 vs 傅里叶谁赢？</h2>
        <p>试试在曲线上自己涂出一个孤立尖峰，再切换「纯正弦」预设——<strong>没有“永远最强”的基，只有最对脾气的基！</strong></p>
      </section>

      <GuidedContrastCard chapterId="U15" />

      <FreehandWaveletLab />

      <LiveVoiceWaveletFftLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>选用的多尺度 / 有限群基</th><th>杀手锏</th></tr></thead>
            <tbody>
              <tr><td><strong>JPEG2000 / 故障检测</strong></td><td>多尺度小波基</td><td>同时锁死低频轮廓与高频瞬态冲击</td></tr>
              <tr><td><strong>CDMA 扩频通信</strong></td><td>Walsh–Hadamard ±1 基</td><td>零乘法器极速区分多用户</td></tr>
              <tr><td><strong>量子计算</strong></td><td>Hadamard 门（<MathTex tex="\mathbb{Z}_2" /> DFT）</td><td>一键构造等权叠加态</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U15" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 跨域与失效实验室 · 码片错位后的投影</h2>
        <p>
          每个用户用一行正负号代表自己。发送 +1 就用原行，发送 −1 就把整行反号。接收端只能看到四行之和。同步时，拿自己的行做内积再除以 4，其他用户恰好抵消。
          下方把一行循环右移，接收端的尺保持原位。先猜会有几个人读错，再分别试用户 2 和用户 1。这里假设同一行反复发送，只考察错位这一个因素。
        </p>
      </section>

      <CdmaWalshLab />

      <div className="lab-card capstone-card" id="u15-quantum-hadamard">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">量子力学支线收束 · Hadamard 换基与坍缩</span>
            <h4 className="lab-title">经典波 vs 量子态：90% 的内积换基同构，与 10% 的“测量坍缩”唯一分水岭！</h4>
          </div>
        </div>
        <div className="lab-body">
          <QuantumCollapseDividerLab />
        </div>
      </div>

      <FailureResolutionDrawer chapterId="U15" onNavigateChapter={onNavigateChapter} />

      <U15CaseLab />

      <Act4CapstoneLab />

      <section className="prose"><h2><span className="sec-num">05</span> 第四幕总复盘与选型身份证</h2></section>

      <div className="insight-callout">
        <strong>从两支话筒到一份验收报告。</strong>
        先判断测量能否分开候选，再看网格和假设。用奇异值估算误差能放大多少，给短响和慢变化选不同长度的尺。最后换一条没用过的记录，复验自己最在意的结论。
        <div><button type="button" className="lab-btn primary" onClick={() => onNavigateAnchor('U15', 'radar')}>第四幕问题导学 · 智能车与验灯 <ArrowRight size={15} /></button></div>
      </div>

      {b15 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b15.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b15.id} · {b15.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b15.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b15.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b15.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b15.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U14')}><ArrowLeft size={15} /> 上一讲：U14 不确定性与积分约束</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 15 / 20 讲（已收官）</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U16')}>下一幕：U16 升维与核 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
