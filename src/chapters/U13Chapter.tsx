import React from 'react';
import { U13CaseLab } from '../components/cases/Act4Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { DofCliffHook } from '../components/u13/DofCliffHook';
import { SuperResFailureLab } from '../components/u13/SuperResFailureLab';
import { WaterfillingMimoLab } from '../components/u13/WaterfillingMimoLab';
import { BASIS_CARDS } from '../data/basisCards';

interface U13ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '为什么说“有效自由度”是一道陡峭的台阶，而不是慢慢滑下去的斜坡？', hint: <>双重局域化算子的本征值几乎“非黑即白”：前 <MathTex tex="2WT" /> 个几乎全是 1，后面陡崖式掉到 0。</> },
  { level: 'L2', question: '持续 T = 2 秒、带宽 W = 500 Hz 的语音信号，大致有多少个独立自由度？', hint: <><MathTex tex="2WT = 2\times 500\times 2 = 2000" /> 个独立自由度！</> },
  { level: 'L3', question: 'MIMO 通信“注水算法”为什么差得离谱的信道直接一滴功率不给？', hint: <>拉格朗日乘子导数相等给出 <MathTex tex="p_i = \max(0,\;\mu - 1/g_i)" />——太高的噪声台阶根本淹不到水！</> },
  { level: 'L4', question: '光学/天线衍射极限跟 DPSS 谱台阶有什么关系？', hint: <>把时间-带宽换成“孔径-角谱”，同一个算子给出了有效球面模式上限 <MathTex tex="N\approx ka" />、总自由度 <MathTex tex="\approx (ka)^2" />。</> },
  { level: 'L5', question: '强行“超分辨”求逆为什么会把模糊照片毁成雪花？', hint: <>台阶外的奇异值 <MathTex tex="\sigma_k" /> 极小，直接除以它会把微小噪声狂放大几百倍——必须截断或 Tikhonov 正则。</> },
];

