import { useState } from 'react';
import { coarseIssue, instrument, STAR_C, STAR_S, STAR_LIMIT, starBasis, starCounter,
  starNext, starScore, starSignal, validateForecast } from '../../../math/act5Transfer';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { initialAct5, justified, readyToRead, validRadii } from '../../../state/act5Progress';
import { fmt, NumberPair } from '../ActOneElements';
import { Choices, Feedback, signed } from '../Elements';
import { Lesson, useLesson } from '../second/Bench';
import { TryNumbers, tuple } from '../third/Tools';
import { Readings } from '../fourth/Instruments';
import { Grid, Switches } from './Desk';
import { BinRetest } from './Fieldbook';

const labels = ['右', '上', '左', '下'];
const hints = [
  '把 (2,0) 和 (0,2) 各缩放多少再相加，就能凑成 (a,b)？下一拍用同样的倍数相加。只沿一个方向偏 5 格，下一拍还剩多远？',
  '把四格写成 a(1,0,−1,0) 加 b(0,1,0,−1)。每一路只需看它对这两种形状的响应。',
  '让第一路对左右给相反符号，上下接 0。第二路换个方向。还可以混合方向，只要两路没有重复量同一件事。',
];
const example = (values: string[]) => values.map(v => v || '＿').join(', ');

// 输入示意与预报使用同一把刻度尺。虚线圆是下一拍的判定线。
function Finder({ values, forecast = false, alt }: { values: string[]; forecast?: boolean; alt?: number[] }) {
  const ready = values.length === 4 && values.every(v => v.trim() && Math.abs(+v) <= 6);
  const [a, b, c, d] = values.map(Number);
  const valid = ready && a + c === 0 && b + d === 0;
  const [x, y] = starNext(a, b);
  const title = valid ? `当前偏移 ${tuple([a, b])}${forecast ? '，下一拍 ' + tuple([x, y]) : ''}` : '请按右上左下的顺序输入一组相对两格和为零的记录';
  const xy = [[315, 150], [185, 23], [55, 150], [185, 277]];
  const [u, v] = alt ? starNext(alt[0], alt[1]) : [0, 0];
  return <figure className="a5-finder">
    <svg viewBox="0 0 370 300" role="img" aria-label={title}>
      <g transform="translate(185 150)">
        {[32, 64, 96].map(r => <circle key={r} r={r} fill="none" stroke="#466185" strokeDasharray="2 4" />)}
        <path d="M-109 0H109M0 -109V109" stroke="#6a88a9" />
        <g stroke="#a1bad5">{Array.from({ length: 13 }, (_, i) => (i - 6) * 16).map(t =>
          <path key={t} d={`M${t} -3v6M-3 ${t}h6`} />)}</g>
        <circle r={Math.sqrt(STAR_LIMIT) * 16} fill="#75d6cd10" stroke="#93ded4" strokeWidth="1.6" strokeDasharray="4 3" />
        {valid && <>
          <path d={`M0 0L${16 * a} ${-16 * b}`} stroke="#ffe094" strokeWidth="1.8" />
          <g transform={`translate(${16 * a} ${-16 * b})`}>
            <circle r="10" fill="#fcd76d30" /><path fill="#ffe094" d="M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z" />
          </g>
          {forecast && <>
            <path d={`M0 0L${16 * x} ${-16 * y}`} stroke="#9fece0" strokeWidth="2" />
            <circle cx={16 * x} cy={-16 * y} r={4.5} fill="#a6fff3" />
            {alt && <circle cx={16 * u} cy={-16 * v} r="6" stroke="#ffb58e" strokeWidth="1.6" fill="none" />}
          </>}
        </>}
      </g>
      {xy.map(([cx, cy], i) => <g key={i}>
        <circle cx={cx} cy={cy} r={20} stroke="#5b7898" fill="#193c60" />
        <text x={cx} y={cy - 4}>{i + 1} {labels[i]}</text>
        <text x={cx} y={cy + 11} fill="#ffe094">{values[i] && Math.abs(+values[i]) <= 6 ? signed(fmtAsNumber(+values[i])) : '·'}</text>
      </g>)}
    </svg>
    <figcaption>金色星点表示本拍{forecast ? '，青点是下一拍的中心估计' : ''}。每小格为 1，下一拍到达虚线圆或落在外面就回中。</figcaption>
  </figure>;
}
const fmtAsNumber = (v: number) => +v.toFixed(1);

