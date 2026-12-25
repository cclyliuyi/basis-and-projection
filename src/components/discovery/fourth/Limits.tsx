import { useMemo, useState } from 'react';
import { MathTex } from '../../MathTex';
import { BANDS, bandExperiment, calibrationTrial, camera, GAINS, LAMBDAS, spectralEnergy } from '../../../math/limitDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { BAND_PREDICTIONS, trainingBest } from '../../../state/act4Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { Collected, Lesson, Slider, useLesson } from '../second/Bench';
import { green, Question, samples, TryNumbers, tuple } from '../third/Tools';
import { Plot, Readings } from './Instruments';

export function Contrast() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const g = p.lightGain, gain = GAINS[g], bias = p.lightBias / 10, d = p.lightSwap ? -2 : 2;
  const m = camera(gain, d, bias), ready = p.lightTrials.every(Boolean);
  const capture = () => {
    if (g === 0 && Math.abs(p.lightBias) !== 2) return show('通透时，先把测量误差拨到一端。看直接倒推偏了多少。');
    if (g === 1 && m.z !== 0) return show('这档还有一点反差。试让读数的半差恰好变为 0，误差该朝哪边拨？');
    if (g === 2 && bias !== 0) return show('这次把仪器误差调回 0，看看镜头本身丢了什么。');
    show(''); set({ lightTrials: withCell(p.lightTrials, g, true) });
  };
  return <Lesson title="灯的左右明暗，到底是变淡了，还是消失了？"
    intro="把第三幕夜景里的两盏小灯简化成相邻两格。平均亮度始终是 5，我们只关心哪边更亮。这次约定半差 d = (左 − 右) ÷ 2。左边亮就记正，右边亮就记负。与四格照片的左右尺朝向相反，计算和还原要一起换号。"
    bench={<>
      <Choices label="交换两盏灯" compact options={['左亮', '右亮']} value={p.lightSwap} onChange={lightSwap => { show(''); set({ lightSwap }); }} />
      <div className="a3-duo"><div>真实亮度<Row values={m.original} /></div><div>相机读数<Row values={m.image} /></div></div>
      <Choices label="镜头传递半差的倍率" compact options={['全过 ×1', '微弱 ×0.1', '混匀 ×0']} value={g} onChange={lightGain => { show(''); set({ lightGain }); }} />
      <Slider label="半差读数的误差 e" min={-2} max={2} value={p.lightBias} valueText={fmt(bias, 1)} onChange={lightBias => { show(''); set({ lightBias }); }} />
      <Readings rows={[
        ['真实半差 d', fmt(d)], ['读到 z = 倍率 × d + e', fmt(m.z), 'blue'],
        ['直接除回去', m.reverse === null ? '不能除以 0' : fmt(m.reverse), 'amber'],
        ['倒推偏了多少', m.reverse === null ? '无唯一值' : fmt(Math.abs(m.reverse - d))],
      ]} />
      {!ready && <button type="button" className="ds-btn primary" onClick={capture}>记录这档的检验</button>}
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>试三次，找出差别</h2>
    <p>仪器对平均值读得准，对半差最多差 0.2。全过时把误差拨到一端。微弱时设法让两格读数一样。混匀时把误差归零，再交换左右灯。</p>
    <Collected labels={['全过仍有误差', '微弱能被盖住', '混匀丢掉方向']} found={p.lightTrials} />
    {p.lightTrials[1] && <p>左亮时 0.1 × 2 − 0.2 = 0，右亮时 0.1 × (−2) + 0.2 也等于 0。有误差时，两个相反结论都讲得通。</p>}
    {p.lightTrials[2] && <p>倍率为零时，哪怕测量完全准确也分不出左右。多画几格没用，得换一种测量，或给出可以核实的额外条件。</p>}
    {ready && !p.boundPassed && <>
      <h2>直接倒推，半差最多会错多少？</h2>
      <TryNumbers labels={['倍率 1', '倍率 0.1']} values={p.lightBound} edit={lightBound => set({ lightBound })} text="核对误差界"
        submit={() => {
          if (!sameNumeric(p.lightBound, [.2, 2])) return '还原时除以倍率，误差也跟着除以它。把最大误差 0.2 分别除一次。';
          set({ boundPassed: true }); return '';
        }} />
    </>}
    {p.boundPassed && <Feedback tone="good">从 0.2 到 2，误差也放大了十倍。弱方向在无噪时能恢复，零方向即使无噪也不行。下一步，试试有意少除一点。</Feedback>}
    <details><summary>把它和第三幕 SVD 连起来</summary>
      <p>相机保留平均，再给半差乘 σ。向量 (1, 1) 原样通过，(1, −1) 变成 σ 倍。把方向除以 √2 定成单位长度，奇异值就是 1 和 σ。真实镜头的方向和倍率可通过标定求得。</p>
    </details>
  </Lesson>;
}

