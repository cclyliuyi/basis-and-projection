import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { bowExact, bowMesh, joinTrace, slowTrace, testString, TRACE } from '../../../math/samplingDiscovery';
import { JOIN_PREDICTIONS } from '../../../state/act4Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, withCell } from '../Elements';
import { Collected, Lesson, Slider, useLesson } from '../second/Bench';
import { Question, samples, tuple } from '../third/Tools';
import { Plot, Readings, Strip } from './Instruments';

const ticks: [number, string][] = [[0, '0'], [40, '¼'], [80, '½'], [120, '¾'], [160, '1']];
const joinNames = ['相邻点连直线', '用整圈的波'];
export function Connect() {
  const [p, set] = useLesson();
  const [where, move] = useState(1);
  const kind = p.joinKind, u = where / 8;
  const join = (t: number) => joinTrace(t, TRACE, !!kind);
  const recorded = p.joinVotes;
  const ready = recorded.every(Boolean);
  const chosen = p.joinGuess >= 0;
  const t = chosen ? u : 1 / 8;
  const weights = join(t).weights;
  return <Lesson title="四拍一拍没丢，两拍之间呢？"
    intro="录音员每隔 ¼ 秒量一次，从 0 秒起记下 5、4、1、2。已知声音每秒重复一次。另一台仪器在 ⅛ 秒也测了一次，读数先盖住。你会怎样预测它？"
    bench={<>
      <Strip title="四拍实测 · 1 秒处回到第一拍" values={TRACE} />
      <Plot label={chosen ? joinNames[kind] : '试连一条折线'} values={samples(160, s => chosen ? join(s).value : joinTrace(s, TRACE, false).value)}
        hi={6} ticks={ticks} dots={[0, 40, 80, 120, 160]} lineAt={t * 160} />
      {chosen && <>
        <Choices compact label="选择插值办法" options={joinNames} value={kind} onChange={joinKind => set({ joinKind })} />
        {ready && <Slider label="移动预测位置" valueText={['0', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞', '1'][where] + ' 秒'} value={where} max={8} onChange={move} />}
        <Strip title="求这个位置时，四个点分别乘多少？" values={weights} digits={3} tone="amber" />
        <Readings rows={[[`四项相乘再加 · ${fmt(t)} 秒`, fmt(join(t).value), 'blue']]} />
        {!ready && <button type="button" className="ds-btn primary" disabled={recorded[kind]}
          onClick={() => set({ joinVotes: withCell(recorded, kind, true), joinKind: recorded[1 - kind] ? kind : 1 - kind })}>
          {recorded[kind] ? '这条已记录，换另一条' : '记下这条线的预测'}</button>}
      </>}
    </>}>
    <h2>直尺连点，还是顺着波走？</h2>
    <p>直尺只看夹住这一刻的两个点。另一种办法用底数、每秒一圈的正弦和余弦，再加每秒两圈的余弦，让弯线通过四点。两条线都能交出满分的原始记录。</p>
    <p>先算折线。⅛ 秒正在 0 和 ¼ 秒中间。5 和 4 各取一半，另两点各取 0。把 (½, ½, 0, 0) 放在原来的四格上乘加，就是这一次的预测。</p>
    {!chosen ? <Choices label="揭晓前预测哪条准" options={JOIN_PREDICTIONS} value={-1} onChange={joinGuess => set({ joinGuess })} /> : <>
      <p>你先猜“{JOIN_PREDICTIONS[p.joinGuess]}”。两条都算一遍，再开封。</p>
      <Readings rows={[['折线 · ⅛ 秒', recorded[0] ? '4.5' : '待记录'], ['弯线 · ⅛ 秒', recorded[1] ? fmt(slowTrace(.125)) : '待记录'], ['预留实测 · ⅛ 秒', ready ? '5.121（约）' : '已封存', 'green']]} />
      {ready && <>
        <Feedback tone="good">这次弯线更接近。要是仪器按直线匀速变动，折线就会赢。移动橙线，看看哪把尺在点与点之间还要用到远处的数。</Feedback>
        <Question title="把折线拆成四顶小帽，会怎样？" label="局部和全局" value={p.joinRule} choose={joinRule => set({ joinRule })} answer={1}
          options={['每一顶帽都会拉动整圈', '每顶只负责左右相邻的两段', '帽子越多，原始实测越多']}
          responses={['在 ⅛ 秒，折线只给前两点权重，后两点都是零。', '只把一个节点抬高 1，左右连到零，得到一顶帽。折线就是这些帽子按节点高度叠起来。下一步没有节点读数，能靠受力规律算出它们吗？', '在两拍间多算一百个数，也只用了四个实测。']} />
        <details><summary>这四个权重从哪来？</summary>
          <p>令 d 为与某节点的时间差，以一秒为周期。弯线给它的权重是 <MathTex tex="(1+2\cos 2\pi d+\cos 4\pi d)/4" />。代入 0、¼、½、¾ 验证。折线权重则从本节点的 1 线性降到两侧邻点的 0。首尾相连。</p>
        </details>
      </>}
    </>}
  </Lesson>;
}

const knots = ['左内点', '中间点', '右内点'];
export function Balance() {
  const [p, set] = useLesson();
  const i = p.knotFocus, heights = p.knotHeights, m = testString(heights);
  const [issue, show] = useState('');
  const inspect = () => {
    if (!m.balanced) {
      const j = m.gaps.findIndex(v => v !== 0);
      show(`${knots[j]}的数${m.gaps[j] > 0 ? '偏大' : '偏小'}。先${m.gaps[j] > 0 ? '压低' : '抬高'}它试试，旁边的数也会变。`);
      return;
    }
    show(''); set({ knotPassed: true });
  };
  return <Lesson title="没有测过的三个高度，能从受力算出来吗？"
    intro="礼堂舞台上有根两头固定的细弦。给它均匀的向上推力，等它静下来。把弦等分为四段，先用折线近似。端点是 0，中间三个折点的高度都不知道。这回没有录音卡能查，能不能换一种办法确定它们？"
    bench={<>
      <Plot label="蓝线 · 三顶帽子相加" values={samples(160, m.value)} ticks={ticks} hi={6}
        ghost={samples(160, u => m.hats[i](u))} legend="绿虚线 · 选中的单位帽" dots={[0, 40, 80, 120, 160]} lineAt={(i + 1) * 40} />
      <Choices label="选择帽子" compact options={knots} value={i} onChange={knotFocus => { show(''); set({ knotFocus }); }} />
      <Slider label="帽子高度" value={heights[i]} max={6} onChange={v => {
        show(''); set({ knotHeights: withCell(heights, i, v), knotPassed: false });
      }} />
      <Strip title="5 个点的高度 · 两端固定" values={m.nodes} active={[i + 1]} />
      <Strip title="三个内部点的回复力读数 · 目标都是 2" values={m.loads} active={[i]} tone={m.balanced ? 'green' : 'amber'} />
      <div className="ds-line"><button type="button" className="ds-btn primary" onClick={inspect}>检验三处平衡</button>
        <button type="button" className="ds-link" onClick={() => { show(''); set({ knotHeights: [0, 0, 0], knotPassed: false }); }}>放平</button></div>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>先只抬一处</h2>
    <p>点“放平”，选中间那顶，抬到 1。两边的邻点还在 0，中间多出一个三角形，像一顶小帽。它就是一把局部的尺。抬到 4，帽子变成 4 份，斜边正中也从 0.5 变成 2。</p>
    <p>上一页的折线也能这样拼。每个采样点放一顶帽子，帽尖的高度就是那个点的读数。现在用力的平衡来找这些高度。</p>
    <h2>把手指放在一个折点上</h2>
    <p>它比左邻高多少？比右邻高多少？在小斜率、张力恒定的近似下，两边向下拉的分量分别和这两个高度差成正比。用同一把尺把两项加起来。</p>
    <div className="a2-formula">
      <p>两倍自己 − 左邻 − 右邻</p>
      <strong className="ds-equation">{`2 × ${heights[i]} − ${m.nodes[i]} − ${m.nodes[i + 2]} = ${fmt(m.loads[i])}`}</strong>
    </div>
    <p>这里选好单位，让向上推力在这把尺上每处都是 2。要让三处同时平衡。注意抬高中间一顶时，另外两行里谁跟着变？</p>
    <details><summary>给一点提示</summary><p>左右对称，先让左右两顶一样高。中间一行要得到 2，中间就要比两侧各高 1。再检查最左一行。</p></details>
    {p.knotPassed && <Question title="为什么只要检查自己和两个邻居？" label="局部检验" value={p.knotRule} choose={knotRule => set({ knotRule })} answer={0}
      options={['这顶帽只在左右两段有斜率', '离得远的一定没有物理影响', '三顶帽子彼此正交']}
      responses={['选一顶小帽作一次虚位移，相当于拿它检验力的差。每行只牵涉近邻，但解联立方程时，远处仍会影响这里。这就是线性有限元的一例。', '最左一行牵动中间，中间又牵动右边。局部耦合可以传遍全弦。', '相邻帽子在一整段上都非零。正是这段重叠让方程出现邻居。']} />}
    <details><summary>从三个读数走到 Galerkin 弱式</summary>
      <p>无量纲方程为 <MathTex tex="-u''=32" />。用第 i 顶帽 φᵢ 检验，分部积分得到 <MathTex tex="\int u_h'\varphi_i'=32\int\varphi_i" />。左右两段上帽子的斜率分别是 1/h、−1/h。帽子面积为 h。</p>
      <p>等式两边都乘 h，得到 <MathTex tex="2u_i-u_{i-1}-u_{i+1}=32h^2" />。这里 h = ¼，所以右边是 2。把三行都满足叫作对这三种检验的残差为零。它没有要求折线在每个位置都精确。</p>
    </details>
  </Lesson>;
}

export function Refine() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const parts = 2 << p.meshLevel, m = bowMesh(parts);
  const log = () => {
    if (!p.meshSeen.every(Boolean)) {
      if (p.meshLevel > 1) return show('先量一下 2 段和 4 段的误差，再估计需要多细。');
      const meshSeen = withCell(p.meshSeen, p.meshLevel, true);
      show(''); set(meshSeen.every(Boolean) ? { meshSeen } : { meshSeen, meshLevel: p.meshLevel === 0 ? 1 : 0 });
      return;
    }
    if (m.maxError > .07) return show('误差仍超过 0.07。再把每一段分成两段。');
    if (parts > 8) return show('已经足够，但计算量还能省。再往粗试一档。');
    show(''); set({ meshPassed: true });
  };
  return <Lesson title="三行方程全对了，弦就画准了吗？"
    intro="先看最粗的两段。蓝线在每个节点上都和真弦重合，却漏了中间的弧。委托人允许任何位置最多差 0.07 个高度单位。在四档里，你能用尽量少的未知数做到吗？"
    bench={<>
      <Plot label="按方程求出的折线" values={samples(160, m.value)} ghost={samples(160, bowExact)}
        legend="均匀推力下的精确弧线" hi={4.4} ticks={ticks} dots={m.nodes.map((_, i) => i * 160 / parts)} />
      <Choices label="网格段数" compact options={['2 段', '4 段', '8 段', '16 段']} value={p.meshLevel} onChange={meshLevel => { show(''); set({ meshLevel, meshPassed: false }); }} />
      <Readings rows={[
        ['待求高度个数', parts - 1], ['每处应有的读数 32h²', fmt(m.target)],
        ['新增实测', '0'], ['段内最大高度差', fmt(m.maxError, 6), m.maxError <= .07 ? 'green' : 'amber'],
      ]} />
      <button type="button" className="ds-btn primary" onClick={log}>{p.meshSeen.every(Boolean) ? '提交最省的一档' : '记录这一档的误差'}</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>先记两次，再推下一次</h2>
    <p>把弦长当作 1，四段时段长 h = ¼。每次加密都要重新算平衡。这里有真弧线可对照，每段差得最多的地方都在段中点。</p>
    <details><summary>为什么上页每处要读 2，加密后却要改？</summary>
      <p>网格加密一倍，每个折点分担的推力减半。同样的高度差挤在一半的水平距离里，斜率又变成两倍。所以要的高度差组合只剩四分之一。这里选的力和长度单位下，每行目标是 32h²。</p>
      <p>拿真弧线的中央核对。分四段，中央高 4，两邻高 3，得到 2 × 4 − 3 − 3 = 2。分八段，邻点挪近到高 3.75，得到 8 − 3.75 − 3.75 = 0.5。</p>
    </details><p className="ds-small">别把平衡读数和近似误差混在一起。前者在节点上算，后者还要去两点之间查。</p>
    <Collected labels={['2 段差 1', '4 段差 0.25']} found={p.meshSeen} />
    {p.meshSeen.every(Boolean) && <Feedback>段长减半，误差只剩四分之一。现在先在心里把 0.25 除以 4，再试下一档。</Feedback>}
    {p.meshPassed && <Question title="如果载荷其实不均匀呢？" label="加密带来的证据" value={p.meshRule} choose={meshRule => set({ meshRule })} answer={2}
      options={['继续加密就能发现真实载荷', '节点全对，段内总能保证精确', '可能更精确地算错模型，要另做实测']}
      responses={['方程始终把推力写成 32，网格再密也没有问过真实的弦。', '刚才的两段折线，就是节点全对、段内仍差 1 的反例。', '8 段用 7 个未知数达到 0.0625。它控制了给定方程的离散误差。若要检验推力假设，得像话筒那样留一个预先没用过的测点。下一步看仪器本身会吞掉什么。']} />}
    <details><summary>这次为什么能承诺最大误差？</summary>
      <p>真弧线是 16x(1−x)，代回平衡式能逐个检查节点。任一小段 [a,b] 内，真值减折线等于 16(x−a)(b−x)，最大值 4h²。四段内点是 {tuple(bowMesh(4).heights)}。其他载荷、尖角或波动方程未必也有同样的收敛速度。</p>
    </details>
  </Lesson>;
}