function missed(rows: number[][]) {
  const [p, q] = rows.find(row => row.some(Boolean)) ?? [0, 1];
  return starSignal(q, -p);
}

export function Wire() {
  const [p, set] = useLesson();
  const m = instrument(p.starWires);
  const [message, say] = useState('');
  const update = (change: Partial<typeof p>) => { say(''); set(change); };
  const submit = () => {
    const reason = starCounter(p.starExample) ||
      (p.starBasisPick !== 1 ? '把你写的反例和全零都代进去。你选的表示能同时保留左右和上下的偏移吗？' : '') ||
      (!m.det ? `接线有盲点。${tuple(missed(m.rows))} 和全零竟给出同一对读数。让两行在两个方向的响应不再成比例。` : '') ||
      (!sameNumeric(p.starCal, [1, 1]) ? '盲测标定没有通过。(2,−2) 是第一条标定输入减第二条，输出也要这样组合。' : '');
    say(reason);
    set({ starReady: readyToRead(p), starAttempts: p.starAttempts + 1,
      starFirst: p.starFirst || `四格 (${example(p.starExample)})，${starBasis[p.starBasisPick] ?? '未选表示'}，接线 ${m.wires.map(w => tuple(w)).join(' 与 ')}，标定 (${example(p.starCal)})` });
  };
  return <Lesson title="只准传两个数，你会怎样接这四只探头？"
    intro="天文馆委托你给投影仪做一次模拟验收。星点偏开太远，下一拍就要把它移回中心。AI 建议只存四格总和，理由是“总和一直为零，星点从未偏开”。这次先独立做，卡住了再要提示。"
    bench={<>
      <Finder values={p.starExample} />
      <p>四格已扣掉零点，按<strong>右、上、左、下</strong>读。每格从 −6 到 6，相对两格之和为 0。用前两格 (a,b) 给出星点的横、纵偏移。</p>
      <h2>两条标定记录</h2>
      <Grid label="星点运动标定" heads={['本拍偏移', '下一拍偏移']} rows={[[ '(2, 0)', '(0, 1)' ], ['(0, 2)', '(−1, 0)']]} />
      <p>这一拍到下一拍的规律满足加法和倍乘，没有外力。下一拍的横、纵偏移<strong>各自平方再相加，达到 6</strong> 就要回中。漏报会偏出展区，误报会打断演示。</p>
      {p.starHints > 0 && <div className="a5-card">{hints.slice(0, p.starHints).map((s, i) => <p key={i}>提示 {i + 1}　{s}</p>)}</div>}
      {!p.starReady && p.starHints < hints.length && <button type="button" className="ds-btn" onClick={() => set({ starHints: p.starHints + 1 })}>再给一条提示 · 已用 {p.starHints}/3</button>}
    </>}>
    {p.starReady ? <>
      <Feedback tone="good">标定通过。你的反例总和为 0，下一拍平方和却是 {fmt(starScore(+p.starExample[0], +p.starExample[1]), 5)}。前两格是两种形状的份数，两路没有漏掉它们的任何组合。</Feedback>
      <Grid label="封存的接线" heads={['通道', '四格乘数', '读数']} rows={m.wires.map((r, i) => [i + 1, tuple(r), m.measured[i]])} />
      <p>你让仪器依次测了 C = {tuple(STAR_C)} 和 S = {tuple(STAR_S)}。把两列响应并起来，消去一个未知数时，另一个前面的系数是 {m.det}。这个数叫行列式，它不为零，两条方程就能分别解出 a 和 b。</p>
      <p>再检查一次标定。每个偏移等于 (2,0) 的 a/2 倍加上 (0,2) 的 b/2 倍。所以下一拍为 (−b/2, a/2)。</p>
      <a className="a5-link" href="#/guide/5/signoff">用这副接线验收星点 →</a>
      <details><summary>试试另一种接法</summary>
        <p>重接后要重新预测和验收。首试和文字手记会保留。</p>
        <button type="button" className="ds-btn" onClick={() => update({
          starReady: false, starPredicted: false, starRechecked: false, starPassed: false,
          starPredict: initialAct5.starPredict, starCandidate: initialAct5.starCandidate,
          starEstimate: initialAct5.starEstimate, starSupplement: -1, starVerdict: -1,
        })}>返回接线台</button>
      </details>
    </> : <form className="ds-stack" onSubmit={e => { e.preventDefault(); submit(); }}>
      <h2>1　给 AI 一个反例</h2>
      <p>和全零读数比较，写出总和也为零、下一拍却会回中的四格。</p>
      <NumberPair labels={labels} value={p.starExample} allowSign onChange={starExample => update({ starExample })} />
      <h2>2　选表示，接两路</h2>
      <p>以后还要报告方向。哪组信息可以作为两个独立的坐标？</p>
      <Choices label="选取星点坐标" options={starBasis} value={p.starBasisPick} onChange={starBasisPick => update({ starBasisPick })} />
      <p>每一路将四格依次乘上按钮的数再相加。每点一次，在 +1、−1、0 间切换。你可以自由混合两个方向。</p>
      {m.wires.map((r, i) => <Switches key={i} label={`第 ${i + 1} 路 · 右上左下`} row={r} allowZero
        edit={row => update({ starWires: i === 0 ? [...row, ...m.wires[1]] : [...m.wires[0], ...row] })} />)}
      <Grid label="单位偏移试接" heads={['试送', '第 1 路', '第 2 路']} rows={[[ '右移 1', ...m.read(1, 0) ], ['上移 1', ...m.read(0, 1)]]} />
      <h2>3　预报一次标定</h2>
      <p>本拍 (2, −2)，下一拍的偏移是多少？</p>
      <NumberPair labels={['下一拍横向', '下一拍纵向']} value={p.starCal} allowSign onChange={starCal => update({ starCal })} />
      <button type="submit" className="ds-btn primary">封存方案，申请实测</button>
      {message && <Feedback tone="retry">{message}</Feedback>}
    </form>}
  </Lesson>;
}

