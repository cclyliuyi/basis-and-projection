import { useEffect, useState } from 'react';
import { MathTex } from '../../MathTex';
import { DISK_ROOTS, diskRadial } from '../../../math/act2Geometry';
import { beadBalance, PLUCK, ringCheck, stringAt, stringShape, STRING_TEMPLATES, tipTest } from '../../../math/modeDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { BRACE_GUESSES } from '../../../state/act3Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { Collected, Cols, Lesson, Slider, useLesson } from '../second/Bench';
import { Field } from '../second/Spin';
import { amber, blue, Profile, Question, TryNumbers, tuple } from './Tools';

export function Brace() {
  const [p, set] = useLesson();
  const [phase, pauseAt] = useState(0);
  const scale = [1, 0, -1][phase];
  const { radius, fits, heights: peaks } = ringCheck(p.bracePercent);
  const heights = peaks.map(v => scale * v);
  const reply = p.bracePrediction, measured = reply >= 0;
  const result = fits[1] ? 1 : 3;
  const move = (bracePercent: number) => { pauseAt(0); set({ bracePercent, bracePrediction: -1 }); };
  const predict = (bracePrediction: number) => set({
    bracePrediction, braceFound: p.braceFound || (result === 1 && bracePrediction === 1),
    firstBrace: p.firstBrace || `半径约 ${p.bracePercent}%，我猜“${BRACE_GUESSES[bracePrediction]}”，实测“${BRACE_GUESSES[result]}”。`,
  });
  return (
    <Lesson title="鼓面多压一道圈，哪种振动还能原样留下？"
      intro={<>在环形窑上，选测点是为了看出差别。现在看鼓面的两种振动，甲和乙的外沿都固定，绕一圈也都起伏两次。这回放下的是一圈支架，碰到的地方得一直不动。放在哪里，才能只让乙原样留下？</>}
      bench={<>
        <div className="a3-drums">
          {DISK_ROOTS.map((a, i) => <div key={a}>
            <strong>{i ? '乙' : '甲'} <small> a ≈ {fmt(a, 3)}</small></strong>
            <div className="a3-plane">
              <Field disk={a} amplitude={scale} />
              <svg viewBox="-100 -100 200 200" aria-hidden="true">
                <circle r={100 * radius} stroke="white" strokeWidth="4" fill="none" />
                <circle r={100 * radius} stroke="#142a4b" strokeWidth="2.2" strokeDasharray="5 2" fill="none" />
                <path d="M0 0H100" stroke="#293d59" strokeWidth="1.2" />
                <circle r="4.2" cx={100 * radius} fill="#142a4b" stroke="white" strokeWidth="1.5" />
              </svg>
            </div>
          </div>)}
        </div>
        <p className="ds-small">橙色向上，蓝色向下，白色是零。虚线圈是准备加的支架。黑点沿正右方移动。</p>
        {p.braceFound && fits[1] && <>
          <Choices compact label="分别慢放两面鼓" options={['刚放手', '各过 ¼ 周期', '各过 ½ 周期']} value={phase} onChange={pauseAt} />
          <p className="ds-small">保持支架不动，把两段振动各按自己的周期慢放。先停在 ¼，再到 ½。沿虚线圈，哪一面的黑点始终没动？</p>
        </>}
        <Slider label="固定圈半径" value={p.bracePercent} min={15} max={90} valueText={`${fmt(radius * 100, 2)}%`} onChange={move} />
        <div>
          <div className="ds-cap">{p.firstBrace ? '沿着剖面找零点，再判断哪种能原样留下' : '先预测当前这个位置，再看两条剖面'}</div>
          <Choices label="加圈后的原振动" value={reply} options={BRACE_GUESSES} onChange={predict} compact />
        </div>
        {(measured || p.firstBrace) && <>
          <Profile name={`两种振动在黑点的高度为 ${tuple(heights, 4)}`} max={.55} legend={['甲的剖面', '乙的剖面']}
            wave={u => scale * diskRadial(DISK_ROOTS[0], u)} guide={u => scale * diskRadial(DISK_ROOTS[1], u)}
            marks={[{ u: radius }]} left="圆心" right="外沿" />
          <div className="ds-line">黑点处的高度 <strong>甲 {fmt(heights[0], 4)}　乙 {fmt(heights[1], 4)}</strong></div>
          {phase === 1 ? <Feedback>这一帧里，两张鼓面都经过零高度。切到半周期再检查一次，原来是零的地方都留在零线上了吗？</Feedback> :
          !measured ? <Feedback>移动时注意乙的读数在哪儿变号。选好位置后，在上面重新判断。</Feedback> :
          <Feedback tone={reply === result ? 'good' : 'retry'}>
            {result === 1 ? '乙在这里恰好有一条不动的白圈。甲在这里仍要向上和向下运动。' :
              '这圈上，甲乙都有非零的地方，所以两种旧形状都得改。两条白色斜线与圆交在几处，还不够。'}
            {reply !== result ? ' 依据读数再选一次。' : result !== 1 ? ' 再移动支架，让乙整圈都为零。' : ''}
          </Feedback>}
        </>}
      </>}>
      <h2>支架碰到的每一点都要查吗？</h2>
      <p>先看乙。沿水平方向，颜色从橙变蓝时会经过一条白线。顺着它绕一圈，看看它在每个方向上离中心是不是一样远。</p>
      <p>这两种图案都有一个方便之处。沿同一圈，各处高度等于黑点的高度乘一个随角度变化的数。黑点为零时，这一圈全为零。</p>
      <details><summary>找不准白圈时，怎样缩小范围？</summary>
        <p>把支架放在半径的 55% 和 65% 各试一次。乙的读数变号了，零一定在中间。用加减号微调，离节圆最近的一格会精确对准。</p>
        <button className="ds-btn" type="button" onClick={() => move(55)}>先到 55%</button>
      </details>
      {p.braceFound && <Question title="鼓面经过平面的一瞬间，到处都是零。可以随便加圈吗？"
        label="固定约束的时间" options={['这一帧是零就够了', '要在整个振动过程中保持为零', '只要加的圈也是圆就行']}
        value={p.braceReason} choose={braceReason => set({ braceReason })} answer={1}
        responses={['过一小会儿，刚才经过零的地方可能又鼓起来了。', '乙的节圆每一帧都在原地。两种旧形状都符合鼓面的运动规律，支架加在半径约 61% 处，只有乙仍通过。下一步，在一根弦上亲自找出一整列可行形状。', '你试过的位置都保持了旋转对称。换个半径，原来的形状却可能一个也留不住。']} />}
      <details><summary>公式里，整圈为零体现在哪里？</summary>
        <p>把外半径记成 1，原模式可写成 <MathTex tex="J_2(ar)\cos(2\phi)\,c(t)" />。对整圈和所有时刻，要求前面的径向因子为零。乙取第二个正根，支架半径取第一根除以第二根。</p>
        <p>这里只问旧模式能否原样保留。支架把膜的内外两片分别固定，还能产生新的振动。模型忽略支架厚度及张力变化。</p>
      </details>
    </Lesson>
  );
}

