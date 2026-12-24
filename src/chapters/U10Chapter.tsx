import React from 'react';
import { U10CaseLab } from '../components/cases/Act3Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { Act3CapstoneLab } from '../components/capstones/Act1to3Capstones';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { InteractivePcaCloudLab } from '../components/u10/InteractivePcaCloudLab';
import { EigVsSvdLab } from '../components/u10/EigVsSvdLab';
import { NonlinearManifoldFailureLab } from '../components/u10/NonlinearManifoldFailureLab';
import { SvdCompressHook } from '../components/u10/SvdCompressHook';
import { BASIS_CARDS } from '../data/basisCards';

interface U10ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '当一个系统没有任何平移、旋转或镜像对称时，SVD 为什么还能救命？', hint: <>因为 SVD <strong>完全不挑矩阵长相</strong>！方阵、长方形、非对称矩阵统统能分别给输入端和输出端配一套互相垂直的好坐标基。</> },
  { level: 'L2', question: '一个 100×100 图像矩阵只保留前 K = 5 个奇异值，需要存多少个数？', hint: <><MathTex tex="5\times(100+100+1)=1005" /> 个数，仅约原图 <strong>10%</strong>——这就是低秩压缩和 LLM LoRA 微调省显存的秘密。</> },
  { level: 'L3', question: '为什么前 K 个奇异值的截断矩阵，一定是所有秩 K 矩阵里误差最小的？', hint: <>正交变换保能量（<MathTex tex="\|\boldsymbol{A}\|_{\mathrm{F}}^2=\sum \sigma_i^2" />），砍掉最小的尾部奇异值留下的误差平方和 <MathTex tex="\sum_{i&gt;K}\sigma_i^2" /> 达到下界（Eckart–Young 定理）。</> },
  { level: 'L4', question: '天线特征模理论（CMA）和 MIMO 通信信道跟 SVD/PCA 有什么关系？', hint: <>MIMO 信道矩阵做 SVD 直接拆出并行子信道；CMA 对异形金属表面阻抗矩阵做广义特征分解挤出辐射正交的特征电流。</> },
  { level: 'L5', question: '既然 SVD/PCA 这么万能，为什么处理同心圆数据还是翻车？', hint: <>它们依然被关在“线性旋转 + 直线投影”笼子里！遇上弯曲非线性流形，必须先升维或引入核/神经网络（U16–U17）。</> },
];

