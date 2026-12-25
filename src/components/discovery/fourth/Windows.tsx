import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { CLICK_AT, gaussianWindow, RATE, SIZES, windowTrial } from '../../../math/limitDiscovery';
import { PULSE_PREDICTIONS } from '../../../state/act4Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, withCell } from '../Elements';
import { Collected, Lesson, Slider, useLesson } from '../second/Bench';
import { Question, samples } from '../third/Tools';
import { Plot, Readings } from './Instruments';

function PhaseCircle({ trial: { arrows, average, leak } }: { trial: ReturnType<typeof windowTrial> }) {
  const x = (v: number) => 62 * v, y = (v: number) => -62 * v;
  return <figure className="a4-circle">
    <svg viewBox="-72 -72 144 144" role="img" aria-label={`${arrows.length} 个方向平均后长度 ${fmt(leak, 4)}`}>
      <circle r="62" fill="white" stroke="#c4d3e8" />
      <path d="M-67 0H67 M0-67V67" stroke="#d1dceb" />
      {arrows.map((a, i) => <g key={i}>
        <line x2={x(a.x)} y2={y(a.y)} stroke="#b5cdee" strokeWidth=".9" />
        <circle cx={x(a.x)} cy={y(a.y)} r="2.7" fill="var(--ds-blue)" />
      </g>)}
      <line x2={x(average.x)} y2={y(average.y)} stroke="var(--ds-amber)" strokeWidth="3" />
      <circle cx={x(average.x)} cy={y(average.y)} r="4.5" fill="var(--ds-amber)" stroke="white" />
    </svg>
    <figcaption>
      <strong>换到 10 Hz 尺上看</strong>
      <p>每一拍的方向落在一个蓝点上。橙点是这 {arrows.length} 个点的平均位置。</p>
      <p>{leak ? '只移窗，整簇一起转。要把橙点送到圆心，该改什么？' :
        arrows.length === 32 ? '每个点正对面都有搭档，平均后恰好落在圆心。' : '绕了两圈，每个蓝点都被走过两次，仍然抵消。'}</p>
      <strong className="ds-amber">离圆心 {fmt(leak, 4)}</strong>
    </figcaption>
  </figure>;
}

