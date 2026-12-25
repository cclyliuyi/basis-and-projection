import React from 'react';
import { U06CaseLab } from '../components/cases/Act2Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { DctTilePaintLab } from '../components/u06/DctTilePaintLab';
import { ExtensionCompareHook } from '../components/u06/ExtensionCompareHook';
import { JpegBlockLab } from '../components/u06/JpegBlockLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U06ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '“照镜子”这么简单的操作，怎么也能算一种对称群？',
    hint: (
      <>
        镜像反射群 <MathTex tex="\mathbb{Z}_2" /> 只有两个动作：<strong>不动</strong>（<MathTex tex="I" />）和<strong>照一次镜子</strong>（<MathTex tex="R" />）。
        照两次镜子就回到原样（<MathTex tex="R^2=I" />），它是最小、最朴素的非平凡对称群，却能瞬间把问题砍成两半！
      </>
    ),
  },
  {
    level: 'L2',
    question: '把 f(x) = eˣ 拆成偶函数和奇函数两部分，分别是什么？',
    hint: (
      <>
        <MathTex tex="f_{\mathrm{e}}(x)=\frac{\mathrm{e}^x+\mathrm{e}^{-x}}{2}=\cosh x" />（双曲余弦），
        <MathTex tex="f_{\mathrm{o}}(x)=\frac{\mathrm{e}^x-\mathrm{e}^{-x}}{2}=\sinh x" />（双曲正弦）。
        两者在对称区间 <MathTex tex="[-a,a]" /> 上内积严格为 0！
      </>
    ),
  },
  {
    level: 'L3',
    question: '为什么任意满足 R² = I 的反射算子，本征值只能是 +1 或 −1？',
    hint: (
      <>
        设 <MathTex tex="R\psi=\lambda\psi" />，再反射一次得 <MathTex tex="\psi = R^2\psi = \lambda^2\psi" />。
        所以 <MathTex tex="\lambda^2=1" />，只剩 <MathTex tex="\lambda=+1" />（偶函数：照镜子不变）和 <MathTex tex="\lambda=-1" />（奇函数：照镜子反号）！
      </>
    ),
  },
  {
    level: 'L4',
    question: '除了 JPEG 图像压缩，电磁场课里哪一招经典技巧也是“利用镜像对称砍半计算”？',
    hint: (
      <>
        <strong>理想导体壁（PEC）镜像法！</strong>导体上方放一个正电荷，导体表面切向电场为 0（奇对称边界），直接在下面虚拟一个负电荷，复杂边值问题瞬间化成自由空间两点相加。
      </>
    ),
  },
  {
    level: 'L5',
    question: '既然 DCT 压缩渐变图这么强，为什么压带锐利黑字的截图还是会糊？',
    hint: (
      <>
        DCT 依然是全局平滑的余弦波，一旦遇上孤立陡峭跳变（文字、锐利边界），同样需要大量高频余弦去拼，丢掉高频就会在边缘泛出“蚊式振铃噪声”——解决办法是换局部多尺度小波（U15）。
      </>
    ),
  },
];

