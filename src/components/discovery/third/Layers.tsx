import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { CLOUD, cloudTrial, direction, layerTrial, PANEL, PANEL_LAYERS } from '../../../math/frameDiscovery';
import { PLUCK } from '../../../math/modeDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { Lesson, Slider, useLesson } from '../second/Bench';
import { amber, blue, green, Matrix, Question, red, TryNumbers, tuple } from './Tools';

export function Rank() {
  const [p, set] = useLesson();
  const [testInput, choose] = useState(0);
  const pair = [PLUCK, [1, -1], [1, 1]][testInput];
  const count = p.layerPlan.filter(Boolean).length;
  const trial = layerTrial(p.layerPlan.map(Number), pair);
  const ready = p.layerPlan[0] && !p.layerPlan[1] && testInput === 0;
  const check = () => {
    if (!ready) return '请先只打开同向层，切回输入 (3, 1)，再核对两笔误差。';
    if (!sameNumeric([p.layerAnswer[0]], [1])) return '第一行没动，下面四格各错半格。先把每个 0.5 平方，再相加。';
    if (!sameNumeric([p.layerAnswer[1]], [2])) return '输入 (3, 1) 时第一窗没变，另两窗各错 1。分别平方再加起来。';
    set({ layerPassed: true, layerChoice: 0 }); return '';
  };
  return (
    <Lesson title="只存一层，整台机器近似得好，某次读数也一定准吗？"
      intro="只开同向层，试着换输入。三个窗的数会变，却总是把 (4, 1, 1) 整体乘一个数。一层的输出只能沿一条直线走，这就叫秩为 1。删掉一层，机器的六个格子和某次输入的三个读数会各损失多少？"
      bench={<>
        <div className="a3-layers">
          {PANEL_LAYERS.map((layer, i) => <button type="button" key={i} aria-label={i ? '反向层' : '同向层'} aria-pressed={p.layerPlan[i]}
            onClick={() => set({ layerPlan: withCell(p.layerPlan, i, !p.layerPlan[i]) })}>
            <span>{i ? '反向 · σ = 1' : '同向 · σ = 3'}　{p.layerPlan[i] ? '开' : '关'}</span>
            <Matrix matrix={layer} title={i ? '只看差' : '只看和'} tone={p.layerPlan[i] ? 'blue' : 'muted'} />
          </button>)}
        </div>
        <div className="a3-layers">
          <Matrix title="原矩阵" matrix={PANEL} />
          <Matrix title={`打开 ${count} 层相加`} matrix={trial.model} tone="green" />
        </div>
        <div className="ds-rule">
          <div className="ds-cap">给两台机器同一份输入</div>
          <Choices label="检验输入" compact options={['(3, 1)', '(1, −1)', '(1, 1)']} value={testInput} onChange={i => {
            choose(i);
            if (p.layerPassed && i === 1 && !p.lostDirection) set({ lostDirection: true, layerPlan: [true, false] });
          }} />
        </div>
        <div className="a3-probes">
          <span>原输出</span><Row values={trial.target} tone="signal" />
          <span>当前输出</span><Row values={trial.y} tone="result" />
        </div>
        {p.layerPassed && <div className="ds-evidence">
          <div>矩阵六格的误差平方和<strong>{trial.matrixLoss}</strong></div>
          <div>本次三窗的误差平方和<strong>{trial.sampleLoss}</strong></div>
        </div>}
      </>}>
      <h2>规定预算，只留一层</h2>
      <p>同向层把 (x, y) 换成两个平均数再送进机器。反向层把剩下的一正一负送进去。打开两层核对一次，再试单独保留每层。</p>
      {!p.layerPassed ? <>
        <p>让六格误差平方和最小，应该保留哪一层？在实验台上只打开你选的这一层。</p>
        {count !== 1 ? <Feedback>现在打开了 {count} 层。点上方的矩阵卡片，留下其中一层。</Feedback>
          : !p.layerPlan[0] ? <Feedback tone="retry">看原矩阵第一行，光是两个 2 都变成零，就已付出 8。试试保留另一层的代价。</Feedback>
          : testInput !== 0 ? <Feedback>先切回输入 (3, 1)。把两种损失分别算一遍。</Feedback>
          : <TryNumbers labels={['六格误差平方和', '三窗误差平方和']} values={p.layerAnswer}
            edit={layerAnswer => set({ layerAnswer })} submit={check} text="核对两笔误差" />}
      </> : <>
        <Feedback tone="good">只保留同向层，六格误差平方和为 1。对 (3, 1) 而言，(8, 3, 1) 变成 (8, 2, 2)，三窗误差平方和为 2。</Feedback>
        <p>试一次输入 (1, −1)，只留同向层。看哪扇窗还记得它来过。</p>
        {!p.lostDirection && <button type="button" className="ds-btn" onClick={() => {
          set({ layerPlan: [true, false], lostDirection: true }); choose(1);
        }}>用反向输入检验同向层</button>}
        {p.lostDirection && <Question title="如果任务是检测两路的差，该留哪一层？" label="保留差异"
          options={['保留倍率 1 的反向层', '永远只保留最大的倍率', '两层都能检测差']} answer={0} value={p.lossRule} choose={lossRule => set({ lossRule })}
          responses={['反向输入会被同向层整个抹掉。问“好基”之前，先说清要保什么。下一步只给一堆测量点，用同样的标准找一条好直线。', '看看输入 (1, −1) 在同向层得到了什么。全图误差小，仍可能完全漏掉你要的差。', '给 (3, 1) 和 (2, 2) 各算一次同向层。它们有同样的和。']} />}
      </>}
      <details><summary>每层的六个格子怎么来的？</summary>
        <p>同向份数为 (x+y)/2，乘上 (4, 1, 1)。分别看 x、y 前面的数，就得到第一层的两列。反向份数为 (x−y)/2，乘上 (0, 1, −1)。两层相加回到原矩阵。</p>
        <p>按矩阵所有格子的误差平方和选，保留最大奇异值对应的层能达到最小值。本例丢掉第二层付出 1²，丢掉第一层付出 3²。为什么别的秩 1 矩阵也赢不了？进阶阅读有完整下界。</p>
      </details>
    </Lesson>
  );
}

