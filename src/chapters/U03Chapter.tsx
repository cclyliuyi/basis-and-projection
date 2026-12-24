import React from 'react';
import { U03CaseLab } from '../components/cases/Act1Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { Act1CapstoneLab } from '../components/capstones/Act1to3Capstones';
import { ArrowLeft, ArrowRight, Compass, Layers } from 'lucide-react';
import { ProofBox, QuestionLadder, type LadderQuestion } from '../components/ChapterBlocks';
import { MathTex } from '../components/MathTex';
import { BasisTransformLab } from '../components/u03/BasisTransformLab';
import { CoupledOscillatorLab } from '../components/u03/CoupledOscillatorLab';
import { DefectiveMatrixFailureLab } from '../components/u03/DefectiveMatrixFailureLab';
import { RotateToDecoupleHook } from '../components/u03/RotateToDecoupleHook';
import { BASIS_CARDS } from '../data/basisCards';

interface U03ChapterProps {
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '用大白话说：换基以后，矩阵变简单了，那它原本描述的物理系统变了吗？',
    hint: (
      <>
        完全没变！就像同一座楼，你拿斜着摆放的地图去量它，需要同时记“往东南多少米、往东北多少米”；把地图转正对齐街道后，只剩“正东多少米”。
        <strong>楼还是那座楼，变简单的是你看它的角度。</strong>
      </>
    ),
  },
  {
    level: 'L2',
    question: '如果 A 是实对称 2×2 矩阵 [[2, 1], [1, 2]]，不用背公式，凭对称性猜它的两个特征方向和特征值？',
    hint: (
      <>
        <MathTex tex="(1, 1)" /> 乘进去得 <MathTex tex="(3, 3) = 3(1, 1)" />，所以特征值 <MathTex tex="\lambda_1=3" />；
        <MathTex tex="(1, -1)" /> 乘进去得 <MathTex tex="(1, -1) = 1(1, -1)" />，所以特征值 <MathTex tex="\lambda_2=1" />。
        正对应下面耦合双振子的“同相和”与“反相差”！
      </>
    ),
  },
  {
    level: 'L3',
    question: '为什么“实对称矩阵”特别让人省心，两个不同特征值的特征向量肯定互相垂直？',
    hint: (
      <>
        因为转置等于它自己（<MathTex tex="\boldsymbol{A}^{\mathrm{T}}=\boldsymbol{A}" />），算出{' '}
        <MathTex tex="\lambda_1 \boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2 = \lambda_2 \boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2" />。
        只要 <MathTex tex="\lambda_1 \neq \lambda_2" />，唯一可能就是内积 <MathTex tex="\boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2 = 0" />。
      </>
    ),
  },
  {
    level: 'L4',
    question: '除了机械弹簧振子和互感 LC 回路，你还在哪见过“换套坐标把串台变成各走各路”？',
    hint: (
      <>
        图像压缩里的 <strong>RGB → YCbCr</strong> 色空间变换（把高度相关的红绿蓝拆成互不太相关的亮度和色度）；
        通信里的 <strong>OFDM</strong>（用 DFT 基把串台的信道拆成互不干扰的子载波）；
        电路里的<strong>三相交流对称分量法</strong>。
      </>
    ),
  },
  {
    level: 'L5',
    question: '是不是所有矩阵都能靠“旋转一套正交坐标轴”变成对角矩阵？如果不行，该怎么办？',
    hint: (
      <>
        不行！像非对称剪切矩阵 <MathTex tex="\begin{bmatrix}1&s\\0&1\end{bmatrix}" /> 只有一个特征方向，无论怎么转坐标轴都消不掉非对角元。
        这时要么接受上三角/Jordan 块，要么干脆允许<strong>输入空间和输出空间各自用一套正交基</strong>——那就是 U10 的 SVD 奇异值分解。
      </>
    ),
  },
];

