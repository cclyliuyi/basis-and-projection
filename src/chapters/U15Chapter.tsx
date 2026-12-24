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
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么说小波是“变焦显微镜”，而 STFT 只是固定放大镜？', hint: <>STFT 全频段用一样宽的窗；小波在高频压窄（抓瞬态时刻）、低频拉宽（看准频率），刚好匹配真实世界。</> },
  { level: 'L2', question: '把相邻采样值 [5, 1] 做一次 Haar 平均与细节分解，得到什么？', hint: <>平均系数 <MathTex tex="(5+1)/\sqrt{2}" />，细节系数 <MathTex tex="(5-1)/\sqrt{2}" />。平缓区细节直接为 0——极度稀疏！</> },
  { level: 'L3', question: '为什么 Walsh–Hadamard 矩阵 H₂ⁿ 一定两两正交？', hint: <>分块归纳法：<MathTex tex="\boldsymbol{H}_{2m}\boldsymbol{H}_{2m}^{\mathrm{T}} = 2m\boldsymbol{I}_{2m}" />，非对角块正负抵消归零！</> },
  { level: 'L4', question: 'Walsh–Hadamard 矩阵在量子计算里叫什么名字？', hint: <>大名鼎鼎的 <strong>Hadamard 门</strong>——最小有限群 <MathTex tex="\mathbb{Z}_2" /> 上的傅里叶变换！</> },
  { level: 'L5', question: '小波和 Walsh 正交码各自最怕什么情况？', hint: <>小波缺平移不变性和斜向方向性；Walsh 码极怕非同步多径延迟（错 1 个码片正交性破灭）。</> },
];

export const U15Chapter: React.FC<U15ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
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
          傅里叶太“全局”（一刀切），有限元帽函数又太“死板”（固定小网格）。
          <strong>小波学会了像相机一样自动变焦，而有限群上的 Walsh–Hadamard 矩阵只靠 ±1 加减法就撑起了整个 CDMA 多用户通信！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U15" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 点击任意时频砖块：亲眼看固定窗 vs 变焦小波原子</h2>
        <p>
          走完上一讲的不确定性原理，我们已经认清现实：在“时间—频率”这张二维地图上，任何一个基函数原子占的地盘面积至少是 <MathTex tex="1/2" />，谁也没法缩成一个零面积的几何点。
        </p>
        <p>
          虽然砖块<strong>面积</strong>不能缩小，但砖块的<strong>长宽比</strong>完全由你说了算！传统的短时傅里叶变换（STFT）有点一根筋，全场不管高低频统统铺一模一样宽的方砖——结果看低频慢波嫌窗太短（频率糊），抓高频毛刺又嫌窗太长（时刻糊）。
          <strong>小波变换（Wavelet）</strong>干了一件极其聪明的事：<strong>低频把砖块横向拉长（慢快门看准音高），高频把砖块横向捏窄（快快门钉死冲击发生的毫秒时刻）</strong>！点击下面左右两张相平面里的任意一块砖，看看对应的时域波形原子是怎么自动变焦的：
        </p>
      </section>

      <TimeFreqZoomHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 多分辨正交分解与 ±1 归纳正交</h2>
        <p>
          很多人以为小波公式一定长得张牙舞爪。其实最经典的<strong>哈尔（Haar）多分辨小波</strong>，每一步只干小学二年级的两件事：把相邻两个采样点求个<strong>平均</strong>（留作粗轮廓 <MathTex tex="V_j" />），再求个<strong>差值</strong>（留作突变细节 <MathTex tex="W_j" />）。
          更有意思的是，如果把这套“只用 <MathTex tex="+1" /> 和 <MathTex tex="-1" /> 拼正交基”的思路推到极致，就会在有限群 <MathTex tex="\mathbb{Z}_2^n" /> 上长出无需任何浮点乘法的 <strong>Walsh–Hadamard 正交矩阵</strong>——它既是 3G/CDMA 手机扩频码的底座，也是量子计算机里每一段量子算法开场必敲的 <strong>Hadamard 叠加门</strong>！
        </p>
      </section>

      <ProofBox title="多分辨分析正交直和 &amp; Walsh–Hadamard 归纳正交证明">
        <div className="proof-step">
          <strong>1. Haar 多分辨分解（<MathTex tex="V_j \oplus W_j = V_{j+1}" />）：</strong>
          相邻两点旋转为粗平均 <MathTex tex="a_i=(x_{2i}+x_{2i+1})/\sqrt{2}" /> 与细差值 <MathTex tex="d_i=(x_{2i}-x_{2i+1})/\sqrt{2}" />，能量严格守恒：<MathTex tex="a_i^2+d_i^2=x_{2i}^2+x_{2i+1}^2" />。
        </div>
        <div className="proof-step">
          <strong>2. Hadamard 矩阵归纳正交：</strong>设 <MathTex tex="\boldsymbol{H}_m\boldsymbol{H}_m^{\mathrm{T}} = m\boldsymbol{I}_m" />：
          <MathTex display tex="\boldsymbol{H}_{2m}\boldsymbol{H}_{2m}^{\mathrm{T}} = \begin{bmatrix}2\boldsymbol{H}_m\boldsymbol{H}_m^{\mathrm{T}} &amp; \boldsymbol{0} \\ \boldsymbol{0} &amp; 2\boldsymbol{H}_m\boldsymbol{H}_m^{\mathrm{T}}\end{bmatrix} = 2m\,\boldsymbol{I}_{2m}" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：从 Haar 小波到 JPEG2000 的光滑小波">
        <p>
          Haar 是最朴素的分段常数小波（像台阶），零过冲抓住突变但表达平滑曲线偏粗。把母小波换成光滑紧支的 Daubechies / 双正交 9/7 小波，就能同时优雅照顾平滑渐变与锐利边缘——这就是 JPEG2000 告别马赛克方块效应的原因！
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
        <h2><span className="sec-num">04</span> 跨域与失效实验室：CDMA 多用户码与多径串扰</h2>
        <p>
          既然 Walsh 正交码只靠加减法就能让多个用户共享同一频段、内积完美归零，为什么后来 4G/5G 又忍痛从 CDMA 转向了 U05 讲的 OFDM？
          秘密就在下面的失效滑块里：Walsh 码的正交性特别“娇气”，它要求所有信号<strong>严丝合缝在同一微秒对齐到达</strong>。一旦城市高楼反射出晚到 1 个码片的多径回波，移位后的 <MathTex tex="\pm 1" /> 序列正交性当场破功，隔壁用户的声音立刻串进你的听筒！亲手打开多径滑块听听这场事故：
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
        <strong>第四幕总复盘（U11–U15）：</strong>
        采样是 <MathTex tex="\mathrm{sinc}" /> 正交基展开（U11）；MoM/FEM/FDTD 都是加权余量法选基（U12）；自由度是 DPSS 谱台阶宽度（U13）；积分守恒律锁死物理天花板（U14）；多尺度小波与有限群 ±1 基补齐了最后一块拼图（U15）。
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
