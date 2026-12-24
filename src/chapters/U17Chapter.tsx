import React from 'react';
import { U17CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { ManualNeuronHook } from '../components/u17/ManualNeuronHook';
import { DiffusionSpectralLabPanel } from '../components/GlobalViews/AiFrontierPanels';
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
        <p>
          回想一下我们在 U01 玩的第一个实验：当时 <MathTex tex="\sin x,\;\sin 3x,\;\sin 5x" /> 这些积木的<strong>频率和位置全都焊死在地板上</strong>，你唯一能调的只有每块积木高矮（外部线性系数 <MathTex tex="c_n" />）。到了上一讲 U16 的随机傅里叶特征，积木虽然变多了，但撒下去之后照样一动不动，所以在高维空间里只能靠“瞎猫碰死耗子”撒海量积木，当场撞上维数灾难。
        </p>
        <p>
          怎么用区区几百块积木，在几万维空间里精准包抄复杂数据？<strong>神经网络只改了一条游戏规则：给每块积木装上轮子和方向盘！</strong>
          在单隐层网络 <MathTex tex="\hat{f}(x)=c+\sum_i a_i\tanh(w_i x + b_i)" /> 里，不仅外部高度 <MathTex tex="a_i" /> 可调，连积木内部的<strong>陡峭度（频率 <MathTex tex="w_i" />）和落脚点（平移偏置 <MathTex tex="b_i" />）</strong>也全都变成了旋钮！哪里曲线拐弯急，积木就自己滑过去扎堆出力。先在下面亲手拖动 2 个神经元小滑梯的内部旋钮，体会“活积木”比“死积木”灵活多少倍：
        </p>
      </section>

      <ManualNeuronHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 单隐层岭函数反向传播推导</h2>
        <p>
          把旋钮塞进非线性函数 <MathTex tex="\tanh(\cdot)" /> 肚子里之后，代价是方程不再线性，没法像 U01 那样一次内积或一次矩阵求逆直接报出答案。
          但微积分的<strong>链式法则（反向传播）</strong>给了我们一套自动导航仪：先算出当前拼出来的曲线跟真曲线还差多少（残差 <MathTex tex="\delta_n" />），再顺着导数问每块积木“往左挪一点还是变陡一点能让残差变小”，一步步滑向谷底：
        </p>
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
        <p>
          点击下方「开始实时训练」，盯紧两件事：① 上图每条彩色虚线（单个神经元基函数）是怎么像有生命一样左右游走、自动卡住目标曲线的每一个拐角的；② 右下角的<strong>残差频谱</strong>里，永远是左边低频柱子先把头低下，右边高频柱子最后才慢慢消下去！你也可以随手画一条带尖角的怪曲线考考它：
        </p>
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
        <p>
          刚才你看到的“低频秒懂、高频磨洋工”，就是深度学习界鼎鼎大名的<strong>频率原则（谱偏差 Spectral Bias）</strong>：光滑激活函数的梯度天然偏心大轮廓，对于细密条纹，相邻正负误差的梯度彼此抵消，训练一万步都糊成一团。
        </p>
        <p>
          怎么破？既然网络自己现搓高频积木太费劲，<strong>我们干脆把 U04 的高频傅里叶基 <MathTex tex="[\sin(2^k\pi x),\cos(2^k\pi x)]" /> 直接垫在输入大门口（位置编码）！</strong>相当于提前把精细刻刀递到神经网络手里——在下面点一下同台竞速，亲眼看戴上傅里叶眼镜的网络是怎么瞬间秒杀高频条纹的（这正是 NeRF 三维重建封神的关键一招！）：
        </p>
      </section>

      <SpectralBiasFailureLab />

      <FailureResolutionDrawer chapterId="U17" onNavigateChapter={onNavigateChapter} />

      <U17CaseLab />

      <div className="lab-card capstone-card" id="u17-diffusion-spectral">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">生成式 AI 频域透视 · Diffusion</span>
            <h4 className="lab-title">用基函数信噪比看穿 Sora / Stable Diffusion：为什么生成图像总是“先出低频大轮廓、最后长高频细纹理”？</h4>
          </div>
        </div>
        <div className="lab-body">
          <DiffusionSpectralLabPanel />
        </div>
      </div>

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