export const U03Chapter: React.FC<U03ChapterProps> = ({
  onNavigateChapter,
  onOpenBasisCards,
}) => {
  const b05 = BASIS_CARDS.find((c) => c.id === 'B05');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U03 · 第一幕 补全章</span>
          <span className="meta-chip green">M1 表示 · M4 谱</span>
          <span className="meta-chip purple">Step 1 · 定空间与度量</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">换基即换视角</h1>
        <p className="chapter-subtitle">
          很多时候一道题难算、一个电路串台、一组方程纠缠不清，不是问题本身有多吓人，而是你<strong>选歪了坐标系</strong>。
          这一章用“转正地图”的方式，把相似变换、特征向量和简正模彻底打通——它是通向下一幕“傅里叶变换”的最后一块跳板。
        </p>
      </header>

      <ChapterContextRibbon chapterId="U03" onNavigateChapter={onNavigateChapter} />

      {/* ① 碰壁钩子 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 先动手转一转：把“斜着纠缠”的矩阵转正
        </h2>
        <p>
          假设一个矩阵 <MathTex tex="\boldsymbol{A}" /> 作用在二维平面上，把原本圆滚滚的单位圆压成了一只歪着的蓝椭圆。
          现在让你站在歪斜的坐标角度去算 <MathTex tex="\boldsymbol{A}" />，右上角和左下角那两个红彤彤的非零数字，意味着两个坐标轴<strong>互相拽着对方走</strong>。
        </p>
        <p>
          别硬算！试试拖动滑块把坐标轴 <MathTex tex="(\boldsymbol{q}_1,\boldsymbol{q}_2)" /> 慢慢旋转，直到它们刚好贴合椭圆的长短轴，看看右边的 4 个数字会发生什么奇迹。
        </p>
      </section>

      <RotateToDecoupleHook />

      {/* ② 核心推导 + 联动实验 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 为什么要找“不变方向”？这就是特征向量的真面目
        </h2>
        <p>
          换一套正交坐标基（相当于把坐标系整体转个角 <MathTex tex="\theta" />，记作正交矩阵 <MathTex tex="\boldsymbol{Q}" />，满足{' '}
          <MathTex tex="\boldsymbol{Q}^{\mathrm{T}}\boldsymbol{Q}=\boldsymbol{I}" />），同一个物理操作在新坐标系下的长相就变成了：
        </p>
        <MathTex
          display
          tex="\boldsymbol{A}' = \boldsymbol{Q}^{\mathrm{T}}\boldsymbol{A}\boldsymbol{Q}"
        />
        <p>
          想让 <MathTex tex="\boldsymbol{A}'" /> 变得最干净（变成只有对角线上有数的对角矩阵 <MathTex tex="\boldsymbol{\Lambda}" />），
          等价于要求你挑的每一根新坐标轴 <MathTex tex="\boldsymbol{q}_i" />，被 <MathTex tex="\boldsymbol{A}" /> 作用后<strong>绝不歪到别的方向去，只能原地变长或变短</strong>：
        </p>
        <MathTex
          display
          tex="\boldsymbol{A}\boldsymbol{q}_i = \lambda_i \boldsymbol{q}_i"
        />
        <p>
          满足这个条件的特殊方向 <MathTex tex="\boldsymbol{q}_i" /> 叫<strong>特征向量</strong>，缩放倍数 <MathTex tex="\lambda_i" /> 叫<strong>特征值</strong>。
          选对了这组基，原本让人头大的耦合方程瞬间拆成互不干扰的单行乘法！
        </p>
      </section>

      <ProofBox title="正交变换保长度，且实对称矩阵的不同特征方向必垂直（零跳步）">
        <div className="proof-step">
          <strong>1. 正交旋转不改变长度与夹角：</strong>对任意两个向量 <MathTex tex="\boldsymbol{u}, \boldsymbol{v}" />，因为{' '}
          <MathTex tex="\boldsymbol{Q}^{\mathrm{T}}\boldsymbol{Q}=\boldsymbol{I}" />：
          <MathTex
            display
            tex="\langle \boldsymbol{Q}\boldsymbol{u}, \boldsymbol{Q}\boldsymbol{v}\rangle = (\boldsymbol{Q}\boldsymbol{u})^{\mathrm{T}}(\boldsymbol{Q}\boldsymbol{v}) = \boldsymbol{u}^{\mathrm{T}}\underbrace{\boldsymbol{Q}^{\mathrm{T}}\boldsymbol{Q}}_{\boldsymbol{I}}\boldsymbol{v} = \boldsymbol{u}^{\mathrm{T}}\boldsymbol{v} = \langle \boldsymbol{u}, \boldsymbol{v}\rangle"
          />
          转个视角看世界，距离、夹角、总能量全都分毫不差！
        </div>
        <div className="proof-step">
          <strong>2. 实对称矩阵的特征向量天然垂直：</strong>设 <MathTex tex="\boldsymbol{A}^{\mathrm{T}}=\boldsymbol{A}" />，且{' '}
          <MathTex tex="\boldsymbol{A}\boldsymbol{q}_1=\lambda_1\boldsymbol{q}_1" />、
          <MathTex tex="\boldsymbol{A}\boldsymbol{q}_2=\lambda_2\boldsymbol{q}_2" />（<MathTex tex="\lambda_1\neq\lambda_2" />）。
          把数 <MathTex tex="\boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{A}\boldsymbol{q}_2" /> 用两种方式算一遍：
          <MathTex
            display
            tex="\text{从右边算：}\;\boldsymbol{q}_1^{\mathrm{T}}(\lambda_2\boldsymbol{q}_2)=\lambda_2\,\boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2"
          />
          <MathTex
            display
            tex="\text{从左边算：}\;(\boldsymbol{A}^{\mathrm{T}}\boldsymbol{q}_1)^{\mathrm{T}}\boldsymbol{q}_2 = (\boldsymbol{A}\boldsymbol{q}_1)^{\mathrm{T}}\boldsymbol{q}_2 = \lambda_1\,\boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2"
          />
        </div>
        <div className="proof-step">
          <strong>3. 两式相减：</strong>得到{' '}
          <MathTex tex="(\lambda_1-\lambda_2)\,\boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2 = 0" />。
          因为 <MathTex tex="\lambda_1\neq\lambda_2" />，只剩下唯一可能：<MathTex tex="\boldsymbol{q}_1^{\mathrm{T}}\boldsymbol{q}_2 = 0" />——它们天生互相垂直！
        </div>
      </ProofBox>

      <BasisTransformLab />

      {/* ③ 跨域深剖 */}
      <section className="prose">
        <h2>
          <span className="sec-num">03</span> 跨域深剖：两辆用弹簧拴在一起的小车（或互感 LC 回路）
        </h2>
        <p>
          如果只看数字方块，你可能觉得“换基解耦”有点抽象。现在来看一个极经典的物理与电路场景：
          两辆小车各自靠弹簧拴在墙上，中间还连了一根橙色弹簧（换成电子信息，就是两个靠磁通互感耦合在一起的 <MathTex tex="LC" /> 谐振回路）。
        </p>
        <p>
          如果你只拨动左边小车 <MathTex tex="x_1" />，它的运动乱糟糟的——停下来把能量全交给右边，过会儿又抢回来（物理上叫“拍频”）。
          <strong>但只要把坐标旋转 45° 换成“同相和” <MathTex tex="u_1" /> 与“反相差” <MathTex tex="u_2" /></strong>，两根方程瞬间解耦成两条纯正弦波！
        </p>
      </section>

      <GuidedContrastCard chapterId="U03" />

      <CoupledOscillatorLab />

      <KeyDetailsDeck chapterId="U03" />

      {/* ④ 失效实验室 */}
      <section className="prose">
        <h2>
          <span className="sec-num">04</span> 什么时候会失灵？非对称的“斜推剪切”
        </h2>
        <p>
          既然对称矩阵总能找到一套垂直好坐标轴，那非对称矩阵呢？来看最经典的反例——<strong>剪切矩阵</strong>{' '}
          <MathTex tex="\boldsymbol{S}=\begin{bmatrix}1&s\\0&1\end{bmatrix}" />（就像推一摞扑克牌，底牌不动、顶牌往右滑）。
          它只有水平一个“不变方向”，你再怎么旋转坐标系，也凑不齐两根垂直的特征轴。
        </p>
      </section>

      <DefectiveMatrixFailureLab onNavigateChapter={onNavigateChapter} />

      <FailureResolutionDrawer chapterId="U03" onNavigateChapter={onNavigateChapter} />

      <U03CaseLab />

      <Act1CapstoneLab />

      {/* ⑤ 方法论沉淀与阶梯挑战 */}
      <section className="prose">
        <h2>
          <span className="sec-num">05</span> 第一幕收官：通往对称性的大门已经打开
        </h2>
      </section>

      <div className="insight-callout">
        <strong>第一幕总复盘（U01–U03）：</strong>
        我们只用三讲搭好了整本书的地基：
        ① 把函数看成向量，正交性逼出投影公式（U01）；
        ② 投影不仅能拆信号，还是抗噪声最优测量与最小二乘（U02）；
        ③ 解题卡壳时先试着<strong>转动坐标系换基</strong>，把纠缠的算子拆成互不串台的独立通道（U03）。
        <br />
        <strong>下一幕悬念：</strong>如果一个矩阵有 1000 万行，难道每次都硬算它的特征向量吗？不用！<strong>对称性会直接把答案白送给你。</strong>
      </div>

      {b05 && (
        <div className="id-cards-grid" style={{ maxWidth: 940, margin: '10px auto 20px' }}>
          <div className="id-card" style={{ borderTop: `3px solid ${b05.accentColor}` }}>
            <div className="id-card-top">
              <div>
                <div className="id-card-code">
                  {b05.id} · {b05.supportLabel}
                </div>
                <h4 className="id-card-name">本讲解锁：{b05.name}</h4>
              </div>
              <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={onOpenBasisCards}>
                <Layers size={13} /> 查看全库
              </button>
            </div>
            <div style={{ fontSize: 13.5 }}>
              <MathTex tex={b05.formula} />
            </div>
            <div className="id-card-field">
              <strong>擅长：</strong>
              {b05.excelsAt}
            </div>
            <div className="id-card-field">
              <strong style={{ color: 'var(--math-error)' }}>红灯：</strong>
              {b05.redLight}
            </div>
          </div>
        </div>
      )}

      <div className="prose">
        <h3>五级问题阶梯（点击展开大白话自测）</h3>
      </div>
      <QuestionLadder items={LADDER_ITEMS} />

      <footer className="chapter-footer-nav">
        <button type="button" className="lab-btn" onClick={() => onNavigateChapter('U02')}>
          <ArrowLeft size={15} /> 上一讲：U02 投影即测量
        </button>
        <span className="hint-text" style={{ alignSelf: 'center' }}>
          <Compass size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
          第一幕 · 第 3 / 20 讲（已收官）
        </span>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateChapter('U04')}>
          下一幕预告：U04 平移对称与傅里叶 <ArrowRight size={15} />
        </button>
      </footer>
    </article>
  );
};