const equation = ([a, b]: number[], x = 'a', y = 'b') =>
  `${a}${x} ${b < 0 ? '−' : '+'} ${Math.abs(b)}${y}`;

function Forecast() {
  const [p, set] = useLesson();
  const m = instrument(p.starWires);
  return <>
    <h2>先假定读数精确</h2>
    <p>先解两路方程，再套用标定。记 Q 为下一拍的横、纵偏移平方和。先记录预测，随后再拆封误差说明。</p>
    <TryNumbers labels={['本拍 a', '本拍 b', '下拍横向', '下拍纵向', '下拍 Q']} values={p.starPredict} allowSign
      edit={starPredict => set({ starPredict })} text="封存预报，查看精度" submit={() => {
        const ok = validateForecast(p.starWires, p.starPredict);
        set({ starPredicted: ok, firstForecast: p.firstForecast || example(p.starPredict) });
        if (ok) return '';
        if (!sameNumeric(p.starPredict.slice(0, 2), m.center)) return '用前两项代回两行。两路得数都要等于表中的读数。';
        if (!sameNumeric(p.starPredict.slice(2, 4), starNext(...asPair(m.center)))) return '把本拍先分解到两条标定输入上。检查哪一个方向在旋转后需要变号。';
        return '用下一拍的两个数分别平方再相加，回中线是 6。';
      }} hint={<><p>回想礼堂的两支话筒。把两路读数记为 u、v。要消去 b，第一行整行乘第二行的 b 系数，第二行整行乘第一行的 b 系数，两式相减。等号两边都要乘。</p><p>按你的接线，a = ({equation(m.adj[0], 'u', 'v')}) ÷ ({m.det})，b = ({equation(m.adj[1], 'u', 'v')}) ÷ ({m.det})。下一拍是 (−b/2, a/2)。</p></>} />
  </>;
}
const asPair = (v: number[]): [number, number] => [v[0], v[1]];

