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
      </section>

      <DrawLineFailHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 表示定理 &amp; Bochner 随机傅里叶特征无偏性</h2>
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
