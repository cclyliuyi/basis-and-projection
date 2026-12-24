import React from 'react';
import { U02CaseLab } from '../components/cases/Act1Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { ColoredNoiseFailureLab } from '../components/u02/ColoredNoiseFailureLab';
import { GramSchmidtLab } from '../components/u02/GramSchmidtLab';
import { MatchedFilterLab } from '../components/u02/MatchedFilterLab';
import { NoiseHuntHook } from '../components/u02/NoiseHuntHook';
import { SubspaceProjection3D } from '../components/u02/SubspaceProjection3D';

interface U02ChapterProps {
  onNavigateChapter: (id: string) => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '用一句话说清楚：匹配滤波器和普通的低通/带通滤波器到底哪里不一样？',
    hint: (
      <>
        普通滤波器盯着“频段”（只放某段频率过去）；匹配滤波器盯着“<strong>长相</strong>”——它专门拿已知暗号的翻转模板去跟信号一路做内积，谁长得最像暗号，就让谁的输出冲得最高。
      </>
    ),
  },
  {
    level: 'L2',
    question: '如果雷达发射的波形是 s(t)（持续时间 0 ≤ t ≤ T），那对应匹配滤波器的冲激响应 h(t) 怎么写？',
    hint: (
      <>
        要让滤波器在 <MathTex tex="t=T" /> 时刻刚好把 <MathTex tex="s" /> 和接收信号对齐相乘积分，就得把 <MathTex tex="s" /> 左右翻过来再往右挪 <MathTex tex="T" />（复信号还要取共轭）：
        <MathTex tex="h(t) = s^*(T-t)" />。这就是课本常说的“翻转共轭”。
      </>
    ),
  },
  {
    level: 'L3',
    question: '为什么在白噪声里，没有别的线性模板能赢过匹配滤波器？Cauchy–Schwarz 在哪一步发挥威力？',
    hint: (
      <>
        白噪声在各个方向上一样吵，所以输出噪声功率只跟模板长度平方 <MathTex tex="\|h\|^2" /> 成正比；而有用信号功率是 <MathTex tex="|\langle s,h\rangle|^2" />。
        信噪比正比于 <MathTex tex="|\langle s,h\rangle|^2 / \|h\|^2" />，Cauchy–Schwarz 不等式直接封顶了它 ≤ <MathTex tex="\|s\|^2" />，只有当模板和信号同方向（成比例）时才能摸到天花板。
      </>
    ),
  },
  {
    level: 'L4',
    question: '除了雷达和通信，生活中或 AI 里还有哪里在用“和模板做内积找匹配”？',
    hint: (
      <>
        GPS 卫星定位（接收机拿每颗卫星独有的伪随机码做相关测时延）；图像里的模板匹配与 CNN 卷积核（每个卷积核就是一块小模板）；还有大语言模型里的注意力机制 <MathTex tex="\boldsymbol{Q}\boldsymbol{K}^{\mathrm{T}}" />（U18 会说它是“软匹配滤波”）。
      </>
    ),
  },
  {
    level: 'L5',
    question: '什么时候不能再盲目相信匹配滤波器？',
    hint: (
      <>
        至少三种情况：① 噪声不是白噪声而是带缓慢漂移的有色噪声——得先做“预白化”换个公平的尺子；② 信号发生频偏/相位漂移导致模板对不上；③ 模型本身是非线性的（残差不再垂直于固定平面），必须上迭代优化。
      </>
    ),
  },
];