export function Restore() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const held = p.trainingDone, index = p.damping;
  const result = calibrationTrial(LAMBDAS[index], held);
  const submit = () => {
    if (!held && p.firstDamping < 0) set({ firstDamping: index });
    if (!held && index !== trainingBest) return show(index === 0 ? '直接放大十倍，第二张本来一样亮，现在却差得很远。试着收一收。' : '收得太多，第一张的反差也赔进去了。和上一档比较。');
    if (held && index !== 0) return show('新图的 z 恰好是 0.1 × 3。这里有误差需要压低吗？');
    set(held ? { heldDone: true } : { trainingDone: true }); show('');
  };
  return <Lesson title="为了看得更准，要不要故意少放大一点？"
    intro="沿用只能传过十分之一半差的镜头。现在有两张已知原样的标定图，读数误差一正一负。用同一档去还原两张图，把两次半差的误差平方取平均，数值越小越好。"
    bench={<>
      <h2>{held ? '第 3 张 · 留作检验' : '第 1 和第 2 张 · 用来选档'}</h2>
      <Readings rows={[
        ['真实半差', tuple(result.truth)], ['带着误差读到的 z', tuple(result.measured)],
        ['按这一档复原', tuple(result.estimates), 'blue'], ['半差均方误差', fmt(result.risk, 5), 'amber'],
      ]} />
      <div>
        <p className="ds-cap">从直接除到逐渐收手 · 按一下换档</p>
        <div className="a4-dials" role="group" aria-label="复原档位">
          {LAMBDAS.map((v, i) => <button type="button" key={v} aria-pressed={i === index}
            onClick={() => { show(''); set({ damping: i, heldDone: false }); }}>
            <strong>×{fmt(.1 / (.01 + v))}</strong><small>λ={v}</small>
          </button>)}
        </div>
      </div>
      <div className="a4-loss" aria-label="复原误差的平方">
        {result.estimates.map((v, i) => <div key={i}>
          <span>第 {held ? 3 : i + 1} 张</span>
          <div><i style={{ width: (v - result.truth[i]) ** 2 / 8 * 100 + '%' }} /></div>
          <b>{fmt((v - result.truth[i]) ** 2, 4)}</b>
        </div>)}
      </div>
      <div className="ds-line">
        <button type="button" className="ds-btn primary" onClick={submit}>{held ? '提交新图最优档' : '提交标定最优档'}</button>
        {held && <button type="button" className="ds-link" onClick={() => { show(''); set({ trainingDone: false, heldDone: false }); }}>重做标定</button>}
      </div>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>{held ? '原来的好档位，还能赢吗？' : '别让一张图替另一张作决定'}</h2>
    {!held ? <>
      <p>第一张真实半差 2，第二张是 0。把 0.4 和 −0.2 都乘 10，得到 4 和 −2。分别错了 +2、−2，两张合算是 (2² + 2²) ÷ 2 = 4。换档时，留意哪一项改善，哪一项开始变坏。</p>
      <p className="a2-formula">若两张分别差 2 和 −2，平方后再平均就是 (4 + 4) ÷ 2 = 4。正负不会抵消。</p>
    </> : <>
      <Feedback tone="good">刚才 ×5 把 (0.4, −0.2) 变成 (2, −1)，两张的平均代价为 0.5，是四档里最低的。现在拆开一张碰巧没有噪声的新图。</Feedback>
      <p>请重新选出这张图误差最小的一档。能看到真值，是因为这里只在做标定和检验。</p>
    </>}
    {p.heldDone && <Question title="能把 ×10 写成万能设置吗？" label="复原承诺" value={p.dampingRule} choose={dampingRule => set({ dampingRule })} answer={1}
      options={['能，只有它能把弱信号放大', '不能，要看噪声、误差代价和新样本', '从两张图选出的 ×5 永远更稳妥']}
      responses={['在头两张图上，它把误差也放大十倍。', '把 λ 调大能抑制噪声，也会压低真实反差。要先约定看重哪种误差，再拿未用于调参的样本评价。这里的三张图只够做一次反例。', '第三张的真半差是 3，×5 只还原到 1.5。压低噪声有时也会抹掉信号。']} />}
    <details><summary>倍率从哪里来？配一次平方</summary>
      <p>让估计值 d 兼顾两件事，代回去要像读数，自己也别太大。把代价写成 <MathTex tex="(\sigma d-z)^2+\lambda d^2" />。展开后平方项系数是 σ²+λ，一次项是 −2σz。</p>
      <p>顶点在 <MathTex tex="\hat d=\sigma z/(\sigma^2+\lambda)" />。这里 σ=0.1。λ 越大，越偏向小反差。这叫 Tikhonov 正则化。若 σ=0 且 λ&gt;0，算出 0 只代表偏好，不能证明原来没有反差。</p>
    </details>
  </Lesson>;
}

