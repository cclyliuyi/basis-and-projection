import React from 'react';
import { U01CaseLab } from '../components/cases/Act1Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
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
        做的完全是同一件事：<strong>把对应位置上的两个数乘起来，再全部加在一起</strong>。
        普通向量只有有限个格子，所以用求和号 <MathTex tex="\sum" />；函数在区间里有数不清的连续位置，就把格子编号{' '}
        <MathTex tex="i" /> 换成位置 <MathTex tex="x" />，把求和号换成积分号 <MathTex tex="\int\cdots\mathrm{d}x" />。
        垂直（内积为 0）、长度（自己和自己做内积再开根号）、投影（量出某方向上的分量）这些概念全都原封不动地搬了过来。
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
        用大白话说：按 <MathTex tex="c_m=\langle f,\varphi_m\rangle" /> 挑好权重后，剩下的“误差尾巴”{' '}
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
    question: '方波的 Gibbs 小尖角为什么加再多项也压不掉？如果积木本身彼此重叠（不正交），硬套公式会出什么事？',
    hint: (
      <>
        第一问：正交投影只负责把“整条曲线的总误差面积”压到最小，并不承诺每一个单点都不鼓包——遇上陡峭的垂直断崖，光滑的正弦波总会用力过猛冲出约 8.95%（换成同样带棱角的哈尔小波立刻消失）。
        第二问：如果积木之间互相重叠（<MathTex tex="\langle\varphi_m,\varphi_n\rangle\neq 0" />），直接套 <MathTex tex="\langle f,\varphi_n\rangle" /> 会把重叠那块算两遍，拼出来的波形会胖得走样，必须先解方程组 <MathTex tex="\boldsymbol{G}\boldsymbol{c}^*=\boldsymbol{b}" />。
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
          <span className="meta-chip blue">U01 · 第一幕 样板章</span>
          <span className="meta-chip green">M1 表示 · M2 投影</span>
          <span className="meta-chip purple">Step 1 · 定空间与度量</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">函数也是向量</h1>
        <p className="chapter-subtitle">
          你大概背过傅里叶系数公式，也可能在通信课和量子力学课里见过长得一模一样的式子。别急着背——这一章我们用最直观的“拼积木”视角带你亲眼看到：
          <strong>只要把函数当成向量、挑一组互相垂直的积木，最省心的公式自己就会掉出来。</strong>
        </p>
      </header>

      <div className="shock-callout" style={{ maxWidth: 940, margin: '0 auto 22px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <strong>为什么说“一套基函数，打通十几个学科”？</strong>
          <div style={{ fontSize: 13.5, marginTop: 3 }}>
            拉动同一个旋钮，左边原子轨道变、右边 5G 天线同步变；左边吉他泛音变、右边量子能级同步变！先去震撼馆体验 6 组跨学科共基奇迹：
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
          试着调半分钟，你多半会有点抓狂：把 <MathTex tex="b_1" /> 拉高一点，中间鼓包太高；拉点 <MathTex tex="b_3" /> 想把顶压平，两边又翘起来了。感觉就像调四个互相打架的旋钮，改了一个，另外三个全乱套。
        </p>
      </section>

      <ManualGuessHook />

      <div className="prose">
        <p>
          现在回头看看刚刚按下<strong>“用正交投影一步求解”</strong>的那一瞬间：幕后既没有试错，也没有人工智能在搜索。
          这 4 个最优数字——<MathTex tex="4/\pi,\;4/(3\pi),\;4/(5\pi),\;4/(7\pi)" />——是<strong>各自独立、井水不犯河水</strong>算出来的。哪怕你后来决定再加第 5 块积木，前 4 块的分量也一个字都不用改！
        </p>
        <p>
          这到底凭什么？答案只有一个词：<strong>垂直（正交）</strong>。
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
          现在把脑洞稍微开大一点：<strong>一条画在纸上的曲线（函数）<MathTex tex="f(x)" />，其实就是一根“有无数个坐标格子”的超级向量。</strong>
          普通向量只有第 1 格、第 2 格、第 3 格；函数在区间 <MathTex tex="[a,b]" /> 里的每一个点 <MathTex tex="x" />，就是一个格子，函数值 <MathTex tex="f(x)" /> 就是这一格里填的数字。
        </p>
        <p>
          既然格子从离散的几个变成了连续的一整片，把对应格子相乘再加总的动作，自然就把求和号 <MathTex tex="\sum" /> 换成了积分号 <MathTex tex="\int" />。这就是函数的<strong>内积</strong>（可以把它当成衡量“两条曲线长得像不像、步调是否一致”的得分）：
        </p>
        <MathTex
          display
          tex="\langle f, g \rangle = \int_a^b f(x)\,g^*(x)\,\mathrm{d}x, \qquad \|f\| = \sqrt{\langle f, f \rangle}"
        />
        <p>
          （顺便说明：我们这里严格按国标排版——变量用斜体，微分符号 <MathTex tex="\mathrm{d}" /> 和常数 <MathTex tex="\pi" />、<MathTex tex="\mathrm{e}" />、<MathTex tex="\mathrm{j}" /> 用正体，矢量和矩阵用粗斜体。实数函数时共轭星号 <MathTex tex="*" /> 可以省略；遇到复数信号时别漏掉它。）
        </p>
        <p>
          如果手里有一套积木 <MathTex tex="\{\varphi_n\}" />，满足三个条件，我们就叫它<strong>标准正交基</strong>：
        </p>
        <ul>
          <li><strong>互相垂直不串台</strong>：任意两块不一样的积木，内积为 0；</li>
          <li><strong>每块都一样长</strong>：每块积木自己和自己做内积，结果等于 1（合起来记作 <MathTex tex="\langle\varphi_n,\varphi_m\rangle=\delta_{nm}" />）；</li>
          <li><strong>积木种类够齐全（完备）</strong>：你想拼的任何正常函数，都不会漏掉某个“拼不出来的方向”。</li>
        </ul>
        <p>
          好了，现在假设目标函数能拆成 <MathTex tex="f(x)=\sum_n c_n\varphi_n(x)" />，你想把其中第 <MathTex tex="m" /> 块积木的分量 <MathTex tex="c_m" /> 单独拎出来。怎么办？只需拿 <MathTex tex="\varphi_m" /> 跟两边同时做一次内积：
        </p>
        <MathTex
          display
          tex="\langle f, \varphi_m \rangle = \sum_n c_n \underbrace{\langle \varphi_n, \varphi_m \rangle}_{\delta_{nm}} = c_m"
        />
        <p>
          你看，<strong>“求系数 = 乘起来求面积”根本不是老师强行规定要背的公式</strong>——是因为其他所有积木都跟 <MathTex tex="\varphi_m" /> 垂直，一乘一积分全自己消成 0 了，最后只剩 <MathTex tex="c_m" /> 孤零零地留下来。
        </p>
      </section>

      <ProofBox title="正交投影定理与能量守恒（每一步都用大白话讲透）">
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
          <strong>4. 顺手白捡一个“能量守恒”（Parseval 恒等式）：</strong>把刚才那个 <MathTex tex="g" /> 直接取成零函数 <MathTex tex="0" />，立刻得到：
          <MathTex
            display
            tex="\|f\|^2 = \|f - S_N\|^2 + \sum_{n=0}^{N-1} |c_n|^2 \;\Longrightarrow\; \|f-S_N\|^2 = \|f\|^2 - \sum_{n=0}^{N-1}|c_n|^2"
          />
          总能量等于“已经拼出来的系数平方和”加上“还没拼出来的尾巴能量”。每多加一块积木，剩下的尾巴能量只会往下掉，绝不会反弹。
        </div>
      </ProofBox>

      <div className="prose">
        <p>
          下面这个实验台把刚才的公式拆成了<strong>看得见的三个动作</strong>：
          ① 把目标曲线和当前积木叠在一起看它们像不像；② 逐点相乘涂出颜色（同号涂绿得分，异号涂红扣分）；③ 绿色面积减去红色面积，直接变成下方柱状图里那根柱子的高度。
          你可以把鼠标悬停在公式里的彩色符号上，看看它对应的画面在哪，也可以点<strong>“手绘 f(x)”</strong>自己随手画一条怪曲线试试！
        </p>
      </div>

      <ProjectionLab />

      <CollapsibleCard title="进阶小贴士：给积分加上“权重”，就能变出其他有名的多项式">
        <p>
          如果你觉得区间中间比两端更重要，完全可以在内积里塞一个非负的“权重秤” <MathTex tex="w(x)" />：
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
          所谓<strong>完备性</strong>，就是确认积木箱没缺件，只要拿得足够多，就能把总能量 100% 装满（<MathTex tex="\sum|c_n|^2=\|f\|^2" />）。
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
          混在一起发出去，接收端怎么不串台呢？靠的就是 <MathTex tex="\langle\cos t, \sin t\rangle = 0" />：
          想读 <MathTex tex="I" /> 就乘 <MathTex tex="\cos t" /> 求面积，想读 <MathTex tex="Q" /> 就乘 <MathTex tex="\sin t" /> 求面积，另一路的正负面积会严丝合缝地抵消成 0。
        </p>
      </section>

      <GuidedContrastCard chapterId="U01" />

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
            <strong>“总误差面积最小”不等于“每一个点都严丝合缝”</strong>：遇上方波那种陡峭断崖时，圆滑的正弦波为了尽快转弯，总会在崖边冲过头约 <strong>8.95%</strong>（这就是经典的 Gibbs 现象）。
          </li>
          <li>
            <strong>“直接相乘求面积”要求积木必须彼此垂直</strong>：如果积木之间本来就相互重叠（比如后面有限元常用的三角形“帽函数”），硬套 <MathTex tex="c_n=\langle f,\varphi_n\rangle" /> 会把重叠那一块重复算两遍，结果直接胖得走样！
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
