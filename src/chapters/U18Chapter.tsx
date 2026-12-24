import React from 'react';
import { U18CaseLab } from '../components/cases/Act5Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { GraphSpectralLab } from '../components/u18/GraphSpectralLab';
import { ConvVsAttnBasisLab } from '../components/u18/ConvVsAttnBasisLab';
import { RopeAndGapFailureLab } from '../components/u18/RopeAndGapFailureLab';
import { ShiftEquivarianceHook } from '../components/u18/ShiftEquivarianceHook';
import { BASIS_CARDS } from '../data/basisCards';

interface U18ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
  onOpenAiLab?: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么卷积网络（CNN）比全连接网络省那么多数据？', hint: <>平移对称直接逼出权重共享——猫在左边还是右边都还是猫，不必给每个像素位置重复学一遍！</> },
  { level: 'L2', question: '闭合环图的图拉普拉斯特征向量是什么？', hint: <>环图拉普拉斯是循环矩阵，特征向量必然退化为 DFT 复指数基，特征值为 <MathTex tex="2-2\cos(2\pi k/N)" />！</> },
  { level: 'L3', question: '为什么 RoPE 能让注意力点积只认词距 m − n？', hint: <>正交旋转保内积：<MathTex tex="\boldsymbol{R}(m\omega)^{\mathrm{T}}\boldsymbol{R}(n\omega)=\boldsymbol{R}((n-m)\omega)" />，绝对位置完美抵消！</> },
  { level: 'L4', question: '图拉普拉斯矩阵在电路课里还有什么马甲？', hint: <>每条边看成 1Ω 电阻时，<MathTex tex="\boldsymbol{D}-\boldsymbol{A}" /> 分毫不差就是<strong>节点导纳矩阵</strong>！</> },
  { level: 'L5', question: '把对称性硬焊死进模型会翻车吗？', hint: <>会！遇到中心偏置、6/9 旋转语义变化、或用 GAP 丢光顺序信息时，硬不变性反而拖后腿。</> },
];