function CloudPlot({ center, degrees }: { center: boolean; degrees: number }) {
  const { mean, rebuilt } = cloudTrial(center, degrees);
  const [vx, vy] = direction(degrees);
  const x = (n: number) => 94 + 23 * n, y = (n: number) => 260 - 23 * n;
  return (
    <svg viewBox="0 0 370 350" role="img" aria-label={`拟合线经过 ${tuple(mean)}，转角 ${degrees}°，虚线是每个点到这条直线的距离`}>
      <defs><clipPath id="cloud-area"><rect x="15" y="5" width="334" height="328" /></clipPath></defs>
      {[-2, 0, 2, 4, 6, 8, 10].map(v => <g key={v}>
        <path d={`M${x(v)} 21V320 M34 ${y(v)}H337`} stroke={v ? '#dce5ef' : '#90a2b9'} />
        <g fill="#607187" textAnchor="middle"><text x={x(v)} y="340">{v}</text><text x="17" y={y(v) + 4}>{v}</text></g>
      </g>)}
      <g clipPath="url(#cloud-area)">
        <path d={`M${x(mean[0] - 16 * vx)} ${y(mean[1] - 16 * vy)}l${736 * vx} ${-736 * vy}`} stroke={green} strokeWidth="2.6" />
        {CLOUD.map(([a, b], i) => <g key={i}>
          <path d={`M${x(a)} ${y(b)}L${x(rebuilt[i][0])} ${y(rebuilt[i][1])}`} stroke={red} strokeDasharray="4 3" strokeWidth="1.7" />
          <circle cx={x(rebuilt[i][0])} cy={y(rebuilt[i][1])} r="4" fill="white" stroke={green} strokeWidth="2" />
          <circle cx={x(a)} cy={y(b)} r="5" fill={blue} />
        </g>)}
        <path d={`M${x(mean[0])} ${y(mean[1]) - 7}l7 7 -7 7 -7 -7Z`} fill={amber} stroke="white" />
      </g>
    </svg>
  );
}

