import React from 'react';
import { U07CaseLab } from '../components/cases/Act2Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { Act2CapstoneLab } from '../components/capstones/Act1to3Capstones';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { CircleWaveHook } from '../components/u07/CircleWaveHook';
import { RayleighConvLab } from '../components/u07/RayleighConvLab';
import { SphericalHarmonic3D } from '../components/u07/SphericalHarmonic3D';
import { AtomicOrbitalRadiationLab } from '../components/u07/AtomicOrbitalRadiationLab';
import { SymmetryBreakingLab } from '../components/u07/SymmetryBreakingLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U07ChapterProps {
  onNavigateChapter: (id: string) => void;
  onNavigateAnchor: (id: string, anchor: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '天线远场方向图、地球重力场和氢原子电子云，八竿子打不着，凭什么都用球谐函数？',
    hint: (
      <>
        因为它们全住在一个“<strong>往哪个方向转一转，物理规律都不变</strong>”的三维球对称环境里。
        只要有 <MathTex tex="\mathrm{SO}(3)" /> 旋转对称性，球面上的天然正交基就是球谐函数 <MathTex tex="Y_l^m" />。
      </>
    ),
  },
  {
    level: 'L2',
    question: '如果阶数 l = 3，那同一层一共有多少个独立球谐函数？对应的球面拉普拉斯本征值是多少？',
    hint: (
      <>
        <MathTex tex="m" /> 从 <MathTex tex="-3" /> 取到 <MathTex tex="+3" />，共 <MathTex tex="2l+1 = 7" /> 个（就是化学课里的 f 轨道有 7 个！）；本征值为 <MathTex tex="-l(l+1) = -12" />。
      </>
    ),
  },
  {
    level: 'L3',
    question: '为什么圆周上能逐个复频率分析，而球面上要把同阶的 2ℓ + 1 个方向放在一起？',
    hint: (
      <>
        圆周旋转在复数域有一维的不可约表示，不同 m 的旋转倍数不同。但别的算子仍可有简并，比如负二阶导数对 m 与 −m 都给出同一个 <MathTex tex="m^2" />。球面旋转则能把同阶的多个方向相互混合，形成一个 <MathTex tex="2l+1" /> 维不可约空间。
      </>
    ),
  },
  {
    level: 'L4',
    question: '球谐函数在今天的人工智能前沿里跑去哪了？',
    hint: (
      <>
        <strong>球面 CNN</strong>（全景 360° 图像识别）和 <strong>E(3) 等变图网络（如 e3nn）</strong>：预测分子/蛋白质三维性质时，工程师直接把球谐函数焊进了神经网络里（U18 详聊）。
      </>
    ),
  },
  {
    level: 'L5',
    question: '把一个完美球体压扁成椭球或者加上外磁场，会发生什么？',
    hint: (
      <>
        完整旋转对称不再保护同阶的所有方向。原来同一高度的七个三阶模式可能部分或全部分裂，取决于保留了哪些对称性。磁场引起的原子能级分裂称为塞曼效应。
      </>
    ),
  },
];