const supplements = ['继续让 AI 重算原来两个数', '用同一仪器复制两遍，假定误差相消', '换经校准的仪器，两路误差各至多 0.02'];

function Challenge() {
  const [p, set] = useLesson();
  const m = instrument(p.starWires);
  const entered = p.starCandidate.every(v => v.trim() && Math.abs(+v) <= 6);
  const [a, b] = p.starCandidate.map(Number);
  return <>
    <Feedback tone="good">按中心读数推算，本拍 (3,4)，下一拍 (−2,1.5)，Q = 6.25。现在拆封说明书。<strong>每一路读数都可能偏差 0.4。</strong></Feedback>
    <h2>这 0.25 的余量够吗？</h2>
    <p>试造一组本拍偏移。它既要能解释仪器读数，又要让下一拍无需回中。</p>
    <TryNumbers labels={['另一个 a', '另一个 b']} values={p.starCandidate} allowSign edit={starCandidate => set({ starCandidate })}
      text="用反例申请复测" submit={() => {
        const issue = coarseIssue(p.starWires, p.starCandidate);
        if (issue) return issue;
        if (p.starSupplement !== 2) return '同样的数据算得再细，也受原始误差约束。系统偏差还可能每次同向，选择能保证精度的补测。';
        set({ starRechecked: true });
        return '';
      }} hint={<p>试着让两个坐标各往原点走 0.1。把这两个改变量代入你接的两行，看每路最多变多少。</p>}>
      {entered && <Grid label="复算候选" heads={['核对', '第 1 路', '第 2 路']} rows={[
        ['代回读数', ...m.read(a, b).map(x => fmt(x, 5))],
        ['与报告相差', ...m.read(a, b).map((x, i) => fmt(Math.abs(x - m.measured[i]), 5))],
      ]} />}
      {entered && <p className="ds-small">这份候选的 Q ≈ {fmt(starScore(a, b), 5)}。{m.fits(a, b, .4) ? '两路都在容差内。' : '至少一路超差。'}</p>}
      <p>你准备如何消除这次分歧？</p>
      <Choices label="申请星点复测" options={supplements} value={p.starSupplement} onChange={starSupplement => set({ starSupplement })} />
    </TryNumbers>
  </>;
}

