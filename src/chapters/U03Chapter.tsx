import React from 'react';
import { U03CaseLab } from '../components/cases/Act1Cases';
import { ChapterContextRibbon, FailureResolutionDrawer, GuidedContrastCard, KeyDetailsDeck } from '../components/StudyGuideBlocks';
import { PredictBetCard } from '../components/PedagogyBlocks';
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
  onNavigateAnchor: (chapter: string, anchor: string) => void;
  onOpenBasisCards: () => void;
}

const LADDER_ITEMS: LadderQuestion[] = [
  {
    level: 'L1',
    question: '换基以后，矩阵变简单了，它描述的物理系统变了吗？',
    hint: (
      <>
        左 3、右 7 改记成底色 5、半差 2。两种记录都能还原同一张缩略图。
        <strong>先换坐标做混光，再换回来，和直接混光的结果相同。</strong>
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
  onNavigateAnchor,
  onOpenBasisCards,
}) => {
  const b05 = BASIS_CARDS.find((c) => c.id === 'B05');

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">U03 · 第一幕</span>
          <span className="meta-chip green">M1 表示 · M4 谱</span>
          <span className="meta-chip purple">Step 1 · 定空间与度量</span>
          <span className="meta-chip orange">通俗精讲 · 国标公式</span>
        </div>
        <h1 className="chapter-title">换基即换视角</h1>
        <p className="chapter-subtitle">
          一张照片左半亮度为 3，右半为 7。也可以记成底色 5、半差 2，因为 5−2=3，5+2=7。经过本节的混光镜头，底色不动，半差减半。换成半边遮光，直接记左右更方便。
          <strong>把候选方向一个个送入系统，看看每个输出还在不在原来的直线上。</strong>这一步就能把照片里的两个旋钮接到矩阵和简正模。
        </p>
      </header>

      <ChapterContextRibbon chapterId="U03" onNavigateChapter={onNavigateChapter} />

      {/* ① 碰壁钩子 */}
      <section className="prose">
        <h2>
          <span className="sec-num">01</span> 旋转坐标轴，什么时候两个方向不再互相影响？
        </h2>
        <p>
          这里用实对称矩阵 <MathTex tex="\boldsymbol{A}" /> 做实验。单位圆经它作用后变成一个椭圆。
          矩阵的第一列就是只送入第一个单位方向的结果。第一列的第二个数若不为 0，说明另一个读数也受影响。第二列同理。
        </p>
        <p>
          拖动滑块旋转两根坐标轴 <MathTex tex="(\boldsymbol{q}_1,\boldsymbol{q}_2)" />。试着让两个非对角位置的数同时接近零。观察此时坐标轴和椭圆的长短轴有什么关系。
        </p>
      </section>

      <RotateToDecoupleHook />

      {/* ② 核心推导 + 联动实验 */}
      <section className="prose">
        <h2>
          <span className="sec-num">02</span> 把刚才的两个旋钮写成矩阵
        </h2>
        <p>
          记左右亮度为 L、R，底色 m=(L+R)/2，半差 d=(R−L)/2。知道 m 和 d 就能还原左右亮度。把两张模板按列排好，得到从新坐标回到旧坐标的矩阵 T。
        </p>
        <MathTex display tex="\binom{L}{R}=\underbrace{\begin{pmatrix}1&-1\\1&1\end{pmatrix}}_T\binom{m}{d}" />
        <p>
          从新坐标出发，先用 T 拼回左右，做混光 A，再用逆矩阵读回底色和半差。按实际操作的次序从右往左读下式。
        </p>
        <MathTex display tex="A=\tfrac14\begin{pmatrix}3&1\\1&3\end{pmatrix},\quad T^{-1}AT=\begin{pmatrix}1&0\\0&1/2\end{pmatrix}" />
        <p>
          代入 (5, 2)，读回 (5, 1)。这对应左 4 右 6。两个零说明各管各的。若把 A 改成遮光操作，再沿用这组 T，两个零就会变成非零。
        </p>
        <p>
          注意这两列的长度是 <MathTex tex="\sqrt{2}" />，不能直接拿转置代替逆。将每列除以 <MathTex tex="\sqrt{2}" /> 后得到单位正交基 Q，坐标也要相应地乘以 <MathTex tex="\sqrt{2}" />。这时 <MathTex tex="\boldsymbol{Q}^{\mathrm{T}}\boldsymbol{Q}=\boldsymbol{I}" />，换基公式可以简写成
        </p>
        <MathTex
          display
          tex="\boldsymbol{A}' = \boldsymbol{Q}^{\mathrm{T}}\boldsymbol{A}\boldsymbol{Q}"
        />
        <p>
          非对角位置要全为零，等价于每根新坐标轴 <MathTex tex="\boldsymbol{q}_i" /> 经操作后都只乘上一个数。这个数可以为负，表示反向，也可以是零，表示这一方向被消去。
        </p>
        <MathTex
          display
          tex="\boldsymbol{A}\boldsymbol{q}_i = \lambda_i \boldsymbol{q}_i"
        />
        <p>
          满足这个条件的特殊方向 <MathTex tex="\boldsymbol{q}_i" /> 叫<strong>特征向量</strong>，缩放倍数 <MathTex tex="\lambda_i" /> 叫<strong>特征值</strong>。
          如果能找到足够多线性无关的特征向量，排成可逆的换基矩阵，就能把原来的矩阵乘法拆成逐个缩放。
        </p>
      </section>

      <ProofBox title="正交变换保长度，实对称矩阵对应不同特征值的特征向量互相垂直">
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
          <strong>2. 取不同特征值对应的向量。</strong> 设 <MathTex tex="\boldsymbol{A}^{\mathrm{T}}=\boldsymbol{A}" />，且{' '}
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
          <span className="sec-num">03</span> 换成两辆用弹簧相连的小车
        </h2>
        <p>
          把照片的左右亮度换成两辆相同小车的位移。两侧各有相同的弹簧连到墙，中间还有一根弹簧。一起移动时中间的弹簧不伸缩，反向移动时它被拉伸或压缩。两种运动因此具有不同频率。类似的耦合也可出现在两个互感 LC 回路中。
        </p>
        <PredictBetCard chapterId="U03" />
        <p>
          先试只拨左车，再分别试同相和反相。只拨左车的初始位移可以拆成 <MathTex tex="(1,0)=\tfrac12(1,1)+\tfrac12(1,-1)" />。当两种频率接近，两辆车的振幅会交替增强、减弱，形成拍频。
        </p>
        <p>
          实验用 <MathTex tex="u_1=(x_1+x_2)/\sqrt{2}" /> 和 <MathTex tex="u_2=(x_1-x_2)/\sqrt{2}" />。第二个方向和照片的半差符号相反，两列都做了单位化。同样的和与差把运动分开，但此处刚度矩阵除以质量后的特征值给出角频率的<strong>平方</strong>。
        </p>
      </section>

      <GuidedContrastCard chapterId="U03" showPrediction={false} />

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
          只要 <MathTex tex="s\ne 0" />，它就只有水平这一个特征方向，连两根线性无关的特征轴都凑不齐。把 s 调回零，矩阵变成单位阵，任一方向都可以。
        </p>
      </section>

      <DefectiveMatrixFailureLab onNavigateChapter={onNavigateChapter} />

      <FailureResolutionDrawer chapterId="U03" onNavigateChapter={onNavigateChapter} />

      <U03CaseLab />

      <Act1CapstoneLab />
      <nav className="act1-return" aria-label="第一幕问题导学 · 四格实验">
        <button type="button" className="lab-btn" onClick={() => onNavigateAnchor('U03', 'send')}>问题导学 · 四格发送端</button>
        <button type="button" className="lab-btn" onClick={() => onNavigateAnchor('U03', 'channel')}>逐格排查误差</button>
        <button type="button" className="lab-btn primary" onClick={() => onNavigateAnchor('U03', 'verify')}>独立验收 · 展柜照明</button>
      </nav>

      {/* ⑤ 方法论沉淀与阶梯挑战 */}
      <section className="prose">
        <h2>
          <span className="sec-num">05</span> 第一幕收官：通往对称性的大门已经打开
        </h2>
      </section>

      <div className="insight-callout">
        <strong>把三个动作分开检验。</strong>
        只留两个方向，可能丢掉条纹。换一套坐标，换回去应该得到同一张图。给某些误差更高的权重，则可能改变最佳近似。
        下次有人建议“换一把尺子”，先说清想改哪一步，再拿两种输入验证。
        <br />
        <strong>下一步去 U04。</strong>如果把一排采样循环平移一格，哪些方向只会乘上一个数？从这里可以找到傅里叶基。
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