export const U07Chapter: React.FC<U07ChapterProps> = ({
  onNavigateChapter,
  onNavigateAnchor,
  onOpenBasisCards,
}) => {
  const b08 = BASIS_CARDS.find((c) => c.id === 'B08');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U07 · 第二幕</span>
          <span className="meta-chip green">M3 对称 → 解耦 · M4 谱</span>
          <span className="meta-chip purple">Step 2 · 旋转群 SO(3)</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">旋转对称：Bessel 与球谐</h1>
        <p className="chapter-subtitle">
          把四格的循环平移变成连续转动，先找一圈能接上的角向模式。<strong>角向相同的两面鼓为什么还会有不同的节圆？把鼓面换成球面，哪些方向又会被转到一起？</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U07" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先从 2D 圆环看起：为什么波数只能是整数？</h2>
        <p>
          沿圆周转过 <MathTex tex="\alpha" /> 就像把环形灯带挪几格。拖动紫色探针，比较一圈的起点和终点。只有整数 m 能让整根复指针合拢。只看某个时刻的实部，可能恰好相同。
        </p>
      </section>

      <CircleWaveHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 升到 3D 球面：为什么 2l+1 个花瓣挤在同一高度？</h2>
        <p>
          取一阶球谐，以 x、y、z 为方向，旋转后一般得到它们的线性组合。每一阶有 <MathTex tex="2l+1" /> 个独立方向，这个数字统计子空间的维数，和一张图上能数到几个花瓣没有固定对应关系。
        </p>
      </section>

      <ProofBox title="圆周紧致性迫使 m 为整数 &amp; 球谐为何分块简并（直觉闭环）">
        <div className="proof-step">
          <strong>1. 圆周单值闭合条件：</strong>旋转算子本征函数 <MathTex tex="\mathrm{e}^{\mathrm{j}m\phi}" /> 必须满足 <MathTex tex="\mathrm{e}^{\mathrm{j}m\cdot 2\pi}=1 \Rightarrow m\in\mathbb{Z}" />。
        </div>
        <div className="proof-step">
          <strong>2. 球面拉普拉斯本征值与 Schur 引理：</strong>
          <MathTex display tex="-\nabla_{\Omega}^2 Y_l^m(\theta,\phi) = l(l+1)\,Y_l^m(\theta,\phi),\qquad m=-l,-l+1,\dots,l" />
          标量球面函数空间中，每一阶不可约表示只出现一次。由 Schur 引理，与所有旋转交换的线性算子在各阶上分别乘一个常数。上式中这个具体算子是负球面拉普拉斯算子，常数为 <MathTex tex="l(l+1)" />。换别的旋转对称算子，常数可以不同。
        </div>
      </ProofBox>

      <SphericalHarmonic3D />

      <section className="prose">
        <p>
          顺着这些球谐花瓣往前多问一句全物理最经典的困惑：<strong>既然原子最外层电子在原子核周围运动，按麦克斯韦方程组，加速电荷应该不断辐射电磁波然后坠毁——为什么氢、碳、铁、稀土原子全都稳如泰山？</strong>
          亲手点开下面的量子轨道实验室，把 <MathTex tex="1\mathrm{s}/2\mathrm{p}/3\mathrm{d}/4\mathrm{f}" /> 单一基态和叠加态 <MathTex tex="1\mathrm{s}+2\mathrm{p}_z" /> 对比一眼就彻底懂了：
        </p>
      </section>

      <AtomicOrbitalRadiationLab />

      <CollapsibleCard title="进阶小贴士：径向为什么老冒出 Bessel 函数？">
        <p>
          柱坐标角度方向用 <MathTex tex="\mathrm{e}^{\mathrm{j}m\phi}" /> 拆干净后，径向方程的解是柱贝塞尔函数 <MathTex tex="J_m(kr)" />；球坐标下的径向解是球贝塞尔函数 <MathTex tex="j_l(kr)" />，长得就像振幅逐渐衰减的正弦波。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖与收敛门槛：天线能装多少花瓣？</h2>
        <p>
          电尺寸为 <MathTex tex="ka" /> 的球体向外辐射时，有效球面波只需截到 <MathTex tex="N \gtrsim ka" />（总自由度 <MathTex tex="\approx (ka)^2" />，预告 U13）。
        </p>
      </section>

      <GuidedContrastCard chapterId="U07" />

      <RayleighConvLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr><th>领域</th><th>球谐基 <MathTex tex="Y_l^m" /> 的化身</th><th>典型应用</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>天线与电磁散射</strong></td><td>球面远场波模展开 / Mie 散射</td><td>近远场测试、RCS、超表面</td></tr>
              <tr><td><strong>量子化学</strong></td><td>氢原子 s/p/d/f 电子轨道</td><td>各角动量子空间含 1、3、5、7 个空间方向，未计自旋</td></tr>
              <tr><td><strong>等变 AI（U18）</strong></td><td>球面 CNN / e3nn 张量积层</td><td>蛋白质折叠与分子力场预测</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U07" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：当球对称被压扁或外场打破</h2>
        <p>以下数值分裂用于示意一种方向偏好。轴对称扰动可能仍保留部分简并，具体数值要由扰动算子计算。</p>
      </section>

      <SymmetryBreakingLab />

      <FailureResolutionDrawer chapterId="U07" onNavigateChapter={onNavigateChapter} />

      <U07CaseLab />

      <button type="button" className="lab-btn" onClick={() => onNavigateAnchor('U07', 'compare')}>
        <ArrowLeft size={15} /> 第二幕问题导学 · 灯带与环窑
      </button>
      <Act2CapstoneLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2>
      </section>

      {b08 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b08.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b08.id} · {b08.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b08.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b08.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b08.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b08.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U06')}>
          <ArrowLeft size={15} /> 上一讲：U06 镜像对称：奇偶分解与 DCT
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第二幕 · 第 7 / 20 讲（已收官）
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U08')}>
          下一幕：U08 从边界条件到离散的振动模式 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
