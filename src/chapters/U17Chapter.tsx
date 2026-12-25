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
  { level: 'L1', question: '单隐层网络和傅里叶展开有什么共同的计算？', hint: <>都先算各项响应，再乘权重相加。网络里的响应形状也能随训练改变，彼此不一定正交。</> },
  { level: 'L2', question: '固定隐层以后还学什么？', hint: <>输出层在固定特征上做线性拟合。只有按相应频谱分布抽取的那类随机傅里叶特征，才对应 U16 演示的 RFF。</> },
  { level: 'L3', question: '先学会低频是定律吗？', hint: <>看残差谱，记录哪个频率先降下来。输入表示、初值、网络与训练方法都能影响顺序。</> },
  { level: 'L4', question: '在输入坐标前加上 sin/cos 有什么用？', hint: <>预先提供若干变化尺度。有合适的频率时，拟合细节可能更容易。先把训练点和新点的误差分开看。</> },
  { level: 'L5', question: '为什么连训练区间的内部都要再测？', hint: <>两台调光器可以通过同一组整数点，却在两个整数之间给出不同预测。选择一个它们分歧最大的点检验。</> },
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
          调光器的输入从 0 到 4，五次测得的亮度依次是 0、0、0、2、4。先让一条折线贴上这五个点。
          <strong>能不能把“往哪边调”也写成一次可以核对的计算？</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U17" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 一项控制幅度，另两项改变形状</h2>
        <p>
          先用一个带折点的 ReLU 单元，输出为 <MathTex tex="a\max(0,x-t)" />。在调光实验中，t=2、a=2 使五个训练点的误差为零。只调整外面的 a，转折位置就不能动。这里换成一条平滑的 S 形曲线 tanh，看怎样给形状更多自由。
        </p>
        <p>
          先看一项 <MathTex tex="a\tanh(wx+b)" />。w 非零时，中心在 <MathTex tex="-b/w" />，中心处斜率是 aw。保持 a、w 不变，只动 b，曲线会移向哪边？再用两条方向相反、转折错开的曲线合成一个凸起。
          这些特征可能重叠或重复。这里沿用“学出来的基”这个直觉，严格说无需它们线性无关、正交或完备。
        </p>
      </section>

      <ManualNeuronHook />

      <section className="prose">
        <h2><span className="sec-num">02</span> 单隐层岭函数反向传播推导</h2>
        <p>
          只动输出权重时，这些特征可以当成固定的列。一起改变隐层时，每一列本身都会动。先计算某个样本上“预测减实测”的误差，再乘每个参数使预测变化的速率，就知道损失对它的导数。若从单个样本的半平方误差改为 N 个样本的均方误差，就把各样本的梯度相加再乘 2/N。
        </p>
      </section>

      <ProofBox title="单隐层岭函数反向传播推导（零跳步链式法则）">
        <div className="proof-step">令 <MathTex tex="z_{i,n}=w_i x_n+b_i" />，<MathTex tex="h_{i,n}=\tanh(z_{i,n})" />。预测为 <MathTex tex="\hat f_n=c+\sum_i a_i h_{i,n}" />。损失 <MathTex tex="L=\tfrac1N\sum_n(\hat f_n-y_n)^2" />，故 <MathTex tex="\delta_n=\partial L/\partial\hat f_n=2(\hat f_n-y_n)/N" />。</div>
        <div className="proof-step">
          <p>先看输出层。每动一单位 aᵢ，该样本的预测改变 hᵢ,ₙ。常数 c 的对应变化率为 1。</p>
          <MathTex display tex="\frac{\partial L}{\partial a_i}=\sum_n\delta_n h_{i,n},\qquad \frac{\partial L}{\partial c}=\sum_n\delta_n" />
          <p>再看隐层。从输出往回，依次乘上输出权重和 tanh 的导数。记传到 z 的梯度为 <MathTex tex="g_{i,n}=\delta_n a_i(1-h_{i,n}^2)" />。对 b 的导数是 1，对 w 的导数是输入 xₙ。</p>
          <MathTex display tex="\frac{\partial L}{\partial b_i}=\sum_n g_{i,n},\qquad \frac{\partial L}{\partial w_i}=\sum_n g_{i,n}x_n" />
          <p>一次更新要用同一时刻的旧参数计算所有梯度，再一起减去学习率乘梯度。若 h 已接近 ±1，导数就很小，这与 ReLU 输入严格小于零时导数为零有何区别？</p>
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶 · 用 Gabor 函数检验学到的局部滤波器">
        <p>用一块局部明暗条纹，改变方向、宽度、相位和中心。若某个卷积核最响应特定方向与尺度，可以试用 U14 的高斯窗乘正弦来近似它。把残差也画出来。即使形状相似，达到不确定性下界仍需要单独证明。</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 核心实验：手绘目标 + 点选聚焦单个神经元</h2>
        <p>
          在训练前记下最明显的两处转折。每隔一段时间看一次单个神经元和残差谱。哪一项率先下降？锁住隐层重复试验。保持目标、步数和其他设置相同，再比较两次结果。
        </p>
      </section>

      <GuidedContrastCard chapterId="U17" />

      <NnBasisLab />

      <div className="prose">
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead><tr><th>范式</th><th>基函数怎么来？</th><th>强项 / 短板</th></tr></thead>
            <tbody>
              <tr><td>傅里叶与小波</td><td>由结构和任务选定</td><td>可解释频率或尺度，注意边界</td></tr>
              <tr><td>随机特征与核</td><td>指定核或抽取特征</td><td>可固定表示，仍要选择超参数</td></tr>
              <tr><td>神经网络</td><td>联合调整特征和读出</td><td>表达灵活，需检验优化和泛化</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <KeyDetailsDeck chapterId="U17" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 哪些频率先学会？</h2>
        <p>
          若在一个任务里，低频残差先减小、高频细节要练更久，就观察到了一种频谱偏好。先问这种先后顺序是否随输入改变。新任务中要重新验证。
        </p>
        <p>
          在坐标旁边添上几对正弦和余弦，让网络更容易接触到这些频率。下面用同一条合成曲线比较两种输入。先预测谁在样本之间更准，再看两条误差记录。
        </p>
      </section>

      <SpectralBiasFailureLab />

      <FailureResolutionDrawer chapterId="U17" onNavigateChapter={onNavigateChapter} />

      <U17CaseLab />

      <div className="lab-card capstone-card" id="u17-diffusion-spectral">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">生成式 AI 频域透视 · Diffusion</span>
            <h4 className="lab-title">扩散示意 · 不同频段的信噪比如何影响可见细节？</h4>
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
        <strong>先把最简单的办法当作基准。</strong>增加一项可学习特征前，写下它应该改进哪些样本。保留一批新数据，检查改进是否真的出现。若希望换个位置仍然有效，接着去 U18 检验平移。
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
