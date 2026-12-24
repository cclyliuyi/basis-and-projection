import React from 'react';
import { U05CaseLab } from '../components/cases/Act2Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { CpMatrixHook } from '../components/u05/CpMatrixHook';
import { OfdmCfoFailureLab } from '../components/u05/OfdmCfoFailureLab';
import { OfdmStepAnimatorLab } from '../components/u05/OfdmStepAnimatorLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U05ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '循环前缀（CP）白白占了一段发送时间又不传新数据，为什么 4G/5G/Wi-Fi 还要抢着用？',
    hint: (
      <>
        花这一点点“过路费”，把原本难缠的线性卷积硬生生改造成了<strong>循环卷积</strong>。
        循环卷积一遇上 DFT，立刻变成分子载波逐个相除的“小学生除法”，省掉了一大堆矩阵求逆的算力！
      </>
    ),
  },
  {
    level: 'L2',
    question: '如果多径信道冲激响应长度是 L = 4 个采样点，那 CP 至少要多长？',
    hint: (
      <>
        至少 <strong>L − 1 = 3</strong> 个采样点！这样上一符号拖出来的“回声尾巴”全都落在 CP 垃圾桶里，接收端一刀剪掉 CP 后，剩下的主体部分刚好完整满足循环卷绕。
      </>
    ),
  },
  {
    level: 'L3',
    question: '为什么任意循环矩阵都能被同一组 DFT 向量对角化，哪怕信道参数 h 每天都在变？',
    hint: (
      <>
        因为所有循环矩阵都和同一个“循环移位矩阵 <MathTex tex="\boldsymbol{P}" />”对易（<MathTex tex="\boldsymbol{H}_{\mathrm{c}}\boldsymbol{P}=\boldsymbol{P}\boldsymbol{H}_{\mathrm{c}}" />）。
        而 <MathTex tex="\boldsymbol{P}" /> 的特征向量就是 DFT 基（且特征值各不相同），所以不管 <MathTex tex="\boldsymbol{H}_{\mathrm{c}}" /> 里面填什么数，它的特征向量统统被锁死在 DFT 基上！
      </>
    ),
  },
  {
    level: 'L4',
    question: '除了无线通信 OFDM，你还在哪见过“先补成循环，再上 FFT 加速”的套路？',
    hint: (
      <>
        图像处理与科学计算里的<strong>快速卷积</strong>（补零把线性卷积变成循环卷积，再用 FFT 降到 <MathTex tex="O(N\log N)" />）；
        还有 U18 会见到的<strong>环图图神经网络</strong>——环图的拉普拉斯矩阵正好就是一个循环矩阵，图傅里叶就是 DFT！
      </>
    ),
  },
  {
    level: 'L5',
    question: '在高铁或低轨卫星场景下，为什么传统 OFDM 会突然“掉链子”？',
    hint: (
      <>
        高速移动带来巨大的多普勒频偏，接收端乘上了一个随时间变化的相位旋转，打破了循环移位对称性。原本对角的频域矩阵开始向相邻子载波漏水，产生严重的载波间干扰（ICI）。
      </>
    ),
  },
];

