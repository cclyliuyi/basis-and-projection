import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check } from 'lucide-react';
import { ACT_LABS, CHAPTERS, PREFACE_TITLE } from '../../data/curriculum';
import { DISCOVERY_STEPS, discoverySection, type StepId } from '../../data/discoveryPath';
import { guideHash, guidePosition, STEP_BY_ID } from '../../data/questionGuides';
import { guideProgress } from '../../state/guideProgress';
import { useStudyStore } from '../../state/studyStore';
import { PRACTICE_STOPS } from '../../math/independentPractice';
import { ActBridge } from './course/Bridge';
import { PracticeDoor } from './course/Practice';
import { PhotoComparison, DesignMeasurement } from './Photos';
import { Calibration, Residual } from './Projection';
import { SineBridge } from './SineBridge';
import { FindStripes, SlidingMark, NoisyPixel } from './Measurements';
import { RecodePhoto, MixingLens, ShadeLens } from './Coordinates';
import { SendPair, Transmission, IndependentCheck } from './PhotoLink';
import { Translate, Machines, Turns, Modes } from './second/Shift';
import { Coefficients, Rebuild, Prefix } from './second/Fourier';
import { Seam, Cosine, Budget } from './second/Mirror';
import { Circle, Disk, Sphere } from './second/Spin';
import { Compare, Relay, Independent } from './second/Fieldwork';
import { Brace, Ends, Pluck } from './third/Boundary';
import { Echo, Poles, Surge } from './third/Time';
import { Stretch, Frames } from './third/Frames';
import { Rank, Cloud } from './third/Layers';
import { Hall, Listen } from './third/Hall';
import { Beacon } from './third/Beacon';
import { Commission } from './third/Commission';
import { ThirdMic, Separate, SamplingClock, Missing } from './fourth/Sampling';
import { Connect, Balance, Refine } from './fourth/Mesh';
import { Contrast, Restore, Band } from './fourth/Limits';
import { WindowProbe, Squeeze } from './fourth/Windows';
import { Pairing, Haar, Offset } from './fourth/Wavelets';
import { Radar, RoadSign, Impact } from './fourth/Road';
import { Lamps } from './fourth/Lamps';
import { Alarm, Lift, Kernel, Width } from './fifth/Lift';
import { Hinge, Train, Unseen } from './fifth/Learn';
import { Share, Boundary, Query } from './fifth/Share';
import { Encode, Sparse, Twins, Law } from './fifth/Sparse';
import { Diagnose, Blind, Leak } from './fifth/Audit';
import { Wire, Signoff } from './fifth/Observatory';
import { ShiftTask, AuditTask, Notebook } from './Transfer';
import './discovery.css';
import './course/course.css';
import './act1.css';
import './second/act2.css';
import './third/act3.css';
import './fourth/act4.css';
import './fifth/act5.css';

interface Props {
  id: StepId;
  open: (id: StepId) => void;
  onRead: (chapter: string, anchor: string | null) => void;
}

const pages = {
  photos: PhotoComparison, measure: DesignMeasurement, copies: Calibration, residual: Residual,
  sine: SineBridge, stripes: FindStripes, scan: SlidingMark, noise: NoisyPixel,
  coordinates: RecodePhoto, mix: MixingLens, shade: ShadeLens,
  send: SendPair, channel: Transmission, verify: IndependentCheck,
  translate: Translate, machines: Machines, turns: Turns, modes: Modes,
  coeffs: Coefficients, rebuild: Rebuild, prefix: Prefix,
  seam: Seam, cosine: Cosine, budget: Budget,
  circle: Circle, disk: Disk, sphere: Sphere,
  compare: Compare, relay: Relay, independent: Independent,
  brace: Brace, ends: Ends, pluck: Pluck, echo: Echo, poles: Poles, surge: Surge,
  stretch: Stretch, frames: Frames, rank: Rank, cloud: Cloud,
  hall: Hall, listen: Listen, beacon: Beacon, commission: Commission,
  thirdmic: ThirdMic, separate: Separate, clock: SamplingClock, missing: Missing,
  connect: Connect, balance: Balance, refine: Refine,
  contrast: Contrast, restore: Restore, band: Band, window: WindowProbe, squeeze: Squeeze,
  pairing: Pairing, haar: Haar, offset: Offset, radar: Radar, sign: RoadSign, impact: Impact, lamps: Lamps,
  alarm: Alarm, lift: Lift, kernel: Kernel, width: Width,
  hinge: Hinge, train: Train, unseen: Unseen,
  share: Share, boundary: Boundary, query: Query,
  encode: Encode, sparse: Sparse, twins: Twins, law: Law,
  shifts: ShiftTask, audit: AuditTask, diagnose: Diagnose,
  blind: Blind, leak: Leak, wire: Wire, signoff: Signoff, notebook: Notebook,
};

