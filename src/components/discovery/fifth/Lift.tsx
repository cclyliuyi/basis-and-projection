import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { alarmTrial, ANCHORS, BEST_WIDTH, CAL_POINTS, DIFFERENCES, FLAGS, KERNEL_FITS, kernelReading, PAIRS,
  POWER_TESTS, powerRows, quadratic, TRAIN_X, TRAIN_Y, VALID_X, VALID_Y, WIDTHS } from '../../../math/featureDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { ALARM_GUESS } from '../../../state/act5Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, Row, signed, withCell } from '../Elements';
import { Lesson, Slider, useLesson } from '../second/Bench';
import { amber, blue, green, Question, TryNumbers, tuple } from '../third/Tools';
import { Readings, Strip } from '../fourth/Instruments';
import { Curve, Grid } from './Desk';

function ThreeScores({ trial, nonlinear }: { trial: ReturnType<typeof alarmTrial>; nonlinear: boolean }) {
  const X = (d: number) => 177 + 44 * d;
  const Y = (s: number) => 84 - 6.2 * s;
  const avg = (trial.scores[0] + trial.scores[2]) / 2;
  return <figure className="a5-plot">
    <figcaption>虚线是报警线，落在线上也报</figcaption>
    <svg viewBox="0 0 360 180" role="img" aria-label={`三个分数 ${tuple(trial.scores)}。两端平均 ${avg}，中间 ${trial.scores[1]}`}>
      <rect x="17" y="10" width="322" height="74" fill="#fff0d9" rx="5" />
      <path d="M17 84H339" stroke="#996023" strokeWidth="1.8" strokeDasharray="5 4" />
      <text x="343" y="88">0</text>
      {DIFFERENCES.map(d => <g key={d}>
        <path d={`M${X(d)} 10V151`} stroke="#9aaec5" strokeDasharray="2 4" />
        <text x={X(d)} y="171" textAnchor="middle">d = {signed(d)}</text>
      </g>)}
      <polyline points={Array.from({ length: 81 }, (_, i) => {
        const d = 6 * (i / 80) - 3;
        return `${X(d)},${Y(trial.score(d))}`;
      }).join(' ')} fill="none" stroke={blue} strokeWidth="2.5" />
      {nonlinear && <path d={`M177 ${Y(avg) + 8}V${Y(trial.scores[1]) - 6}`} stroke="#72809a" strokeWidth="2" />}
      {DIFFERENCES.map((d, i) => <g key={d}>
        <circle cx={X(d)} cy={Y(trial.scores[i])} r="5.3" fill={trial.correct[i] ? green : '#b92a39'} stroke="white" strokeWidth="1.5" />
        <text x={X(d) + 12} y={Y(trial.scores[i]) + 4}>{signed(trial.scores[i])}</text>
      </g>)}
    </svg>
    <p className="ds-small">两端的分数平均为 {fmt(avg)}，中间的分数为 {fmt(trial.scores[1])}。{nonlinear ? '中点现在落到平均值下方。' : '拖动权重和常数，试着让这两个数不同。'}</p>
  </figure>;
}