export const U06Chapter: React.FC<U06ChapterProps> = ({
  onNavigateChapter,
  onOpenBasisCards,
}) => {
  const b07 = BASIS_CARDS.find((c) => c.id === 'B07');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U06 · 第二幕 补全章</span>
          <span className="meta-chip green">M3 对称 → 解耦 · M1 表示</span>
          <span className="meta-chip purple">Step 2 · 镜像群 ℤ₂</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">镜像对称：奇偶分解与 DCT</h1>
        <p className="chapter-subtitle">
          把亮度为 (2, 4, 6, 8) 的四格斜坡首尾相接，会从 8 跳回 2。把它倒过来续在后面，接缝处就是两个 8。换成交替明暗的图，哪种接法更自然？<strong>这里把两种现象放到手绘曲线和 8×8 图像块上，看看边缘和内部细节各起什么作用。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U06" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先手绘一条曲线：硬拼接 vs 照镜子折返</h2>
        <p>
          渐变图的两端可能相差很大。把它周期重复，接缝处会出现原图没有的跳变。试着画出一段首尾自然相接的波，再比较同样数量实系数下的重建误差。切换到“奇偶分解”，观察原图翻转后哪部分不变。
        </p>
      </section>

      <ExtensionCompareHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 照镜子也能解耦：奇偶分解的极简力量</h2>
        <p>
          把左右翻折记为 <MathTex tex="(Rf)(x)=f(-x)" />。翻两次回到原样，<MathTex tex="R^2=I" /> 足以把空间分成正、负两个本征子空间。对称区间上用通常的积分内积，反射还保持内积，所以这两部分正交。
        </p>
      </section>

      <ProofBox title="反射算子 R² = I 导出唯一正交直和分解 f = f_e + f_o">
        <div className="proof-step">
          <strong>1. 本征值只有 ±1：</strong>若 <MathTex tex="R\psi=\lambda\psi" />，则 <MathTex tex="\psi=R^2\psi=\lambda^2\psi\Rightarrow\lambda=\pm 1" />。
          对应<strong>偶函数</strong>（<MathTex tex="f(-x)=f(x)" />）与<strong>奇函数</strong>（<MathTex tex="f(-x)=-f(x)" />）。
        </div>
        <div className="proof-step">
          <strong>2. 任意函数一键劈开：</strong>定义 <MathTex tex="f_{\mathrm{e}}(x)=\frac{1}{2}[f(x)+f(-x)]" /> 与{' '}
          <MathTex tex="f_{\mathrm{o}}(x)=\frac{1}{2}[f(x)-f(-x)]" />，相加得 <MathTex tex="f=f_{\mathrm{e}}+f_{\mathrm{o}}" />。
        </div>
        <div className="proof-step">
          <strong>3. 两者天生正交：</strong>在对称区间 <MathTex tex="[-a,a]" /> 上，偶×奇仍是奇函数，积分正负抵消：
          <MathTex display tex="\langle f_{\mathrm{e}}, f_{\mathrm{o}}\rangle = \int_{-a}^{a} f_{\mathrm{e}}(x)f_{\mathrm{o}}(x)\,\mathrm{d}x = 0" />
          因而 <MathTex tex="\|f\|^2 = \|f_{\mathrm{e}}\|^2 + \|f_{\mathrm{o}}\|^2" />。两项能量可以相差很大，甚至有一项为零。
        </div>
      </ProofBox>
      <ProofBox title="半格镜面与 DCT-II 的正交归一化">
        <div className="proof-step">
          令 <MathTex tex="y[n]=x[n],\ y[2N-1-n]=x[n]" />，其中 <MathTex tex="0\le n<N" />。对 2N 格做 DFT，把第 n 格和镜像格的贡献合并。
          <MathTex display tex="Y[k]=2e^{\mathrm j\pi k/(2N)}\sum_{n=0}^{N-1}x[n]\cos\!\left(\frac{\pi k}{N}(n+\tfrac12)\right)." />
          去掉共同的相位和倍数，正是半格起采的余弦投影。镜像保留原来的 N 格，不会把原信号的奇部删除。
        </div>
        <div className="proof-step">
          对 k = 0,…,N−1，把余弦模板记作 <MathTex tex="u_k" />。用积化和差并在半格网格上求和可得
          <MathTex display tex="\langle u_k,u_j\rangle = \begin{cases}0 & k\ne j\\N & k=j=0\\ N/2 & k=j>0.\end{cases}" />
          因此底色除以 <MathTex tex="\sqrt N" />，其他模板乘 <MathTex tex="\sqrt{2/N}" />。二维情况在行和列上各做一次。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：电磁场理想导体壁（PEC）镜像法">
        <p>
          导体平板上方放一个正点电荷 <MathTex tex="+q" />，导体表面切向电场必须为 0（<MathTex tex="E_{\mathrm{t}}=0" />，奇对称边界）。
          只需想象导体不见了、在对称下方放一个负镜像电荷 <MathTex tex="-q" />，上半空间的边值问题就自动精确满足——同样是用 <MathTex tex="\mathbb{Z}_2" /> 镜像对称砍半复杂性！
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：亲手点击 64 块 JPEG 余弦瓷砖拼图</h2>
        <p>
          把一维余弦基横向和纵向交叉相乘，就得到 64 块 8×8 的二维 DCT 基础瓷砖。下面点几块瓷砖拼一张图片，直观体会为什么真实自然图像通常只需左上角几块低频瓷砖就能画得八九不离十！
        </p>
      </section>

      <GuidedContrastCard chapterId="U06" />

      <DctTilePaintLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr><th>领域</th><th>镜像对称 / 边界技巧</th><th>省掉了什么？</th></tr>
            </thead>
            <tbody>
              <tr><td><strong>JPEG / 视频编码</strong></td><td>镜像偶延拓 → 纯余弦 DCT</td><td>消掉端点断崖与全部虚部正弦项</td></tr>
              <tr><td><strong>电磁场 PEC 镜像法</strong></td><td>奇/偶虚拟镜像电荷</td><td>免除无限大导体板上的感应电荷积分</td></tr>
              <tr><td><strong>偶/奇函数电路分析</strong></td><td>对称网络对折为半电路</td><td>节点方程规模直接减半</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U06" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：当遇到陡峭斜边或高频文字截图</h2>
        <p>
          切换下面的「锐利斜边」预设对比「平滑渐变」——一旦图像里出现刀切一样的突变边缘，全局平滑的 DCT 同样需要大量高频瓷砖去拼，截断后会在边缘泛出“蚊式振铃”（预告 U15 局部小波）。
        </p>
      </section>

      <JpegBlockLab />

      <FailureResolutionDrawer chapterId="U06" onNavigateChapter={onNavigateChapter} />

      <U06CaseLab />

      <section className="prose">
        <h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2>
      </section>

      <div className="insight-callout">
        <strong>先查边缘怎样相接，再看图中间有什么。</strong>
        周期重复、镜像延拓都值得试。取同样多的独立实系数，对比重建误差和关键细节。内部的锐边也能主导误差，边界只是判断依据之一。
      </div>

      {b07 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b07.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b07.id} · {b07.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b07.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b07.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b07.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b07.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U05')}>
          <ArrowLeft size={15} /> 上一讲：U05 循环对称：DFT 与 OFDM
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第二幕 · 第 6 / 20 讲
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U07')}>
          下一讲：U07 旋转对称：Bessel 与球谐 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