export function Ends() {
  const [p, set] = useLesson();
  const [message, show] = useState('');
  const [length, resize] = useState(1);
  const q = p.tipQuarter / 4, free = p.tipFree;
  const { height, slope, passes, order } = tipTest(q, free);
  function record() {
    if (q === 0) { show('整根弦处处是零。换一条真的能振动的形状。'); return; }
    if (!order) {
      show(free ? '看末端那小段切线。自由滑环不提供竖直拉力，弦离开滑环时必须水平。' : '右端的圆点还没有落在零线上。试着改变半波数，看看它什么时候穿过零。'); return;
    }
    if (order > 2) { show('这条也合格。试着减少半波数，先找出排在它前面的两条。'); return; }
    const index = (free ? 2 : 0) + order - 1;
    set({ tipsFound: withCell(p.tipsFound, index, true) });
    show(`${q} 段半波通过了${free ? '水平' : '高度为零'}检查。`);
  }
  const fixedReady = p.tipsFound.slice(0, 2).every(Boolean);
  return (
    <Lesson title="把右端从钉子换成滑环，原来的形状还行吗？"
      intro="先把圆膜换成一根均匀、绷紧的弦。左端钉死，右端有两种装法。从零线鼓起又回到零线算一段半波。试着给每种装法各找出最先合格的两条曲线。"
      bench={<>
        <Choices compact label="弦的右端" value={+free} options={['右端钉死', '右端自由滑动']}
          onChange={v => { show(''); set({ tipFree: !!v }); }} />
        <Profile name={`${q} 段半波，右端高度 ${fmt(height)}，斜率 ${fmt(slope)}`}
          wave={u => stringShape(q, u)} ends={free ? 'free' : 'fixed'} slope={slope} valid={passes}
          legend={['待检验的弦形']} left="固定" right={free ? '自由滑环' : '固定'} />
        <Slider label="弦上放几段半波" max={12} value={p.tipQuarter} valueText={String(q)} onChange={tipQuarter => { show(''); set({ tipQuarter }); }} />
        <div className="ds-evidence">
          <div className={free ? '' : passes ? 'ds-green' : 'ds-red'}>右端高度{!free && ' · 要等于 0'}<strong>{fmt(height)}</strong></div>
          <div className={!free ? '' : passes ? 'ds-green' : 'ds-red'}>右端斜率{free && ' · 要等于 0'}<strong>{fmt(slope)}</strong></div>
        </div>
        <div className="ds-line"><span className="ds-small">只记最前两种非零形状</span>
          <button type="button" className="ds-btn primary" onClick={record}>检查并记下</button>
        </div>
        {message && <Feedback tone={passes ? 'good' : 'retry'}>{message}</Feedback>}
        <div className="a3-found">
          <span>固定</span><Collected labels={['1 段', '2 段']} found={p.tipsFound.slice(0, 2)} />
          <span>自由</span><Collected labels={['0.5 段', '1.5 段']} found={p.tipsFound.slice(2)} />
        </div>
      </>}>
      <h2>先看右端究竟被限制了什么</h2>
      <p><b>钉死。</b>钉子能提供支撑，弦可以斜着拉它。圆点不能上下动，所以检查端点的高度。</p>
      <p><b>自由。</b>一只极轻的滑环套在光滑竖杆上，能上下移动。弦如果斜着拉，环就受到竖直拉力。忽略环的质量时，弦在这里必须水平。图中短线标出这个方向。</p>
      <p className="ds-small">每条候选都从正弦曲线上截取。先检查整条空间形状，合格后才让它随时间振动。</p>
      {fixedReady && !p.tipsFound.slice(2).every(Boolean) && <Feedback>保持半波数不动，切换两种装法。原来高度为零的位置，斜率也为零吗？</Feedback>}
      {p.tipsFound.every(Boolean) && <Question title="不用再拖，下一对各能放几段半波？"
        label="预测第三种形状" options={['固定 3，自由 3', '固定 2.5，自由 3', '固定 3，自由 2.5']}
        value={p.tipRule} choose={tipRule => set({ tipRule })} answer={2}
        responses={['让滑环处落到零线，切线还水平吗？', '先画满两段，再多画半段，右端正好到峰顶。哪种装法允许它？', '一个找过零点，一个找峰或谷。每次再添一段半波，都能再次合格。连续可调的曲线，留下了一列分开的选择，这叫离散谱。']} />}
      <details><summary>为什么只试正弦？弦变长又会怎样？</summary>
        <p>要找能整体乘同一个数来振动的形状，弦的运动方程要求 <MathTex tex="-X''=k^2X" />。左端钉住排除了余弦项。剩下 <MathTex tex="X(x)=\sin(q\pi x/L)" />，q 表示半波数，图中横坐标是 x/L。</p>
        <p>固定端要求 <MathTex tex="\sin(q\pi)=0" />。换成自由端，就要 <MathTex tex="q\pi\cos(q\pi)=0" />。q 为零只会给出零曲线。选中的波数 <MathTex tex="k=q\pi/L" /> 决定无损弦的频率 <MathTex tex="f=cq/(2L)" />，c 是波速。</p>
        <Slider label="弦长 L（米）" min={1} max={4} step={.5} value={length} onChange={resize} />
        <p>保持波速每秒 2 米，当前装法最低三个频率为 {tuple([1, 2, 3].map(n => (n - (free ? .5 : 0)) / length))} 赫兹。有限长度下仍是分开的。</p>
      </details>
    </Lesson>
  );
}