function Certify() {
  const [p, set] = useLesson();
  const m = instrument(p.starWires), fine = m.bound(.02);
  const got = validRadii(p.starEstimate, fine.radii);
  const [issue, say] = useState('');
  return <>
    <Feedback tone="good">你的候选 ({p.starCandidate.join(', ')}) 在旧精度下也说得通，Q ≈ {fmt(starScore(...asPair(p.starCandidate.map(Number))), 5)}。换用校准仪器后，两路读数仍为 {tuple(m.measured)}，这次各自误差至多 0.02。</Feedback>
    <h2>把误差也带回去</h2>
    <p>两路读数记作 u、v。以下两行就是你接的方程反解的结果。把每路误差往最不利的方向推，a、b 各可能偏多少？</p>
    <div className="a5-card a5-score">{m.adj.map((r, i) => <p key={i}>{i ? 'b' : 'a'} = ({equation(r, 'u', 'v')}) ÷ ({m.det})</p>)}</div>
    <p className="ds-small">若 a = (2u − v) ÷ 4，误差上界就是 (2 + 1) × 0.02 ÷ 4。对你的两行分别算，可四舍五入到小数点后四位。</p>
    <form className="ds-stack" onSubmit={e => {
      e.preventDefault();
      if (!got) { say('每行把两个乘数的绝对值相加，乘 0.02，再除以分母的绝对值。'); return; }
      if (!justified(p)) { say('要看整个区间是否都支持同一决定。比较下界、上界和回中线 6。'); return; }
      say(''); set({ starPassed: true });
    }}>
      <NumberPair labels={['a 的误差上界', 'b 的误差上界']} value={p.starEstimate}
        onChange={starEstimate => { say(''); set({ starEstimate, starVerdict: -1 }); }} />
      {got && <>
        <p>两个中心值都为正，先各减去上界，再用 (a² + b²)/4 算 Q 的下界。各加一次就有上界。这里用未舍入的数计算，区间向外取整到小数点后五位。</p>
        <Readings rows={[['Q 的保守下界', fine.minScore, 'green'], ['Q 的保守上界', fine.maxScore], ['回中线', STAR_LIMIT]]} />
        <Choices label="签署结论" options={['保证不回中', '保证要回中', '仍有两种可能']} value={p.starVerdict} onChange={starVerdict => { say(''); set({ starVerdict }); }} />
      </>}
      <button type="submit" className="ds-btn primary">{got ? '签发验收报告' : '核对我的上界'}</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </form>
  </>;
}

function CertaintyPlot({ min, max, candidate }: { min: number; max: number; candidate: number }) {
  const left = Math.min(5.8, candidate - .05), right = Math.max(max + .05, 6.5);
  const X = (v: number) => 28 + 292 * (v - left) / (right - left);
  return <figure className="a5-plot">
    <figcaption>只看下一拍的平方和 Q</figcaption>
    <svg viewBox="0 0 350 153" role="img" aria-label={`粗测时 ${fmt(candidate, 5)} 与 6.25 都可行，精测保证落在 ${min} 至 ${max}。达到 6 就要回中。`}>
      <rect x={X(6)} y="28" width={330 - X(6)} height="88" fill="#d9f0eb" rx="4" />
      <path d={`M${X(6)} 21V119`} stroke="#14675a" strokeDasharray="4 3" strokeWidth="1.5" />
      <text x={X(6)} y="15" textAnchor="middle">6</text>
      <text x="325" y="15" textAnchor="end">达到就回中</text>
      <path d="M20 48H330M20 97H330" stroke="#9fb1c6" />
      <circle cx={X(candidate)} cy="48" r="5" fill="#ad581b" />
      <circle cx={X(6.25)} cy="48" r="5" fill="#2057ba" />
      <text x={X(candidate)} y="70" textAnchor="middle">{fmt(candidate, 4)}</text>
      <text x={X(6.25)} y="70" textAnchor="middle">6.25</text>
      <path d={`M${X(min)} 97H${X(max)}`} stroke="#12816b" strokeWidth="6" strokeLinecap="round" />
      <path d={`M${X(min)} 87v20M${X(max)} 87v20`} stroke="#12816b" strokeWidth="2" />
      <text x="175" y="139" textAnchor="middle">复测后　[{min}, {max}]</text>
    </svg>
    <p className="ds-small">上排是粗测时都说得通的两个例子。下排是复测后容纳全部可能的区间。</p>
  </figure>;
}