export const U18Chapter: React.FC<U18ChapterProps> = ({ onNavigateChapter, onOpenBasisCards, onOpenAiLab }) => {
  const b16 = BASIS_CARDS.find((c) => c.id === 'B16');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U18 · 第五幕</span>
          <span className="meta-chip green">M3 对称 → 解耦 · M1 表示 · M4 谱</span>
          <span className="meta-chip purple">Step 5 · 对称性定架构</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">对称性决定架构</h1>
        <p className="chapter-subtitle">
          最高明的架构师从来不让 AI 苦哈哈重学物理常识——
          <strong>平移对称焊成 CNN，图拓扑对称焊成 GNN，相对位移对称焊成 RoPE！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U18" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 左右拖动脉冲：CNN vs 全连接的平移等变实测</h2>
        <p>
          上一讲我们看到全连接网络（MLP）虽然能自己学基函数，但它笨在“毫无常识”：你在照片左上角教了它一万遍怎么认猫耳朵，把同一只猫往右平移 10 个像素，全连接层连在那块新像素上的权重全是陌生的随机数，居然又要从头再学一遍！
        </p>
        <p>
          回想你在 U04 亲手证明过的那条铁律：<strong>任何与平移算子对易（输入平移，输出自动跟着平移，即“平移等变”）的线性操作，数学上除了“卷积”之外别无他选！</strong>
          所以卷积神经网络（CNN）根本不是哪位工程师拍脑袋碰巧凑出来的技巧，而是<strong>平移对称群唯一钦定的网络结构</strong>；而后面的池化层（Pooling）则是把“跟着移（等变）”收束成“不管移到哪输出都一样（不变）”。在下面左右拖动输入脉冲，亲眼对比卷积核权重共享与普通随机全连接层的天壤之别：
        </p>
      </section>

      <ShiftEquivarianceHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 两条极短证明：卷积权重共享 &amp; RoPE 相对位移不变</h2>
        <p>
          一旦拿稳了“先问对称性，架构自己浮现”这把尚方宝剑，现代 AI 的三大主力架构——<strong>CNN、图神经网络（GNN）与 Transformer（自注意力 + RoPE）</strong>——瞬间串成了同一条“基函数四代进化链”：
        </p>
        <ul>
          <li><strong>第一代（固定解析基，U04–U07/U15）：</strong>傅里叶、DCT、球谐、小波——靠已知几何对称性直接写出解析基，零训练成本，但扛不住高维复杂语义；</li>
          <li><strong>第二代（数据统计基，U10）：</strong>SVD / PCA——没对称性时从数据协方差里榨出正交主轴，但被锁死在线性空间；</li>
          <li><strong>第三代（训练期学死、推理期固定的基，U17 &amp; CNN/GNN）：</strong>CNN 把平移对称焊成共享卷积核，GNN 用图拉普拉斯矩阵的本征向量当“图傅里叶基”（闭合环图直接退化回 U05 的 DFT 基，电路里就是节点导纳矩阵！）；</li>
          <li><strong>第四代（推理期随上下文动态生成的基，Self-Attention）：</strong><MathTex tex="\mathrm{softmax}(\boldsymbol{Q}\boldsymbol{K}^{\mathrm{T}}/\sqrt{d})\boldsymbol{V}" /> 每读入一句话，都临时拿 <MathTex tex="\boldsymbol{Q}" /> 和 <MathTex tex="\boldsymbol{K}" /> 做一轮<strong>软匹配滤波内积</strong>（回收 U02！），动态组合出一套专属于当前上下文的字典基 <MathTex tex="\boldsymbol{V}" />！</li>
        </ul>
        <p>
          但第四代自注意力有个天生怪癖：如果你不加位置编码，它对输入词的顺序是<strong>严格置换等变</strong>的——在它眼里，「人咬狗」和「狗咬人」只是同一袋没顺序的弹珠！为了打破这种过度对称、同时保住“只关心两个词相隔多远（相对位移 <MathTex tex="m-n" />）”的平移对称，苏剑林等人把 U04 的复指数旋转 <MathTex tex="\mathrm{e}^{\mathrm{j}m\omega}" /> 搬进了注意力，造出了今天大模型标配的 <strong>RoPE 旋转位置编码</strong>：
        </p>
      </section>

      <ProofBox title="平移等变 ⇒ 卷积权重共享 &amp; RoPE 相对位移不变性证明">
        <div className="proof-step"><strong>1. 平移等变必然推出卷积：</strong><MathTex tex="W_{i,j}=W_{i-s,j-s}" /> 取 <MathTex tex="s=j" /> 得 <MathTex tex="W_{i,j}=W_{i-j,0}\equiv h[i-j]" />——除卷积外别无选择！</div>
        <div className="proof-step">
          <strong>2. RoPE 内积只认相对位移：</strong>
          <MathTex display tex="\langle \boldsymbol{R}(m\omega)\boldsymbol{q},\, \boldsymbol{R}(n\omega)\boldsymbol{k} \rangle = \boldsymbol{q}^{\mathrm{T}}\boldsymbol{R}\!\bigl((n-m)\omega\bigr)\boldsymbol{k}" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：从环图到任意不规则分子图（ChebNet）">
        <p>每次拓扑变动都做一次特征分解太慢！ChebNet 用拉普拉斯矩阵的 <MathTex tex="K" /> 阶切比雪夫多项式局部近似谱滤波器，既保留了谱意义又免去 <MathTex tex="O(N^3)" /> 分解。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：自己连边/删边体验图傅里叶谱基</h2>
        <p>
          在下面第一个实验台里，先把图拓扑设成「闭合环图」，看它的图拉普拉斯本征向量是不是分毫不差就是 U05 的正余弦 DFT 波！再亲手点击节点删掉一条边或加一条捷径，看“图傅里叶基”怎么顺着拓扑形状自动重排；接着在第二个实验台里直观对比<strong>固定局部卷积核（CNN）</strong>与<strong>依赖上下文动态重连权重的自注意力（Attention）</strong>：
        </p>
      </section>

      <GuidedContrastCard chapterId="U18" />

      <GraphSpectralLab />

      <ConvVsAttnBasisLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>对称群 / 结构</th><th>物理/信号老熟人</th><th>AI 架构转世</th></tr></thead>
            <tbody>
              <tr><td><strong>平移群 ℝ</strong></td><td>LTI 卷积 &amp; 傅里叶（U04）</td><td>CNN 卷积网络</td></tr>
              <tr><td><strong>循环群 ℤₙ / 图</strong></td><td>DFT（U05）/ 导纳矩阵</td><td>图神经网络 GNN</td></tr>
              <tr><td><strong>旋转群 SO(2)/SO(3)</strong></td><td>圆周/球谐基（U07）</td><td>RoPE / 球面 CNN / e3nn</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U18" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 旋转群 RoPE &amp; 过度对称失效实验室</h2>
        <p>
          最后必须留一份清醒的工程权衡：<strong>把对称性“焊死”进架构里，永远是好事吗？</strong>
          不一定！真实世界充满了<strong>“对称性破缺”</strong>：手写数字 <code>6</code> 旋转 180° 就变成了 <code>9</code>（如果强行用严格旋转不变网络，它这辈子都分不清 6 和 9！）；证件照里人脸总在正中央（中心偏置）；时间序列如果最后接一个全局平均池化（GAP），先后顺序当场灰飞烟灭。数据稀缺时，内置对称架构是救命稻草；数据与算力极其充裕时，软归纳偏置（如 ViT / Transformer + 数据增强）反而拥有更高的表达上限。在下面亲手测一测 RoPE 的相对位移不变性与 GAP 的顺序丢失陷阱：
        </p>
      </section>

      <RopeAndGapFailureLab />

      <FailureResolutionDrawer chapterId="U18" onNavigateChapter={onNavigateChapter} />

      <U18CaseLab />

      {onOpenAiLab && (
        <div className="shock-callout" style={{ maxWidth: 940, margin: '0 auto 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div><strong>把 CNN 平移卷积、GNN 图谱滤波与 Transformer 动态注意力放在同一座几何实验室里对比！</strong></div>
          <button type="button" className="lab-btn primary" onClick={onOpenAiLab}>🧠 打开 AI 架构几何透视超级实验室</button>
        </div>
      )}

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b16 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b16.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b16.id} · {b16.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b16.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b16.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b16.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b16.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U17')}><ArrowLeft size={15} /> 上一讲：U17 学出来的基</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第五幕 · 第 18 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U19')}>下一讲：U19 物理遇见学习 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