export const U05Chapter: React.FC<U05ChapterProps> = ({
  onNavigateChapter,
  onOpenBasisCards,
}) => {
  const b06 = BASIS_CARDS.find((c) => c.id === 'B06');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U05 · 第二幕</span>
          <span className="meta-chip green">M3 对称 → 解耦 · M1 表示</span>
          <span className="meta-chip purple">Step 2 · 工程造对称</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">循环对称：DFT 与 OFDM</h1>
        <p className="chapter-subtitle">
          现实世界很少像教科书那样“无限长、处处平稳”。但工程师特别聪明：
          <strong>大自然没给对称性？那我们就花一点点代价（循环前缀 CP），亲手把对称性造出来！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U05" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先动手拖动抽头 + 开关 CP：补上一个缺角有多值钱？</h2>
        <p>
          手机收到的无线电波会在大楼、墙壁之间弹来弹去（多径效应），前一个符号的“回声”会砸到后一个符号身上。
          试着在下面拖动 4 个回声抽头，再点击「加上循环前缀 CP」——同时把鼠标滑到右侧频域矩阵的任意格子上看看泄漏值！
        </p>
      </section>

      <CpMatrixHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 把一排数字首尾弯成圆环：DFT 是怎么掉出来的？</h2>
        <p>
          上一讲我们推的是“直线上的无限平移”。现在把这有限长的 <MathTex tex="N" /> 个数字弯成一个圆环（就像时钟表盘上的刻度）：
          往右挪一格，最后一个数字绕回开头。这个动作叫<strong>循环移位矩阵 <MathTex tex="\boldsymbol{P}" /></strong>。
        </p>
      </section>

      <ProofBox title="DFT 向量是循环移位矩阵的特征向量，从而对角化所有循环矩阵">
        <div className="proof-step">
          <strong>1. 构造第 k 个离散复指数向量：</strong>设 <MathTex tex="\omega = \mathrm{e}^{\mathrm{j}2\pi/N}" />，定义向量
          <MathTex display tex="\boldsymbol{f}_k = \frac{1}{\sqrt{N}}\begin{bmatrix}1 & \omega^k & \omega^{2k} & \cdots & \omega^{(N-1)k}\end{bmatrix}^{\mathrm{T}}" />
        </div>
        <div className="proof-step">
          <strong>2. 把它绕着表盘往右挪一格（乘以 <MathTex tex="\boldsymbol{P}" />）：</strong>末尾分量 <MathTex tex="\omega^{(N-1)k}" /> 绕到第 1 位，因 <MathTex tex="\omega^{Nk}=1" />，它正好等于 <MathTex tex="\omega^{-k}" />：
          <MathTex display tex="\boldsymbol{P}\boldsymbol{f}_k = \frac{1}{\sqrt{N}}\begin{bmatrix}\omega^{-k} & 1 & \omega^k & \cdots & \omega^{(N-2)k}\end{bmatrix}^{\mathrm{T}} = \omega^{-k}\boldsymbol{f}_k" />
        </div>
        <div className="proof-step">
          <strong>3. 对易矩阵共享同一套特征基：</strong>因为 <MathTex tex="\boldsymbol{H}_{\mathrm{c}}=\sum_l h_l \boldsymbol{P}^l" />，直接代入即得：
          <MathTex display tex="\boldsymbol{H}_{\mathrm{c}}\boldsymbol{f}_k = \left(\sum_{l=0}^{N-1} h_l \omega^{-lk}\right)\boldsymbol{f}_k = H[k]\,\boldsymbol{f}_k" />
          写成矩阵形式就是 <MathTex tex="\boldsymbol{F}\boldsymbol{H}_{\mathrm{c}}\boldsymbol{F}^{\mathrm{H}}=\mathrm{diag}(H[0],\dots,H[N-1])" />！
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：为什么补零做 FFT 也能算线性卷积？">
        <p>
          长度 <MathTex tex="N" /> 的信号和长度 <MathTex tex="L" /> 的滤波器做线性卷积，结果长度为 <MathTex tex="N+L-1" />。
          只要两边都补零到 <MathTex tex="M \ge N+L-1" />，循环卷绕回来的那截尾巴刚好全落在零区里，互不碰撞！这叫“Toeplitz 循环嵌入”。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：走一遍 OFDM 四步接力流水线</h2>
        <p>
          把数学矩阵翻译成手机基带芯片里真正跑的 4 个动作——随便点击翻转任意子载波比特，看看 CP 怎样替所有回声“背锅”，让接收端用一次逐点除法就把 8 路数据原样救回来。
        </p>
      </section>

      <GuidedContrastCard chapterId="U05" />

      <OfdmStepAnimatorLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr><th>领域</th><th>离散循环群 <MathTex tex="\mathbb{Z}_N" /> 体现</th><th>被对角化的操作</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>4G/5G/Wi-Fi OFDM</strong></td><td>复制粘贴 CP 人工造首尾相接</td><td>多径回声矩阵 → 单抽头频域除法</td></tr>
              <tr><td><strong>固态物理晶体</strong></td><td>晶格周期性边界（布洛赫定理）</td><td>哈密顿量 → 按波矢 <MathTex tex="k" /> 拆出能带</td></tr>
              <tr><td><strong>图神经网络（U18）</strong></td><td>闭合环图拉普拉斯矩阵</td><td>邻域扩散 → DFT 频域低通滤波</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U05" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：当 CP 太短或碰上高铁多普勒</h2>
        <p>
          故意把 CP 剪短，或者打开载波频偏（CFO）模拟高铁高速移动，亲眼看 4 个原本乖乖蹲在绿圈里的星座点怎么炸成一团！
        </p>
      </section>

      <OfdmCfoFailureLab />

      <FailureResolutionDrawer chapterId="U05" onNavigateChapter={onNavigateChapter} />

      <U05CaseLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2>
      </section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 2 进阶 · “人工造对称”：</strong>
        真实世界很少完美对称。遇到“差一点就能解耦”的问题，不妨算一笔账：
        <strong>花一小点冗余代价（CP 或补零）把边界接成圆环，能不能换来 <MathTex tex="O(N\log N)" /> 的降维打击？</strong>
      </div>

      {b06 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b06.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b06.id} · {b06.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b06.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b06.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b06.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b06.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U04')}>
          <ArrowLeft size={15} /> 上一讲：U04 平移对称与傅里叶
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第二幕 · 第 5 / 20 讲
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U06')}>
          下一讲：U06 镜像对称：奇偶分解与 DCT <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
