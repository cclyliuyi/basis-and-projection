import React from 'react';
import { U04CaseLab } from '../components/cases/Act2Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { AperturePropagationLab } from '../components/u04/AperturePropagationLab';
import { LtiSineHook } from '../components/u04/LtiSineHook';
import { PhaseVsMagLab } from '../components/u04/PhaseVsMagLab';
import { SymmetryBreakLab } from '../components/u04/SymmetryBreakLab';

interface U04ChapterProps {
  onNavigateChapter: (id: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '什么叫“时不变”？用大白话说就是一句话。',
    hint: (
      <>
        <strong>今天做实验跟明天做实验，只要你扔进去一模一样的输入，出来的波形就一模一样（只是晚出来一天）。</strong>
        系统的脾气不看钟表。
      </>
    ),
  },
  {
    level: 'L2',
    question: '直接代入证明：为什么复指数 e^{jωt} 是平移算子 S_τ 的本征函数？',
    hint: (
      <>
        把 <MathTex tex="t" /> 换成 <MathTex tex="t-\tau" />：
        <MathTex tex="S_\tau\{\mathrm{e}^{\mathrm{j}\omega t}\} = \mathrm{e}^{\mathrm{j}\omega(t-\tau)} = \mathrm{e}^{-\mathrm{j}\omega\tau}\cdot\mathrm{e}^{\mathrm{j}\omega t}" />。
        波形形状一点没变，只是整体乘了一个和 <MathTex tex="t" /> 无关的常数因子 <MathTex tex="\mathrm{e}^{-\mathrm{j}\omega\tau}" />——这正是本征函数的定义！
      </>
    ),
  },
  {
    level: 'L3',
    question: '课本总说“卷积定理是傅里叶变换的性质”，为什么这一讲说它其实是被“平移对称”逼出来的？',
    hint: (
      <>
        因为哪怕你完全不提傅里叶变换，光靠“线性 + 与所有平移对易”两个条件就能严格推出系统的输入输出必然是卷积 <MathTex tex="y=x*h" />；而复指数是所有平移算子的共同本征函数，换到这组基上，所有与平移对易的算子自然全部对角化（卷积变乘法）。
      </>
    ),
  },
  {
    level: 'L4',
    question: '除了电路 LTI 系统和天线口径，AI 里哪个大名鼎鼎的结构也靠“平移对易⇒必然是卷积”？',
    hint: (
      <>
        <strong>卷积神经网络（CNN）！</strong>识别一只猫，猫在照片左上角还是右下角都还是猫（平移等变）。数学直接规定了满足平移等变的线性层必须是卷积（U18 会正面重逢这条定理）。
      </>
    ),
  },
  {
    level: 'L5',
    question: '多普勒频移或有限长度硬截断，为什么会让傅里叶频谱“漏水”或生出新频率？',
    hint: (
      <>
        多普勒让信道本身随时间变化，不再和所有平移算子对易；有限截断相当于乘了一个矩形窗，窗外为 0、窗内为 1，本身就破坏了“处处都一样”的平移对称性，所以原本一根干净的谱线会在频域洒开旁瓣。
      </>
    ),
  },
];

