import React from 'react';
import { U16CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { DrawLineFailHook } from '../components/u16/DrawLineFailHook';
import { KernelLiftLab } from '../components/u16/KernelLiftLab';
import { BiasVarianceBasisLab } from '../components/u16/BiasVarianceBasisLab';
import { RffAndCurseLab } from '../components/u16/RffAndCurseLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U16ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么 2D 纸上分不开的同心圆，多加一个高度坐标 z = x₁² + x₂² 后瞬间一刀切开？', hint: <>区分全藏在“半径平方”里，升维后内圈沉底、外圈悬高，平切刀横划一刀就分开！</> },
  { level: 'L2', question: '为什么核技巧不用显式写出无穷维特征向量？', hint: <>它只计算高维空间里任意两个样本的内积 <MathTex tex="k(\boldsymbol{x}_i, \boldsymbol{x}_j) = \langle \boldsymbol{\phi}(\boldsymbol{x}_i), \boldsymbol{\phi}(\boldsymbol{x}_j) \rangle" />！</> },
  { level: 'L3', question: '为什么最优解一定落在样本核函数的张成空间里（表示定理）？', hint: <>正交补分量对每个样本内积全为 0，改善不了损失却白增惩罚项 <MathTex tex="\lambda\|\boldsymbol{w}\|^2" />，故必为 0！</> },
  { level: 'L4', question: 'Bochner 随机傅里叶特征跟傅里叶变换是什么亲戚？', hint: <>平移不变核的逆傅里叶变换是非负概率谱，抽样余弦特征内积均值无偏逼近真实核！</> },
  { level: 'L5', question: '固定核方法最致命的天花板是什么？', hint: <>核矩阵 <MathTex tex="N\times N" /> 膨胀算不动，固定基高维呈 <MathTex tex="10^d" /> 爆炸（维数灾难），带宽失配立刻过/欠拟合。</> },
];

