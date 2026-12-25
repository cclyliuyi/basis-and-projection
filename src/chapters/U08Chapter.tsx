import React from 'react';
import { U08CaseLab } from '../components/cases/Act3Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { OpenBoundaryFailureLab } from '../components/u08/OpenBoundaryFailureLab';
import { StringResonanceHook } from '../components/u08/StringResonanceHook';
import { WaveguideModeLab } from '../components/u08/WaveguideModeLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U08ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么两端固定的理想弦有一列分开的固有频率？', hint: <>左端固定后，空间形状只能取正弦的倍数。右端要求<b>每时每刻都在零线上</b>，所以长度必须装下整数段半波。理想模型有无穷多个编号，实验只能看到其中一些。</> },
  { level: 'L2', question: 'WR-90 矩形波导宽边 a = 22.86 mm，主模 TE₁₀ 的截止频率大概是多少？', hint: <><MathTex tex="f_{\mathrm{c}} = \frac{c}{2a} \approx \frac{3\times 10^8}{2\times 0.02286} \approx 6.56\;\mathrm{GHz}" />。低于这个频率的电磁波塞不进波导，只能按指数衰减死在入口。</> },
  { level: 'L3', question: '怎么证明 −ψ″ = λψ 在 ψ(0)=ψ(L)=0 条件下，特征值只能取离散值 (nπ/L)²？', hint: <>通解是 <MathTex tex="A\cos(kx)+B\sin(kx)" />（<MathTex tex="k=\sqrt{\lambda}" />）。左墙 <MathTex tex="\psi(0)=0" /> 毙掉了余弦项；右墙 <MathTex tex="B\sin(kL)=0" /> 迫使 <MathTex tex="kL=n\pi" />！</> },
  { level: 'L4', question: '无限深势阱和波导从哪一步开始不同？', hint: <>两者都先求空间本征值。无限深势阱乘上 <MathTex tex="\hbar^2/(2m)" /> 得到能级。均匀波导把横向本征值从总波数平方里扣掉，得到纵向传播常数的平方。</> },
  { level: 'L5', question: '如果腔体向外泄漏能量，振动会怎样？', hint: <>对于能向外辐射的被动模式，可用 <MathTex tex="e^{(-\alpha+i\omega)t}" /> 描述一段时间内的衰减振荡。这里实部为负的是时间指数，ω 仍表示转动快慢。</> },
];