function Beads() {
  const [pair, place] = useState(PLUCK);
  const [guess, predict] = useState(-1);
  const [x, y] = pair;
  const { pull, zero, factor } = beadBalance(x, y);
  const shown = guess !== -1;
  const height = (value: number) => 92 - value * 22;
  const change = (v: number[]) => { place(v); predict(-1); };
  return (
    <details className="ds-challenge">
      <summary>放手时发生了什么？只用加减法，算两颗珠子受到的拉力</summary>
      <p>先把弦简化成四个位置。两头固定，中间各穿一颗一样重的小珠子。只许上下动，水平间隔相等、张力相同，振动很小。选好单位后，每个邻居给珠子的竖直拉力就等于“邻居的高度减去自己的高度”。</p>
      <div className="ds-stage a2-stage">
        <div className="ds-stack">
          <div className="ds-line">
            {[PLUCK, [2, 2], [2, -2]].map((v, i) =>
              <button type="button" className="ds-btn" key={i} onClick={() => change(v)}>{['原来的 (3, 1)', '同向等高', '反向等高'][i]}</button>)}
          </div>
          <figure className="a3-chart">
            <figcaption className="ds-legend"><span className="ds-blue">放手前的形状</span></figcaption>
            <svg viewBox="0 0 360 195" role="img" aria-label={`固定两端，珠子高度 ${tuple(pair)}${shown ? '，合力 ' + tuple(pull) : ''}`}>
              <path d="M12 92H348" stroke="#7e94b6" strokeDasharray="4 3" />
              <path d={`M18 92L126 ${height(x)}L234 ${height(y)}L342 92`} fill="none" stroke={blue} strokeWidth="2.5" />
              {[0, x, y, 0].map((v, i) => <g key={i} transform={`translate(${18 + i * 108} ${height(v)})`}>
                <circle r={i === 0 || i === 3 ? 5 : 7} fill={i === 0 || i === 3 ? '#526480' : blue} />
                <text x="-11" y="-10" fill={blue}>{fmt(v)}</text>
                {shown && !!pull[i - 1] && <g transform={`scale(1 ${-Math.sign(pull[i - 1])})`}>
                  <path d={`M0 7V${8 + 11 * Math.abs(pull[i - 1])}l-4 -6m4 6l4 -6`} stroke={amber} strokeWidth="2.8" fill="none" />
                </g>}
              </g>)}
              <text x="180" y="188" textAnchor="middle" fill={amber}>{shown ? '橙色箭头是放手时的合力' : '先预测，再看合力方向'}</text>
            </svg>
          </figure>
          {['左珠高度', '右珠高度'].map((label, i) => <Slider key={label} label={label} min={-3} max={3} value={pair[i]}
            onChange={z => change(withCell(pair, i, z))} />)}
        </div>
        <div className="ds-stack">
          <h2>两颗珠子能按同一比例往回拉吗？</h2>
          <p>把左右两边的拉力相加，向上为正。先算左珠，再算右珠。看看能不能把两个高度都乘同一个数，得到各自的合力。</p>
          <div className="a2-formula">
            <p>左珠　[0 − ({fmt(x)})] + [{fmt(y)} − ({fmt(x)})] {shown && <b>= {fmt(pull[0])}</b>}</p>
            <p>右珠　[{fmt(x)} − ({fmt(y)})] + [0 − ({fmt(y)})] {shown && <b>= {fmt(pull[1])}</b>}</p>
          </div>
          {zero ? <Feedback>两颗珠子都在零线上，静止放手就不会动。先移开一颗。</Feedback> :
            <Choices compact label="两颗珠子的合力" value={guess} onChange={predict} options={['能共用一个倍数', '不能']} />}
          {shown && !zero && <Feedback tone={guess === +(factor === null) ? 'good' : 'retry'}>
            {factor === null
              ? `${tuple(pair)} 不能整体乘一个数变成 ${tuple(pull)}。两珠一放手，形状就会改变。试试同向等高和反向等高。`
              : `${tuple(pair)} 整体乘 ${fmt(factor)} 就得到 ${tuple(pull)}。把高度一起放大一倍，力也放大一倍，这种比例能保持下去。`}
          </Feedback>}
          {shown && <p>质量相同，力决定加速度。单独一个模式，空间形状乘上一个随时间变化的数就够了。加速度也要能写成这个形状乘同一个数，才不会有某处先跑偏。</p>}
        </div>
      </div>
      <details><summary>把珠子越穿越密，为什么会遇见正弦？</summary>
        <p>相邻位置间距记成 h。中间的高度是 X，左右邻居的高度分别记作 <MathTex tex="X_-=X(x-h)" /> 和 <MathTex tex="X_+=X(x+h)" />。把两边的高度差相加，再除以 h²。当 h 越来越小，就得到描述弯曲程度的二阶导数。</p>
        <MathTex display tex="\frac{X_--2X+X_+}{h^2}\to X''(x)" />
        <p>要让每处的回复加速度都与高度成同一比例，写成 <MathTex tex="X''=-k^2X" />。正弦和余弦恰好二次求导就回到自身的负倍数。再由两端的装法筛选 k。</p>
        <p>两颗珠子的模型只用来解释力与形状的关系。它的两种角频率之比是 1∶√3，连续均匀弦的前两种则是 1∶2。这里的负倍数联系高度和加速度，下一问才用相邻时刻的倍数判断增长或衰减。</p>
      </details>
    </details>
  );
}

