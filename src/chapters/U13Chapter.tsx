import React from 'react';
import { U13CaseLab } from '../components/cases/Act4Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { DofCliffHook } from '../components/u13/DofCliffHook';
import { SuperResFailureLab } from '../components/u13/SuperResFailureLab';
import { WaterfillingMimoLab } from '../components/u13/WaterfillingMimoLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U13ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么 2WT 不是硬截止？', hint: <>它是各方向带内能量占比之和。过渡区还有介于 0 和 1 之间的值，数能用的方向要先约定门槛。</> },
  { level: 'L2', question: '时长 T = 2 秒，频带为 −500 到 500 Hz，大约有多少个集中方向？', hint: <><MathTex tex="2WT=2\times 500\times 2=2000" /> 给出数量级，这里的 W 是半带宽。</> },
  { level: 'L3', question: 'MIMO 通信“注水算法”为什么差得离谱的信道直接一滴功率不给？', hint: <>拉格朗日乘子导数相等给出 <MathTex tex="p_i = \max(0,\;\mu - 1/g_i)" />——太高的噪声台阶根本淹不到水！</> },
  { level: 'L4', question: '光学/天线衍射极限跟 DPSS 谱台阶有什么关系？', hint: <>把时间-带宽换成“孔径-角谱”，同一个算子给出了有效球面模式上限 <MathTex tex="N\approx ka" />、总自由度 <MathTex tex="\approx (ka)^2" />。</> },
  { level: 'L5', question: '强行“超分辨”求逆为什么会把模糊照片毁成雪花？', hint: <>台阶外的奇异值 <MathTex tex="\sigma_k" /> 极小，直接除以它会把微小噪声狂放大几百倍——必须截断或 Tikhonov 正则。</> },
];