export const U13Chapter: React.FC<U13ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  const b12 = BASIS_CARDS.find((c) => c.id === 'B12');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U13 · 第四幕</span>
          <span className="meta-chip green">M5 自由度</span>
          <span className="meta-chip purple">Step 4 · 算自由度与天花板</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">自由度与信息</h1>
        <p className="chapter-subtitle">
          一副天线、一台显微镜、一条光纤，到底最多能传多少份互不重复的信息？
          <strong>答案不在参数个数里，而在本征值谱那个像悬崖一样的“自由度台阶”里。</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U13" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 先点击一下悬崖：亲眼看 Slepian 窗能量怎么断崖归零</h2>
        <p>
          在 AI 和大数据时代，大家最爱攀比“参数量”或“采样点数”：一段 1 秒钟的音频你用超高采样率存了 100 万个点，或者一张模糊照片你插值放大成 4K 高清（800 万像素）——它里面真的装了 800 万份独立信息吗？
        </p>
        <p>
          数学家 Slepian、Pollak 和 Landau 在贝尔实验室给出了一个震撼整个信息论与物理学的答案：<strong>完全不是！</strong>只要信号同时受限于有限时间窗 <MathTex tex="[-T/2, T/2]" /> 和有限频带 <MathTex tex="[-W, W]" />，“既在窗内又在带内”的双重投影算子特征值根本不是慢慢滑坡，而是像刀切豆腐一样——<strong>前 <MathTex tex="2WT" /> 个模式特征值几乎紧贴着 1，刚一迈过 <MathTex tex="2WT" /> 这道门，特征值立刻雪崩式摔成 0.00001！</strong>拖动下面的 <MathTex tex="W" /> 和 <MathTex tex="T" />，亲手摸一摸这道宇宙锁死的“自由度悬崖”：
        </p>
      </section>

      <DofCliffHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 既然通道有好有坏，功率怎么分最划算？</h2>
        <p>
          看清了“算子特征值有高有低、最后还会跌下悬崖”，下一个极其现实的工程问题就来了：假如你手里只有固定的总发射功率 <MathTex tex="P" />（好比一壶有限的水），面前摆着由 SVD 拆出来的几条强弱不均的独立通道（好比底部高低不平的几个水槽），怎么倒水才能让总通信容量 <MathTex tex="\sum\log_2(1+p_i g_i)" /> 最大？
        </p>
        <p>
          香农和拉格朗日算出来的结果充满生活哲学——<strong>“嫌贫爱富”的注水算法（Waterfilling）</strong>：把水壶往槽里一倒，水面自然齐平；信噪比高的深槽多吃水，而那些已经掉下自由度悬崖、底噪高耸出水面（<MathTex tex="1/g_i \ge \mu" />）的烂通道，<strong>一滴功率都别浪费给它！</strong>
        </p>
      </section>

      <ProofBox title="MIMO 注水功率分配最优解（拉格朗日乘子零跳步）">
        <div className="proof-step">
          <strong>1. 构造拉格朗日函数：</strong>增益 <MathTex tex="g_i = \sigma_i^2 / N_0" />，总功率 <MathTex tex="\sum_i p_i = P" />：
          <MathTex display tex="\mathcal{J}(\boldsymbol{p},\nu) = \sum_i \log_2(1 + p_i g_i) - \nu\left(\sum_i p_i - P\right)" />
        </div>
        <div className="proof-step">
          <strong>2. 求导置零并记水位线 <MathTex tex="\mu = 1/(\nu\ln 2)" />：</strong>
          <MathTex display tex="p_i^* = \max\!\left(0,\; \mu - \frac{1}{g_i}\right)" />
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：Tikhonov 软阻尼跟截断 SVD 的本质关系">
        <p>
          截断 SVD 是“一刀切”滤波器：前 <MathTex tex="K" /> 个乘 <MathTex tex="1/\sigma_k" />，后面全置 0；Tikhonov 正则化则是光滑滤波因子 <MathTex tex="\sigma_k / (\sigma_k^2 + \lambda^2)" />——大奇异值照常求逆，小奇异值温柔压向 0，本质是“在保细节与压噪声之间平滑折中”。
        </p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 跨域深剖：互动调节增益的 MIMO 注水功率杯</h2>
        <p>
          试着在下面把第 4 路子信道的底噪台阶拉高到越过蓝色水位线——你会亲眼看到最优分配器毫不犹豫地把第 4 路功率砍成 0，集中火力喂饱前 3 路好通道，总比特率反而比平均主义高出一大截！
        </p>
      </section>

      <GuidedContrastCard chapterId="U13" />

      <WaterfillingMimoLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>领域</th><th>双重限制</th><th>有效自由度账本</th></tr></thead>
            <tbody>
              <tr><td><strong>时限带限信号</strong></td><td>时长 T + 带宽 W</td><td><MathTex tex="\approx 2WT" />（DPSS 悬崖）</td></tr>
              <tr><td><strong>天线/光学成像</strong></td><td>孔径 a + 视角</td><td><MathTex tex="\approx (ka)^2" />（衍射极限）</td></tr>
              <tr><td><strong>MIMO 通信</strong></td><td>发射功率 + 空间通道</td><td>活跃奇异值注水个数</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U13" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 失效实验室：盲目超分辨爆炸 vs Tikhonov 正则</h2>
        <p>
          如果有人头铁不信邪：“既然台阶外面第 50 号奇异值 <MathTex tex="\sigma_{50}=10^{-4}" /> 还不完全等于 0，我在反演去模糊时强行乘一个 <MathTex tex="10^4" /> 把它救回来，不就能突破衍射极限实现超级分辨率了吗？”
          下面的实验台会给你最惨痛的教训：台阶外的真信号早已微弱如尘埃，而传感器白噪声在每个基方向上却一样大——你乘 <MathTex tex="10^4" /> 救回来的不是细节，而是被狂放大一万倍的噪声风暴！只有老老实实守住台阶截断或加上 Tikhonov 阻尼 <MathTex tex="\lambda" />，图像才能重获新生：
        </p>
      </section>

      <SuperResFailureLab />

      <FailureResolutionDrawer chapterId="U13" onNavigateChapter={onNavigateChapter} />

      <U13CaseLab />

      <section className="prose"><h2><span className="sec-num">05</span> 带走的方法论与选型身份证</h2></section>

      {b12 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b12.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">{b12.id} · {b12.supportLabel}</div>
                <h4 className="id-card-name">本讲解锁：{b12.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}><MathTex tex={b12.formula} /></div>
            <div className="id-card-field"><strong>擅长：</strong>{b12.excelsAt}</div>
            <div className="id-card-field"><strong style={{ color: 'var(--math-error)' }}>红灯：</strong>{b12.redLight}</div>
          </div>
        </div>
      )}

      <div className="prose"><h3>五级问题阶梯（点击展开大白话自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U12')}><ArrowLeft size={15} /> 上一讲：U12 数值方法即选基</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />第四幕 · 第 13 / 20 讲</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U14')}>下一讲：U14 不确定性与积分约束 <ArrowRight size={15} /></button>
      </footer>
    </article>
  );
};
