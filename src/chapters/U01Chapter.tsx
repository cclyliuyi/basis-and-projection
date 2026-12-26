import React from 'react';
import { U01CaseLab } from '../components/cases/Act1Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { PredictBetCard } from '../components/PedagogyBlocks';
import { BoundaryFailureLab } from '../components/u01/BoundaryFailureLab';
import { DualDomainComparison } from '../components/u01/DualDomainComparison';
import { ManualGuessHook } from '../components/u01/ManualGuessHook';
import { ProjectionLab } from '../components/u01/ProjectionLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U01ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
  onOpenTheater?: () => void;
  onOpenAiLab?: () => void;
  onNavigateAnchor?: (chapterId: string, anchorId: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '函数的内积 ⟨f, g⟩ = ∫ f(x)g(x)dx 和初中高中的向量点积，到底哪里一样？',
    hint: (
      <>
        两排数字在对应位置相乘再相加。在区间上，要让每个读数代表一小段，就再乘那一段的宽度 <MathTex tex="\Delta x" />。
        对这里分段连续的波形，把格子越分越细，带宽度的求和趋向积分。给函数也定义了内积，就可以谈长度、垂直与投影。
      </>
    ),
  },
  {
    level: 'L2',
    question: '动手算一算：把斜线 f(x) = x（x ∈ [−π, π]）拆成三角傅里叶级数，前 3 个非零系数是多少？',
    hint: (
      <>
        <MathTex tex="f(x)=x" /> 是奇函数（左右反号），跟偶函数 <MathTex tex="\cos(nx)" /> 相乘后再积分，正负面积正好抵消为 0，所以只剩下正弦项。
        按未归一化的 <MathTex tex="\sin(nx)" /> 计算：
        <MathTex tex="b_n = \frac{1}{\pi}\int_{-\pi}^{\pi} x\sin(nx)\,\mathrm{d}x = \frac{2(-1)^{n+1}}{n}" />。
        前 3 个非零系数就是 <MathTex tex="b_1=2,\; b_2=-1,\; b_3=2/3" />。
        你可以发现系数变慢得很（按 <MathTex tex="1/n" /> 衰减），因为这条斜线首尾接起来的时候，在 <MathTex tex="x=\pm\pi" /> 处突然断崖跳变了。
      </>
    ),
  },
  {
    level: 'L3',
    question: '凭什么直接算出来的部分和 S_N，就一定是这 N 个积木能拼出来的“最像”方案？',
    hint: (
      <>
        对标准正交的模板，按 <MathTex tex="c_m=\langle f,\varphi_m\rangle" /> 算出系数。剩下的残差{' '}
        <MathTex tex="f-S_N" /> 已经跟每一块积木 <MathTex tex="\varphi_m" /> 都彻底垂直了（夹角 90°）。
        你再随便换一套权重凑出别的方案 <MathTex tex="g" />，总误差的平方满足勾股定理{' '}
        <MathTex tex="\|f-g\|^2=\|f-S_N\|^2+\|S_N-g\|^2" />。斜边永远不短于直角边，所以只有老老实实选 <MathTex tex="g=S_N" /> 时误差最小。
      </>
    ),
  },
  {
    level: 'L4',
    question: '除了傅里叶级数和通信 I/Q 调制，你还在哪里见过“乘起来积分 = 读出坐标”？',
    hint: (
      <>
        其实随处都是：量子力学里求某个状态的概率幅 <MathTex tex="c_n=\langle\varphi_n|\psi\rangle" />；
        手机通信里区分不同用户的 CDMA 解扩（拿各自的密码本去做内积）；
        JPEG 图片压缩里先用余弦基量出每个 8×8 小方块的“波纹分量”；
        还有后面的 PCA 主成分分析（U10 会细聊），就是找几个最省力的方向把数据投过去。
      </>
    ),
  },
  {
    level: 'L5',
    question: '增加傅里叶项数，方波边缘会怎样变化？用一组不正交的模板时，读数还能直接当作份数吗？',
    hint: (
      <>
        方波的傅里叶部分和让误差平方积分最小。跳变处附近的过冲范围越来越窄，峰值超出平台的部分趋近跳变高度的 8.95%。
        如果不同模板之间的内积不为零，一个读数会混进别的模板的贡献。把这些读数联立起来，可以解 Gram 方程 <MathTex tex="\boldsymbol G\boldsymbol c=\boldsymbol b" />。
      </>
    ),
  },
];