const extraReading = {
  U00: [['四种信号视角', 'u00-lens-demo'], ['五幕地图', 'u00-arch-map']],
  U01: [['方波与完整证明', 'u01-hook'], ['手绘投影', 'u01-lab'], ['I/Q 解调', 'u01-iq'], ['非正交与 Gibbs', 'u01-failure']],
  U02: [['噪声寻迹', 'u02-hook'], ['匹配滤波', 'u02-matched'], ['三维投影', 'u02-proj3d'], ['正交化', 'u02-gs-lab'], ['有色噪声', 'u02-failure'], ['卫星导航', 'u02-case']],
  U03: [['旋转解耦', 'u03-hook'], ['换基实验', 'u03-transform'], ['耦合振子', 'u03-coupled'], ['剪切反例', 'u03-failure'], ['颜色空间', 'u03-case'], ['彩色通信实验', 'act1-capstone']],
  project: [['彩色图像通信链路', 'act1-capstone'], ['颜色空间', 'u03-case'], ['换基与对角化', 'u03-transform']],
  U04: [['正弦与卷积', 'u04-hook'], ['幅度与相位', 'u04-phase-mag'], ['角谱衍射', 'u04-aperture'], ['平移失效', 'u04-failure'], ['均衡器', 'u04-case']],
  U05: [['循环矩阵', 'u05-hook'], ['OFDM 链路', 'u05-pipeline'], ['频偏与串扰', 'u05-failure'], ['无线通信', 'u05-case']],
  U06: [['手绘延拓', 'u06-hook'], ['余弦基图', 'u06-tiles'], ['JPEG 图像块', 'u06-jpeg'], ['压缩案例', 'u06-case']],
  U07: [['圆周波', 'u07-hook'], ['三维球谐', 'u07-sh3d'], ['瑞利展开', 'u07-rayleigh'], ['原子轨道', 'u07-atom-radiation'], ['对称破缺', 'u07-break'], ['球谐光照', 'u07-case'], ['音视频与 3D', 'act2-capstone']],
  project2: [['音视频编解码与 3D 球谐声场', 'act2-capstone'], ['三维球谐', 'u07-sh3d'], ['对称破缺', 'u07-break']],
  U08: [['驻波与谱线', 'u08-hook'], ['波导与自定义腔体', 'u08-modes'], ['开放边界', 'u08-open-fail'], ['微波炉热点', 'u08-case']],
  U09: [['极点与响应', 'u09-hook'], ['FDTD 波包', 'u09-fdtd-sim'], ['非正规瞬态', 'u09-failure'], ['啸叫反馈', 'u09-case'], ['HiPPO 与 Mamba', 'u09-hippo-mamba']],
  U10: [['手绘矩阵', 'u10-svd'], ['特征分解与 SVD', 'u10-eig-svd'], ['点云与 PCA', 'u10-pca-interactive'], ['同心圆', 'u10-nonlinear-fail'], ['彩色照片降噪', 'u10-case'], ['声场与降噪', 'act3-capstone']],
  project3: [['房间声场、啸叫与彩色降噪', 'act3-capstone'], ['彩色照片降噪', 'u10-case'], ['特征分解与 SVD', 'u10-eig-svd']],
  U11: [['车轮与采样证明', 'u11-wheel'], ['sinc 与栅瓣', 'u11-lab'], ['抗混叠滤波', 'u11-fail'], ['采样案例', 'u11-case']],
  U12: [['加权余量与弱式', 'u12-hook'], ['Galerkin 矩阵', 'u12-galerkin'], ['数值色散', 'u12-dispersion'], ['仿真案例', 'u12-case']],
  U13: [['DPSS 谱台阶', 'u13-hook'], ['MIMO 注水', 'u13-waterfill'], ['超分辨与正则', 'u13-superres-fail'], ['复原案例', 'u13-case']],
  U14: [['高斯窗与完整证明', 'u14-hook'], ['雷达模糊函数', 'u14-lab'], ['加窗泄漏', 'u14-window-lab'], ['Chu 极限', 'u14-chu'], ['时频案例', 'u14-case']],
  U15: [['时频砖与多分辨分析', 'u15-hook'], ['手绘对比', 'u15-race'], ['语音分析', 'live-mic-wavelet-lab'], ['CDMA 正交码', 'u15-cdma'], ['Hadamard 换基', 'u15-quantum-hadamard'], ['小波案例', 'u15-case'], ['智能车控制台', 'act4-capstone']],
  project4: [['智能车感知与影像复原控制台', 'act4-capstone'], ['手绘小波与傅里叶', 'u15-race'], ['时频砖', 'u15-hook']],
  U16: [['同心圆', 'u16-hook'], ['核机器', 'u16-lab'], ['偏差与方差', 'u16-bias-var'], ['随机傅里叶特征', 'u16-rff-curse'], ['核方法案例', 'u16-case']],
  U17: [['搭积木', 'u17-hook'], ['学习特征', 'u17-lab'], ['逼近比赛', 'u17-race'], ['图像超分辨', 'u17-case'], ['扩散与频谱', 'u17-diffusion-spectral']],
  U18: [['图像检测', 'u18-hook'], ['图网络', 'u18-graph'], ['卷积与注意力', 'u18-conv-attn'], ['位置编码', 'u18-rope-gap'], ['结构案例', 'u18-case']],
  U19: [['菱形与圆', 'u19-hook'], ['压缩感知', 'u19-cs'], ['PINN 与 FNO', 'u19-pinn-fno'], ['稀疏案例', 'u19-case']],
  project5: [['彩色修图与泄漏对照', 'act5-capstone'], ['五步工作坊', 'u20-blind-lab'], ['跨领域案例', 'u20-case']],
  U20: [['跨领域案例', 'u20-case'], ['同构图谱', 'u20-graph-lab'], ['五步工作坊', 'u20-blind-lab'], ['毕业闯关', 'u20-quiz-lab'], ['修图综合实验', 'act5-capstone']],
};

