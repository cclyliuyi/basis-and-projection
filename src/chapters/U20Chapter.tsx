import React from 'react';
import { U20CaseLab } from '../components/cases/Act5Cases';
import { PlaybookSkillExporter } from '../components/AiNativeBlocks';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { Act5CapstoneLab } from '../components/capstones/Act4to5Capstones';
import { ArrowLeft, Compass, Layers, RotateCcw } from 'lucide-react';
import { CollapsibleCard, ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { IsomorphismWorkbench } from '../components/u20/IsomorphismWorkbench';
import { META_IDEAS } from '../data/curriculum';

interface U20ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  { level: 'L1', question: '拿到一张陌生的记录表，第一步要问什么？', hint: <>先写出需要做的决定，再说清一行代表什么、用什么单位、什么错误代价最高。最后再选测量和模型。</> },
  { level: 'L2', question: '两份不同记录给出相同读数，能否说明所有结论都不可靠？', hint: <>要看你问的是什么。晚场总人数可以从摘要推出，单场峰值却可能不同。找出那一项会改变回答的差异。</> },
  { level: 'L3', question: '傅里叶、SVD、小波和神经网络怎么选？', hint: <>先提出可检验的猜想。周期结构试傅里叶，低秩近似试 SVD，局部瞬态试小波，复杂非线性可以试学习模型。用相同的指标和留出数据比较。</> },
  { level: 'L4', question: 'OFDM、原子轨道、CNN 与 RoPE 都利用了什么结构？', hint: <>都关心某种变换前后哪些关系保持不变。循环移位与旋转能帮助选基，卷积利用平移等变，RoPE 则用旋转表示相对位置。利用对称性有多种方式。</> },
  { level: 'L5', question: '你的真实课题里，什么结果会让你改变主意？', hint: <>给出一种可能推翻预测的观测，再写出最便宜的补测方案。邀请同伴只看你留下的数，独立复核。</> },
];