function Motion({ seen, judged, onSeen }: { seen: boolean; judged: boolean; onSeen: () => void }) {
  const [mode, select] = useState(0);
  const [tick, seek] = useState(seen ? 12 : 0);
  const [playing, play] = useState(false);
  const amplitudes = [[2, 1], [2, 0], [0, 1]][mode];
  const orig = stringAt(0, amplitudes), now = stringAt(tick / 48, amplitudes);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (tick < 48) seek(tick + 1);
      else play(false);
    }, 90);
    return () => window.clearTimeout(timer);
  }, [playing, tick]);
  useEffect(() => {
    if (!seen && mode === 0 && tick === 12) onSeen();
  }, [seen, mode, tick, onSeen]);
  const jump = (v: number) => { play(false); seek(v); };
  return (
    <>
      <Choices compact label="让哪些模式振动" value={mode} onChange={select} options={['两种叠加', '只看第一种', '只看第二种']} />
      <Profile name={`两点从 ${tuple(orig.probes)} 到 ${tuple(now.probes)}`}
        wave={now.y} guide={orig.y} max={3.6} ends="fixed" valid legend={['此刻', '刚放手']}
        marks={[{ u: 1 / 3, label: '左测点' }, { u: 2 / 3, label: '右测点' }]} />
      <Slider label="时间 · T 是第一种的周期" max={48} value={tick} valueText={`${fmt(tick / 48)} T`} onChange={jump} />
      <div className="ds-line">
        <button type="button" className="ds-btn" onClick={() => { if (tick === 48) seek(0); play(!playing); }}>{playing ? '暂停' : '慢放一周期'}</button>
        <button type="button" className="ds-link" onClick={() => jump(0)}>刚放手</button>
        <button type="button" className="ds-link" onClick={() => { select(0); jump(12); }}>叠加 · 到 T/4</button>
      </div>
      <div className="ds-evidence">
        <div>第一、第二种各几份<strong>{tuple(now.amounts)}</strong></div>
        <div>左、右测点高度<strong>{tuple(now.probes)}</strong></div>
        <div>{judged ? <>起初整条曲线乘同一个数就能得到吗？<strong className={now.parallel ? 'ds-green' : 'ds-red'}>{now.parallel ? '能' : '不能'}</strong></> : <>刚放手时，左右测点是<strong>{tuple(orig.probes)}</strong></>}</div>
      </div>
    </>
  );
}