export const U08Chapter: React.FC<U08ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b09 = BASIS_CARDS.find((c) => c.id === 'B09');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U08 · 第三幕</span>
          <span className="meta-chip green">M4 谱 · M1 表示</span>
          <span className="meta-chip purple">Step 3 · 查边界与谱</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">从边界条件到离散的振动模式</h1>
        <p className="chapter-subtitle">
          在鼓面上固定一圈，凡是需要这圈上下起伏的振动形状都不再可行。弦端若装上能自由上下滑动的环，端点却可以振动。要把这样的判断变成计算，先问两件事。
          <strong>内部怎样运动？到了边界，哪一个量必须为零？</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U08" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 从形状不变到驻波条件</h2>
        <p>
          在均匀的小振幅弦上，弦段的加速度来自两侧拉力的差，满足 <MathTex tex="u_{tt}=c^2u_{xx}" />。
          若各处只共用一个随时间变化的份数，试写 <MathTex tex="u(x,t)=X(x)T(t)" />。代入后，在可相除处有
        </p>
        <MathTex display tex="\frac{T''(t)}{c^2 T(t)}=\frac{X''(x)}{X(x)}=-\lambda." />
        <p>
          左边只随时间变，右边只随位置变。要处处相等，只能等于同一个常数。于是先解空间问题 <MathTex tex="-X''=\lambda X" />，再解时间问题 <MathTex tex="T''+c^2\lambda T=0" />。正本征值给出角频率 <MathTex tex="c\sqrt{\lambda}" />。
        </p>
        <p>
          下面可任意试探空间形状。检查右端在整个周期内是否始终不动。点击橙色谱线精确选中一个模式，再拉长弦，读出相邻波数差。候选曲线没通过检查，只表示它不能单独作为这根弦的自由振动模式。
        </p>
      </section>

      <StringResonanceHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 为什么“波导截止频率”和“量子能级”是同一道题？</h2>
        <p>
          理想均匀波导中，横向模式固定了横向波数 <MathTex tex="k_c" />。沿轴传播要满足 <MathTex tex="\beta^2=(\omega/c)^2-k_c^2" />。低于截止，纵向波数变成纯虚数，出现倏逝场。无限深势阱中的粒子则有 <MathTex tex="E_n=\hbar^2 k_n^2/(2m)" />。
        </p>
        <p>
          两者都要先解空间本征问题。势阱壁上波函数为零。理想金属波导的切向电场为零，换成纵向场分量后，TM 与 TE 两类满足的边界条件不同。先从与两端固定弦相同的一维情形算起。
        </p>
      </section>

      <ProofBox title="两端固定时怎样得到 λₙ = (nπ/L)² 及正交性">
        <div className="proof-step">
          <strong>1. 先确定符号。</strong>令 <MathTex tex="-\psi''=\lambda\psi" /> 且两端为零。用共轭函数乘方程再分部积分，边界项消失。
          <MathTex display tex="\lambda\int_0^L|\psi|^2\,dx=\int_0^L|\psi'|^2\,dx." />
          右边为零只可能是常数，再用端点条件只能得到零函数。非零模式必有正本征值。记 <MathTex tex="\lambda=k^2" />，通解为 <MathTex tex="A\cos(kx)+B\sin(kx)" />。
        </div>
        <div className="proof-step"><strong>2. 代入左端。</strong><MathTex tex="\psi(0)=A=0" />，仅剩正弦项。</div>
        <div className="proof-step">
          <strong>3. 再代入右端。</strong>非零解要求 <MathTex tex="\sin(kL)=0" />。取正整数 n，除以正弦的长度 <MathTex tex="\sqrt{L/2}" /> 就得到单位模板。
          <MathTex display tex="k_n = \frac{n\pi}{L},\qquad \lambda_n = \left(\frac{n\pi}{L}\right)^2,\qquad \psi_n(x)=\sqrt{\frac{2}{L}}\sin\!\left(\frac{n\pi x}{L}\right)" />
        </div>
        <div className="proof-step">
          <strong>4. 两种模式能分开量吗？</strong>取两个实解，互乘彼此方程后相减，再积分。
          <MathTex display tex="(\lambda_m-\lambda_n)\!\int_0^L\psi_m\psi_n\,dx=[\psi_m\psi_n'-\psi_m'\psi_n]_0^L=0." />
          本征值不同，积分只能为零。这是第一幕投影法可以分别读出每一种份数的理由。在这个区间上，正弦系的完备性还可由奇延拓和傅里叶级数得到。
        </div>
      </ProofBox>

      <CollapsibleCard title="固定端与自由端怎样改变允许的波数？">
        <p>指定函数值为零叫齐次 Dirichlet 条件。指定法向导数为零叫齐次 Neumann 条件。均匀弦左固定、右自由时 <MathTex tex="\cos(kL)=0" />，所以 <MathTex tex="kL=(n-\tfrac12)\pi" />，n 从 1 开始。</p>
        <p>若两端都要求斜率为零，一维标量问题得到余弦系，含常数零模。封闭硬壁处的声压也满足法向导数为零。矩形空心金属波导中，TM 的纵向电场为零、TE 的纵向磁场法向导数为零，但还须满足 Maxwell 方程，常数解不能构成 TE₀₀ 传播模。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：2D 波导截止与亲手“砌墙”求模式</h2>
        <p>切到「自定义画墙」标签，亲手在腔体里放几根金属柱！没有解析公式不要紧——矩阵特征分解依然能把奇形怪状边界下的离散模式稳稳算出来。</p>
      </section>

      <GuidedContrastCard chapterId="U08" />

      <WaveguideModeLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>“两堵墙”是谁？</th><th>离散模式表现</th></tr></thead>
            <tbody>
              <tr><td><strong>理想均匀弦</strong></td><td>两端钉死</td><td>基频的正整数倍</td></tr>
              <tr><td><strong>微波波导</strong></td><td>理想金属导体壁</td><td><MathTex tex="\mathrm{TE}_{mn}/\mathrm{TM}_{mn}" /> 截止频率</td></tr>
              <tr><td><strong>量子力学</strong></td><td>无限深势阱边界</td><td>离散电子能级 <MathTex tex="E_n \propto n^2" /></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U08" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：开放辐射边界打破自伴性</h2>
        <p>
          上面的正交性推导里，两端的边界项恰好抵消。这是规定好定义域的空间算子具有自伴性的关键。变形但仍固定的边界可以改变模式，并不一定破坏自伴性。
        </p>
        <p>
          若只观察腔内，能量还可以通过开口辐射出去。采用向外辐射条件的共振问题常常不再自伴，可用<strong>准正规模式（QNM）</strong>描述衰减。下面用时间因子 <MathTex tex="e^{st}" /> 统一记号。无损单模时 <MathTex tex="s=\pm i\omega" />，有泄漏时可出现负实部。
        </p>
      </section>

      <OpenBoundaryFailureLab />

      <FailureResolutionDrawer chapterId="U08" onNavigateChapter={onNavigateChapter} />

      <U08CaseLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2>
        <p>
          先写内部方程，再把边界逐条写成可检查的条件。找到允许的空间形状后，单独问每种形状的份数随时间怎样变化。平方波数、振动频率和时间指数各有含义。
        </p>
      </section>

      {b09 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b09.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b09.id} · {b09.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b09.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b09.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b09.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b09.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U07')}><ArrowLeft size={15} /> 上一讲：U07 旋转对称：Bessel 与球谐</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第三幕 · 第 8 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U09')}>下一讲 · U09 振幅、极点与稳定性 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