export function Alarm() {
  const [p, set] = useLesson();
  const [msg, say] = useState('');
  const ready = p.alarmSeen.every(Boolean);
  const f = ready ? p.alarmFeature : 0;
  const a = alarmTrial(p.alarmSlope, p.alarmBias, f);
  const test = () => {
    if (a.flags[1]) return say('中间的 (5,5) 没有闪光。让它的分数小于零。');
    if (!a.flags[0] && !a.flags[2]) return say('两端都漏报。让斜率离开 0，先保住一端。');
    const i = a.flags[0] ? 0 : 1;
    if (p.alarmSeen[i]) return say('这一端试过了。改变斜率的正负，再保住另一端。');
    say(''); set({ alarmSeen: withCell(p.alarmSeen, i, true) });
  };
  return <Lesson title="把两轮灯光调换，警报还会响吗？"
    intro={<>{p.flashPassed ? '上次你把那两轮的峰值范围缩到 [8.25, 8.75]，判定该报警。' : '验灯的规则很简单，两轮里只要有一轮亮到 8 就得报警。'}这次要造一台每轮都能用的报警器。另取三对标定样本 (2, 8)、(5, 5)、(8, 2)。均值都是 5，还能量半差 d = (前一轮 − 后一轮) ÷ 2。</>}
    bench={<>
      <div className="a5-sign">{PAIRS.map((pair, i) => <div key={i}>
        <Row values={pair} /><div>d = {signed(DIFFERENCES[i])}</div>
        <b className={FLAGS[i] ? 'ds-amber' : 'ds-green'}>{FLAGS[i] ? '应报警' : '不应报'}</b>
      </div>)}</div>
      {p.alarmGuess >= 0 ? <>
        {ready && <Choices label="换一种打分" options={['保留直线', '取绝对值', '算平方']} value={f} compact onChange={alarmFeature => set({ alarmFeature })} />}
        {f === 0 && <>
          <Slider label="半差的权重 w" min={-2} max={2} value={p.alarmSlope} onChange={alarmSlope => { say(''); set({ alarmSlope }); }} />
          <Slider label="整条线抬高 b" min={-4} max={4} value={p.alarmBias} onChange={alarmBias => { say(''); set({ alarmBias }); }} />
        </>}
        <div className="a5-card"><strong>{f === 0 ? `分数 = ${fmt(p.alarmSlope)} × d ${p.alarmBias < 0 ? '−' : '+'} ${Math.abs(p.alarmBias)}` : f === 1 ? '分数 = |d| − 3' : '分数 = d² − 9'}</strong>
          <p>分数 ≥ 0 就报。看哪组判错了。</p></div>
        <ThreeScores trial={a} nonlinear={f !== 0} />
        <Grid label="三个半差的打分结果" heads={['半差', '分数', '判断', '核对']}
          rows={DIFFERENCES.map((d, i) => [signed(d), a.scores[i], a.flags[i] ? '报' : '不报', a.correct[i] ? <span className="ds-green">✓ 对</span> : <b className="ds-red">{a.flags[i] ? '误报' : '漏报'}</b>])} />
        {!ready && <button type="button" className="ds-btn primary" onClick={test}>记下这一端</button>}
        {msg && <Feedback tone="retry">{msg}</Feedback>}
      </> : <p>先验算第一对，(2 − 8) ÷ 2 = −3。若只能把半差乘一个固定数，再加一个常数，能让两端的分数都达到零，中间却小于零吗？</p>}
    </>}>
    <h2>有两个难处，先分开看</h2>
    {p.alarmGuess < 0 ? <Choices label="验灯首判" options={ALARM_GUESS} value={-1} onChange={alarmGuess => set({ alarmGuess })} /> : <>
      <p>你先猜“{ALARM_GUESS[p.alarmGuess]}”。只存均值，三组送进程序的都是 5。现在有了不同的输入 −3、0、3。</p>
      {!ready ? <>
        <p>让中间始终不报。先让一端报警，记下来，再试另一端。能让两端同时报吗？</p>
        <Readings rows={p.alarmSeen.map((v, i) => [i ? '前一轮亮' : '后一轮亮', v ? '已试过' : '待试', v ? 'green' : 'amber'])} />
      </> : <>
        <div className="a5-card">
          <h3>为什么再调也不行？</h3>
          <p>直线上，正中间的高度一定是两端的平均。两端如果都不小于零，中间就跟着报警。</p>
          <p>就算给两轮各配一个权重，(5,5) 仍是 (2,8) 和 (8,2) 的中点。换一套线性坐标也保留这个关系。</p>
        </div>
        {!f ? <p>那就试一把不分正负的尺。选“取绝对值”或“算平方”，再看中点落到哪里。</p> :
          <p>现在两端都达到零，中点却降到了 {fmt(a.scores[1])}。用{f === 1 ? '绝对值' : '平方'}算出的这一列，打破了直线的中点关系。</p>}
        {f !== 0 && <Question title="为什么这次能把两端单独选出？" label="非线性的作用" options={['计算找回了当初丢掉的半差', '任何数据多加一列都能分开', '保留了半差，才有机会把正负两端折到一起']}
          value={p.alarmRule} choose={alarmRule => set({ alarmRule })} answer={2}
          responses={['只给同一个 5，任何固定程序都会给出同一个结果。', '若加一列 2d，三点的中点关系仍然不变。', '先把两端折到一起，再用一个门槛判断。这就是一次非线性变换。换到两路传感器，试着自己造这一列。']} />}
      </>}
    </>}
    {ready && f !== 0 && <details><summary>为什么减 3？均值变了还能沿用吗？</summary>
      <p>两轮的亮度是 m+d 和 m−d，较亮值是 m+|d|。本页 m=5，亮到 8 需要 |d|≥3。若 m=6，门槛变为 2。若 m 已达 8，单看均值就够了。</p>
    </details>}
  </Lesson>;
}