function Report() {
  const [p, set] = useLesson();
  const m = instrument(p.starWires), fine = m.bound(.02);
  return <>
    <Feedback tone="good"><strong>同意回中。</strong> 在题设标定与误差界内，Q 至少为 {fine.minScore}。即使在最坏情况下也达到 6。若运动规律本身也在变，需另留几拍复查。</Feedback>
    <h2>你的验收记录</h2>
    <ol className="ds-notes">
      <li>第一幕。总和也为 0 的反例是 ({p.starExample.join(', ')})。你让每一路和四格做内积，再把读数换成份数。</li>
      <li>第二幕。四格绕圆排开，{tuple(STAR_C)} 与 {tuple(STAR_S)} 是同一频率的余弦与正弦。转一格，系数 (a,b) 就变成 (−b,a)。</li>
      <li>第三幕。对径约束只允许这两种形状的组合。你的行列式为 {m.det}，两路足以区分它们。这一拍转过一格又衰减一半。</li>
      <li>第四幕。粗测时 ({p.starCandidate.join(', ')}) 也成立。复测后两份数的误差各至多约 {fmt(fine.radii[0], 6)} 和 {fmt(fine.radii[1], 6)}，Q 在 [{fine.minScore}, {fine.maxScore}] 内。</li>
      <li>第五幕。还原坐标用线性测量，判断离中心多远用平方和。保证来自误差界和复测。</li>
    </ol>
    <label>用自己的话给天文馆回信
      <textarea rows={4} maxLength={1000} value={p.starNote} placeholder="原建议漏掉了……我申请……只有在……成立时，我才能保证……" onChange={e => set({ starNote: e.target.value })} />
    </label>
    <p className="ds-small">手记会保存原始方案、首次预报和这封回信。点下一步，把同样的检查带到自己的问题上。</p>
    <details><summary>为什么有时还要再查一步？</summary>
      <p>两个坐标最极端的误差未必能同时发生。把它们分别放到最坏，得到的矩形包住所有可能，可能略宽。这次整个矩形都在回中线外。若矩形跨线，还要寻找真的反例或算更紧的界，不能凭这一点就宣布无法判定。</p>
    </details>
  </>;
}

export function Signoff() {
  const [p] = useLesson();
  const m = instrument(p.starWires);
  if (!p.starReady) return <Lesson title="你的星点仪器还没有接好" intro="这份任务沿用你设计的两路接线。要先验证标定，才会得到对应的实测值。"
    bench={<Finder values={p.starExample} />}><a className="a5-link" href="#/guide/5/wire">去设计我的测量 →</a></Lesson>;
  const alt = p.starRechecked || p.starCandidate.every(v => v.trim() && Math.abs(+v) <= 6) ? p.starCandidate.map(Number) : undefined;
  return <Lesson title="星点快到界线了，你愿意签字吗？"
    intro="按你的接线，仪器传回了两个数。你要预报下一拍，再决定是否通知天文馆回中。记住，达到 6 就要回中。"
    bench={<>
      <h2>{p.starRechecked ? '复测记录' : '实测记录'}</h2>
      <Grid label="实测星点" heads={['通道', '如何读', '读数']} rows={m.rows.map((row, i) => [i ? '第二路 v' : '第一路 u', equation(row), m.measured[i]])} />
      <p className="ds-small">本拍四格依次为 (a, b, −a, −b)。两行都取自你的接线。<a className="a5-link" href="#/guide/5/wire">回看接线</a></p>
      {p.starPredicted ? <>
        <Finder forecast values={starSignal(...asPair(m.center)).map(String)} alt={alt} />
        {alt && <p className="ds-small">橙圈标出另一份候选的下一拍。两点很近时，请按数值判断。</p>}
        <Readings rows={[['中心估计 Q', 6.25], ['每路误差至多', p.starRechecked ? .02 : .4]]} />
        {p.starPassed && alt && <CertaintyPlot min={m.bound(.02).minScore} max={m.bound(.02).maxScore} candidate={starScore(alt[0], alt[1])} />}
      </> : <>
        <Grid label="两条标定" heads={['本拍', '下一拍']} rows={[[ '(2, 0)', '(0, 1)' ], ['(0, 2)', '(−1, 0)']]} />
        <p>横、纵坐标在本拍各从 −6 到 6。运动遵守加法和倍乘。你可以把已知的两条标定组合起来。</p>
      </>}
    </>} below={p.starPassed && <BinRetest />}>
    {p.starPassed ? <Report /> : p.starRechecked ? <Certify /> : p.starPredicted ? <Challenge /> : <Forecast />}
  </Lesson>;
}
