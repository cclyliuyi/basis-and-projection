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
        在四格环上，任意输入都是四个移位单点的线性组合。线性允许叠加，与移位交换保证四个单点响应互为平移，这就是循环卷积。连续直线上，在允许交换积分和系统作用的条件下，对冲激响应重复同样的推理。
      </>
    ),
  },
  {
    level: 'L4',
    question: '卷积网络中的哪一步与平移交换？边缘填充和步长会改变什么？',
    hint: (
      <>
        步长 1、共享权重的卷积在无限网格或相容的周期边界上具有平移等变性。输入移动，特征图跟着移动。固定补零的边缘、带步长的下采样都可能破坏逐格等变。分类标签不随位置改变则叫平移不变。U18 会再用到这个区别。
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
          把 (2, 4, 6, 8) 循环右移一格，得到 (8, 2, 4, 6)。用右半和减左半和，读数由 8 变成 0。用两端和减中间和，读数由 0 变成 8。把两个读数当作一根指针的坐标，它恰好转了四分之一圈。
          <strong>现在把格子加密、把环放开，看看同一条规律怎样变成卷积与频率响应。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U04" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 一条正弦波过镜头，什么会改变？
        </h2>
        <p>
          对有稳态频率响应的线性时不变系统，单频正弦的稳态输出仍是同频正弦，振幅也可能变成零。
          换方波和三角波试试。一个波形如果含有多个频率，系统给每项不同的增益和相移，合起来的形状就可能改变。
        </p>
      </section>

      <LtiSineHook />

      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 平移为什么选出匀速转动的复指数
        </h2>
        <p>
          把“延迟 <MathTex tex="\tau" /> 秒”看成一个动作，叫平移算子 <MathTex tex="(S_\tau x)(t) = x(t-\tau)" />。
          所谓<strong>时不变</strong>，就是“先延迟再进系统”和“先进系统再延迟”结果完全一样——写成算子对易关系就是：
        </p>
        <MathTex display tex="\mathcal{L}\,S_\tau = S_\tau\,\mathcal{L} \quad (\forall\,\tau\in\mathbb{R})" />
        <p>
          对四格照片，只要检验一次循环移动。对连续时间的信号，上面的关系要对每个延迟都成立。再加上线性，就能用一次冲激响应预测整个系统。
        </p>
      </section>

      <CollapsibleCard title="把两个实坐标合成一根复指针" defaultOpen>
        <p>
          在工程记法里，<MathTex tex="\mathrm{j}=\sqrt{-1}" /> 也常写成 i。把余弦、正弦分别记在横轴和纵轴，推迟一段时间就能用一次复数乘法表示。
        </p>
        <p>
          如果只用实数，你把 <MathTex tex="\cos(\omega t)" /> 往后推迟 <MathTex tex="\tau" /> 秒，它会裂成{' '}
          <MathTex tex="\cos(\omega\tau)\cos(\omega t) + \sin(\omega\tau)\sin(\omega t)" />。一般延迟会混合这两个实方向，不能只追踪一个余弦系数。
          但欧拉公式 <MathTex tex="\mathrm{e}^{\mathrm{j}\omega t} = \cos(\omega t) + \mathrm{j}\sin(\omega t)" /> 把横坐标（余弦）和纵坐标（正弦）捆成了<strong>二维圆盘上一根匀速转圈的秒针</strong>：
          推迟 <MathTex tex="\tau" /> 秒，不过是把秒针顺时针拨了 <MathTex tex="\omega\tau" /> 角，写成乘法就是干干净净的{' '}
          <MathTex tex="\mathrm{e}^{-\mathrm{j}\omega\tau}\cdot\mathrm{e}^{\mathrm{j}\omega t}" />！一根指针进去，还是同一根指针出来。
        </p>
      </CollapsibleCard>

      <ProofBox title="从冲激响应推出卷积，再求复指数的特征值">
        <p>四格环上的求和可直接展开。连续版本假设系统在所用信号空间中允许与冲激叠加的积分交换，并在讨论的频率上存在频率响应。例如下面第三步对绝对可积的卷积核成立。无限长复指数在整条实线上不属于有限能量空间，这里按广义本征函数理解。</p>
        <div className="proof-step">
          <strong>1. 把任意输入拆成一排小脉冲：</strong>任意信号都能写成无穷多个平移冲激的叠加：
          <MathTex display tex="x(t) = \int_{-\infty}^{\infty} x(\tau)\,\delta(t-\tau)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} x(\tau)\,(S_\tau\delta)(t)\,\mathrm{d}\tau" />
        </div>
        <div className="proof-step">
          <strong>2. 依次用“线性”和“对易”穿过系统：</strong>记系统对单个冲激的反应为 <MathTex tex="h(t)=\mathcal{L}\{\delta\}(t)" />：
          <MathTex display tex="\mathcal{L}\{x\}(t) = \int_{-\infty}^{\infty} x(\tau)\,\mathcal{L}\{S_\tau\delta\}(t)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} x(\tau)\,(S_\tau\mathcal{L}\delta)(t)\,\mathrm{d}\tau = \int_{-\infty}^{\infty} x(\tau)\,h(t-\tau)\,\mathrm{d}\tau = (x*h)(t)" />
          积分里的每一项正是平移后再缩放的冲激响应，和四盏灯的贡献相加是同一步。
        </div>
        <div className="proof-step">
          <strong>3. 再把复指数喂进去看看：</strong>
          <MathTex display tex="(S_\tau\,\mathrm{e}^{\mathrm{j}\omega \cdot})(t) = \mathrm{e}^{\mathrm{j}\omega(t-\tau)} = \mathrm{e}^{-\mathrm{j}\omega\tau}\,\mathrm{e}^{\mathrm{j}\omega t}" />
          所以对每一个 <MathTex tex="\tau" />，复指数都是 <MathTex tex="S_\tau" /> 的本征函数！代进卷积积分立刻得：
          <MathTex display tex="\mathcal{L}\{\mathrm{e}^{\mathrm{j}\omega t}\} = \left(\int_{-\infty}^{\infty} h(\tau)\,\mathrm{e}^{-\mathrm{j}\omega\tau}\,\mathrm{d}\tau\right)\mathrm{e}^{\mathrm{j}\omega t} = H(\mathrm{j}\omega)\,\mathrm{e}^{\mathrm{j}\omega t}" />
          每个频率乘自己的 <MathTex tex="H(\mathrm{j}\omega)" />。这个数的模给增益，非零时辐角给相移。若为零，该频率被完全抹掉。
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
          <span className="sec-num">04</span> 分清系统变了，还是观测窗口变了
        </h2>
        <p>
          时变或非线性可能让频率互相混合。有限窗口截断也可能造成泄漏，那是观测方式的影响。对恰好落在 DFT 格点上的周期波，有限长度仍可精确分离。下面分别改变三种条件。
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
        <strong>先查线性，再查平移与边界。</strong>
        缩放和相加能否穿过系统？交换先移和后移的顺序，任意输入都会得到相同结果吗？边缘是否仍遵守同一条规则？
        <strong>条件满足时，可以尝试逐频率计算。若想求逆，还要检查乘数会不会为零或太小。</strong>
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