function LiftView({ mode, cut }: { mode: number; cut: number }) {
  const rows = powerRows(mode, cut);
  const px = (x: number) => 91 + 21 * x, py = (y: number) => 92 - 21 * y;
  const height = (v: number) => 118 - 6.4 * v;
  return <figure className="a5-plot">
    <figcaption>左图是两路读数，右图按你的规则排高度</figcaption>
    <svg viewBox="0 0 376 188" role="img" aria-label={`两路读数用${POWER_TESTS[mode]}比较，门槛 ${cut}，${rows.filter(v => !v.right).length} 处错判`}>
      <path d="M10 92H173 M91 11V173" stroke="#8ea6c5" />
      <text x="167" y="110">x</text><text x="101" y="16">y</text>
      {[-3, -1, 1, 3].map(v => <g key={v}>
        <text x={px(v)} y="106" textAnchor="middle">{v}</text>
        <path d={`M${px(v)} 20V159 M20 ${py(v)}H161`} stroke="#d7e0ed" strokeDasharray="2 3" />
      </g>)}
      {mode === 2 && cut >= 0 && <circle cx="91" cy="92" r={Math.sqrt(cut) * 21} fill="none" stroke={blue} strokeWidth="1.7" strokeDasharray="4 3" />}
      <path d={`M203 ${height(cut)}H369`} stroke={blue} strokeWidth="1.7" strokeDasharray="4 3" />
      <text x="189" y={height(cut) + 4} textAnchor="middle">{cut}</text>
      {rows.map(({ pos, value, alarm, right }, i) => <g key={i} fill={alarm ? amber : green} stroke={right ? 'white' : '#bb2535'} strokeWidth={right ? 1 : 2.6}>
        {alarm ? <rect x={px(pos[0]) - 5} y={py(pos[1]) - 5} width="10" height="10" rx="1.5" /> : <circle cx={px(pos[0])} cy={py(pos[1])} r="5" />}
        <path d={`M${209 + 15 * i} ${height(0)}V${height(value)}`} stroke="#becde2" strokeWidth="1.4" />
        {alarm ? <rect x={204 + 15 * i} y={height(value) - 5} width="10" height="10" rx="1.5" /> : <circle cx={209 + 15 * i} cy={height(value)} r="5" />}
      </g>)}
      <text x="287" y="177" textAnchor="middle">蓝线及以上要报</text>
    </svg>
    <p className="ds-small">橙色方块应报，绿色圆点不报。红边表示判错。两张图是同一批样本。</p>
  </figure>;
}
export function Lift() {
  const [p, set] = useLesson();
  const [msg, say] = useState('');
  const rows = powerRows(p.liftMode, p.liftCut);
  const bad = rows.filter(v => !v.right);
  const inspect = () => {
    if (bad.length) return say(`例如 ${tuple(bad[0].pos)} 得 ${bad[0].value}，它${bad[0].alarm ? '应该报警却没报' : '不应报警却报了'}。比较两类的最高与最低分。`);
    say(''); set({ liftFit: true });
  };
  return <Lesson title="两路起伏一起看，怎样把一圈点挑出来？"
    intro="展厅又换了任务。两组灯各报一个半差 x、y。调试员给了十一组标定样本，标出了哪些总起伏需要报警。试把两列变成一列，让需要报警的全部站到高处。"
    bench={<>
      <LiftView mode={p.liftMode} cut={p.liftCut} />
      <Choices label="新一列怎样算" options={POWER_TESTS} value={p.liftMode} compact onChange={liftMode => { say(''); set({ liftMode, liftFit: false, liftPassed: false }); }} />
      <Slider label="分数门槛" min={-2} max={14} value={p.liftCut} onChange={liftCut => { say(''); set({ liftCut, liftFit: false, liftPassed: false }); }} />
      <Readings rows={[['不应报的最高分', Math.max(...rows.filter(r => !r.alarm).map(r => r.value)), 'green'],
        ['应该报的最低分', Math.min(...rows.filter(r => r.alarm).map(r => r.value)), 'amber'],
        ['错判', `${bad.length} / ${CAL_POINTS.length}`, bad.length ? 'red' : 'green']]} />
      {!p.liftFit && <button type="button" className="ds-btn primary" onClick={inspect}>检验新的一列</button>}
      {msg && <Feedback tone="retry">{msg}</Feedback>}
    </>}>
    <h2>先比较两处容易混的点</h2>
    <p>(2,2) 不报，(3,0) 应报。取绝对值再相加，哪个在上面？把每个数先平方，顺序会怎样？</p>
    {p.liftFit && <>
      <Feedback tone="good">平方相加时，不报的最高是 8，应报的最低是 9。把 z=x²+y² 添为第三个坐标，就能用水平面 z=9 切开。这叫<strong>升维</strong>。做判断时只需读 z。</Feedback>
      <h2>仪器的零点挪了</h2>
      <p>新仪器关灯时读 (1,−1)。开灯后读 (3,1)。用原读数直接算，再按关灯读数校正后算。结论会变吗？</p>
      {!p.liftPassed ? <TryNumbers labels={['直接算的平方和', '扣掉零点后再算']} values={p.liftNumbers} edit={liftNumbers => set({ liftNumbers })} text="核对零点变化"
        submit={() => {
          if (!sameNumeric(p.liftNumbers, [10, 8])) return '分别扣掉两路零点。第二路是 1 减去负的 1，然后把校正后的两数平方相加。';
          set({ liftPassed: true }); return '';
        }} /> : <Feedback tone="good">10 会报，校准后 8 不报。圆心也是假设。刚才自己造了一列，若有一千路，两两相乘要造很多列，能少写一点吗？</Feedback>}
    </>}
    <details><summary>查看全部标定点</summary><Grid label="标定明细" heads={['两路', '应报', '分数', '核对']} rows={rows.map(r => [tuple(r.pos), r.alarm ? '是' : '否', r.value, r.right ? '✓' : '错'])} /></details>
  </Lesson>;
}

