import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { matVec, vecDot } from '../../../math/common';
import {
  axisTrial, direction, gramTrial, PANEL, PANEL_GAINS, PANEL_INPUTS, PANEL_OUTPUTS, STEP_MATRIX, stepAxes, unit,
} from '../../../math/frameDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { panelCorrect } from '../../../state/act3Progress';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Lesson, Slider, useLesson } from '../second/Bench';
import { amber, blue, green, Matrix, Question, red, samples, TryNumbers, tuple } from './Tools';

function Ray({ v, scale, color, dotted }: { v: number[]; scale: number; color: string; dotted?: boolean }) {
  const [x, y] = v;
  return <g color={color}>
    <path d={`M0 0L${x * scale} ${-y * scale}`} stroke="currentColor" strokeDasharray={dotted ? '4 2' : undefined} strokeWidth="2.8" />
    <circle cx={x * scale} cy={-y * scale} r={dotted ? 3 : 4} fill="currentColor" />
  </g>;
}
export function CircleMap({ A, degrees, size = 2.3, normalize = false }: {
  A: number[][]; degrees: number; size?: number; normalize?: boolean;
}) {
  const { axes, outputs, lengths } = axisTrial(A, degrees);
  const scale = 74 / size;
  const path = samples(160, x => x * 360).map(q => {
    const [x, y] = matVec(A, direction(q));
    return `${x * scale},${-y * scale}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 370 220" role="img" aria-label={`输入两轴互相垂直，输出长度为 ${tuple(lengths)}。${normalize ? '输出线段已放至相同长度。' : ''}`}>
      {[0, 1].map(i => <g key={i} transform={`translate(${i ? 277 : 91} 110)`}>
        <text y="-91" textAnchor="middle" fontWeight="600" fill="#324966">{i ? '输出' : '输入 · 长度 1'}</text>
        <circle r={i && !normalize ? scale : 71} fill="#eff4fc" stroke="#92aacd" strokeDasharray={i ? '3 3' : undefined} />
        <path d="M0 -82V82M-82 0H82" stroke="#abbad0" />
        {i === 1 && !normalize && <polygon points={path} stroke={green} strokeWidth="1.7" fill="#00745318" />}
        {(i ? outputs : axes).map((v, k) => <Ray key={k} v={i && normalize ? unit(v) : v}
          scale={i && !normalize ? scale : 71} color={k ? amber : blue} dotted={!!k} />)}
        <text y="103" fill="#556277" textAnchor="middle">{i ? normalize ? '只比方向，等长显示' : '虚线圆半径为 1' : `蓝线 ${fmt(degrees, 2)}°`}</text>
      </g>)}
      <path d="M174 110h20m-7 -6l7 6 -7 6" stroke="#67758b" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function Stretch() {
  const [p, set] = useLesson();
  const [directions, toggle] = useState(false);
  const [message, show] = useState('');
  const a = stepAxes(p.trialAngle);
  function test() {
    set({ axisFirst: p.axisFirst === -1 ? p.trialAngle : p.axisFirst, axisFound: p.axisFound || a.aligned });
    if (a.aligned) { show(''); toggle(true); }
    else if (a.reversed) show('两根输出已经垂直，不过短轴在蓝色这边。把输入转回 90°。');
    else if (p.trialAngle >= 90) show('先用 90° 做对照。把它往回转一点，给甲留一点初始份额，输出会更长吗？');
    else show(a.crossTerm > 0 ? '橙线在蓝线方向上还有正的分量。把蓝线向橙线转一点，长度还能增加。' :
      '橙线在蓝线方向上的分量已经是负数。稍微减小角度，留意两线的点积。');
  }
  return (
    <Lesson title="只许推一下，往哪边推最强？"
      intro="这台装置有两路。下一拍的甲等于旧甲的一半加上旧乙的两倍，乙则减半。把初始的力分给两路，要求两数平方和为 1。全给乙，下一拍就能达到最长吗？"
      bench={<>
        <div className="a3-chart">
          <CircleMap A={STEP_MATRIX} degrees={a.angle} normalize={directions} />
          <Choices compact label="输出显示" options={['看真实的长短', '放大短轴，比方向']} value={+directions} onChange={v => toggle(!!v)} />
        </div>
        <Slider label="转动蓝色输入" max={180} value={p.trialAngle} valueText={`${fmt(a.angle)}°`}
          onChange={trialAngle => { show(''); set({ trialAngle }); }} />
        <div className="ds-evidence">
          <div className="ds-blue">蓝 · {tuple(a.axes[0])} 送进去<strong>长 {fmt(a.lengths[0], 5)}</strong></div>
          <div className="ds-amber">橙 · 与蓝垂直的输入<strong>长 {fmt(a.lengths[1], 5)}</strong></div>
          <div>两根实际输出的点积<strong style={{ color: a.aligned || a.reversed ? green : red }}>{fmt(a.crossTerm, 4)}</strong></div>
        </div>
        <div className="ds-line">
          <button className="ds-btn primary" type="button" onClick={test}>锁定最长方向</button>
          <button className="ds-link" type="button" onClick={() => { show(''); toggle(false); set({ trialAngle: 90 }); }}>全给乙，作对照</button>
        </div>
        {message && <Feedback tone="retry">{message}</Feedback>}
        {p.axisFound && <Feedback tone="good">实测在约 76.72° 时，蓝线输出长约 2.118，超过全给乙的 2.062。放大短轴，可以看清两根输出也垂直。</Feedback>}
      </>}>
      <h2>把所有方向都试一遍，会画出什么？</h2>
      <p>输入蓝线沿着圆转，输出端点沿着细长的椭圆走。橙线一直跟在蓝线前方 90°。先让蓝线走到椭圆最远处，再看两根输出能否互相量到分量。</p>
      <details><summary>分给甲一点，怎样保证比较公平？</summary>
        <p>全给乙是 (0, 1)。改用 (0.6, 0.8)，平方和 0.36 + 0.64 仍是 1。按接线得到 (0.3 + 1.6, 0.4)，长度平方 3.77，比全给乙的 4.25 小。</p>
        <p>这一次输了，能下结论吗？再试 (0.28, 0.96)。它的平方和也等于 1，输出成了 (2.06, 0.48)。算算 2.06² + 0.48² 和 4.25 谁大。转动滑杆，就是在成批试这些同样长的输入。</p>
      </details>
      <p className="ds-small">左右两图各有自己的刻度。每格调 1°，靠近长轴或短轴时自动精确对准。读数始终按真实长度算。</p>
      {p.axisFound && <Question title="最长方向进去，沿原方向出来了吗？" label="输入输出方向" answer={2}
        options={['是，放大就是把原向量乘一个数', '没有，所以不能给这台机器选基', '没有。输入用一对垂直方向，输出再配一对']}
        value={p.axisRule} choose={axisRule => set({ axisRule })} responses={[
          '比较蓝线在左右两边的角度。若只乘一个数，前后的箭头一定共线。', '一套轴难以同时描述两边。看看输出蓝线与橙线之间的夹角。', '每条输入只点亮自己对应的那条输出，长度再乘一个数。下一步把输出改成三个显示窗，亲手找这两套方向。',
        ]} />}
      <details><summary>为什么最长时，另一路的输出一定垂直？</summary>
        <p>记两根单位输入为 v、w，输出为 a、b。假如 b 沿 a 还有正分量，给 v 掺一点点 w，再缩回单位长度，能让输出更长。负分量就反向掺。</p>
        <MathTex display tex="\frac{\|a+tb\|^2}{1+t^2}=\frac{\|a\|^2+2t\,a^\mathrm{T}b+t^2\|b\|^2}{1+t^2}" />
        <p>当 t 很小时，一次项比平方项更要紧。要使正负两边都不能增加，只能让点积为零。这对每个与 v 垂直的 w 都成立。再去剩下的方向里找最长，就能一条条配对。</p>
      </details>
    </Lesson>
  );
}

function Triple({ label, values, edit }: { label: string; values: string[]; edit: (v: string[]) => void }) {
  return (
    <div>
      <div className="ds-cap">{label}</div>
      <div className="a3-triple">
        {values.map((s, i) => <label key={i}>窗 {i + 1}
          <input type="number" inputMode="decimal" step="any" required value={s} aria-label={`${label}第 ${i + 1} 窗`}
            onChange={e => edit(withCell(values, i, e.target.value))} />
          <button type="button" className="ds-link" aria-label={`${label}第 ${i + 1} 窗变号`}
            onClick={() => { if (s.trim()) edit(withCell(values, i, String(-Number(s)))); }}>± 变号</button>
        </label>)}
      </div>
    </div>
  );
}

function GramBench() {
  const [left, tune] = useState(3);
  const [x, setX] = useState(2);
  const { H, columns, G, v, w, hv, hw, gv, dot, squaredGain } = gramTrial(left, x);
  return (
    <details className="ds-challenge">
      <summary>再试一次 · 两只旋钮不再对称，怎样算出方向？</summary>
      <p>把第一窗改为 {left}x + 2y。先取同向、反向各两份，看看老办法还灵不灵。再改两个输入的配比，让三扇窗的两次输出重新垂直。</p>
      <div className="ds-stage a2-stage">
        <div className="ds-stack">
          <Slider label="第一窗对左旋钮的权重" min={2} max={5} value={left} onChange={tune} />
          <div className="a3-layers">
            <Matrix title="原装置改成 H" matrix={H} />
            <Matrix title="两列互测得到 G" matrix={G} tone="green" />
          </div>
          <p>只动左钮得到 {tuple(columns[0])}，只动右钮得到 {tuple(columns[1])}。把两列自己量自己、互相量的结果写成右表。</p>
          <p className="ds-small">左上格是 {left}² + 1 = {G[0][0]}。右上和左下都是 {left} × 2 = {G[0][1]}。即使装置不对称，交换点积里的两列也不改变结果。</p>
          <Slider label="第一根输入的左分量" min={1} max={6} value={x} onChange={setX} />
          <div className="ds-evidence">
            <div>v = {tuple(v)}<strong>Hv = {tuple(hv)}</strong></div>
            <div>w = {tuple(w)}<strong>Hw = {tuple(hw)}</strong></div>
          </div>
          <div className="ds-line">两次输出的点积<strong className={dot ? 'ds-red' : 'ds-green'}>{dot}</strong></div>
          <button type="button" className="ds-link" onClick={() => setX(2)}>用原来的同向与反向做对照</button>
        </div>
        <div className="ds-stack">
          <h2>前两幕用过的尺子，又能派上用场了</h2>
          <p>两列互测的表写成 <MathTex tex="G=H^\mathrm{T}H" />。拿这张表乘 v，算出 {tuple(gv)}，再拿 w 去量它。和两次输出直接互测比一比。</p>
          <MathTex display tex="(Hw)^\mathrm{T}(Hv)=w^\mathrm{T}Gv" />
          <p>{w[0]} × {gv[0]} − {x} × {gv[1]} = <b>{dot}</b>。w 始终垂直于 v。要让它也垂直于 Gv，平面上的 Gv 就得落在 v 这条线上。</p>
          {dot ? <Feedback>试着让 Gv 的两个数同时等于 v 对应分量的同一个倍数。可以从比较 {gv[0]} ÷ {v[0]} 与 {gv[1]} ÷ {v[1]} 开始。</Feedback> :
            <Feedback tone="good">Gv = {squaredGain}v。你找到一个特征方向。因为 v 量 Gv 等于 Hv 的长度平方，这个 {squaredGain} 是长度倍率的平方。倍率是 √{squaredGain} ≈ {fmt(Math.sqrt(squaredGain))}。</Feedback>}
          <p>推广到更多旋钮也一样。先求这张实对称表的一组正交单位特征向量，作为输入方向。对特征值开平方得到倍率，把非零的实际输出除以倍率，得到对应的输出方向。</p>
          <p className="ds-small">这里把表写出来方便手算。计算大矩阵时可直接调用数值库的 SVD，避免显式相乘损失小倍率的精度。</p>
        </div>
      </div>
    </details>
  );
}

export function Frames() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const choices = [[[1, 0], [0, 1]], PANEL_INPUTS, [[2, 1], [-1, 2]]];
  const [comparison, compare] = useState<number | null>(null);
  const selected = p.framePassed ? comparison ?? p.frameChoice : p.frameChoice;
  const pair = choices[selected];
  const output = pair?.map(x => matVec(PANEL, x));
  const checkRows = () => {
    if (!sameNumeric(p.frameSum, PANEL_OUTPUTS[0])) { show('先看同向。第一窗先相加，再乘 2。后两窗各自照抄一个输入。'); return; }
    if (!sameNumeric(p.frameDiff, PANEL_OUTPUTS[1])) { show('再看反向。两数相加会抵消，但另外两窗还要各自保留正负。'); return; }
    show(''); set({ frameSeen: panelCorrect(p) });
  };
  function checkGains() {
    set({ firstGains: p.firstGains || `同向 ${p.frameGains[0]}，反向 ${p.frameGains[1]}。` });
    if (!sameNumeric(p.frameGains, PANEL_GAINS)) {
      if (sameNumeric(p.frameGains, [9, 1])) return '这是平方和的比。长度比还要分别开根号。';
      return '先算输出长度的平方，再除以输入长度的平方 2，最后开根号。别把输出长度本身当成倍率。';
    }
    set({ framePassed: true }); return '';
  }
  return (
    <Lesson title="两个旋钮、三个显示窗，怎样让两路互不干扰？"
      intro="现在换一台装置。第一窗显示两数之和的两倍，第二窗照抄左旋钮，第三窗照抄右旋钮。输入在一张平面上，输出有三个数，已经无法要求输入和输出指向同一方向。"
      below={<GramBench />} bench={<>
        <div className="a3-panel">
          <div><small>两只旋钮</small><b>x　y</b></div>
          <span>→</span>
          <div><small>三个窗依次读出</small><b>2(x+y)　x　y</b></div>
        </div>
        <Matrix title="每行是一扇窗的权重" matrix={PANEL} />
        <h3>{p.framePassed ? '再比较其他输入，保留你的测量记录' : '挑一对垂直输入，让输出点积也为零'}</h3>
        <Choices label="双旋钮输入" value={selected} options={choices.map(([x, y]) => `${tuple(x)} 和 ${tuple(y)}`)}
          onChange={frameChoice => {
            if (p.framePassed) { compare(frameChoice); return; }
            show('');
            if (frameChoice !== p.frameChoice) set({ frameChoice, frameSeen: false, framePassed: false });
          }} />
        {output && <div className="ds-line">两次输出点积<strong className={selected === 1 ? 'ds-green' : 'ds-red'}>{vecDot(output[0], output[1])}</strong></div>}
        {output && selected !== 1 && <Feedback tone="retry">两次输出是 {tuple(output[0])} 和 {tuple(output[1])}。虽然两根输入垂直，输出还能互相量出分量。试试让第一窗在一次操作中归零。</Feedback>}
        {p.frameSeen && selected === 1 && <div className="a3-probes">
          <span>同向输出</span><Row values={PANEL_OUTPUTS[0]} tone="result" />
          <span>反向输出</span><Row values={PANEL_OUTPUTS[1]} tone="result" />
        </div>}
      </>}>
      {p.frameChoice !== 1 ? <>
        <h2>先各拧一个，再让它们一起动</h2>
        <p>单独动左旋钮，第一窗会亮。单独动右旋钮，第一窗也会亮。把这两次输出当尺子，互相量就读不到零。</p>
        <p>试第二或第三对输入。每对在输入端都垂直，看看哪一对到了输出端还能保持这一点。</p>
      </> : !p.frameSeen ? <>
        <h2>点积为零，亲手核一次</h2>
        <form className="ds-stack" onSubmit={e => { e.preventDefault(); checkRows(); }}>
          <Triple label="同向 (1, 1)" values={p.frameSum} edit={frameSum => { show(''); set({ frameSum }); }} />
          <Triple label="反向 (1, −1)" values={p.frameDiff} edit={frameDiff => { show(''); set({ frameDiff }); }} />
          <button type="submit" className="ds-btn primary">核对三窗读数</button>
          {issue && <Feedback tone="retry">{issue}</Feedback>}
        </form>
      </> : !p.framePassed ? <>
        <Feedback tone="good">4 × 0 + 1 × 1 + 1 × (−1) = 0。三窗都在记录同一台装置，两种动作的响应却能完全分开。</Feedback>
        <h2>每一路实际拉长几倍？</h2>
        <p>两次输入长度都是 √2。输出长度分别为 √18 和 √2。要算长度倍率，可以先算平方之比。例如 18 ÷ 2 = 9。要把一根线拉长几倍，它的长度平方才会变成 9 倍？</p>
        <TryNumbers labels={['同向倍率', '反向倍率']} values={p.frameGains} edit={frameGains => set({ frameGains })}
          submit={checkGains} text="算出两个倍率" />
      </> : <>
        <Feedback tone="good">你为这台机器找到了两条独立通道。同向伸长 3 倍，反向放大 1 倍。</Feedback>
        <h2>把刚做的事叫作奇异值分解</h2>
        <p>把每根输入缩成单位长度，记作 v。对应的输出也取单位方向 u。两者之间的长度倍率 σ 叫奇异值。每一对都满足 <MathTex tex="Hv_i=\sigma_i u_i" />。</p>
        <div className="a2-formula">
          <strong>量输入 → 乘倍率 → 拼输出</strong>
          <MathTex display tex="Hx=\sum_i u_i\,\sigma_i\,(v_i^\mathrm{T}x)" />
          <p>把输入方向排成 V，倍率放在 Σ 的对角线上，输出方向排成 U，合写为 <MathTex tex="H=U\Sigma V^\mathrm{T}" />，简称 SVD。</p>
        </div>
        <details><summary>三扇窗怎么只有两根输出方向？</summary>
          <p>所有输出都满足第一窗等于后两窗之和的两倍。三维空间中，装置只能送到一个平面。把与该平面垂直的 (1, −2, −2) 除以 3，就能补足输出空间的标准正交基。</p>
          <p>一般矩阵若有输入方向被乘零，就不能拿零输出去除以长度。给这些方向记零倍率，再在剩余的空间里补齐正交基即可。</p>
        </details>
        <p>如果左右旋钮灵敏度不同，怎么找这两套方向？展开下方的实验，看看逐列互测为什么总能得到一张对称表。</p>
        <button className="ds-link" type="button" onClick={() => { compare(null); set({ frameChoice: -1, frameSeen: false, framePassed: false, frameSum: ['', '', ''], frameDiff: ['', '', ''], frameGains: ['', ''] }); }}>重做两次测量</button>
      </>}
    </Lesson>
  );
}