export function Cloud() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const center = p.cloudCenter, deg = p.cloudAngle;
  const { total, saved, loss } = cloudTrial(center, deg);
  function record() {
    if (Math.abs(loss - (center ? 3 : 29)) > 1e-8) {
      const left = cloudTrial(center, deg - 5), right = cloudTrial(center, deg + 5);
      show(`误差还能更小。${Math.abs(left.loss - right.loss) < 1e-8 ? '这个方向的两边都试试。' :
        (left.loss < right.loss ? '角度往小调一格。' : '角度往大调一格。')} 0° 和 180° 是同一条直线。`);
      return;
    }
    show('');
    set({ cloudFound: withCell(p.cloudFound, +center, true) });
  }
  return (
    <Lesson title="只有五次测量，没有机器图纸，尺子从哪里来？"
      intro="每次记录两个探头的读数。现在每次只准存一个数，所有记录共用一条直线。把点垂直落在线上，只记它沿线的位置。怎样放这条线，才能让五个点合起来搬动得最少？"
      bench={<>
        <div className="a3-chart">
          <div className="ds-legend"><span className="ds-blue">原记录</span><span className="ds-green">重建线</span><span className="ds-amber">线的支点</span></div>
          <CloudPlot center={center} degrees={deg} />
        </div>
        <Choices compact label="重建线支点" value={+center} options={['经过原点', '经过平均点 (5, 5)']}
          onChange={i => { show(''); set({ cloudCenter: !!i }); }} />
        <Slider label="转动重建线" max={180} step={5} value={deg} valueText={`${deg}°`}
          onChange={cloudAngle => { show(''); set({ cloudAngle }); }} />
        <div className="ds-line">五段垂距的平方和<b className="ds-red">{fmt(loss)}</b></div>
        <div className="a3-bar"><i style={{ width: `${100 * saved / total}%` }} /></div>
        <div className="ds-cap"><span className="ds-green">沿线保留 {fmt(saved)}</span><span>从支点量的平方和 {total}</span></div>
        <button className="ds-btn primary" type="button" onClick={record}>记录这条直线</button>
        {issue && <Feedback tone="retry">{issue}</Feedback>}
      </>}>
      <h2>先只转动，再把支点搬过去</h2>
      <p>五次读数依次为 {CLOUD.map(v => tuple(v)).join('、')}。每条红虚线表示一次重建误差。先强制直线经过原点，找到最小值。再多存一对全班共享的平均数，直线就能经过平均点。</p>
      <div className="ds-evidence">
        <div>过原点<strong>{p.cloudFound[0] ? '45° · 误差 29' : '待测'}</strong></div>
        <div>过平均点<strong>{p.cloudFound[1] ? '135° · 误差 3' : '待测'}</strong></div>
      </div>
      {p.cloudFound.every(Boolean) && <>
        <Question title="为什么两次选到的轴差了 90°？" label="中心化对选轴的作用"
          options={['原来的读数全都错了', '减去平均数后，尺子专门量起伏', '减去平均数一定会把主轴转 90°']}
          value={p.cloudReason} choose={cloudReason => set({ cloudReason })} answer={1}
          responses={['同样五个点，改变的是直线允许经过哪里。', '原点看过去，共同的底数占得多。先把底数单独存好，才看清这批数据常常是一高一低。这样从中心出发，找投影平方和最大的方向，就得到第一主成分。', '若两只探头一起变大又一起变小，两次的轴完全可能一致。90° 是这批数据的结果。']} />
        {p.cloudReason === 1 && <Feedback>主成分分析简称 PCA。现在我们有三种找基的理由了。边界和运动规律会筛选形状，装置会把输入方向拉成不同长度，数据也能告诉我们哪些起伏最常见。去礼堂试试该用哪一种。</Feedback>}
      </>}
      <details><summary>为什么转直线也会遇见 SVD？</summary>
        <p>每行放一次减去平均值的读数，得到矩阵 X。拿单位尺 v 去量五行，读数排起来是 Xv。固定支点时，每个点到支点的距离平方，等于投影平方加垂直误差平方。</p>
        <MathTex display tex="\|X-Xvv^\mathrm{T}\|_F^2=\|X\|_F^2-\|Xv\|^2" />
        <p>因此要让误差最小，又回到找最长输出。第一根右奇异向量就是主轴。重建时先按投影份数拼出偏差，再把平均数加回来。总方差衡量起伏，不能直接替代漏报率。</p>
      </details>
    </Lesson>
  );
}
