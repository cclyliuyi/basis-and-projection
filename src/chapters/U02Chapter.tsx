import React from 'react';
import { U02CaseLab } from '../components/cases/Act1Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { PredictBetCard } from '../components/PedagogyBlocks';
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
        低通和带通滤波器主要按频段选择成分。匹配滤波器利用一个已知波形，在每个候选位置做相关。输出的峰能提示位置，还要另设判据决定证据是否够强。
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
        对非零模板，Cauchy–Schwarz 不等式给出 <MathTex tex="|\langle s,h\rangle|^2 / \|h\|^2 \le \|s\|^2" />。已知非零信号 s 时，取任意非零倍的 s 都能达到上界。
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
        先看噪声在各方向上的强度。强度不一时可按协方差加权。再检查信号形状、频率和相位是否吻合。最后，若标记可能根本不存在，还需用无标记样本校准判定阈值。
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
          照片甲是 (2, 4, 6, 8)，丙是 (4, 2, 8, 6)。算右两格之和减左两格之和，两张都得 8。改用模板 (−1, 1, −1, 1) 逐格乘加，甲得 4，丙得 −4。
          <strong>选哪把尺子，要看想分清什么，也要看哪些读数可靠。</strong>这节把四格乘加推广到一整条含噪波形，推导选尺的条件。
        </p>
      </header>

      <ChapterContextRibbon chapterId="U02" onNavigateChapter={onNavigateChapter} />

      {/* ① 碰壁钩子 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 把纸带换成波形，标记还找得到吗？
        </h2>
        <p>
          先把模板放在你认为最像的位置，再让程序扫过全部起点。每次仍然只做对应相乘、相加。
          在无标记纸带上也会找到一个最高读数。这里先假定标记存在，只问它在哪里。
        </p>
      </section>

      <NoiseHuntHook />

      {/* ② 核心推导 + 联动实验 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 白噪声里，哪种线性测量的输出信噪比最大？
        </h2>
        <p>
          四格纸带的读数是 <MathTex tex="-r_1+r_2-r_3+r_4" />。若想知道有几份，还要除以模板量自己得到的 4。现在只找峰的位置，各个窗口用同一个分母，比较读数就够了。
          假设收到的信号是“真暗号 + 随机噪声”，即 <MathTex tex="r(t) = s(t) + n(t)" />。
          在某个候选位置，用非零模板 <MathTex tex="h" /> 测量 r。把四项求和换成积分，这个读数依然可以拆成两部分。
        </p>
        <MathTex
          display
          tex="y = \langle r, h \rangle = \underbrace{\langle s, h \rangle}_{\text{真信号得分}} + \underbrace{\langle n, h \rangle}_{\text{噪声乱入}}"
        />
        <p>
          <strong>把模板乘以 10，信号和噪声的读数也一起乘以 10。</strong>所以不能只比读数大小。我们比较信号读数的模平方与噪声读数的平均模平方之比。
          若噪声是零均值白噪声，等长的模板会得到相同的平均噪声功率。
        </p>
      </section>

      <ProofBox title="从四格乘加到匹配滤波 · 用 Cauchy–Schwarz 找上界">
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
          <strong>2. 用模板长度限制读数。</strong> 对任意两个向量都可用 Cauchy–Schwarz 不等式。这里把它用在信号和模板上。
          <MathTex
            display
            tex="|\langle s, h \rangle| \le \|s\|\,\|h\| \;\Longrightarrow\; \mathrm{SNR}_{\mathrm{out}} \le \frac{\|s\|^2}{\sigma^2}"
          />
        </div>
        <div className="proof-step">
          <strong>3. 什么时候取等号？</strong> 假设信号非零。只要 <MathTex tex="h=\alpha s" /> 且 <MathTex tex="\alpha\ne 0" />，就能达到上界。实信号整体反号也可以，因为比较的是功率。若还想靠正负分辨甲和丙，必须事先约定符号方向。
        </div>
        <div className="proof-step">
          <strong>4. 为什么还要翻转共轭？</strong> 上面的 h 是内积模板。另记卷积滤波器的冲激响应为 g。当
          <MathTex tex="y(t)=\int_0^t r(\tau)g(t-\tau)\,\mathrm{d}\tau" /> 时，想在 <MathTex tex="t=T" /> 得到读数
          <MathTex tex="\int_0^T r(\tau)s^*(\tau)\,\mathrm{d}\tau" />，就让 <MathTex tex="g(T-\tau) = s^*(\tau)" />。换元可得
          <MathTex tex="g(t)=s^*(T-t)" />。滑动做相关和卷积实现，用的是同一次测量。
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
          检验你的结果时，先拿残差分别量两列，应该都读到 0。再把已经拟合好的结果投一次，应该保持原样，即 <MathTex tex="\boldsymbol{P}^2 = \boldsymbol{P}" />。第二项单独成立，也可能只是斜投影。
        </p>
      </section>

      <GuidedContrastCard chapterId="U02" showPrediction={false} />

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
        <PredictBetCard chapterId="U02" />
        <h2>
          <span className="sec-num">04</span> 一格误差更大，怎样修正读数？
        </h2>
        <p>
          回看校准片。已知底色为 5，扣掉它后的四个读数记作 r，条纹模板记作 s。前三格噪声方差是 1，第四格是 9。若它们独立，协方差矩阵是 <MathTex tex="R=\operatorname{diag}(1,1,1,9)" />。
        </p>
        <p>
          把数据和模板的第 4 格都除以 3，让它的噪声方差也变成 1。相乘时两边各除一次，第四项的权重恰好是 1/9。用同一规则量模板自己，分母就是 3 + 1/9。
        </p>
        <MathTex display tex="\hat a=\frac{s^\mathrm{T}R^{-1}r}{s^\mathrm{T}R^{-1}s}" />
        <p>
          若噪声彼此相关，只调一格的权重就不够了。对正定协方差矩阵 R，给数据和模板都施加 <MathTex tex="R^{-1/2}" /> 再做普通投影，等效于上面的加权投影。这就是预白化。下面分别试试相关噪声和模板失配。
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
        <strong>把选尺方法带走。</strong>
        两种情况相减，哪部分差异值得量？什么变化不应影响读数？拿已知答案的样本校准份数，用无标记样本检查误报。
        如果读数可靠性不同，先想清楚如何加权。最后，<strong>用同一种度量重新测量残差</strong>，检查模型保留的各个方向是否都读到零。
        下一讲，试试当评分和允许的图都不变时，只换一组坐标能省掉哪些运算。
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
