import { useMemo, useState } from 'react';
import { highestPassing, IMPACT_METHODS, impactRun, radarSlice, RATES, requiredRate, requiredSweep, ringCamera, ringWitness, RING_PROBES, SWEEPS } from '../../../math/act4Transfer';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { fmt, NumberPair } from '../ActOneElements';
import { Collected, Lesson, useLesson } from '../second/Bench';
import { Question, TryNumbers, tuple } from '../third/Tools';
import { Plot, Readings } from './Instruments';

export function Radar() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const width = SWEEPS[p.radarWidth], rate = RATES[p.radarRate];
  const m = radarSlice(width, p.radarFine), n = m.data.length - 1;
  const ready = p.radarGrids.every(Boolean);
  const test = () => {
    if (!ready) {
      if (p.radarWidth !== 0) return show('先留在 100 MHz，只改变网格。一次只改一个条件才能看清原因。');
      const radarGrids = withCell(p.radarGrids, Number(p.radarFine), true);
      show(''); set({ radarGrids, radarFine: radarGrids.every(Boolean) || !p.radarFine }); return;
    }
    if (!p.firstRadar) set({ firstRadar: `每秒 ${rate} 次，带宽 ${width} MHz。` });
    if (p.radarRate !== requiredRate) return show(p.radarRate < requiredRate ? '每秒 8 次，刚好可能次次踩在 4 Hz 的过零点。' : '采样能用。但想避开临界情况，还有更省的整档。');
    if (p.radarWidth !== requiredSweep) return show(!m.passes ? '比较的不是图片像素数。看中点比靶位低了百分之几，试增大扫频带宽。' : '满足凹陷要求了，再试试前一档也能不能过线。');
    show(''); set({ radarPassed: true });
  };
  return <Lesson title="验车第一站。加密雷达图，能分清两块反射板吗？"
    intro="第四幕综合实验。标定场上，两块等强反射板在同一方向，距离分别为 22 m 和 22.75 m。车载软件建议把距离网格画密六倍。先核对这项建议，再用尽量低的两档硬件设置通过验收。"
    bench={<>
      <Plot label="距离切片 · 两块板的平均功率之和" values={m.data} hi={2}
        ticks={[[n / 8, '21.25'], [3 * n / 8, '22'], [5 * n / 8, '22.75'], [7 * n / 8, '23.5 m']]}
        lineAt={n / 2} dots={m.data.map((_, i) => i)} />
      <Choices label="距离显示网格" compact options={['9 个绘图点', '49 个绘图点']} value={Number(p.radarFine)}
        onChange={v => { show(''); set({ radarFine: !!v }); }} />
      <Readings rows={[
        ['距离刻度 150 ÷ B', fmt(m.width) + ' m'],
        ['中点功率 / 靶位功率', fmt(m.center) + ' / ' + fmt(m.target)],
        [m.dip >= 0 ? '中点低了' : '中点反而高了', fmt(Math.abs(m.dip) * 100, 1) + '%', m.passes ? 'green' : 'amber'],
      ]} />
      <div><p className="ds-cap">扫频带宽 B · MHz</p>
        <Choices label="扫频带宽" compact options={SWEEPS.map(String)} value={p.radarWidth} onChange={radarWidth => { show(''); set({ radarWidth, radarPassed: false }); }} /></div>
      {ready && <div><p className="ds-cap">慢变化 · 每秒记录几次</p>
        <Choices label="记录速率" compact options={RATES.map(String)} value={p.radarRate} onChange={radarRate => { show(''); set({ radarRate, radarPassed: false }); }} /></div>}
      <button type="button" className="ds-btn primary" onClick={test}>{ready ? '提交两项最低合格档' : '记录此时的功率比'}</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>先判断哪个旋钮真的在测量</h2>
    <p>把带宽固定在 100 MHz。分别记录粗网格、细网格的中点和靶位功率比。两张图都在这三个位置取值，比较不靠目测。</p>
    <Collected labels={['粗网格', '细网格']} found={p.radarGrids} />
    {ready && <>
      <Feedback>间隔从 0.375 m 变为 0.0625 m，中点却仍比靶位高约 15.4%。格子变细不等于测得更细。</Feedback>
      <h2>按两条要求分别选最低档</h2>
      <p><b>看开两块板。</b>规定中点功率至少比靶位低 35%。假如靶位读 100，中点就必须不超过 65。增大带宽，看看这个比值怎么变。</p>
      <p><b>跟上慢起伏。</b>靶位功率随时间的变化已滤到最高 4 Hz，允许任意初相。每秒等间隔记几次，能稳妥避开临界情况？</p>
    </>}
    {p.radarPassed && <Feedback tone="good">选每秒 10 次、300 MHz。这一档距离刻度 0.5 m，中点低约 82.8%。上一档虽有 0.75 m 刻度，中点却只低约 18.9%。标称刻度和本次的判据是两件事。</Feedback>}
    <details><summary>为什么表上有两个不同的 Hz？</summary>
      <p>4 Hz 指多次扫描之间，功率随时间起伏的快慢。B 是一次扫频覆盖多宽，影响回波延迟的区分。往返路程除以 2，得到常用的距离尺度 c/(2B)，取 c ≈ 3×10⁸ m/s，B 用 MHz 时就是 150/B 米。例如 100 MHz 表示每秒一亿次，三亿除以两亿，得到 1.5 米。这给出尺度，能否验收仍要对照功率比。</p>
      <p>这里模拟理想矩形频带下两个非相干点的平均功率，各自用 sinc²((r−靶距)/距离尺度) 表示。35% 是本题自定的验收标准。真实系统还要看相位、窗、噪声与相对强弱。进阶热图用另一组距离和角度。</p>
    </details>
  </Lesson>;
}