const plans = ['原记录', '采得密', '听得久', '频带宽'];
const energyLabel = (level: number) => level < .00001 ? '不足 0.001%' :
  level > .99999 ? '超过 99.999%' : fmt(level * 100, 3) + '%';

function BandShape({ trial, selected, point }: {
  trial: ReturnType<typeof bandExperiment>; selected: number; point: (index: number) => void;
}) {
  const { fs, bandwidth, count, tapers, levels } = trial;
  const [view, change] = useState(0);
  const shape = tapers[selected];
  const power = useMemo(() => samples(256, t => spectralEnergy(shape, fs, (t - .5) * fs)), [shape, fs]);
  const peak = Math.ceil(10 * Math.max(...shape.map(Math.abs))) / 10;
  const edge = 256 * bandwidth / fs;
  return <div className="ds-stack ds-rule">
    <Slider label="查看第几条波形" min={1} max={count} value={selected + 1} onChange={v => point(v - 1)} />
    <Choices label="同一条记录的两种看法" value={view} compact options={['看这串数', '看能通过多少']} onChange={change} />
    {view === 0 ? <Plot label={`第 ${selected + 1} 条 · 样本平方和为 1`} values={shape} lo={-peak} hi={peak}
      dots={shape.map((_, j) => j)} ticks={[[0, '1'], [count / 2 - 1, String(count / 2)], [count - 1, `${count} 点`]]} /> :
      <Plot label="逐频投影 · 橙色面积是带内能量" values={power} hi={Math.ceil(10 * Math.max(...power)) / 10}
        ticks={[[0, String(-fs / 2)], [128 - edge, String(-bandwidth)], [128 + edge, String(bandwidth)], [256, `${fs / 2} Hz`]]}
        shadeEnergy={[128 - edge, 128 + edge]} />}
    <p className="ds-small">第 {selected + 1} 根柱子对应这 {count} 个数。{view === 0 ? '换到频谱看看，哪部分会被挡住？' :
      '整条曲线下面积是 1。换一条记录看橙色面积怎么变。'}落在带内的能量占<strong>{energyLabel(levels[selected])}</strong>。</p>
  </div>;
}