export function WindowProbe() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const n = SIZES[p.sliceLength], start = p.sliceStart;
  const w = windowTrial(n, start);
  const needed = p.sliceFound.indexOf(false);
  const check = () => {
    if (needed === 0 && (n !== 8 || !w.hasClick)) return show('先选最短的窗，移到第 32 点落在橙色里。');
    if (needed === 1 && (n !== 8 || w.hasClick)) return show('保持 8 点，把窗挪到恰好漏掉第 32 点的位置。第 32 点在右边界时已经不在窗里。');
    if (needed === 2 && w.leak > 0) return show('看第二幅图 10 Hz 处。窗里相差不到一整圈，还没有完全抵消。');
    if (needed === 2 && n > 32) return show('确实不串了。再短一档也可以吗？');
    show(''); set({ sliceFound: withCell(p.sliceFound, needed, true) });
  };
  const tasks = ['让 8 点窗装进这一声', '把 8 点窗挪到听不见', '找最短的不串音窗'];
  return <Lesson title="听清哪一声，和听清哪一刻，能用同一扇窗吗？"
    intro="礼堂做两次校准。第一次只有第 32 点响了一下。第二次只有稳定的 8 Hz 振动。两次都每秒记 64 点，用同一段橙色时间去看。先让窗变短、移开，再拉长。"
    bench={<>
      <Choices label="时间窗长度" compact options={SIZES.map(s => s + ' 点')} value={p.sliceLength} onChange={sliceLength => {
        const length = SIZES[sliceLength]; show(''); set({ sliceLength, sliceStart: (RATE - length) / 2 });
      }} />
      <Plot label="第一段 · 短响在第 32 点" values={samples(64, t => Number(t * RATE === CLICK_AT))}
        ticks={[[0, '0'], [16, '16'], [32, '32'], [48, '48'], [64, '64']]} dots={[32]} band={[start, start + n]} />
      {n < RATE ? <Slider label="把窗的起点移到" max={RATE - n} value={start} valueText={`第 ${start} 点`}
        onChange={sliceStart => { show(''); set({ sliceStart }); }} /> : <p>满一秒的窗已经占了整段。</p>}
      <Readings rows={[[`第 ${start} 至 ${start + n - 1} 点`, w.hasClick ? '有一声' : '没听到', w.hasClick ? 'green' : 'amber']]} />
      <Plot label="第二段 · 每把频率尺读到的相对幅度" values={samples(160, t => w.projection(8 + 8 * t))}
        dots={[0, 40]} ticks={[[0, '8 Hz'], [40, '10'], [80, '12'], [120, '14'], [160, '16']]} lineAt={40} />
      <Readings rows={[[`8 Hz 尺读 1，10 Hz 尺读`, fmt(w.leak, 4), 'blue'], ['窗内两根指针相差', `${fmt(w.gap)} 圈`]]} />
    </>}>
    <h2>短响只问有无，频率要防串音</h2>
    <p>第一段只报“这段里响过”。若听到了，可能发生在窗内任一点。第二段分别拿 8、10 Hz 两根旋转的指针去量同一个 8 Hz 信号。真正的 8 Hz 那把读 1，另一把最好读 0。</p>
    {needed >= 0 && <div className="ds-stack a2-formula">
      <strong>第 {needed + 1} 步　{tasks[needed]}</strong>
      <p>{['先记住 10 Hz 那把尺读了多少。', '只移动位置，观察有没有响和串音读数各自怎么变。', '改窗的长度。哪一档开始让 10 Hz 的读数归零？'][needed]}</p>
      <button type="button" className="ds-btn primary" onClick={check}>记录这一试</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </div>}
    <Collected labels={['短窗听到', '移开漏听', '两尺正交']} found={p.sliceFound} />
    <PhaseCircle trial={w} />
    {needed === -1 && <>
      <Feedback tone="good">8 点只占 ⅛ 秒，10 Hz 那把尺误读到约 0.9。32 点占半秒，两根指针刚好多转一圈，正负抵消。但若只报一次“响过”，时间范围也从 8 点扩到 32 点。</Feedback>
      <Question title="只把频谱的绘图点加密呢？" label="补零能否缩窗" value={p.sliceRule} choose={sliceRule => set({ sliceRule })} answer={1}
        options={['能让短窗里的两根指针正交', '曲线更细，10 Hz 处的投影仍一样', '原本的短响也被拉长了']}
        responses={['这两根指针的相对转速仍是每秒 2 圈。多画刻度，不会多转半步。', '这和把弦分成更多段很像。把没测过的地方补零，能多算几个频点，却没有让有效观察变长。换个更圆滑的窗，有没有办法两边都无限缩小？', '显示方式改变不了发生过的那一声。']} />
    </>}
    <details><summary>10 Hz 的读数到底怎么算？</summary>
      <p>把第二幕的复指数投影放进窗里。这里用复信号做单音校准。跟着 10 Hz 尺转，8 Hz 信号每秒相对倒退 2 圈。每拍就往回走 1/32 圈，得到上面那一串蓝点。</p>
      <p><MathTex tex="\left|\frac1N\sum_{n=s}^{s+N-1} e^{2\pi i(8-10)n/64}\right|" />。起点 s 改变总相位，不改长度。N=32 时恰好绕满一圈。只有这一对频率恰好正交，不表示半秒能分清任意两音。</p>
      <p>第一段的定位只用单窗有无报告。保存原始时刻或用多个窗扫描还可以缩小范围。下一步讨论的是同一把分析尺本身的宽度。</p>
    </details>
  </Lesson>;
}