export function RoadSign() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const values = p.ringValues, preview = values.every(v => !!v.trim() && +v >= 0 && +v <= 10);
  const inspect = () => {
    if (!p.firstRing) set({ firstRing: `(${values.join(', ')})` });
    const problem = ringWitness(values);
    show(problem);
    if (!problem) set({ ringPassed: true });
  };
  return <Lesson title="验车第二站。路标上真的没有亮格吗？"
    intro="环形路标有四个扇区，按顺时针展开。镜头每次正好把相邻两格等量混合，最后一格和第一格也相邻。四次读数全是 5。AI 给出一张均匀的灰图，声称没有一格亮到 8。"
    bench={<>
      <h2>拿一张不同的图来挑战它</h2>
      <p className="ds-cap">甲 · AI 补出的图</p>
      <Row values={[5, 5, 5, 5]} />
      {!p.ringPassed && <form className="ds-stack" onSubmit={e => { e.preventDefault(); inspect(); }}>
        <p>乙 · 每格填 0 至 10 的整数，至少一格达到 8。</p>
        <NumberPair labels={['第 1 格', '第 2 格', '第 3 格', '第 4 格']} value={values} onChange={ringValues => { show(''); set({ ringValues }); }} />
        {preview && <><Row values={values.map(Number)} />
          <Readings rows={[[ '相邻均值 · 12、23、34、41', tuple(ringCamera(values.map(Number))) ]]} /></>}
        <button type="submit" className="ds-btn primary">把乙送过同一镜头</button>
        {issue && <Feedback tone="retry">{issue}</Feedback>}
      </form>}
      {p.ringPassed && <>
        <p className="ds-cap">乙 · 你造出的图</p>
        <Row values={values.map(Number)} />
        <Readings rows={[[ '两张图送进相机都得到', '(5, 5, 5, 5)' ], ['两图逐格相减 · 乙减甲', tuple(values.map(v => +v - 5)), 'amber']]} />
        <button className="ds-link" type="button" onClick={() => set({ ringPassed: false, ringSolved: false, ringProbe: -1, ringMissing: ['', ''] })}>再造一张图</button>
      </>}
    </>}>
    {!p.ringPassed ? <>
      <h2>先别问哪张图更像真的</h2>
      <p>要推翻“肯定没有”，只要造出一张经过同一镜头也得到四个 5、却有亮格的图。四个数都测到了，为什么还可能漏掉一种变化？</p>
      <details><summary>给一点提示</summary><p>第一格先放 8。与它相邻的两格各要填多少，才能保持均值 5？沿环走一圈。</p></details>
    </> : <>
      <Feedback tone="good">你的差图一正一负，每对相加都抵消。这个方向的奇异值为 0。锐化或正则化可以选出一张候选图，无法从这四个数证明哪张是真的。</Feedback>
      <h2>只能多取一个数，怎样补测？</h2>
      <Choices label="路标补测" options={RING_PROBES} value={p.ringProbe} onChange={ringProbe => set({ ringProbe, ringSolved: false })} />
      {p.ringProbe !== -1 && p.ringProbe !== 1 && <Feedback tone="retry">把这把尺放到甲、乙两图上，仍然都读 5。找一把不会把正负抵消的尺。</Feedback>}
      {p.ringProbe === 1 && !p.ringSolved && <>
        <p>新镜头报告第 1、3 格的均值为 9。原来的四个相邻均值都是 5。算出真实路标的前两格。</p>
        <TryNumbers labels={['实物第 1 格', '实物第 2 格']} values={p.ringMissing} edit={ringMissing => set({ ringMissing })} text="检查实物"
          submit={() => {
            if (!sameNumeric(p.ringMissing, [9, 1])) return '第 1、3 格各自与第 2 格相加都是 10，所以它们相等。';
            set({ ringSolved: true }); return '';
          }} />
      </>}
      {p.ringSolved && <><Row values={[9, 1, 9, 1]} /><Feedback tone="good">新尺只量同号那一边。原读数迫使第 1、3 格相等，第 2、4 格也相等。现在才能确认有两格亮到 9。</Feedback></>}
    </>}
  </Lesson>;
}

