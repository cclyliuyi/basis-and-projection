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
  { level: 'L1', question: '明天上司突然抛给你一个没学过的新领域（比如金融高频风控或气象洋流预报），第一步该干嘛？', hint: <>掏出《五步解剖协议》：定空间度量（M1/M2）→ 找对称群（M3）→ 查边界与谱（M4）→ 数自由度与守恒天花板（M5/M6）→ 亮红灯再换基（M7）。</> },
  { level: 'L2', question: '为什么说这套方法论“是高维镜片，而不是唯一真理”？', hint: <>遇到强非线性混沌、博弈对抗或连稳定内积都难定义的系统时，算子对角化未必好写——诚实标出盲区才是真懂行。</> },
  { level: 'L3', question: '傅里叶、SVD、小波和神经网络各自最适合什么场景？', hint: <>平移周期光滑选<strong>傅里叶</strong>；无对称低秩线性选<strong>SVD/PCA</strong>；局部瞬态选<strong>小波/Gabor</strong>；高维强非线性且数据充足选<strong>核/神经网络</strong>。</> },
  { level: 'L4', question: '用一句话把 OFDM、氢原子轨道和 CNN/RoPE 串成同一个故事！', hint: <>全都在利用<strong>群对称性送来的不可约本征基</strong>解耦：循环群送 OFDM，三维旋转群送氢原子轨道，平移群送 CNN，二维旋转群送 RoPE！</> },
  { level: 'L5', question: '试着在上面的“自定义课题”里亲手拆解一个你自己的真实项目吧！', hint: <>只要你能填完这五步、并指出至少一处红灯边界，就说明这套跨学科思维已经成为你的直觉本能！</> },
];

export const U20Chapter: React.FC<U20ChapterProps> = ({ onNavigateChapter, onOpenBasisCards }) => {
  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U20 · 第五幕 收官总章</span>
          <span className="meta-chip green">M1–M7 七元思想全闭环</span>
          <span className="meta-chip purple">五步协议 · 拖拽图谱 · 闯关</span>
          <span className="meta-chip orange">通俗精讲 · 圆满合流</span>
        </div>
        <h1 className="chapter-title">世界观、边界与陌生领域盲测</h1>
        <p className="chapter-subtitle">
          走到这里，你已经亲手拆完了 19 讲跨学科知识点。
          <strong>收官这一讲不再塞新公式——我们要把所有珍珠穿成带得走的项链：可拖拽全书图谱、五步盲测工作台，以及四道跨学科毕业闯关！</strong>
        </p>
      </header>

      <ChapterContextRibbon chapterId="U20" onNavigateChapter={onNavigateChapter} />

      <section className="prose">
        <h2><span className="sec-num">01</span> 七元思想（M1–M7）总清单</h2>
        <p>
          恭喜你一路通关来到第 20 讲！回头望去，从第一讲拼方波的三角积木、雷达噪声里捞暗号，到 Wi-Fi 循环前缀、JPEG 照镜子余弦、氢原子球谐花瓣、微波波导截止墙，再到 SVD 胶片、相控阵栅瓣、有限元小帐篷、海森堡水气球、小波变焦镜，直至核抛物面、神经网络活积木、RoPE 复旋转与压缩感知菱形——这横跨五六个一级学科的二十座山头，其实只反复调用了下面 <strong>7 张底层元思想底牌</strong>：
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
        <h2><span className="sec-num">02</span> 全书闭环总公式：从“选基表示”到“学会选基”</h2>
      </section>

      <ProofBox title="全书闭环总结：从“表示”到“学会表示”的统一视界">
        <div className="proof-step">
          无论面对连续函数、离散序列、图节点信号还是物理场解，核心动作永远只有三步循环：
          <MathTex display tex="\text{选定基 }\{\varphi_k\} \;\longrightarrow\; \text{投影测量 } c_k = \langle f, \varphi_k\rangle \;\longrightarrow\; \text{截断/滤波/决策与失配换基}" />
          第一至四幕靠<strong>对称性、边界和谱</strong>挑好基；第五幕在固定基遇上维数灾难或非显式规律时，用<strong>核、神经网络与稀疏先验</strong>把选基这一步本身也自动化！
        </div>
      </ProofBox>

      <CollapsibleCard title="进阶小贴士：如何把这本教材变成你自己的科研笔记网？">
        <p>在下方同构图谱里，把你课题里遇到的任何新名词（例如 OTFS、Mamba、神经渲染）加成一个新节点，连到它继承的旧章节上，导出 JSON 留存——你的跨学科地图会越长越大！</p>
      </CollapsibleCard>

      <section className="prose">
        <h2><span className="sec-num">03</span> 总控工作台：拖拽图谱 · 五步盲测 · 毕业闯关</h2>
        <p>
          真正把一套方法论学进骨子里的标志，不是能背诵前面讲过的老例子，而是<strong>拿到一个从未在课本里出现过的新玩意儿（比如大模型 LoRA 微调、图像扩散模型去噪、工业轴承早期裂纹诊断），能在三分钟内按五步协议扒出它的数学底裤</strong>。在下面的总控台里拖拽图谱、完成盲测并填一个你自己的课题试试：
        </p>
      </section>

      <GuidedContrastCard chapterId="U20" />

      <IsomorphismWorkbench onNavigateChapter={onNavigateChapter} />

      <KeyDetailsDeck chapterId="U20" />

      <section className="prose">
        <h2><span className="sec-num">04</span> 这套框架的诚实边界（它什么时候会失灵？）</h2>
        <p>
          手里拿着锤子的人容易看什么都像钉子。越是锋利的方法论，越要清清楚楚标出它的<strong>“禁飞区”</strong>——当你在真实世界撞见下面这四类系统时，千万别硬套线性算子对角化，懂得及时切换工具箱才是真正成熟的研究者：
        </p>
      </section>
      <div className="comparison-table-wrap" style={{ maxWidth: 940, margin: '10px auto 24px' }}>
        <table className="comparison-table">
          <thead><tr><th style={{ width: 180 }}>失灵维度</th><th>具体表现</th><th>更稳妥的补充视角</th></tr></thead>
          <tbody>
            <tr><td><strong>1. 强非线性与混沌</strong></td><td>叠加原理失效，不存在全局共同本征基</td><td>相空间吸引子、李雅普诺夫指数、统计系综</td></tr>
            <tr><td><strong>2. 非自伴/强耗散开放系统</strong></td><td>模态不再正交，伪谱引发瞬态能量暴涨</td><td>准正规模式、伪谱分析、能量法直接估计</td></tr>
            <tr><td><strong>3. 几何与对称性破缺</strong></td><td>奇异尖端或中心偏置拖慢收敛、硬等变过拟合</td><td>自适应网格、局部混合基、软归纳偏置</td></tr>
            <tr><td><strong>4. 高维决策与因果博弈</strong></td><td>难定义唯一合理的内积度量，相关不等于因果</td><td>因果图干预（do-算子）、博弈均衡与概率决策</td></tr>
          </tbody>
        </table>
      </div>

      <FailureResolutionDrawer chapterId="U20" onNavigateChapter={onNavigateChapter} />

      <U20CaseLab onNavigateChapter={onNavigateChapter} />

      <Act5CapstoneLab onNavigateChapter={onNavigateChapter} />

      <section className="prose"><h2><span className="sec-num">05</span> 集齐全部 16 张基函数身份证 &amp; 带走你的 AI 方法论外挂！</h2></section>

      <PlaybookSkillExporter />

      <div className="insight-callout" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div><strong>恭喜集齐全部 16 张基函数身份证！</strong>随时把身份证卡片当成你的选基速查口袋书。</div>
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