export const U01Chapter: React.FC<U01ChapterProps> = ({
  onNavigateChapter,
  onOpenBasisCards,
  onOpenTheater,
  onOpenAiLab,
  onNavigateAnchor,
}) => {
  const unlockedCards = BASIS_CARDS.filter((c) => c.unlockedIn === 'U01');

  return (
    <article className="chapter-container">
      {/* Hero 头部 */}
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U01 · 第一幕</span>
          <span className="meta-chip green">M1 表示 · M2 投影</span>
          <span className="meta-chip purple">Step 1 · 定空间与度量</span>
        </div>
        <h1 className="chapter-title">函数也是向量</h1>
        <p className="chapter-subtitle">
          用模板 (−1, −1, 1, 1) 量照片 (2, 4, 6, 8)。逐格相乘再相加，读到 −2−4+6+8=8。模板量自己得 4，所以照片含有 8÷4=2 份这样的明暗变化。
          <strong>把四个格子铺成连续的区间，怎样算一份正弦能解释多少方波？</strong>这一次我们还要证明它为什么最近。
        </p>
      </header>

      <div className="shock-callout" style={{ maxWidth: 940, margin: '0 auto 22px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <strong>为什么说“一套基函数，打通十几个学科”？</strong>
          <div style={{ fontSize: 13.5, marginTop: 3 }}>
            拉动同一个旋钮，左边原子轨道变、右边 5G 天线同步变；左边吉他泛音变、右边量子能级同步变！先去震撼馆体验 12 组跨学科共基奇迹：
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {onOpenTheater && (
            <button type="button" className="lab-btn primary" onClick={onOpenTheater}>
              ⚡ 打开「跨学科共基震撼馆」
            </button>
          )}
          <button
            type="button"
            className="lab-btn"
            onClick={() => (onNavigateAnchor ? onNavigateAnchor('U07', 'u07-atom-radiation') : onNavigateChapter('U07'))}
          >
            ⚛ 直达 U07：电子绕核为何不辐射？
          </button>
          {onOpenAiLab && (
            <button type="button" className="lab-btn" onClick={onOpenAiLab}>
              🧠 AI 架构几何透视（CNN·GNN·Transformer）
            </button>
          )}
        </div>
      </div>

      <ChapterContextRibbon chapterId="U01" onNavigateChapter={onNavigateChapter} />

      {/* ① 一分钟碰壁钩子 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 先动手试试：不用公式，你能把方波“凑”出来吗？
        </h2>
        <p>
          想象你手里只有 4 块波浪形的积木：<MathTex tex="\sin x,\;\sin 3x,\;\sin 5x,\;\sin 7x" />。
          任务很朴素：拖下面 4 个滑块，调整每块积木的分量，让它们叠起来尽量像蓝色的方波。
        </p>
        <p>
          只动 <MathTex tex="b_1" />，选一个你觉得合适的值。再改 <MathTex tex="b_3" />，观察蓝线和合成曲线之间的空隙。整条曲线看起来变了，第一项的最佳份数也要跟着改吗？
        </p>
      </section>

      <ManualGuessHook />

      <div className="prose">
        <p>
          点击“用正交投影一步求解”，得到 <MathTex tex="4/\pi,\;4/(3\pi),\;4/(5\pi),\;4/(7\pi)" />。
          在这个区间，不同频率的这些正弦彼此正交。所以即使加入第五个奇次谐波，前四个最佳系数也不变。
        </p>
        <p>
          先看第一项。方波与正弦相乘，积分得 4。正弦量自己得 <MathTex tex="\pi" />，于是需要 <MathTex tex="4/\pi\approx 1.2732" /> 份。
          若把模板换成 <MathTex tex="\sin x/\sqrt{\pi}" />，每份更小，需要 <MathTex tex="4/\sqrt{\pi}\approx 2.2568" /> 份。
          {onNavigateAnchor && <button type="button" className="context-jump-btn" onClick={() => onNavigateAnchor('U01', 'sine')}>问题导学 · 切换刻度核对读数</button>}
        </p>
      </div>

      {/* ② 最小完备推导 + 联动核心实验室 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 把函数当成向量：为什么“乘起来积分”这么管用？
        </h2>
        <p>
          先想个再熟悉不过的场景。在三维房间里，给你一个斜着指的箭头{' '}
          <MathTex tex="\boldsymbol{v}=(v_x,v_y,v_z)" />。怎么量出它往正东方向（单位向量 <MathTex tex="\boldsymbol{e}_x" />）走了多远？
          答案是做点积：<MathTex tex="v_x = \boldsymbol{v}\cdot\boldsymbol{e}_x" />。因为正东、正北、竖直三个方向两两垂直，往东量的时候，另外两个方向的影子长度正好都是 0，完全不串台。
        </p>
        <p>
          先对一段曲线等间隔取样，得到一排数。采样越密，每个数代表的区间就越窄。若每次都只加乘积，采样点翻倍时，读数也可能近似翻倍。
        </p>
        <p>
          让每格都乘自己的宽度。对这里的分段连续函数，取格内样本点 <MathTex tex="x_i" />，格宽趋向 0 时就得到积分。
        </p>
        <MathTex display tex="\sum_i f(x_i)\,g(x_i)\,\Delta x \longrightarrow \int_a^b f(x)\,g(x)\,\mathrm{d}x" />
        <p>对平方可积函数，可以用下面的<strong>内积</strong>来量一个方向。实值函数可以省去星号。
        </p>
        <MathTex
          display
          tex="\langle f, g \rangle = \int_a^b f(x)\,g^*(x)\,\mathrm{d}x, \qquad \|f\| = \sqrt{\langle f, f \rangle}"
        />
        <p>
          本书采用对第二个因子取复共轭的约定。这样即使 <MathTex tex="f" /> 是复值，量自己时每一处仍是非负的 <MathTex tex="|f(x)|^2" />。
        </p>
        <p>
          如果手里有一套积木 <MathTex tex="\{\varphi_n\}" />，满足三个条件，我们就叫它<strong>标准正交基</strong>：
        </p>
        <ul>
          <li><strong>正交</strong>　两种不同模板的内积为 0。</li>
          <li><strong>单位长度</strong>　每个模板量自己都得 1。合起来写成 <MathTex tex="\langle\varphi_n,\varphi_m\rangle=\delta_{nm}" />。</li>
          <li><strong>完备</strong>　在指定空间中，每个目标都能被有限个模板的组合逼近到任意小的范数误差。</li>
        </ul>
        <p>
          好了，现在假设目标函数能拆成 <MathTex tex="f(x)=\sum_n c_n\varphi_n(x)" />，你想把其中第 <MathTex tex="m" /> 块积木的分量 <MathTex tex="c_m" /> 单独拎出来。怎么办？只需拿 <MathTex tex="\varphi_m" /> 跟两边同时做一次内积：
        </p>
        <MathTex
          display
          tex="\langle f, \varphi_m \rangle = \sum_n c_n \underbrace{\langle \varphi_n, \varphi_m \rangle}_{\delta_{nm}} = c_m"
        />
        <p>
          <strong>读数能直接当份数，靠的是其他项读到 0，自己读到 1。</strong>如果只有正交性，非零模板仍要除以自测值。
        </p>
        <MathTex display tex="c_m=\frac{\langle f,\varphi_m\rangle}{\langle\varphi_m,\varphi_m\rangle}" />
        <p>
          即使目标无法用手里这几项完全拼出，也可以用同一组公式得到最佳近似。下面用残差来验证。
        </p>
      </section>

      <ProofBox title="正交投影定理、能量分解与 Parseval 恒等式">
        <div className="proof-step">
          <strong>1. 先切出一小撮积木做近似：</strong>只拿前 <MathTex tex="N" /> 块互相垂直、长度为 1 的积木{' '}
          <MathTex tex="\{\varphi_0,\dots,\varphi_{N-1}\}" />，它们能拼出的所有组合组成一个“小天地”{' '}
          <MathTex tex="V_N=\mathrm{span}\{\varphi_0,\dots,\varphi_{N-1}\}" />。用上面的公式算出{' '}
          <MathTex tex="c_n=\langle f,\varphi_n\rangle" />，拼出 <MathTex tex="S_N = \sum_{n=0}^{N-1} c_n\varphi_n" />，再把没拼上的尾巴叫做残差{' '}
          <MathTex tex="r = f - S_N" />。
        </div>
        <div className="proof-step">
          <strong>2. 看看“尾巴”还跟小天地沾不沾边：</strong>随便挑小天地里的一块积木 <MathTex tex="\varphi_m" />（<MathTex tex="m < N" />），拿尾巴和它做内积：
          <MathTex
            display
            tex="\langle r, \varphi_m \rangle = \langle f, \varphi_m \rangle - \sum_{n=0}^{N-1} c_n \langle\varphi_n,\varphi_m\rangle = c_m - c_m = 0"
          />
          一丁点都不沾边！也就是说，<strong>残差尾巴 <MathTex tex="r" /> 和整个小天地 <MathTex tex="V_N" /> 里的任何曲线都严格垂直。</strong>
        </div>
        <div className="proof-step">
          <strong>3. 套用小学就熟的勾股定理：</strong>假设你不服气，自己瞎调了一套权重拼出另一个方案 <MathTex tex="g \in V_N" />。我们把总误差拆成两段：<MathTex tex="f-g = (f-S_N) + (S_N-g)" />。
          第一段（尾巴）在天地外垂直站着，第二段（<MathTex tex="S_N-g" />）平躺在小天地里，两者正好成 90° 直角！于是：
          <MathTex
            display
            tex="\|f - g\|^2 = \|f - S_N\|^2 + \|S_N - g\|^2 \ge \|f - S_N\|^2"
          />
          只要你偏离 <MathTex tex="S_N" /> 一点点，第二项就会变成正数，总误差只能变大。所以 <MathTex tex="S_N" /> 一定是这 <MathTex tex="N" /> 块积木能拼出来的唯一最佳近似（<MathTex tex="\mathrm{L}^2" /> 能量意义下）。
        </div>
        <div className="proof-step">
          <strong>4. 检查能量分解。</strong>取 <MathTex tex="g=0" />，由标准正交性可得
          <MathTex
            display
            tex="\|f\|^2 = \|f - S_N\|^2 + \sum_{n=0}^{N-1} |c_n|^2 \;\Longrightarrow\; \|f-S_N\|^2 = \|f\|^2 - \sum_{n=0}^{N-1}|c_n|^2"
          />
          这是有限项的勾股分解。每多加一个正交方向，剩余误差都不会增大。若标准正交系完备，当 <MathTex tex="N\to\infty" /> 时，残差范数趋于 0，得到 Parseval 恒等式 <MathTex tex="\|f\|^2=\sum_{n=0}^{\infty}|c_n|^2" />。
        </div>
      </ProofBox>

      <div className="prose">
        <p>
          三联图用的是<strong>单位长度的模板</strong>。第一幅叠放目标和模板，第二幅画出两者的乘积。正面积减负面积的绝对值，得到第三幅图里的读数。试着点系数柱，或选择“手绘 f(x)”画一条曲线。
        </p>
        <p>
          这里按常数、余弦、正弦的顺序从 0 编号。第 2 号是 <MathTex tex="\sin x/\sqrt{\pi}" />。展开项数 N 包括系数为零的项，方波在 N = 3 和 N = 25 时分别用到了 1 个和 6 个非零奇次正弦。
        </p>
      </div>

      <PredictBetCard chapterId="U01" />
      <ProjectionLab />

      <CollapsibleCard title="进阶小贴士：给积分加上“权重”，就能变出其他有名的多项式">
        <p>
          如果区间中间的偏差代价更高，可以选择在中间更大的权重 <MathTex tex="w(x)" />，这里取它几乎处处为正。
          <MathTex tex="\langle f,g\rangle_w = \int_a^b f(x)g(x)w(x)\,\mathrm{d}x" />。换一个区间或换一把秤，长出来的“互相垂直积木”就完全不同：
        </p>
        <ul>
          <li>
            <strong>勒让德多项式（Legendre）</strong>：区间 <MathTex tex="[-1,1]" />、权重 <MathTex tex="w(x)=1" />——适合拟合有限区间里没有周期性的光滑曲线。
          </li>
          <li>
            <strong>切比雪夫多项式（Chebyshev）</strong>：区间 <MathTex tex="[-1,1]" />、权重 <MathTex tex="w(x)=1/\sqrt{1-x^2}" />——两端更密，后面在图神经网络 ChebNet（U18）里还会见到它。
          </li>
          <li>
            <strong>埃尔米特多项式（Hermite）</strong>：整个实轴 <MathTex tex="(-\infty,\infty)" />、权重 <MathTex tex="w(x)=\mathrm{e}^{-x^2}" />——量子谐振子的波函数核心就是它。
          </li>
        </ul>
      </CollapsibleCard>

      <CollapsibleCard title="进阶小贴士：“完备性”到底在担心什么？">
        <p>
          只有“互相垂直”其实还不够保险。打个比方：如果有人把傅里叶积木箱里的所有 <MathTex tex="\sin" /> 全偷走了，只留给你 <MathTex tex="\{1,\cos x,\cos 2x,\dots\}" />，
          剩下的积木依然两两垂直，但你这辈子也拼不出哪怕一条最简单的 <MathTex tex="\sin x" />——因为漏掉了一个垂直方向。
          完备性保证可以让剩下的误差任意小。这里说的是 <MathTex tex="\mathrm L^2" /> 范数下的极限，有限次截断后仍可能留有残差。
        </p>
      </CollapsibleCard>

      {/* ③ 跨域深剖双栏 */}
      <section className="prose">
        <h2>
          <span className="sec-num">03</span> 换个场景照样好用：通信星座图、傅里叶与量子力学
        </h2>
        <p>
          你可能会想：“这玩意儿除了画傅里叶波形，还能干嘛？”其实它天天跑在你手机里。
          在 4G/5G/Wi-Fi 发送无线信号时，工程师要把两路独立的数据 <MathTex tex="(I, Q)" /> 打包进同一条电磁波里发射出去——方法特别干脆：
          一路乘 <MathTex tex="\cos t" />，另一路乘 <MathTex tex="\sin t" />，直接相加发走！
        </p>
        <p>
          在理想同步的完整周期 <MathTex tex="[0,2\pi]" /> 上，<MathTex tex="\langle\cos t,\sin t\rangle=0" />。
          要读出 <MathTex tex="I" />，就用 <MathTex tex="\cos t" /> 乘接收信号再积分，最后除以自测值 <MathTex tex="\pi" />。读 <MathTex tex="Q" /> 时换成正弦，分母相同。
        </p>
      </section>

      <GuidedContrastCard chapterId="U01" showPrediction={false} />

      <DualDomainComparison />

      <div className="prose">
        <p>
          如果把傅里叶级数、手机通信和量子力学放在一张表里对齐，你会发现换了三套专业黑话，底下跑的竟然是同一份数学图纸：
        </p>
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>共同骨架</th>
                <th>傅里叶展开（信号）</th>
                <th>I/Q 星座图（通信）</th>
                <th>狄拉克符号（量子力学）</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>手里的对象</strong></td>
                <td>函数 <MathTex tex="f(x)" /></td>
                <td>无线波形 <MathTex tex="s(t)" /></td>
                <td>量子态 <MathTex tex="|\psi\rangle" /></td>
              </tr>
              <tr>
                <td><strong>垂直积木（正交基）</strong></td>
                <td><MathTex tex="\{\varphi_n(x)\}" /></td>
                <td><MathTex tex="\{\cos t,\; \sin t\}" />（二维）</td>
                <td>本征态 <MathTex tex="\{|\varphi_n\rangle\}" /></td>
              </tr>
              <tr>
                <td><strong>拼接展开式</strong></td>
                <td><MathTex tex="f=\sum c_n\varphi_n" /></td>
                <td><MathTex tex="s=I\cos t+Q\sin t" /></td>
                <td><MathTex tex="|\psi\rangle=\sum c_n|\varphi_n\rangle" /></td>
              </tr>
              <tr>
                <td><strong>读出坐标（做内积）</strong></td>
                <td><MathTex tex="c_n=\int f\varphi_n^*\,\mathrm{d}x" /></td>
                <td><MathTex tex="I=\frac{1}{\pi}\int s\cos t\,\mathrm{d}t" /></td>
                <td><MathTex tex="c_n=\langle\varphi_n|\psi\rangle" /></td>
              </tr>
              <tr>
                <td><strong>能量/总量守恒</strong></td>
                <td><MathTex tex="\int|f|^2\mathrm{d}x=\sum|c_n|^2" /></td>
                <td>符号功率 <MathTex tex="\propto I^2+Q^2" /></td>
                <td>总概率 <MathTex tex="\sum|c_n|^2=1" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="hint-text">
          小提醒：说它们“同构”，是指数学上的拆解结构一模一样，不代表电磁波和量子波函数是同一种物理实体。
        </p>
      </div>

      <KeyDetailsDeck chapterId="U01" />

      {/* ④ 失效实验室 */}
      <section className="prose">
        <h2>
          <span className="sec-num">04</span> 什么时候会翻车？牢记公式背后的两个前提
        </h2>
        <p>
          想真正把知识变成遇到新问题就能用的本事，光知道“什么时候灵”远远不够，更得亲眼看看“什么时候会失灵”。
          本章的投影公式有两个最容易被人忘掉的隐含前提：
        </p>
        <ol>
          <li>
            <strong>整体接近时，局部仍可能有明显偏差。</strong>方波的傅里叶部分和在跳变点附近产生过冲。项数增加时，过冲量与跳变高度之比趋近 <strong>8.95%</strong>。
          </li>
          <li>
            <strong>直接把读数当坐标，需要标准正交。</strong>两条曲线即使画在同一个区间，内积也可能为零。下方实验里的相邻帽函数在重叠处乘积为正，内积不为零。试比较直接使用读数和联立求解的结果。
          </li>
        </ol>
      </section>

      <BoundaryFailureLab />

      <FailureResolutionDrawer chapterId="U01" onNavigateChapter={onNavigateChapter} />

      <U01CaseLab />

      {/* ⑤ 方法论沉淀与阶梯挑战 */}
      <section className="prose">
        <h2>
          <span className="sec-num">05</span> 带走的方法论：解锁你的首批选型工具
        </h2>
      </section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 1 · 定空间与度量：</strong>
        以后不管碰到什么新问题，先问两句朴素的话：① 我用什么尺子衡量“像不像”（总能量 <MathTex tex="\mathrm{L}^2" />？带权重？还是别的要求）？
        ② 手里这组积木是不是真的互相垂直、而且长得像我的目标信号？
        <strong>积木选错了，加到无穷多也有尖角过冲；积木不垂直还硬套公式，直接就算错。</strong>
      </div>

      <div className="prose" style={{ marginTop: 22 }}>
        <h3>本讲解锁的 4 张《基函数选型身份证》</h3>
      </div>

      <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
        {unlockedCards.map((card) => (
          <div className="id-card" key={card.id} style={{ borderTop: `3px solid ${card.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">
                  {card.id} · {card.supportLabel}
                </div>
                <h4 className="id-card-name">{card.name}</h4>
              </div>
            </div>
            <div style={{ fontSize: 13.5 }}>
              <MathTex tex={card.formula} />
            </div>
            <div className="id-card-field">
              <strong>擅长：</strong>
              {card.excelsAt}
            </div>
            <div className="id-card-field">
              <strong style={{ color: 'var(--math-error)' }}>红灯：</strong>
              {card.redLight}
            </div>
          </div>
        ))}
      </div>

      <div className="prose" style={{ textAlign: 'right', marginBottom: 24 }}>
        <button type="button" className="lab-btn" onClick={onOpenBasisCards}>
          <Layers size={14} /> 打开全书 16 张基函数身份证活页库
        </button>
      </div>

      <div className="prose">
        <h3>五级问题阶梯（点击展开大白话自测）</h3>
      </div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U00')}>
          <ArrowLeft size={15} /> 第〇章：序言与导论
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第一幕 · 第 1 / 20 讲
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U02')}>
          下一讲：U02 投影即测量 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