export function Squeeze() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const g = gaussianWindow(p.pulseMs), time = p.pulseMs <= 40, freq = g.df <= 1;
  const collect = () => {
    if (!time && !freq) return show('这一档两边都超出要求。朝两端分别试一次。');
    show(''); set({ pulseFound: withCell(p.pulseFound, time ? 0 : 1, true) });
  };
  const ready = p.pulseFound.every(Boolean);
  return <Lesson title="能不能造一把两头都看得很细的尺？"
    intro="换掉硬切的矩形窗，用中间重、两头渐轻的圆滑小包。希望它在时间上只摊开 40 毫秒以内，在频率上只摊开 1 Hz 以内。先想好怎样给“摊得多开”一个数。"
    bench={<>
      <Plot label={`时间 · Δt = ${p.pulseMs} 毫秒`} values={samples(240, t => g.timePower(.6 * (t - .5)))}
        ticks={[[0, '−300'], [60, '−150'], [120, '0 ms'], [180, '150'], [240, '300']]} band={[120 - 400 * g.dt, 120 + 400 * g.dt]} />
      <Slider label="时间标准差" min={10} max={160} step={10} value={p.pulseMs} valueText={p.pulseMs + ' ms'} onChange={pulseMs => { show(''); set({ pulseMs }); }} />
      <Plot label={`频率 · Δf ≈ ${fmt(g.df)} Hz`} values={samples(240, t => g.freqPower(30 * (t - .5)))}
        ticks={[[0, '−15'], [60, '−7.5'], [120, '0 Hz'], [180, '7.5'], [240, '15']]} band={[120 - 8 * g.df, 120 + 8 * g.df]} />
      <p className="ds-small">两图分别把峰值标成 1，横轴固定。橙色是中心两边各一个标准差，钟形曲线还会向图外延伸。</p>
      <Readings rows={[['时间 ≤ 40 ms', time ? '满足' : '超出', time ? 'green' : 'amber'], ['频率 ≤ 1 Hz', freq ? '满足' : '超出', freq ? 'green' : 'amber']]} />
    </>}>
    <h2>两边的能量离中心多远？</h2>
    <p>假设能量一半在中心前 20 毫秒，一半在中心后 20 毫秒。直接平均正负距离会得 0。先平方再平均，最后开方，得到 √[(20² + 20²) ÷ 2] = 20 毫秒。</p>
    <p>能量多的地方多算些，能量少的少算些。这种宽度叫能量分布的标准差。频率也照样量。换算时，1 毫秒 = 0.001 秒。</p>
    <h2>把一个要求做得非常好，另一个呢？</h2>
    {p.pulseGuess < 0 ? <>
      <p>先猜，同一把尺能同时过关吗？</p>
      <Choices label="两个宽度能否同时满足" options={PULSE_PREDICTIONS} value={-1} onChange={pulseGuess => set({ pulseGuess })} />
    </> : <>
      <p>你先猜“{PULSE_PREDICTIONS[p.pulseGuess]}”。分别找到一次时间合格、一次频率合格。每次都把毫秒换成秒，再把两个宽度相乘。</p>
      <div className="a2-formula ds-equation">{fmt(g.dt)} × {fmt(g.df, 4)} ≈ {fmt(g.dt * g.df, 5)}</div>
      <Collected labels={['时间合格', '频率合格']} found={p.pulseFound} />
      {!ready && <button type="button" className="ds-btn primary" onClick={collect}>记下合格的一边</button>}
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}
    {ready && <>
      <p>这把尺叫<strong>高斯窗</strong>。它在时间上缩到一半，频率上恰好加倍。换一把别的尺能赢吗？看看两种宽度相乘，最小能到多少。</p>
      <div className="a2-formula">
        <MathTex tex="\Delta t\,\Delta f\ \geq\ \frac{1}{4\pi}\ \approx\ 0.07958" />
        <p>适用于非零有限能量的连续时间窗，这里两边按能量标准差计。用角频率 ω = 2πf，右边就是 ½。高斯窗已经取到了等号。</p>
      </div>
      <Question title="40 毫秒和 1 Hz 能同时做到吗？" label="窗口预算" value={p.pulseRule} choose={pulseRule => set({ pulseRule })} answer={0}
        options={['不能，乘积最多 0.04，低于下界', '能，40 乘 1 大于下界', '改用小波就能突破这条界']}
        responses={['可以分工。短尺找敲击，长尺看慢变化。下一步用最简单的加减法，造一组会改变长度和位置的尺。', '毫秒先除以 1000。0.04 秒乘 1 Hz 只有 0.04。', '小波可以用许多把不同宽度的尺。任何一把符合条件的尺都还受同一条界约束。']} />
    </>}
    <details><summary>为什么会有下界？把推导读成三句话</summary>
      <p>先把能量归一到 1，并把时间、频率中心都移到零。离中心越远，t 倍乘的权重越大，所以 <MathTex tex="\|t g\|_2=\Delta t" />。</p>
      <p>转得快的波求导后放大得多。由傅里叶变换保能量，<MathTex tex="\|g'\|_2=2\pi\Delta f" />。</p>
      <p>对光滑且衰减足够快的窗，把 <MathTex tex="t|g|^2" /> 的导数积起来，端点为零，得到 <MathTex tex="2\,\mathrm{Re}\langle tg,g'\rangle=-1" />。两根向量的内积大小不超过长度之积，合起来就是上面的界。矩形窗硬切，理想频率二阶矩发散，不能拿上一页的第一处零点代替标准差。</p>
    </details>
  </Lesson>;
}