export function Pluck() {
  const [p, set] = useLesson();
  function check() {
    const ok = sameNumeric(p.pluckAmounts, [2, 1]);
    set({ pluckPassed: ok, firstPluck: p.firstPluck || `第一种 ${p.pluckAmounts[0]} 份，第二种 ${p.pluckAmounts[1]} 份。` });
    if (ok) return '';
    const [a, b] = p.pluckAmounts.map(Number);
    return `按你的份数，左右两点是 ${tuple([a + b, a - b])}。${a === 4 && b === 2 ? '你算出了读数，每根模板量自己还要得到 2。' : '左点把两份数相加，右点把它们相减。'}`;
  }
  return (
    <Lesson title="两头都贴住了，整条弦就能保持形状吗？"
      intro="把两端重新钉好。这次只用刚才找到的前两种形状，叠起来，静止放手。两支探头放在弦的三等分点，刚放手时读到 3 和 1。能看出里面藏着哪两份振动吗？"
      below={<Beads />} bench={p.pluckPassed ? <Motion seen={p.pluckSeen} judged={p.pluckGuess >= 0} onSeen={() => set({ pluckSeen: true })} /> : <>
        <Profile name="初始弦形，左、右两点分别为 3 和 1" wave={stringAt(0).y} max={3.6} ends="fixed" valid
          legend={['刚放手的形状']} marks={[{ u: 1 / 3, label: '3' }, { u: 2 / 3, label: '1' }]} />
        <div className="ds-cap">从左到右，每行是同两支探头的高度</div>
        <div className="a3-probes">
          <span>刚放手</span><Row values={PLUCK} tone="signal" />
          {STRING_TEMPLATES.map((v, i) => <div key={i}><span>{i ? '第二种 · 两段' : '第一种 · 一段'}</span><Cols entries={v.map(String)} tone="amber" /></div>)}
        </div>
        <p className="ds-small">给每条曲线的所有高度都除以它在左探头的高度。这样只改刻度，左边都变成 1。看右边，第一种和左边同高，第二种同样远却在零线下。</p>
      </>}>
      {!p.pluckPassed ? <>
        <h2>用第一幕的办法量一量</h2>
        <p>把两点的高度分别乘上模板的数再相加。用模板量自己得到多少？要用几份，才拼得回 3 和 1？</p>
        <TryNumbers labels={['第一种的份数', '第二种的份数']} values={p.pluckAmounts} edit={pluckAmounts => set({ pluckAmounts })}
          submit={check} text="拼好后再放手" hint={<p>两把尺子互相量都是零。第一把读到 3 + 1，第二把读到 3 − 1。读数还要除以一份的自测。</p>} />
      </> : <>
        <Feedback tone="good">同向有 (3 + 1) ÷ 2 = 2 份，反向有 (3 − 1) ÷ 2 = 1 份。先单独放手，再看两者叠加。</Feedback>
        <h2>在第一种振完四分之一圈时暂停</h2>
        <p>第二种每秒振动的次数是第一种的两倍。点“叠加 · 到 T/4”，对照刚放手时的读数。左边变成原来的几倍？用这个倍数预报右边，再和实测比。</p>
        {p.pluckSeen && <Question title="叠加到 T/4 时，两点能共用同一个倍数吗？" label="单一模式判据"
          options={['能，两头还在零线上', '不能，左边 3 变 −1，右边 1 仍是 1', '不能，所以这条弦形不可能出现']}
          value={p.pluckGuess} choose={pluckGuess => set({ pluckGuess })} answer={1}
          responses={['若左边乘了 −1/3，右边的 1 应该变成多少？', '这样的叠加完全可以出现。能一直用一个随时间变的份数描述的固定形状，才叫一个振动模式。接下来单独追踪一份，看看它怎样变小或变大。', '你刚看见它了。每种单独振动都符合条件，相加后仍符合条件，只是要用两个份数追踪。']} />}
        <button type="button" className="ds-link" onClick={() => set({ pluckPassed: false, pluckSeen: false, pluckGuess: -1, pluckAmounts: ['', ''] })}>重算两种份数</button>
      </>}
      <details><summary>两点够用的前提是什么？</summary>
        <p>这里事先只允许两个已知形状，各自在两点的读数组成一把尺，两把尺互相垂直且非零。两点就能区分这两份。</p>
        <p>如果还允许第三种 <MathTex tex="\sin(3\pi x/L)" />，它在这两点都为零。它再强也读不到。综合实验里，先检查探头能看见什么。</p>
      </details>
    </Lesson>
  );
}