export const U04Chapter: React.FC<U04ChapterProps> = ({ onNavigateChapter }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U04 · 第二幕</span>
          <span className="meta-chip green">M3 对称 → 解耦</span>
          <span className="meta-chip purple">Step 2 · 找算子与对称群</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">平移对称与傅里叶</h1>
        <p className="chapter-subtitle">
          从这一幕开始，我们要领一份数学送的“超级免费午餐”：
          <strong>不用再苦苦凑基函数了——只要系统有平移对称性，它自己就会指名道姓地把复指数（傅里叶基）送上门来。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U04" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 先玩个小实验：为什么正弦波总能“全身而退”？
        </h2>
        <p>
          你可能从大二就被反复灌输：“正弦波通过任意线性时不变（LTI）系统，出来的还是同频率的正弦波。”
          但你有没有琢磨过：三角波不行，方波不行，锯齿波也不行——<strong>凭什么偏偏是正弦波享受这种 VIP 待遇？</strong>
        </p>
      </section>

      <LtiSineHook />

      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 原来不是正弦凑巧好用，是“平移对称”唯一钦点了它
        </h2>
        <p>
          把“延迟 <MathTex tex="\tau" /> 秒”看成一个动作，叫平移算子 <MathTex tex="(S_\tau x)(t) = x(t-\tau)" />。
          所谓<strong>时不变</strong>，就是“先延迟再进系统”和“先进系统再延迟”结果完全一样——写成算子对易关系就是：
        </p>
        <MathTex display tex="\mathcal{L}\,S_\tau = S_\tau\,\mathcal{L} \quad (\forall\,\tau\in\mathbb{R})" />
        <p>
          别小看这短短一行！它几乎把系统的长相和最棒的坐标系一口气全敲定了：
        </p>
      </section>

      <CollapsibleCard title="零痛感热身：为什么工程师一提傅里叶就爱写复指数 e^{jωt}？（其实比背三角公式省心十倍！）" defaultOpen>
        <p>
          很多本科同学一看到虚数 <MathTex tex="\mathrm{j}=\sqrt{-1}" /> 心里就打怵：“真实世界里的电压和声音明明都是实数，干嘛非要扯进虚数折磨人？”
          其实恰恰相反——<strong>复指数是数学家发明的“免背三角积化和差偷懒神器”！</strong>
        </p>
        <p>
          如果只用实数，你把 <MathTex tex="\cos(\omega t)" /> 往后推迟 <MathTex tex="\tau" /> 秒，它会裂成{' '}
          <MathTex tex="\cos(\omega\tau)\cos(\omega t) + \sin(\omega\tau)\sin(\omega t)" />，一条基函数当场碎成两条，矩阵没法变成纯对角线。
          但欧拉公式 <MathTex tex="\mathrm{e}^{\mathrm{j}\omega t} = \cos(\omega t) + \mathrm{j}\sin(\omega t)" /> 把横坐标（余弦）和纵坐标（正弦）捆成了<strong>二维圆盘上一根匀速转圈的秒针</strong>：
          推迟 <MathTex tex="\tau" /> 秒，不过是把秒针顺时针拨了 <MathTex tex="\omega\tau" /> 角，写成乘法就是干干净净的{' '}
          <MathTex tex="\mathrm{e}^{-\mathrm{j}\omega\tau}\cdot\mathrm{e}^{\mathrm{j}\omega t}" />！一根指针进去，还是同一根指针出来。
        </p>
      </CollapsibleCard>

      <ProofBox title="线性 + 与所有平移对易 ⇒ 必然是卷积，且复指数是对角化基">
        <div className="proof-step">
          <strong>1. 把任意输入拆成一排小脉冲：</strong>任意信号都能写成无穷多个平移冲激的叠加：
          <MathTex display tex="x(t) = \int_{-\infty}^{\infty} x(\tau)\,\delta(t-\tau)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} x(\tau)\,(S_\tau\delta)(t)\,\mathrm{d}\tau" />
        </div>
        <div className="proof-step">
          <strong>2. 依次用“线性”和“对易”穿过系统：</strong>记系统对单个冲激的反应为 <MathTex tex="h(t)=\mathcal{L}\{\delta\}(t)" />：
          <MathTex display tex="\mathcal{L}\{x\}(t) = \int_{-\infty}^{\infty} x(\tau)\,\mathcal{L}\{S_\tau\delta\}(t)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} x(\tau)\,(S_\tau\mathcal{L}\delta)(t)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} x(\tau)\,h(t-\tau)\,\mathrm{d}\tau = (x*h)(t)" />
          卷积公式不是谁硬背的规定，是<strong>线性 + 时不变</strong>自动逼出来的唯一形式！
        </div>
        <div className="proof-step">
          <strong>3. 再把复指数喂进去看看：</strong>
          <MathTex display tex="(S_\tau\,\mathrm{e}^{\mathrm{j}\omega \cdot})(t) = \mathrm{e}^{\mathrm{j}\omega(t-\tau)} = \mathrm{e}^{-\mathrm{j}\omega\tau}\,\mathrm{e}^{\mathrm{j}\omega t}" />
          所以对每一个 <MathTex tex="\tau" />，复指数都是 <MathTex tex="S_\tau" /> 的本征函数！代进卷积积分立刻得：
          <MathTex display tex="\mathcal{L}\{\mathrm{e}^{\mathrm{j}\omega t}\} = \left(\int_{-\infty}^{\infty} h(\tau)\,\mathrm{e}^{-\mathrm{j}\omega\tau}\,\mathrm{d}\tau\right)\mathrm{e}^{\mathrm{j}\omega t} = H(\mathrm{j}\omega)\,\mathrm{e}^{\mathrm{j}\omega t}" />
          时域里纠缠的卷积，一换到复指数基里瞬间就变成了逐点相乘的标量 <MathTex tex="H(\mathrm{j}\omega)" />。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：允许指数衰减，就顺手变出拉普拉斯变换">
        <p>
          如果信号不会自己衰减（比如阶跃函数），直接做傅里叶积分会发散。把本征函数从纯振荡的{' '}
          <MathTex tex="\mathrm{e}^{\mathrm{j}\omega t}" /> 稍稍放宽成带衰减包络的 <MathTex tex="\mathrm{e}^{(\sigma+\mathrm{j}\omega)t}=\mathrm{e}^{st}" />，
          同一套“本征函数对角化”逻辑原封不动地变出了电路与控制课里的<strong>拉普拉斯变换</strong>。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2>
          <span className="sec-num">03</span> 跨域深剖：时间换空间，天线远场方向图就是角谱
        </h2>
        <p>
          把时间 <MathTex tex="t" /> 换成口径位置 <MathTex tex="x" />，把频率 <MathTex tex="\omega" /> 换成方向波数 <MathTex tex="k_x" />：
          天线口径上的场分布和它在远场（Fraunhofer 区）打出来的方向图，恰好也是一对傅里叶变换！
          <strong>在口径上加一段“线性相位斜坡”，等价于频域平移——波束主瓣立刻指哪打哪。</strong>
        </p>
      </section>

      <GuidedContrastCard chapterId="U04" />

      <AperturePropagationLab />

      <PhaseVsMagLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>领域</th>
                <th>对称操作（平移谁？）</th>
                <th>免费送的本征基</th>
                <th>被对角化的操作</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>信号与系统</strong></td>
                <td>时间平移 <MathTex tex="t \mapsto t-\tau" /></td>
                <td><MathTex tex="\mathrm{e}^{\mathrm{j}\omega t}" /></td>
                <td>时域卷积 → 频率响应乘 <MathTex tex="H(\mathrm{j}\omega)" /></td>
              </tr>
              <tr>
                <td><strong>天线 / 光学 4f</strong></td>
                <td>空间平移 <MathTex tex="x \mapsto x-\Delta x" /></td>
                <td>平面波 <MathTex tex="\mathrm{e}^{\mathrm{j}k_x x}" /></td>
                <td>衍射传播 → 角谱传递函数相乘</td>
              </tr>
              <tr>
                <td><strong>量子力学</strong></td>
                <td>空间平移算子</td>
                <td>动量本征态 <MathTex tex="\mathrm{e}^{\mathrm{j}px/\hbar}" /></td>
                <td>动量算子直接变成乘以 <MathTex tex="p" /></td>
              </tr>
              <tr>
                <td><strong>深度学习（U18）</strong></td>
                <td>图像像素平移</td>
                <td>空间复指数 / 卷积核</td>
                <td>平移等变线性层 ⇒ 必为 CNN 卷积</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U04" />

      <section className="prose">
        <h2>
          <span className="sec-num">04</span> 什么时候免费午餐会收回？
        </h2>
        <p>
          记住：傅里叶变换不是万能魔法药。只要<strong>“时不变”“线性”或“无穷长观测”</strong>这三个条件松动任何一个，干净的对角化立刻破裂：
        </p>
      </section>

      <SymmetryBreakLab />

      <FailureResolutionDrawer chapterId="U04" onNavigateChapter={onNavigateChapter} />

      <U04CaseLab />

      <section className="prose">
        <h2>
          <span className="sec-num">05</span> 带走的方法论
        </h2>
      </section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 2 · 找算子与对称群：</strong>
        拿到一个陌生系统，先别急着求逆或跑仿真，先拿手轻轻推它一下：
        <strong>如果输入平移一点，输出只是跟着平移一点（对易），那别犹豫，复指数（傅里叶基）就是宇宙为你量身定做的对角化坐标系。</strong>
      </div>

      <div className="prose">
        <h3>五级问题阶梯（点击展开大白话自测）</h3>
      </div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U03')}>
          <ArrowLeft size={15} /> 上一讲：U03 换基即换视角
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第二幕 · 第 4 / 20 讲
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U05')}>
          下一讲：U05 循环对称：DFT 与 OFDM <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
