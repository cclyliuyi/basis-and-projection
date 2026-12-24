import React from 'react';
import { U17CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { ManualNeuronHook } from '../components/u17/ManualNeuronHook';
import { NnBasisLab } from '../components/u17/NnBasisLab';
import { SpectralBiasFailureLab } from '../components/u17/SpectralBiasFailureLab';

interface U17ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenAiLab?: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '单隐层神经网络和傅里叶级数有什么本质区别？', hint: <>傅里叶基位置和频率焊死在墙上；神经网络给基函数装上了轮子，边调权重边让每条 <MathTex tex="\tanh(w_i x + b_i)" /> 自己挪位置、变陡峭！</> },
  { level: 'L2', question: '锁死隐层权重、只解输出层岭回归，跟完整神经网络差在哪？', hint: <>锁死隐层就是 U16 固定随机特征（如 ELM/RFF），求解快但不懂得把神经元集中铺到剧烈拐点附近。</> },
  { level: 'L3', question: '什么是“频率原则”（谱偏差）？', hint: <>光滑激活函数的梯度在频域偏向低频：大轮廓同向叠加很猛，高频细纹正负抵消被稀释，所以只能慢慢熬出来。</> },
  { level: 'L4', question: 'NeRF 为什么在输入坐标前面先套一层 sin/cos？', hint: <>直接喂原始 <MathTex tex="x" /> 学不动锐利边缘；先用高频傅里叶特征把细节递到门口，网络瞬间就能拼出高清纹理！</> },
  { level: 'L5', question: '为什么训练区拟合完美，一迈出边界就跑偏？', hint: <>外推区没有样本约束，<MathTex tex="\tanh" /> 直接躺平成常数直线——不懂对称性与物理先验时，纯数据外推毫无保障！</> },
];

export const U17Chapter: React.FC<U17ChapterProps> = ({ onNavigateChapter, onOpenAiLab }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U17 · 第五幕</span>
          <span className="meta-chip green">M7 超越线性 · M1 表示 · M5 自由度</span>
          <span className="meta-chip purple">Step 5 · 学出来的基</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">学出来的基：神经网络</h1>
        <p className="chapter-subtitle">
          从 U01 到 U16，我们一直在“挑现成的基”。
          <strong>神经网络干了一件极其叛逆的事：把基函数里面的频率和偏移都变成旋钮，让数据带着它一起转！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U17" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先亲手挪 2 个“小滑梯”：感受可学习基函数</h2>
      </section>

      <ManualNeuronHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 单隐层岭函数反向传播推导</h2>
      </section>

      <ProofBox title="单隐层岭函数反向传播推导（零跳步链式法则）">
        <div className="proof-step">设 <MathTex tex="\hat{f}(x) = c + \sum_i a_i \tanh(w_i x + b_i)" />，残差梯度 <MathTex tex="\delta_n = \frac{2}{N}(\hat{f}(x_n)-y_n)" />，<MathTex tex="h_{i,n}=\tanh(z_{i,n})" />。</div>
        <div className="proof-step">
          <strong>输出层与隐层参数梯度：</strong>
          <MathTex display tex="\frac{\partial L}{\partial a_i} = \sum_n \delta_n h_{i,n},\qquad \frac{\partial L}{\partial b_i} = \sum_n \delta_n a_i (1-h_{i,n}^2),\qquad \frac{\partial L}{\partial w_i} = \sum_n \delta_n a_i (1-h_{i,n}^2)x_n" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：为什么自然图像训练浅层 CNN 会自发涌现类 Gabor 核？">
        <p>自然图像既有局部边缘又有局部纹理，在稀疏编码和带宽最小化目标共同挤压下，学出来的最优基函数自发停靠在 U14 的海森堡下界——跟人眼 V1 视觉皮层感受野惊人一致！</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 核心实验：手绘目标 + 点选聚焦单个神经元</h2>
      </section>

      <GuidedContrastCard chapterId="U17" />

      <NnBasisLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>范式</th><th>基函数怎么来？</th><th>强项 / 短板</th></tr></thead>
            <tbody>
              <tr><td><strong>傅里叶 / 小波</strong></td><td>人工先验固定</td><td>极快可解释 / 高维死板</td></tr>
              <tr><td><strong>随机特征 / 核</strong></td><td>随机抽样固定</td><td>凸优化易解 / 基不贴拐点</td></tr>
              <tr><td><strong>神经网络</strong></td><td>梯度下降联合学习</td><td>高维自适应 / 谱偏差与黑箱</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U17" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效与破局：原始输入高频慢热竞速</h2>
      </section>

      <SpectralBiasFailureLab />

      <FailureResolutionDrawer chapterId="U17" onNavigateChapter={onNavigateChapter} />

      <U17CaseLab />

      {onOpenAiLab && (
        <div className="shock-callout" style={{ maxWidth: 940, margin: '0 auto 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div><strong>想亲眼看每一层非线性怎么把坐标纸折叠、降维到低维直线判别？</strong></div>
          <button type="button" className="lab-btn primary" onClick={onOpenAiLab}>🧠 打开 AI 架构几何透视超级实验室</button>
        </div>
      )}

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论</h2></section>

      <div className="insight-callout">
        <strong>《五步解剖协议》Step 5 进阶：</strong>当固定基遇到高维非显式规律时，让基函数跟着数据动——但别忘给它配<strong>位置编码（破谱偏差）</strong>与<strong>对称性先验（省数据，见下一讲 U18）</strong>。
      </div>

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U16')}><ArrowLeft size={15} /> 上一讲：U16 升维与核</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 17 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U18')}>下一讲：U18 对称性决定架构 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