export const U13Chapter: React.FC<U13ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b12 = BASIS_CARDS.find((c) => c.id === 'B12');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U13 · 第四幕</span>
          <span className="meta-chip green">M5 自由度</span>
          <span className="meta-chip purple">Step 4 · 算自由度与天花板</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">自由度与信息</h1>
        <p className="chapter-subtitle">
          一台相机会把两盏灯拍成一团亮光。把同一团光多存一倍的像素，能分清是哪盏灯更亮吗？<strong>把总亮度和亮度差看成两个方向。先量能通过多少，再决定怎样分配功率、怎样复原。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U13" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 换半带宽，看 Slepian 序列的能量集中率</h2>
        <p>
          在同一段时间内，把记录从 16 点加密到 32 点。仪器能接收的频带没有变，多出来的读数有多少是独立的？一条非零的连续信号不能同时严格限时、严格带限。我们问的是，在有限时段内选一个形状，能让多少能量落入目标频带？
        </p>
        <p>
          令离散序列长度为 N，半带宽为 w 周/样本。下面滑块里的 W 就是这个归一化的 w。若每秒采 <MathTex tex="f_{\mathrm{s}}" /> 点、物理半带宽为 B Hz，那么 <MathTex tex="w=B/f_{\mathrm{s}}" />，<MathTex tex="2Nw=2BT" />。观察过渡区有几根柱子，改动 w 时是否一起跳到零。
        </p>
      </section>

      <DofCliffHook />

      <ProofBox title="从一个频带投影算出 2Nw，为什么它只估计可用方向数">
        <div className="proof-step">
          <strong>1. 展开带内能量。</strong>对单位向量 x，写下离散时间傅里叶变换在区间 [−w,w] 的能量。展开模方后，得二次型 <MathTex tex="x^*Cx" />，其中
          <MathTex display tex="C_{mn}=\int_{-w}^{w}\mathrm{e}^{2\pi\mathrm{j}(m-n)\nu}\,\mathrm{d}\nu=2w\,\mathrm{sinc}\bigl(2w(m-n)\bigr)." />
        </div>
        <div className="proof-step">
          <strong>2. 沿正交方向逐个量。</strong>全频率周期的能量为 1，所以各特征值位于 [0,1]。展开到正交特征基，带内能量是特征值的加权平均。最大值由第一条特征向量取得，限制在其正交补就得到第二条。依次得到 DPSS。
        </div>
        <div className="proof-step">
          <strong>3. 加起来。</strong>每个对角元都是 2w，故 <MathTex tex="\sum_k\lambda_k=\mathrm{tr}\, C=2Nw" />。当大部分特征值靠近 1 或 0 时，这个和接近高集中方向的个数。谱的形状需要另行分析，求迹本身推不出阶跃。例如取 16 点、w=⅛，和为 4，超过 90% 的只有 3 个。
        </div>
      </ProofBox>

      <section className="prose">
        <h2><span className="sec-num">02</span> 既然通道有好有坏，功率怎么分最划算？</h2>
        <p>
          再看另一类通道。把有白噪声的线性信道做 SVD，在已知各路增益且输入可按路分配时，给定总功率 <MathTex tex="P" />，怎样使 <MathTex tex="\sum_i\log_2(1+p_i g_i)" /> 最大？
        </p>
        <p>
          给一条通道再加一点功率，容量收益随已有功率递减。把同样一小份功率从收益低的一路挪给收益高的一路，总容量就会增加。直到<strong>已使用通道的边际收益相等</strong>，未使用通道从零开始的收益也不更大。
        </p>
      </section>

      <ProofBox title="MIMO 注水功率分配最优解（拉格朗日乘子零跳步）">
        <div className="proof-step">
          <strong>1. 构造拉格朗日函数：</strong>增益 <MathTex tex="g_i = \sigma_i^2 / N_0" />，总功率 <MathTex tex="\sum_i p_i = P" />：
          <MathTex display tex="\mathcal{J}(\boldsymbol{p},\nu) = \sum_i \log_2(1 + p_i g_i) - \nu\left(\sum_i p_i - P\right)" />
        </div>
        <div className="proof-step">
          <strong>2. 比较边际收益。</strong>要求 <MathTex tex="p_i\ge 0" />。若 <MathTex tex="p_i>0" />，令 <MathTex tex="g_i/[(1+p_i g_i)\ln 2]=\nu" />，记 <MathTex tex="\mu=1/(\nu\ln 2)" />。若在零处收益已不超过 ν，这一路就取零。对正增益的各路有
          <MathTex display tex="p_i^* = \max\!\left(0,\; \mu - \frac{1}{g_i}\right)" />
          调整水位 μ，使各路功率之和恰为 P。零增益通道不增加容量。目标是凹函数，满足这些条件即得到全局最优解。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：Tikhonov 软阻尼跟截断 SVD 的本质关系">
        <p>
          截断 SVD 只对保留的非零奇异值取倒数，其余置零。常把惩罚项写成 <MathTex tex="\lambda\|x\|^2" />，下面的反卷积实验用 <MathTex tex="\alpha^2\|x\|^2" />，滤波因子就是 <MathTex tex="\sigma_k/(\sigma_k^2+\alpha^2)" />。取 α=0.1 就等于取 λ=0.01。两种写法代表同一个取舍。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：互动调节增益的 MIMO 注水功率杯</h2>
        <p>
          试着在下面把第 4 路子信道的底噪台阶拉高到越过蓝色水位线——你会亲眼看到最优分配器毫不犹豫地把第 4 路功率砍成 0，集中火力喂饱前 3 路好通道，总比特率反而比平均主义高出一大截！
        </p>
      </section>

      <GuidedContrastCard chapterId="U13" />

      <WaterfillingMimoLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>双重限制</th><th>有效自由度账本</th></tr></thead>
            <tbody>
              <tr><td><strong>时限带限信号</strong></td><td>时长 T + 带宽 W</td><td><MathTex tex="\approx 2WT" />（DPSS 悬崖）</td></tr>
              <tr><td><strong>天线/光学成像</strong></td><td>孔径 a + 视角</td><td><MathTex tex="\approx (ka)^2" />（衍射极限）</td></tr>
              <tr><td><strong>MIMO 通信</strong></td><td>发射功率 + 空间通道</td><td>活跃奇异值注水个数</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U13" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：盲目超分辨爆炸 vs Tikhonov 正则</h2>
        <p>
          若某方向的奇异值为 <MathTex tex="10^{-4}" />，直接求逆就会把这一路的噪声也放大一万倍。若恰为零，沿这个方向变化不会改变读数。给定信噪比时，截断或正则化能减少部分误差，代价是压低真实细节。先调噪声，再查使均方根误差最小的设置有没有改变。
        </p>
      </section>

      <SuperResFailureLab />

      <FailureResolutionDrawer chapterId="U13" onNavigateChapter={onNavigateChapter} />

      <U13CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b12 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b12.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b12.id} · {b12.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b12.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b12.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b12.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b12.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U12')}><ArrowLeft size={15} /> 上一讲：U12 数值方法即选基</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 13 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U14')}>下一讲：U14 不确定性与积分约束 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