function stepLabel(target: StepId, current: StepId) {
  if (target === 'notebook') return '整理五幕 · 我的手记';
  const to = guidePosition(target);
  const from = current === 'notebook' ? null : guidePosition(current);
  const prefix = to.guide !== from?.guide ? to.guide.name + ' · '
    : to.question !== from.question && to.question.topic !== STEP_BY_ID[target].label ? to.question.topic + ' · ' : '';
  return prefix + STEP_BY_ID[target].label;
}

export default function DiscoveryReader({ id, open, onRead }: Props) {
  const { state: { discovery } } = useStudyStore();
  const completed = guideProgress(discovery);
  const Page = pages[id];
  const step = STEP_BY_ID[id];
  const { chapter } = step;
  const section = discoverySection(step);
  const current = id === 'notebook' ? null : guidePosition(id);
  const act = current?.guide.id;
  const lab = section !== chapter ? ACT_LABS.find(item => item.act === act) : null;
  const readingTitle = chapter === 'U00' ? PREFACE_TITLE : CHAPTERS.find(c => c.id === chapter)?.title;
  const position = DISCOVERY_STEPS.indexOf(step);
  // “从格子到波”是选读，连续做四格实验可以直接进入条纹。
  const previous = id === 'stripes' ? STEP_BY_ID.residual : DISCOVERY_STEPS[position - 1];
  const next = id === 'residual' ? STEP_BY_ID.stripes : DISCOVERY_STEPS[position + 1];
  const unfinished = DISCOVERY_STEPS.find(s => s.id !== 'notebook' && s.id !== 'sine' && !completed[s.id]);
  const article = useRef<HTMLElement>(null);
  useEffect(() => {
    article.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, []);

  if (!current) return (
    <article className="chapter-container discovery a5-reader" ref={article}>
      <Page />
      <footer className="ds-footer">
        <button className="ds-link" type="button" onClick={() => open('signoff')}>回看第五幕 · 星点验收</button>
        <button type="button" className="ds-btn primary" onClick={() => unfinished ? open(unfinished.id) : onRead('U20', 'u20-blind-lab')}>
          {unfinished ? '继续导学 · ' + stepLabel(unfinished.id, id) : '带着手记去五步工作坊'} <ArrowRight size={16} />
        </button>
      </footer>
    </article>
  );

  const { guide, question, number } = current;
  return (
    <article className={act === 5 ? 'chapter-container discovery a5-reader' : 'chapter-container discovery'} ref={article}>
      <header className={question.steps.length >= 4 ? 'ds-header ds-four-steps' : 'ds-header'}>
        <div className="ds-where">
          <a href={guideHash(guide)} aria-label={'返回' + guide.name + '问题导学列表'}>
            <ArrowLeft size={15} /> {guide.name} · 问题导学
          </a>
          <strong>第 {number} 问 · {question.topic}</strong>
        </div>
        <nav className="ds-steps" aria-label="本问实验步骤">
          {question.steps.map((target, i) => (
            <button type="button" key={target} aria-current={id === target ? 'step' : undefined}
              className={completed[target] ? 'done' : ''} onClick={() => open(target)}>
              <span>{completed[target] ? <Check size={14} aria-label="本页操作已完成" /> : i + 1}</span>
              {target === 'sine' && '选读 · '}{STEP_BY_ID[target].label}
            </button>
          ))}
        </nav>
      </header>
      <ActBridge id={id} />
      <Page />
      {PRACTICE_STOPS[chapter] === id && <PracticeDoor unit={chapter} />}
      <footer className="ds-footer">
        {previous && <button className="ds-link" type="button" onClick={() => open(previous.id)}>
          <ArrowLeft size={15} /> {stepLabel(previous.id, id)}
        </button>}
        <div className="ds-next">
          {id === 'residual' && <button className="ds-link" type="button" onClick={() => open('sine')}>选读 · 从格子到波</button>}
          {id === 'audit' && <button className="ds-link" type="button" onClick={() => open('notebook')}>直接写手记</button>}
          {next && (
            <button className={completed[id] || id === 'sine' ? 'ds-btn primary' : 'ds-link'}
              type="button" onClick={() => open(next.id)}>
              {!completed[id] && id !== 'sine' && '先看下一步 · '}
              {stepLabel(next.id, id)}<ArrowRight size={16} />
            </button>
          )}
        </div>
      </footer>
      <nav className="ds-shortcuts" aria-label="导学跳转">
        {id === 'disk' && <button type="button" onClick={() => open('brace')}>顺着鼓面去第三幕</button>}
        {id === 'listen' && <button type="button" onClick={() => open('thirdmic')}>顺着话筒去第四幕</button>}
        {['residual', 'verify', 'independent', 'commission', 'lamps'].includes(id) &&
          <button type="button" onClick={() => open('shifts')}>跳到第五幕 · 独立应用</button>}
        {act === 5 && <button type="button" onClick={() => open('lamps')}>回看第四幕 · 独立验灯</button>}
        {act === 4 && <button type="button" onClick={() => open('listen')}>回看第三幕 · 布置话筒</button>}
        {act === 3 && <button type="button" onClick={() => open('disk')}>回看第二幕 · 敲一面鼓</button>}
        {act === 2 && <button type="button" onClick={() => open('verify')}>回看第一幕 · 独立验收</button>}
      </nav>
      <aside className="ds-reading" aria-label="进阶内容">
        <button className="ds-advanced" type="button" onClick={() => onRead(chapter, lab?.anchorId ?? null)}>
          <BookOpen size={15} /> {lab ? '进阶实验 · ' + lab.short : '进阶阅读 · ' + chapter + ' ' + readingTitle}
        </button>
        {extraReading[section].filter(([, anchor]) => anchor !== lab?.anchorId).map(([title, anchor]) => (
          <button type="button" key={anchor} onClick={() => onRead(chapter, anchor)}>{title}</button>
        ))}
      </aside>
    </article>
  );
}