export const U16Chapter: React.FC<U16ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b14 = BASIS_CARDS.find((c) => c.id === 'B14');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U16 · 第五幕</span>
          <span className="meta-chip green">M7 超越线性 · M2 投影 · M4 谱</span>
          <span className="meta-chip purple">Step 5 · 升维与核</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">升维与核：固定的非线性基</h1>
        <p className="chapter-subtitle">
          前四幕的方法大多“直着走”，可现实动不动给你画两个同心圆。
          <strong>别慌，往上抬升一个维度一刀平切就完事；核技巧还让你白嫖无穷维空间的内积！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U16" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先碰壁：用一根直线去切同心圆</h2>
        <p>
          欢迎踏入第五幕！在 U10 的结尾我们撞上了一堵硬墙：当红点住在圆心、蓝点围成外圈时，无论你在二维纸面上怎么旋转坐标轴（PCA）、怎么调整匹配滤波模板（U02），一条平直的分割线永远不可能把内圈和外圈切开。
        </p>
        <p>
          难道前四幕苦心建立的“内积、正交投影、线性超平面”碰到非线性世界就全报废了吗？
          恰恰相反！数学家想出了一招四两拨千斤的妙计：<strong>如果在二维纸面上直着切不开，那就别改你的直刀——把那张二维纸面往三维空间里“拱”起来，变成一只碗状抛物面 <MathTex tex="z = x_1^2 + x_2^2" />！</strong>内圈红点全部沉在碗底，外圈蓝点全部悬在碗腰，这时候你拿一把平平无奇的直刀水平横切过去，红蓝瞬间一刀两断！先在下面二维平面上试试拿直线硬切有多绝望：
        </p>
      </section>

      <DrawLineFailHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 表示定理 &amp; Bochner 随机傅里叶特征无偏性</h2>
        <p>
          “升维平切”听着很爽，但如果你要把 100 维特征的所有高阶交叉项都列出来，新空间可能是几亿维甚至<strong>无穷维</strong>（比如高斯 RBF 核），电脑内存岂不是当场炸穿？
        </p>
        <p>
          这就是<strong>核技巧（Kernel Trick）</strong>封神的地方：<strong>表示定理</strong>严格证明了，哪怕你在无穷维空间里找最优超平面，最终答案也百分之百躺在“训练样本张成的那张有限维小薄片”里！所以我们压根不需要把无穷维基函数写出来，只要能在低维原空间算出“两个样本升维后的内积得分” <MathTex tex="k(\boldsymbol{x}_i,\boldsymbol{x}_j)" /> 就彻底够用了。而当样本量 <MathTex tex="N" /> 太大导致 <MathTex tex="N\times N" /> 核矩阵也嫌慢时，<strong>Bochner 定理</strong>又把傅里叶请了回来——抽几百条随机频率的余弦波，就能无偏逼近无穷维高斯核！
        </p>
      </section>

      <ProofBox title="表示定理（Representer Theorem）&amp; Bochner RFF 无偏性证明">
        <div className="proof-step">
          <strong>1. 最优解必落在样本张成空间：</strong>任意 <MathTex tex="\boldsymbol{w} = \boldsymbol{w}_{\parallel} + \boldsymbol{w}_{\perp}" />，其中 <MathTex tex="\langle \boldsymbol{w}_{\perp}, \boldsymbol{\phi}(\boldsymbol{x}_i)\rangle = 0" />。损失项看不见 <MathTex tex="\boldsymbol{w}_{\perp}" />，勾股定理使 <MathTex tex="\|\boldsymbol{w}\|^2 = \|\boldsymbol{w}_{\parallel}\|^2 + \|\boldsymbol{w}_{\perp}\|^2" />，故最小化必令 <MathTex tex="\boldsymbol{w}_{\perp}=\boldsymbol{0}" />，即：
          <MathTex display tex="f(\boldsymbol{x}) = \sum_{j=1}^{N}\alpha_j k(\boldsymbol{x}_j, \boldsymbol{x}),\qquad (\boldsymbol{K} + \lambda \boldsymbol{I})\boldsymbol{\alpha} = \boldsymbol{y}" />
        </div>
        <div className="proof-step">
          <strong>2. Bochner 随机余弦无偏逼近：</strong>设 <MathTex tex="z(\boldsymbol{x}) = \sqrt{2}\cos(\boldsymbol{\omega}^{\mathrm{T}}\boldsymbol{x}+b)" />，积化和差消去含 <MathTex tex="b" /> 交叉项即得 <MathTex tex="\mathrm{E}[z(\boldsymbol{x})z(\boldsymbol{y})] = k(\boldsymbol{x},\boldsymbol{y})" />，<MathTex tex="D" /> 项平均误差按 <MathTex tex="1/\sqrt{D}" /> 下降。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：核岭回归和高斯过程（GP）其实是双胞胎">
        <p>把核矩阵 <MathTex tex="\boldsymbol{K}" /> 理解成协方差矩阵，核岭回归的均值预测和贝叶斯高斯过程后验均值公式一字不差——只是高斯过程还顺手多吐出了预测不确定度方差！</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：旋转 3D 抛物面 + 点击热力图动态加点</h2>
        <p>
          在下面左图亲手拖拽旋转那只 3D 抛物面大碗，看三维里的一张平切圆盘投影回二维地面时是怎么变成完美圆圈边界的；再在右边的 RBF 核热力图上随便点鼠标加几个新样本，调调核带宽与正则化，亲眼体会“基函数太窄（过拟合孤岛）vs 基函数太宽（欠拟合大饼）”的偏差–方差权衡：
        </p>
      </section>

      <GuidedContrastCard chapterId="U16" />

      <KernelLiftLab />

      <BiasVarianceBasisLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>方法</th><th>本质视角</th><th>复杂度瓶颈</th></tr></thead>
            <tbody>
              <tr><td><strong>匹配滤波（U02）</strong></td><td>原始空间内积 + 门限</td><td>只能划超平面</td></tr>
              <tr><td><strong>SVM / 核岭回归</strong></td><td>隐式无穷维内积核</td><td><MathTex tex="N\times N" /> 核矩阵求逆</td></tr>
              <tr><td><strong>RFF 随机特征</strong></td><td>显式采样 <MathTex tex="D" /> 个余弦基</td><td>固定频率分布，高维仍吃力</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U16" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 近似与失效实验室：重抽 RFF 种子与维数灾难</h2>
        <p>
          核方法与随机傅里叶特征依然有一个绕不开的软肋：<strong>它的基函数长相（核函数或随机余弦分布）是事先蒙着眼睛固定死、不看数据脸色行事的！</strong>
          在两三维空间里撒几百条随机余弦波就能铺满各个方向；可一旦输入升到几千维（比如一张普通照片就有几万个像素维），高维球面空旷得可怕，固定基或随机撒网要凑够覆盖密度，所需基函数个数会按指数级 <MathTex tex="10^d" /> 爆炸（<strong>维数灾难</strong>）。下面拉高维度滑块亲眼看固定基怎么失灵——这也直接逼出了下一讲 U17 的终极跨越：<strong>别瞎撒网了，让基函数自己长出眼睛跟着数据动！</strong>
        </p>
      </section>

      <RffAndCurseLab />

      <FailureResolutionDrawer chapterId="U16" onNavigateChapter={onNavigateChapter} />

      <U16CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b14 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b14.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b14.id} · {b14.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b14.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b14.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b14.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b14.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U15')}><ArrowLeft size={15} /> 上一讲：U15 局部与多尺度基</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 16 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U17')}>下一讲：U17 学出来的基 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