export function Kernel() {
  const [p, set] = useLesson();
  const [which, select] = useState(0);
  const q = p.kernelPassed ? [p.kernelX, p.kernelY] : [2, -1];
  const ref = ANCHORS[which], x = quadratic(q), z = quadratic(ref);
  const m = kernelReading(q), products = x.map((v, j) => v * z[j]);
  return <Lesson title="要在新空间量一量，非得把每一列都写出来吗？"
    intro="上一页只用 x² 和 y²，分不出 (2, 1) 和 (2, −1)。若还关心两路是否同向，乘积 xy 一个是 2，一个是 −2。把两路两两相乘排成四格 (xx, xy, yx, yy)。样本和参考尺都这样展开，再用第一幕的点积。换成一千路，就要写一百万格。能省下这张表吗？"
    bench={<>
      <Choices label="切换参考尺" compact options={['甲 (1,1)', '乙 (1,−1)']} value={which} onChange={select} />
      {p.kernelPassed && <>
        <Slider label="样本第一路" min={-3} max={3} value={q[0]} onChange={kernelX => set({ kernelX })} />
        <Slider label="样本第二路" min={-3} max={3} value={q[1]} onChange={kernelY => set({ kernelY })} />
      </>}
      <Strip title={`样本 ${tuple(q)} 的四格`} values={x} />
      <Strip title={`参考尺 ${tuple(ref)} 的四格`} values={z} tone="green" />
      <Strip title="逐格相乘 · 再横向相加" values={products} tone="amber" />
      {p.kernelPassed && <Readings rows={[
        ['四格点积', products.reduce((s, v) => s + v, 0)],
        [`两格点积再平方　(${q[0]} ${q[1] ? signed(q[1] * ref[1]) : '+ 0'})²`, m.terms[which], 'blue'],
        ['两把尺读数的平均', m.result, 'green'],
        ['上一页 x² + y²', q[0] ** 2 + q[1] ** 2, 'green'],
      ]} />}
    </>}>
    <h2>两个读数的平均，会是哪一个熟悉的数？</h2>
    {!p.kernelPassed ? <>
      <p>样本取 (2,−1)。甲尺把四项全加起来，乙尺把两项交叉乘积变号。先用甲，切到乙，再把两次读数平均。这里要原始点积，不除以尺自身的平方长度。</p>
      <TryNumbers labels={['甲的四格点积', '乙的四格点积', '两次平均']} values={p.kernelParts} edit={kernelParts => set({ kernelParts })}
        text="对照两条算法" submit={() => {
          if (!sameNumeric(p.kernelParts, [1, 9, 5])) return 'xy 和 yx 都要算。对甲，把四个数相加。换到乙，中间两格各变一次号。';
          set({ kernelPassed: true }); return '';
        }} hint="把原来的两格先点乘，再整体平方。和四格点积对照。" />
    </> : <>
      <Feedback tone="good">甲读 (2−1)²=1，乙读 (2+1)²=9。平均得 5，正好等于 2²+(−1)²。换几组数，看这个巧合会不会消失。</Feedback>
      <div className="a5-card"><h3>把展开式折回去</h3>
        <p>样本 (x,y)，参考尺 (a,b)。四格点积是 x²a²+xyab+yxba+y²b²，恰好是 (xa+yb)²。</p>
        <p>能直接算出特征空间内积的函数叫<strong>核函数</strong>。这个二次核把原先两两配对的计算合成一次点积和一次平方。</p>
      </div>
      <Question title="四格里两项相同，可以直接删掉一项吗？" label="核的刻度" options={['可以，重复项没有影响', '合成一项可以，但得给 xy 乘 √2', '所有核都只能表示四维']}
        value={p.kernelRule} choose={kernelRule => set({ kernelRule })} answer={1}
        responses={['原来两个交叉项各贡献 xyab。删一个会少一份。', '两边各乘 √2，点乘时正好回到 2xyab。特征可以重复，未必是线性无关的基。下一页把每个实测点当一把参考尺。', '只有这次选了四格。也可以用距离构造有无限多维表示的高斯核。']} />
    </>}
    <details><summary>为什么两个核读数平均能得到半径平方？</summary>
      <p><MathTex tex="\tfrac12[(x+y)^2+(x-y)^2]=x^2+y^2" />。交叉项恰好抵消。这里手选两把尺、各占一半。实际也能用数据求这些权重。</p>
      <p>对任意样本，核矩阵必须对称且半正定。若 <MathTex tex="K_{ij}=\langle\phi_i,\phi_j\rangle" />，则 <MathTex tex="c^\top Kc=\|\sum c_i\phi_i\|^2\ge0" />。随手写一个相似度未必满足。</p>
    </details>
  </Lesson>;
}