export function Impact() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const k = p.impactPlan;
  const trials = useMemo(() => [impactRun(0, k), impactRun(1, k)], [k]);
  const stage = Number(p.impactChecked), m = trials[stage];
  const [noisy, display] = useState(false);
  const check = () => {
    if (p.impactFirst < 0) set({ impactFirst: k });
    const best = highestPassing(stage ? [0, 1] : [0]);
    if (!trials.slice(0, stage + 1).every(t => t.pass)) return show('核对峰高和整段误差。两项都要过线，不能只凭看起来平滑。');
    if (k !== best) return show('这一档通过了。按本次的要求，再试试更高的 Haar 阈值，直到不能同时过线。');
    show(''); display(false); set(stage ? { impactPassed: true } : { impactChecked: true });
  };
  return <Lesson title="验车第三站。晚一拍压过减速带，还能认出来吗？"
    intro="同一段 128 点加速度记录，既要压低噪声，又得保留短促的冲击。标定台有干净的参考记录。整段均方根误差不能超过 0.12，最高峰要保住至少 80%。合格的 Haar 档里取阈值最高的一档。"
    bench={<>
      <Choices label="查看波形" compact options={['处理后', '带噪输入']} value={Number(noisy)} onChange={v => display(!!v)} />
      <Plot label={`${stage ? '错开一拍' : '原记录'} · ${noisy ? '未处理' : IMPACT_METHODS[k]}`}
        values={noisy ? m.noisy : m.out} ghost={m.clean} legend="干净参考" lo={-.8} hi={1.8}
        ticks={[[0, '0'], [32, '32'], [64, '64'], [96, '96'], [127, '127']]} lineAt={64 + stage} />
      <Choices label="去噪办法" options={IMPACT_METHODS} compact value={k} onChange={impactPlan => {
        display(false); show(''); set({ impactPlan, impactPassed: false });
      }} />
      <div className="a4-table">{['处理后', '保峰', '误差', '验收', ...trials.slice(0, stage + 1).flatMap((t, i) => [
        i ? '移一拍' : '原记录', fmt(100 * t.ratio, 1) + '%', fmt(t.rms, 4), t.pass ? '通过' : '重选',
      ])].map((v, j) => <span key={j} className={v === '重选' ? 'ds-red' : v === '通过' ? 'ds-green' : ''}>{v}</span>)}</div>
      <button type="button" className="ds-btn primary" onClick={check}>{stage ? '提交两次都过线的方案' : '提交并错开一拍复验'}</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>{stage ? '同一次冲击，换个起点' : '一条记录能说明多少？'}</h2>
    {!stage ? <p>傅里叶低通删掉一批快速变化。Haar 把不同位置的细节分别量出来，小于阈值的舍掉。阈值越大，越多小细节会被删。按上面的两个要求试，先看傅里叶低通能保住多少。</p> : <>
      <Feedback>原记录允许阈值 0.55。把信号和噪声一起循环右移一拍，它就只保住约 77% 的峰。把两条记录放在一起重选。</Feedback>
      <p>这次只考验了起点，没换噪声，也没有换一次真实路况。复验的范围要说清楚。</p>
    </>}
    {p.impactPassed && <Question title="最后你愿意在报告里写哪句话？" label="颠簸结论" value={p.impactRule} choose={impactRule => set({ impactRule })} answer={2}
      options={['Haar 总比傅里叶好', '这组设置一定找得到所有路面冲击', '0.42 通过这两次，换冲击和噪声还要检验']}
      responses={['这里只比较了一种固定截止的低通和几个 Haar 阈值。', '还没有试过更弱的冲击、不同路况和独立噪声。', '把证据的范围也写进结论。现在离开车，换一个完全不同的委托，不再告诉你该选哪把尺。']} />}
    <details><summary>怎样复算这两个指标？</summary>
      <p>保峰是处理后最大值除以干净参考的最大值。均方根误差是逐点相减、平方、取平均、再开方。这里只比较峰高，没有考查峰时刻。</p>
      <p>沿用进阶控制台的模拟记录。低通保留直流和 7 对频率。正交 Haar 保留最粗的 8 项，其余系数按绝对值做硬阈值。最高阈值是本题约定的同类取舍，不是普遍的优劣标准。</p>
    </details>
  </Lesson>;
}