export const U20Chapter: React.FC<U20ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U20 · 第五幕 收官总章</span>
          <span className="meta-chip green">七个核心思想</span>
          <span className="meta-chip purple">五步协议 · 拖拽图谱 · 闯关</span>
        </div>
        <h1 className="chapter-title">从一次可复核的判断，到陌生领域的研究计划</h1>
        <p className="chapter-subtitle">
          剧场留下六场的平均人数和晚早场的均值差。有的问题能从中算出唯一答案，有的问题还要补一条记录。
          <strong>把检验的过程写清楚，别人就能复核你的结论。</strong>下面用全书的模型和实验继续练习。
        </p>
      </header>

      <ChapterContextRibbon chapterId="U20" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 七元思想（M1–M7）总清单</h2>
        <p>
          下面七个概念可以当作索引。先想清这次任务从哪里开始、在哪里遇到困难，再查相应的章节。如果在想“该记哪几个数”，可以先看 M1 和 M2。
        </p>
      </section>
      <div className="comparison-table-wrap" style={{ maxWidth: 940, margin: '10px auto 24px' }}>
        <table className="comparison-table">
          <thead><tr><th style={{ width: 90 }}>编号</th><th style={{ width: 140 }}>元思想</th><th>带得走的一句话内核</th></tr></thead>
          <tbody>
            {META_IDEAS.map((m) => (
              <tr key={m.id}>
                <td><span className="meta-chip" style={{ borderColor: m.color, color: m.color, fontWeight: 700 }}>{m.id}</span></td>
                <td><strong>{m.name}</strong></td>
                <td>{m.tagline}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="prose">
        <h2><span className="sec-num">02</span> 读数能不能决定答案？</h2>
        <p>把剧场的六个数排成一行。第一把尺子全写 +1，第二把把早场记为 −1，晚场记为 +1。两把尺子量自己都得 6，彼此读数为 0。两项摘要对应的原始读数分别是 60 和 12。</p>
        <p>所以底色是 60 ÷ 6 = 10 份，交替起伏是 12 ÷ 6 = 2 份。这样拼出 (8, 12, 8, 12, 8, 12)。在六场记录里，用两个独立的数只确定了两个方向。其余变化能不能影响你的判断？</p>
      </section>

      <ProofBox title="从投影到可辨识性 · 两组相同的读数能证明什么">
        <div className="proof-step">
          <strong>先检查模板。</strong>非零正交模板可以逐个标定，只有单位长度时才能直接用读数作系数。
          <MathTex display tex="c_k=\frac{\langle f,\varphi_k\rangle}{\langle\varphi_k,\varphi_k\rangle},\quad p=\sum_k c_k\varphi_k" />
          模板不正交时，把它们排成矩阵 A 的列。最小二乘解满足 <MathTex tex="A^*(f-Ac)=0" />，即所有模板都读不到残差。这里星号表示共轭转置。
        </div>
        <div className="proof-step">
          <strong>再检验结论。</strong>把两项测量写成 <MathTex tex="y=Mf" />。如果 <MathTex tex="Mh=0" />，就有
          <MathTex display tex="M(f+h)=Mf,\qquad q(f+h)\ne q(f)\ \text{？}" />
          当两份记录都符合实际限制，问题 q 的答案却不同，单凭 y 就无法确定 q。比如从一个晚场移 3 人到另一个晚场，晚场总数保持不变，最高人数却能从 12 变成 15。
        </div>
        <div className="proof-step">
          <strong>最后区分证据和假设。</strong>线性测量可以找出哪些变化看不见。模型还能根据训练资料猜测哪份记录更常见。要保证某一次是否超过阈值的判断正确，就需要足以排除另一种可能的证据。
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：如何把这本教材变成你自己的科研笔记网？">
        <p>在下方同构图谱里，把你课题里遇到的任何新名词（例如 OTFS、Mamba、神经渲染）加成一个新节点，连到它继承的旧章节上，导出 JSON 留存——你的跨学科地图会越长越大！</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 总控工作台：拖拽图谱 · 五步盲测 · 毕业闯关</h2>
        <p>
          选择一个不熟悉的课题，先留下自己的预测和验证办法，再展开五步示范。比较时，标记一条你没有考虑到的假设。最后用自定义课题把同样的方法移到自己的问题上。
        </p>
      </section>

      <GuidedContrastCard chapterId="U20" />

      <IsomorphismWorkbench onNavigateChapter={onNavigateChapter} />

      <KeyDetailsDeck chapterId="U20" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 这套框架的诚实边界（它什么时候会失灵？）</h2>
        <p>
          向量、投影和谱能帮助组织问题。遇到下面的情形时，先检查假设，再选择补充工具。
        </p>
      </section>
      <div className="comparison-table-wrap" style={{ maxWidth: 940, margin: '10px auto 24px' }}>
        <table className="comparison-table">
          <thead><tr><th style={{ width: 180 }}>失灵维度</th><th>具体表现</th><th>更稳妥的补充视角</th></tr></thead>
          <tbody>
            <tr><td><strong>1. 强非线性与混沌</strong></td><td>叠加原理可能失效，单靠线性模态很难描述全局行为</td><td>相空间吸引子、李雅普诺夫指数、统计系综</td></tr>
            <tr><td><strong>2. 非正规算子</strong></td><td>模态可能不正交，即使长期衰减也可能短时放大</td><td>伪谱分析、能量法直接估计</td></tr>
            <tr><td><strong>3. 几何与对称性破缺</strong></td><td>奇异尖端或中心偏置拖慢收敛、硬等变过拟合</td><td>自适应网格、局部混合基、软归纳偏置</td></tr>
            <tr><td><strong>4. 高维决策与因果博弈</strong></td><td>难定义唯一合理的内积度量，相关不等于因果</td><td>因果图干预（do-算子）、博弈均衡与概率决策</td></tr>
          </tbody>
        </table>
      </div>

      <FailureResolutionDrawer chapterId="U20" onNavigateChapter={onNavigateChapter} />

      <U20CaseLab onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h3>从盲审到进阶复核</h3>
        <p>固定给算法的输入，只换掉本应封存的评分原图。如果修复结果也跟着变，就要查有没有数据泄漏。下面保留插值、固定卷积、学习特征和频域复原。先检查各项读了哪些数据，再决定哪些可以相互排名。原图泄漏一项专门用来检验评分流程。</p>
        <p><a href="#/guide/5/blind">第五幕问题导学 · 盲审修图</a>　<a href="#/guide/5/wire">独立设计星点测量</a>　<a href="#/notebook">我的手记</a></p>
      </section>
      <Act5CapstoneLab onNavigateChapter={onNavigateChapter} />

      <section className="prose"><h2><span className="sec-num">05</span> 选基速查与 AI 伴读</h2></section>

      <PlaybookSkillExporter />

      <div className="insight-callout" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div><strong>把两张基函数身份证放在一起。</strong>比较它们能看见什么，又各自在哪些条件下失效。</div>
        <button type="button" className="lab-btn primary" onClick={onOpenBasisCards}><Layers size={14} /> 打开完整 16 张基函数身份证</button>
      </div>

      <div className="prose"><h3>五级问题阶梯（收官自测）</h3></div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U19')}><ArrowLeft size={15} /> 上一讲：U19 物理遇见学习</button>
        <span className="hint-text" style={{ alignSelf: 'center' }}><Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />全书第 20 / 20 讲 · 圆满收官</span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U01')}><RotateCcw size={14} /> 回到 U01 重温起点</button>
      </footer>
    </article>
  );
};