export function Width() {
  const [p, set] = useLesson();
  const [sample, choose] = useState(2);
  const f = KERNEL_FITS[p.kernelIndex];
  const ready = p.widthChecked.every(Boolean), shown = p.widthChecked[p.kernelIndex];
  const current = VALID_X[sample];
  return <Lesson title="五个标定点全对，哪条曲线更可信？"
    intro="验灯器还要控制调光量。横轴 x 是半差的绝对值，纵轴是控制器给出的调光量。手里只有五条标定记录。希望相近的输入有相似响应，就给每个记录放一把参考尺。离它越远，它的响应越弱。五把尺按学到的权重相加。"
    bench={<>
      <Strip title="标定 · 上面是输入，下面是调光量" values={TRAIN_X} compare={TRAIN_Y} />
      <Curve caption={shown ? '圆点用于拟合，橙方块用于验证' : '圆点用于拟合 · 先猜两点之间'} fn={f.predict} validation={shown} x={current} />
      <Choices label="核宽度" compact value={p.kernelIndex} options={WIDTHS.map(h => `宽 ${h}`)} onChange={kernelIndex => set({ kernelIndex })} />
      <Readings rows={[['五点训练均方误差', fmt(f.trainingError, 6)], ['四点验证均方误差', shown ? fmt(f.validationError, 4) : '尚未揭开', shown ? 'green' : undefined]]} />
      {p.widthGuess >= 0 && !shown && <button type="button" className="ds-btn primary" onClick={() => set({ widthChecked: withCell(p.widthChecked, p.kernelIndex, true) })}>揭开这一档的验证点</button>}
      <details><summary>拆开橙线处的一次预测</summary>
        <Choices label="查看验证位置" compact value={sample} options={VALID_X.map(String)} onChange={choose} />
        <p>沿用第一幕。先量出每一把尺的响应，乘它在这次拟合里占的份数，最后竖着相加。</p>
        <Grid label="五项怎样凑出一次预测" heads={['参考点', '权重', '响应', '相乘']} rows={TRAIN_X.map((z, i) =>
          [z, fmt(f.weights[i], 4), fmt(f.response(current, z), 5), fmt(f.terms(current)[i], 4)])} />
        <p>五项用未舍入的值相加，预测 {fmt(f.predict(current), 4)}。{shown && `实测 ${VALID_Y[sample]}。`}</p>
        <p>原型响应是 <MathTex tex="K(x,z)=2^{-(x-z)^2/h^2}" />。把五个已知输入依次代入，解五行 <MathTex tex="K\alpha=y" />。预测新位置时用同一套权重。</p>
      </details>
    </>}>
    <h2>把“附近”定得多宽？</h2>
    <p>上一页的核比较两排数，免去逐项展开。这里换一条比较规则，让越近的点越相似。用 h 作一格，数一数两点相隔几格，再把格数平方，作为减半的次数。</p>
      <p>正对参考点时读 1。相隔 h 时减半一次，相隔 2h 时减半四次，读 1/16。这叫高斯核。五把尺共用宽度 h。响应相同不代表最终贡献相同，还要乘每把尺学到的权重。</p>
    {p.widthGuess < 0 ? <>
      <p>切换 h，看 2 和 3 之间。还没看新测量时，你会先用哪一档？</p>
      <Choices label="宽度首选" options={WIDTHS.map(h => `先试 ${h}`)} value={-1} onChange={widthGuess => set({ widthGuess, kernelIndex: widthGuess })} />
    </> : <>
      <p>你首选 {WIDTHS[p.widthGuess]}。逐档揭开 0.5、1.5、2.5 和 3.5 四处的测量。每处预测减去实测，平方后再求平均。</p>
      <Grid label="比较三个核宽度" heads={['宽度', '训练误差', '验证误差']} rows={KERNEL_FITS.map((v, i) =>
        [v.width, fmt(v.trainingError, 5), p.widthChecked[i] ? fmt(v.validationError, 4) : '待测'])} focus={p.kernelIndex} />
      {ready && <Question title="只看这四个验证点，选哪一档？" label="用验证点选宽度" options={WIDTHS.map(String)} compact
        value={p.widthVote} choose={widthVote => set({ widthVote })} answer={BEST_WIDTH}
        responses={['窄核只在已知点附近有反应，点与点之间掉得太快。', '三档中 1.5 的验证误差最小。这四点已经参与选宽度，最终评估得另留记录。再看原来的五点，能不能只用一个会拐弯的形状？', '这一档也穿过五个圆点，但新点上的误差仍大些。打开“一次预测”，留意很大的正负项怎样抵消。']} />}
    </>}
    <details><summary>核方法省了什么，又没有省什么？</summary>
      <p>不用逐列写出特征也能计算点积。这里仍要处理样本两两之间的核矩阵。样本多时它可能很大。宽度过大，矩阵的行又很相似。进阶中可以给对角线加正则项，或试随机傅里叶特征。</p>
    </details>
  </Lesson>;
}
