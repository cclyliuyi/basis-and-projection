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
  { level: 'L1', question: '为什么吉他弦只能弹出几个固定泛音，而无限长空旷空间里的无线电波可以是任意频率？', hint: <>因为弦的两头被死死按住了（<strong>有界边界</strong>），波必须刚好“半波长整数倍”塞进两头之间才不会自我抵消；空旷无限空间没有墙逼它，任何波长都能自在传播。</> },
  { level: 'L2', question: 'WR-90 矩形波导宽边 a = 22.86 mm，主模 TE₁₀ 的截止频率大概是多少？', hint: <><MathTex tex="f_{\mathrm{c}} = \frac{c}{2a} \approx \frac{3\times 10^8}{2\times 0.02286} \approx 6.56\;\mathrm{GHz}" />。低于这个频率的电磁波塞不进波导，只能按指数衰减死在入口。</> },
  { level: 'L3', question: '怎么证明 −ψ″ = λψ 在 ψ(0)=ψ(L)=0 条件下，特征值只能取离散值 (nπ/L)²？', hint: <>通解是 <MathTex tex="A\cos(kx)+B\sin(kx)" />（<MathTex tex="k=\sqrt{\lambda}" />）。左墙 <MathTex tex="\psi(0)=0" /> 毙掉了余弦项；右墙 <MathTex tex="B\sin(kL)=0" /> 迫使 <MathTex tex="kL=n\pi" />！</> },
  { level: 'L4', question: '量子力学里著名的“能量量子化”（无限深势阱能级 E_n ∝ n²），跟微波波导有什么关系？', hint: <><strong>解的是完全同一个方程！</strong>电子波函数被关在势阱两堵墙中间，要求边界为 0，出来的就是一模一样的 <MathTex tex="k_n=n\pi/L" />，动能 <MathTex tex="\propto k_n^2 \propto n^2" />。</> },
  { level: 'L5', question: '如果腔体壁不是理想金属，或者开了一个口向外漏辐射，特征频率还是纯实数吗？', hint: <>不再是！算子失去自伴性，特征频率跑到复平面左半边变成复数，实部记录衰减速率——直接衔接 U09。</> },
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
        <h1 className="chapter-title">边界带来离散</h1>
        <p className="chapter-subtitle">
          “量子化”听起来玄之又玄，其实就一句大白话：
          <strong>只要把波关进两堵有限的墙里，波为了不和自己打架，就只能挑出屈指可数的几个“合拍”频率。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U08" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先拨一下动态驻波：点击谱线吸附，拉开墙看连续谱</h2>
        <p>
          想象你跟室友一人拽着一根跳绳的两头。如果你闭着眼睛随便乱抖，去波撞到室友手里弹回来，跟新发出去的波迎头乱撞，不用半秒钟整根绳子就互相抵消得软趴趴；
          但只要你恰好抖在某几个“神奇节拍”上，绳子就会像被施了定身法一样，稳稳鼓起 1 个大肚皮、2 个大肚皮、3 个大肚皮！
        </p>
        <p>
          这根本不是什么神秘魔法，而是<strong>两头死死按住的边界条件</strong>在筛人：波跑过去再弹回来，必须正好凑够“半波长的整数倍”，才不会自己扇自己耳光。
          观察下方右墙上的圆点——只有它稳稳踩在 0 线上，驻波才算合法过关！点击右图橙色竖线直接吸附泛音，再拉大墙距 <MathTex tex="L" /> 亲眼看分立谱线怎么越挤越密、最终融成一片连续谱。
        </p>
      </section>

      <StringResonanceHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 为什么“波导截止频率”和“量子能级”是同一道题？</h2>
        <p>
          在大三学电磁场的同学背过微波金属波导的“截止频率”（低于某个频率电磁波死活传不过去）；学近代物理的同学背过无限深势阱的“能量量子化”（电子只能待在 <MathTex tex="E_n \propto n^2" /> 的分立台阶上，连零能量都不允许）。
        </p>
        <p>
          把两门课的教材摊在一起你会笑出声：金属波导壁要求切向电场为 0，势阱硬墙要求电子出现概率幅为 0，均匀横截面里满足的全都是横向亥姆霍兹/定态薛定谔方程{' '}
          <MathTex tex="-\nabla_{\mathrm{t}}^2 \psi = \lambda \psi" />。下面我们用最干净的一维版本，不跳任何一步，亲眼看看两堵墙是怎么把连续世界逼成离散整数的：
        </p>
      </section>

      <ProofBox title="一维有界边值问题唯一导出离散谱 λ_n = (nπ/L)²">
        <div className="proof-step"><strong>1. 写出方程与通解：</strong>解 <MathTex tex="-\psi''(x) = \lambda\psi(x)" />（<MathTex tex="\psi(0)=\psi(L)=0" />），令 <MathTex tex="\lambda = k^2 &gt; 0" />，通解 <MathTex tex="\psi(x) = A\cos(kx) + B\sin(kx)" />。</div>
        <div className="proof-step"><strong>2. 代入左墙：</strong><MathTex tex="\psi(0) = A = 0" />，仅剩 <MathTex tex="\psi(x) = B\sin(kx)" />。</div>
        <div className="proof-step">
          <strong>3. 代入右墙：</strong>为得到非零解（<MathTex tex="B\neq 0" />），必须 <MathTex tex="\sin(kL)=0" />：
          <MathTex display tex="k_n = \frac{n\pi}{L},\qquad \lambda_n = \left(\frac{n\pi}{L}\right)^2,\qquad \psi_n(x)=\sqrt{\frac{2}{L}}\sin\!\left(\frac{n\pi x}{L}\right)" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：Dirichlet 与 Neumann 边界的区别">
        <p><strong>Dirichlet 边界</strong>（<MathTex tex="\psi=0" />，如两端按死的弦、<MathTex tex="\mathrm{TM}" /> 模）逼出正弦基，不能取 <MathTex tex="n=0" />；<strong>Neumann 边界</strong>（<MathTex tex="\partial_n\psi=0" />，如两端自由晃动的声管、<MathTex tex="\mathrm{TE}" /> 模）逼出余弦基，允许常数直流模。</p>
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
              <tr><td><strong>乐器与声学</strong></td><td>弦两端琴码 / 共鸣腔壁</td><td>基音与整数倍泛音</td></tr>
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
          刚才推导出“特征值全是干净实数、不同模式严格两两垂直”，全靠一个隐藏功臣：<strong>盒子严丝合缝一滴能量都不往外漏</strong>（数学上叫自伴/厄米算子）。
          可现实里的天线本来就是要往外辐射电磁波的，光学微腔也会往外漏光——一旦把右边的铁墙拆掉换成半透明的“开放边界”，波每撞一次墙就漏走一截能量。
        </p>
        <p>
          这时候算子不再自伴，特征频率当场长出虚部（或负实部），变成<strong>边振荡边指数衰减的“准正规模式（QNM）”</strong>，连模式之间的严格正交性都会跟着松动。拉动下面的泄漏率滑块亲眼验证：
        </p>
      </section>

      <OpenBoundaryFailureLab />

      <FailureResolutionDrawer chapterId="U08" onNavigateChapter={onNavigateChapter} />

      <U08CaseLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2>
        <p>
          以后在任何新领域听到“量子化”“离散模式”“截止门槛”，再也不用觉得玄乎——先抬头找一找<strong>“是谁充当了那两堵墙”</strong>。有界紧致空间配齐边界条件，离散谱自己就会跳出来。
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
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U09')}>下一讲：U09 本征值的位置 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