export const U10Chapter: React.FC<U10ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b10 = BASIS_CARDS.find((c) => c.id === 'B10');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U10 · 第三幕</span>
          <span className="meta-chip green">M4 谱 · M7 超越线性</span>
          <span className="meta-chip purple">Step 3 · 万能退路</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">没有对称性时：对角化算子本身</h1>
        <p className="chapter-subtitle">
          记住 U03 那个遗憾吗？非对称剪切矩阵怎么转一套坐标轴都消不掉耦合。
          <strong>解决办法极其痛快：输入端和输出端各用一套正交基，这就是通吃一切矩阵的 SVD！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U10" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 亲手涂画矩阵：把任意图形拆成“秩 1 透明胶片”</h2>
        <p>直接在左边 16×16 网格上画画，再把鼠标滑过右边奇异值柱——每根柱子都是一张只存横竖两条向量的“单层胶片”，前几张就能撑起整幅画。</p>
      </section>

      <SvdCompressHook />

      <EigVsSvdLab />

      <section className="prose">
        <h2><span className="sec-num">02</span> 为什么 SVD 截断一定是“最省力的压缩”？</h2>
      </section>

      <ProofBox title="SVD 与 Eckart–Young 最优低秩逼近（直觉闭环）">
        <div className="proof-step">
          <strong>1. 分开选基，万物皆可对角：</strong>对任意矩阵 <MathTex tex="\boldsymbol{H}\in\mathbb{C}^{m\times n}" />，存在酉矩阵 <MathTex tex="\boldsymbol{U},\boldsymbol{V}" /> 与降序奇异值 <MathTex tex="\sigma_1\ge\sigma_2\ge\cdots\ge 0" />：
          <MathTex display tex="\boldsymbol{H} = \boldsymbol{U}\boldsymbol{\Sigma}\boldsymbol{V}^{\mathrm{H}} = \sum_{i=1}^{r}\sigma_i \boldsymbol{u}_i \boldsymbol{v}_i^{\mathrm{H}}" />
        </div>
        <div className="proof-step">
          <strong>2. 能量在正交基下不变：</strong>截断保留前 <MathTex tex="K" /> 项得到 <MathTex tex="\boldsymbol{H}_K" />，误差平方正好是砍掉的最小尾巴之和：
          <MathTex display tex="\|\boldsymbol{H} - \boldsymbol{H}_K\|_{\mathrm{F}} = \sqrt{\sum_{i=K+1}^{r}\sigma_i^2} = \min_{\mathrm{rank}(\boldsymbol{B})\le K}\|\boldsymbol{H}-\boldsymbol{B}\|_{\mathrm{F}}" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：PCA 协方差矩阵和 SVD 其实是同一件事！">
        <p>
          把零均值数据排成矩阵 <MathTex tex="\boldsymbol{X}" />，做 SVD 得 <MathTex tex="\boldsymbol{X}=\boldsymbol{U}\boldsymbol{\Sigma}\boldsymbol{V}^{\mathrm{T}}" />。
          代入样本协方差矩阵 <MathTex tex="\boldsymbol{C}=\frac{1}{N}\boldsymbol{X}^{\mathrm{T}}\boldsymbol{X} = \frac{1}{N}\boldsymbol{V}\boldsymbol{\Sigma}^2\boldsymbol{V}^{\mathrm{T}}" />——<strong>PCA 的主成分轴直接就是数据矩阵 SVD 的右奇异向量！</strong>
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：手动转轴 + 点击加点体验 PCA 主成分</h2>
      </section>

      <GuidedContrastCard chapterId="U10" />

      <InteractivePcaCloudLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>被分解的矩阵是谁？</th><th>得到的“专属好基”</th></tr></thead>
            <tbody>
              <tr><td><strong>MIMO 多天线通信</strong></td><td>无线信道矩阵 <MathTex tex="\boldsymbol{H}" /></td><td>互不干扰的并行本征波束通道</td></tr>
              <tr><td><strong>天线特征模 CMA</strong></td><td>异形导体阻抗矩阵 <MathTex tex="\boldsymbol{X},\boldsymbol{R}" /></td><td>远场正交辐射特征电流模</td></tr>
              <tr><td><strong>大模型 LoRA（U20）</strong></td><td>权重微调增量 <MathTex tex="\Delta\boldsymbol{W}" /></td><td>仅存低秩因子 <MathTex tex="\boldsymbol{B}\boldsymbol{A}" /> 省爆显存</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U10" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：弯曲非线性流形（同心圆）</h2>
      </section>

      <NonlinearManifoldFailureLab />

      <FailureResolutionDrawer chapterId="U10" onNavigateChapter={onNavigateChapter} />

      <U10CaseLab />

      <Act3CapstoneLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 第三幕总复盘与选型身份证</h2>
      </section>

      <div className="insight-callout">
        <strong>第三幕总复盘（U08–U10）：</strong>
        ① 有界空间逼出离散谱（U08）；② 极点位置判定系统生死（U09）；③ 彻底无对称时让算子/数据吐出最优正交基 SVD/PCA/CMA（U10）。
      </div>

      {b10 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b10.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b10.id} · {b10.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b10.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b10.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b10.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b10.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U09')}><ArrowLeft size={15} /> 上一讲：U09 本征值的位置</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第三幕 · 第 10 / 20 讲（已收官）</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U11')}>下一幕：U11 采样：时间与空间 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