export function Band() {
  const [p, set] = useLesson();
  const i = p.bandPlan;
  const trials = useMemo(() => BANDS.map((_, j) => bandExperiment(j)), []);
  const b = trials[i];
  const [bar, point] = useState(3);
  const [threshold, change] = useState(90);
  const cut = threshold / 100;
  const kept = b.levels.filter(x => x >= cut).length;
  const ready = p.bandFound.every(Boolean);
  const selected = Math.min(bar, b.count - 1);
  return <Lesson title="多存一倍数字，能多听清一倍东西吗？"
    intro="把话筒接回录音机。我们只听一小段，接收器也只能通过一段频率。先听 1 秒，只收 −2 到 2 Hz，每秒存 16 点。现在能多存 16 点，应该采得更密，还是听得更久？"
    bench={<>
      {p.bandGuess >= 0 && <Choices label="改变记录条件" options={plans} value={i} compact onChange={bandPlan => {
        set({ bandPlan }); point(3); change(90);
      }} />}
      <Readings rows={[
        ['时长 × 每秒点数', `${b.time} × ${b.fs} = ${b.count} 点`],
        ['能通过的频带', `−${b.bandwidth} 至 ${b.bandwidth} Hz`],
      ]} />
      <figure>
        <figcaption className="ds-cap">每根柱子是一种独立的变化 · 带内能量占比</figcaption>
        <div className="a4-spectrum" role="group" aria-label="各个方向的集中率">
          <div style={{ bottom: threshold + '%' }} />
          {b.levels.map((v, j) => <button type="button" key={j} aria-pressed={selected === j} onClick={() => point(j)}
            aria-label={`第 ${j + 1} 个方向，占${energyLabel(v)}`}><i style={{ height: v * 100 + '%', background: v >= cut ? green : '#9caec7' }} /></button>)}
        </div>
        <p className="ds-small">点柱子查看它代表的波形。绿柱过线，最短的柱也留一条细线方便选取。</p>
      </figure>
      <Readings rows={[[`至少 ${threshold}% 通过`, `${kept} 个方向`, 'green'], ['所有比例相加', fmt(b.trace)]]} />
      {p.bandGuess >= 0 && !ready && <button type="button" className="ds-btn primary" disabled={p.bandFound[i]} onClick={() => {
        const bandFound = withCell(p.bandFound, i, true);
        set({ bandFound, bandPlan: bandFound.every(Boolean) ? i : bandFound.indexOf(false) });
      }}>{p.bandFound[i] ? '已记录，换一种条件' : '记录并比较'}</button>}
      {ready && <Slider label="怎样才算够集中" min={50} max={99} value={threshold} valueText={threshold + '%'} onChange={change} />}
      <BandShape trial={b} selected={selected} point={point} />
    </>}>
    <h2>怎样数“听清”的方向？</h2>
    <p>负频率是向反方向转的针。−2 到 2 Hz 两端相减，整段宽 4 Hz。下面每根柱子都问同一件事，一串数的能量有多大比例落在这段里？</p>
    <p>像第三幕找奇异向量，先给每条记录同样的能量。让第一条尽可能多地通过，再找与它垂直的第二条、第三条。先约定，能通过九成才算一条够用的方向。</p>
    <p>在原记录里比较第 1、4、8 根柱子。先看这串数，再切到频谱。它们的总能量相同，接收器留下的部分差多少？</p>
    <details><summary>从一串数，怎样算到一根柱子的高度？</summary>
      <p>沿用第二幕的转动指针。每秒采 fₛ 点，把第 n 点乘上转回去的指针，加起来，再取长度的平方。换成按 Hz 计算的密度，还要除以 fₛ。</p>
      <p><MathTex tex="P(f)=\frac1{f_s}\left|\sum_{n=0}^{N-1}x_n\,e^{-2\pi i f n/f_s}\right|^2" /></p>
      <p>横轴从 −fₛ/2 到 fₛ/2。全段面积等于样本平方和 1。只积 −W 到 W 的部分，就得到这一根柱子的高度。纵轴随记录调整，比较时看面积比例。</p>
    </details>
    {p.bandGuess < 0 ? <>
      <p>哪种办法更有用？先选，再试。</p>
      <Choices label="先猜怎样增加方向" options={BAND_PREDICTIONS} value={-1} onChange={bandGuess => set({ bandGuess })} />
    </> : <>
      <p>你先选“{BAND_PREDICTIONS[p.bandGuess]}”。记下四组结果，尤其要比较同为 32 点的两行。</p>
      <div className="a4-table">{['方案', '点数', '过九成', '比例和', ...BANDS.flatMap((plan, j) => [plans[j], plan.fs * plan.time,
        p.bandFound[j] ? trials[j].levels.filter(v => v >= .9).length : '—', p.bandFound[j] ? 2 * plan.bandwidth * plan.time : '—'])].map((v, j) => <span key={j}>{v}</span>)}</div>
    </>}
    {ready && <>
      <Question title="为什么听久和放宽频带都有用？" label="有效自由度" value={p.bandRule} choose={bandRule => set({ bandRule })} answer={2}
        options={['点数越多，方向一定越多', '2WT 永远是过九成的整数个数', '时间或频带加倍，都让集中率的总和加倍']}
        responses={['原记录和采得密分别有 16 和 32 点，却同样只有 3 个方向通过九成。', '拖动门槛看看。过线的个数会变，比例和不变。', '全带宽是 2W，时长为 T，比例和正是 2WT。柱子从接近 1 跌到接近 0 时，它能估计有效方向的个数。要说多少个够用，还得约定门槛、噪声和任务。']} />
      {p.bandRule === 2 && <p>回到第一行，把全部柱高相加是 4。可数一数高过九成线的，只有 3 根。很多截不足九成的小段加起来也占份额。把门槛往下拉，哪一个数会变？</p>}
      <p>多听一秒有时很划算。可如果你要知道鼓槌在哪一瞬落下，听得越久也越好吗？</p>
    </>}
    <details><summary>为什么集中率加起来恰好是 2WT？</summary>
      <p>把 N 点记录在区间外补零，用每秒 fₛ 点对应的离散频率。第 n 个单位脉冲的频谱幅度恒为 1，通带占整个频率周期的 2W/fₛ。N 个脉冲加起来就是 2NW/fₛ。</p>
      <p>正交换基不改变这个和，也就是矩阵的迹。换到最集中的正交基 DPSS 后，每根柱子恰是一个特征值。N/fₛ = T。这说的是能量集中程度，不保证能把任意两种声音分开。</p>
    </details>
  </Lesson>;
}