export const U02Chapter: React.FC<U02ChapterProps> = ({ onNavigateChapter }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U02 · 第一幕</span>
          <span className="meta-chip green">M2 投影</span>
          <span className="meta-chip purple">Step 1 · 定空间与度量</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">投影即测量</h1>
        <p className="chapter-subtitle">
          上一讲我们发现“做内积”可以读出函数坐标。这一讲把同样的动作反过来用——
          <strong>在吵闹菜市场里听暗号、在散点里画最听话的直线，底层的最优解竟然都是同一个投影动作。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U02" onNavigateChapter={onNavigateChapter} />

      {/* ① 碰壁钩子 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 先动手试试：满屏雪花噪声里，暗号藏在哪？
        </h2>
        <p>
          想象你站在一个吵得震耳欲聋的菜市场里，朋友隔着人群用固定节奏敲了一段摩尔斯暗号。
          只靠肉眼扫下面这张满屏抖动的波形图，信号早就被噪声盖得严严实实——但如果你手里拿着暗号剧本，从头到尾一路对照着“做内积”，奇迹马上发生。
        </p>
      </section>

      <NoiseHuntHook />

      {/* ② 核心推导 + 联动实验 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 为什么“照着原样做内积”是最抗噪声的办法？
        </h2>
        <p>
          上一讲我们已经知道：把两段信号<strong>对应点相乘再加起来</strong>，就是内积 <MathTex tex="\langle r, h\rangle" />。
          假设收到的信号是“真暗号 + 随机噪声”，即 <MathTex tex="r(t) = s(t) + n(t)" />。
          我们拿一块模板 <MathTex tex="h(t)" /> 去做内积：
        </p>
        <MathTex
          display
          tex="y = \langle r, h \rangle = \underbrace{\langle s, h \rangle}_{\text{真信号得分}} + \underbrace{\langle n, h \rangle}_{\text{噪声乱入}}"
        />
        <p>
          用大白话说，挑模板的目标非常朴素：<strong>让“真信号得分”尽量高，同时别把“噪声乱入”也一起放大</strong>。
          至于白噪声有个特别省心的脾气——它往哪个方向都一样乱、功率谱平坦。所以不管你把模板 <MathTex tex="h" /> 拧向哪个方向，只要模板总长度 <MathTex tex="\|h\|" /> 一样，放进来的噪声平均功率就一样大！
        </p>
      </section>

      <ProofBox title="为什么匹配滤波器是最优的？（Cauchy–Schwarz 零跳步证明）">
        <div className="proof-step">
          <strong>1. 写出输出信噪比：</strong>设白噪声方差强度为 <MathTex tex="\sigma^2" />，模板能量为{' '}
          <MathTex tex="\|h\|^2 = \int_0^T |h(t)|^2\,\mathrm{d}t" />。输出信号功率是{' '}
          <MathTex tex="|\langle s,h\rangle|^2" />，输出平均噪声功率是{' '}
          <MathTex tex="\mathrm{E}[|\langle n,h\rangle|^2] = \sigma^2\|h\|^2" />。于是：
          <MathTex
            display
            tex="\mathrm{SNR}_{\mathrm{out}} = \frac{|\langle s, h \rangle|^2}{\sigma^2 \|h\|^2}"
          />
        </div>
        <div className="proof-step">
          <strong>2. 祭出几何里最经典的不等式：</strong>两个向量夹角的余弦绝对值永远不超过 1，翻译成内积就是 Cauchy–Schwarz 不等式：
          <MathTex
            display
            tex="|\langle s, h \rangle| \le \|s\|\,\|h\| \;\Longrightarrow\; \mathrm{SNR}_{\mathrm{out}} \le \frac{\|s\|^2}{\sigma^2}"
          />
        </div>
        <div className="proof-step">
          <strong>3. 问什么时候正好摸到天花板？</strong>夹角为 0° 的时候！也就是模板 <MathTex tex="h" /> 和真暗号 <MathTex tex="s" /> <strong>指向完全相同的方向</strong>（<MathTex tex="h = \alpha s" />，<MathTex tex="\alpha" /> 为任意非零常数）。
        </div>
        <div className="proof-step">
          <strong>4. 为什么课本里偏偏多了一个“翻转共轭”？</strong>因为硬件做滤波用的是<strong>卷积</strong>{' '}
          <MathTex tex="y(t)=\int_0^t r(\tau)h(t-\tau)\,\mathrm{d}\tau" />。要想在 <MathTex tex="t=T" /> 那一刻正好算出内积{' '}
          <MathTex tex="\int_0^T r(\tau)s^*(\tau)\,\mathrm{d}\tau" />，就必须让 <MathTex tex="h(T-\tau) = s^*(\tau)" />，换元即得{' '}
          <MathTex tex="h(t) = s^*(T-t)" />。
        </div>
      </ProofBox>

      <MatchedFilterLab />

      <CollapsibleCard title="进阶小贴士：为什么巴克码（Barker）在雷达里这么受宠？">
        <p>
          拿一块矩形全 1 脉冲去滑内积，滑错一两格时还有一大半重叠，出来的峰又胖又钝，两架靠近的飞机根本分不清。
          <strong>巴克码-13</strong>（<code>+ + + + + - - + + - + - +</code>）是数学家精心挑出来的“±1 密码”：
          只有 13 位严丝合缝对齐时，所有正负号才全部变正、一路叠加到 <strong>13</strong>；只要错开哪怕 1 格，正负就会彼此抵消，旁边所有杂峰（旁瓣）绝对值全被压死在 <strong>1</strong> 以内！这就是雷达“脉冲压缩”的秘密。
        </p>
      </CollapsibleCard>

      {/* ③ 跨域深剖 */}
      <section className="prose">
        <h2>
          <span className="sec-num">03</span> 同一个几何真相：三维投影与最小二乘拟合直线
        </h2>
        <p>
          前面说的是“拿已知模板去测信号”。现在换一个看起来完全不同的任务：给你 5 个歪七扭八的实验测量点，让你画一条最靠谱的直线 <MathTex tex="y = a + bt" />。
        </p>
        <p>
          其实它跟“往一张平面上打手电筒看影子”是一模一样的！把 5 个点的纵坐标捆成一个 5 维向量 <MathTex tex="\boldsymbol{y}" />，所有可能的直线能给出的点构成了平面 <MathTex tex="V = \mathrm{span}\{\boldsymbol{1}, \boldsymbol{t}\}" />。
          想让误差最短，就必须让误差棒 <MathTex tex="\boldsymbol{e}=\boldsymbol{y}-\boldsymbol{P}\boldsymbol{y}" /> <strong>垂直扎在平面上</strong>：
        </p>
        <MathTex
          display
          tex="\boldsymbol{e} \perp V \;\Longleftrightarrow\; \begin{cases} \langle \boldsymbol{e}, \boldsymbol{1}\rangle = \sum r_i = 0 \\ \langle \boldsymbol{e}, \boldsymbol{t}\rangle = \sum r_i t_i = 0 \end{cases}"
        />
        <p>
          另外，投影算子 <MathTex tex="\boldsymbol{P}" /> 还有个极好验证的身份证特性：<strong><MathTex tex="\boldsymbol{P}^2 = \boldsymbol{P}" /></strong>——已经落在桌面上的影子，你再往桌面上投一次，它纹丝不动！
        </p>
      </section>

      <GuidedContrastCard chapterId="U02" />

      <SubspaceProjection3D />

      <GramSchmidtLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>领域 / 名字</th>
                <th>在做什么“内积 / 投影”？</th>
                <th>为什么是最优的？</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>雷达 / 通信匹配滤波</strong></td>
                <td>拿接收信号跟暗号模板做内积</td>
                <td>白噪声下 Cauchy–Schwarz 封顶 SNR</td>
              </tr>
              <tr>
                <td><strong>最小二乘直线 / 回归</strong></td>
                <td>把观测向量投影到模型张成的子空间</td>
                <td>误差向量垂直于子空间（正规方程）</td>
              </tr>
              <tr>
                <td><strong>维纳滤波 / 卡尔曼滤波</strong></td>
                <td>在随机信号空间里做最优线性估计</td>
                <td>本质是“估计误差与所有历史观测正交”</td>
              </tr>
              <tr>
                <td><strong>有限元 / 矩量法（U12）</strong></td>
                <td>强迫方程残差与一组检验函数正交</td>
                <td>直接把“误差垂直于子空间”搬进微分方程</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U02" />

      {/* ④ 失效实验室 */}
      <section className="prose">
        <h2>
          <span className="sec-num">04</span> 什么时候会失手？白噪声假设与同步失配
        </h2>
        <p>
          记住：没有一条最优定理是无条件成立的。匹配滤波器敢吹“全宇宙最强”，全靠两个前提撑腰：
          <strong>① 噪声是各向均匀的白噪声；② 你手里的模板和发射波形分毫不差。</strong>
          在下面的实验台里，我们分别把这两个前提砸碎，看看会发生什么——以及怎么通过<strong>“换一把公平的尺子（预白化）”</strong>起死回生。
        </p>
      </section>

      <ColoredNoiseFailureLab />

      <FailureResolutionDrawer chapterId="U02" onNavigateChapter={onNavigateChapter} />

      <U02CaseLab />

      {/* ⑤ 方法论沉淀与阶梯挑战 */}
      <section className="prose">
        <h2>
          <span className="sec-num">05</span> 带走的方法论：投影既是“表示”，也是“测量”
        </h2>
      </section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 1 深化 · 换一把公平的尺子：</strong>
        遇到“有噪声的检测/估计”问题，先别急着上复杂神经网络。先问两句：
        ① 我的噪声是不是各个方向一样吵？如果不是（有色噪声），先做<strong>白化变换</strong>等于换了一个加权内积度量；
        ② 我的误差是不是垂直于模型空间？检查 <MathTex tex="\boldsymbol{P}^2=\boldsymbol{P}" /> 和正交性原理，往往比硬求导快十倍。
      </div>

      <div className="prose">
        <h3>五级问题阶梯（点击展开大白话自测）</h3>
      </div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U01')}>
          <ArrowLeft size={15} /> 上一讲：U01 函数也是向量
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第一幕 · 第 2 / 20 讲
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U03')}>
          下一讲：U03 换基即换视角 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
