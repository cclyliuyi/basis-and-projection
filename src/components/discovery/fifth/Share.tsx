import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { detectorTrial, localDetector, LOG_KEYS, lookupTrial, PANEL } from '../../../math/featureDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { Collected, Lesson, Slider, useLesson } from '../second/Bench';
import { Question, TryNumbers, tuple } from '../third/Tools';
import { Readings, Strip } from '../fourth/Instruments';


export function Share() {
  const [p, set] = useLesson();
  const [msg, say] = useState('');
  const c = p.localWeight, m = detectorTrial(p.shareTurn, !!p.shareMode);
  const live = (x: number) => localDetector([2, x, 2, 2], true, c)[1];
  const record = () => {
    if (!p.shareTurn) return say('先把亮斑挪离第 2 格，才能检查换位置后的表现。');
    say(''); set({ shareTrials: withCell(p.shareTrials, p.shareMode, true) });
  };
  return <Lesson title="第二格学会了，第三格要从头再学吗？"
    intro="灯光装到环形展台的四扇窗上。先找比左右邻居的平均值更亮的地方。在第二格做一个检测单元，读到超出平均值多少，负数归零。然后让亮斑绕场移动。"
    bench={<>
      <Row values={p.localPassed ? m.input : PANEL} />
      {!p.localPassed ? <>
        <Slider label="中心的权重" max={3} value={c} onChange={localWeight => { say(''); set({ localWeight }); }} />
        <Strip title="左邻、自己、右邻 · 加权后除以 2" values={[-1, c, -1]} />
        <p className="a5-score">({c} × 8 − 2 − 2) ÷ 2 = {4 * c - 2}，取正部得 {live(8)}</p>
        <Readings rows={[['三格都为 2 时，目标 0', live(2)], ['中间换成 8 时，目标 6', live(8)]]} />
        <button type="button" className="ds-btn primary" onClick={() => {
          if (live(2) || live(8) !== 6) return say('看三格一样亮时，中心权重能否抵消两边的 −1。再检查突起能否读到 6。');
          say(''); set({ localPassed: true });
        }}>检验这个单元</button>
      </> : <>
        <Slider label="亮斑循环右移" value={p.shareTurn} max={3} valueText={p.shareTurn + ' 格'} onChange={shareTurn => { say(''); set({ shareTurn }); }} />
        <Choices label="在哪里放检测单元" options={['只装第二格', '四格共用同一套']} value={p.shareMode} compact onChange={shareMode => { say(''); set({ shareMode }); }} />
        <Strip title="蓝色先挪再测 · 绿色先测再挪" values={m.actual} compare={m.expected} />
        <Readings rows={[['两条路相同吗', m.match ? '相同' : '不同', m.match ? 'green' : 'amber'], ['最大响应', Math.max(...m.actual)]]} />
        {!p.shareTrials.every(Boolean) && <button type="button" className="ds-btn primary" onClick={record} disabled={p.shareTrials[p.shareMode]}>{p.shareTrials[p.shareMode] ? '换一种安装方法' : '记录移动结果'}</button>}
      </>}
      {msg && <Feedback tone="retry">{msg}</Feedback>}
    </>}>
    <h2>把第二幕的两条路再走一遍</h2>
    <p>要是亮斑右移一格，检测图也该右移一格。这个要求叫平移等变。先用同一套参数做一次检查。</p>
    {!p.localPassed ? <p>左右各减去一份，再除以 2。自己应该取几份，才能正好算出自己减两邻的平均？</p> : <>
      <p>你给第二格设计了 (−1,2,−1)/2，再接 ReLU。换位置后只装这一格会怎样？四格都装呢？</p>
      <Collected labels={['固定位置', '共享权重']} found={p.shareTrials} />
      {p.shareTrials.every(Boolean) && <Question title="为什么第二种能适应未见过的位置？" label="权重共享" options={['同一套邻域规则跟着位置平移', '所有输出都必须始终一样', '网络已经记住全部照片']}
        value={p.shareRule} choose={shareRule => set({ shareRule })} answer={0}
        responses={['滑动的线性部分是卷积，这里模板左右对称。再对每格做同一个截断，等变性仍保留。卷积神经网络用到了这种权重共享。', '整排数字的位置应该跟着亮斑变。若只问有没有，才可以进一步汇总。', '你只标定了一个位置，其他位置靠相同的运算规则。']} />}
    </>}
    {p.localPassed && <details><summary>如果委托人要的是“比两边都亮”呢？</summary>
      <p>先用 (8, 6, 2) 试中间一格。它高于两侧的平均值，能否保证高于每一侧？</p>
      <details><summary>对照计算，改一改尺子</summary><p>6 − (8 + 2) ÷ 2 = 1，检测器亮了，左边的 8 却更亮。要查严格的局部峰值，可分别算 6 − 8 和 6 − 2，两个数都大于 0 才报。任务只改了几个字，验收规则就得重写。</p></details>
    </details>}
    <details><summary>加了非线性，为什么还说它等变？</summary>
      <p>记移动为 S，循环卷积为 C，逐格截断为 ρ。先卷积后移动和先移动后卷积一样。截断也只是逐格处理，所以 <MathTex tex="\rho(CSx)=\rho(SCx)=S\rho(Cx)" />。</p>
      <p>复指数能让线性卷积变成逐频相乘。接上 ReLU 之后，整个映射仍等变，却通常会混合频率。只在四格上试一次，可以检错，证明还要靠两条可交换的关系。</p>
    </details>
  </Lesson>;
}

const tasks = ['哪一格有亮斑？', '任意一处有亮斑就报吗？', '出口固定在第一格，那里亮了吗？'];
const outputs = ['取整排最大值', '保留每格响应', '只读第一格'];
const correct = [1, 0, 2];
const response = ['最大值抹去了位置。试想把 6 从第二格移到第三格。', '只需要一个与位置无关的数。', '挪到别处，出口本身并没有跟着挪。'];
const edge = [8, 2, 2, 6];
export function Boundary() {
  const [p, set] = useLesson();
  const [turn, move] = useState(0);
  const m = detectorTrial(turn, true);
  const ready = correct.every((v, i) => p.outputKinds[i] === v);
  return <Lesson title="移动以后，什么该变，什么不该变？"
    intro="检测器给出了整排响应。三位委托人关心的事情不同。让亮斑多走几步，再决定每人只要交付什么。最后把环形展台拆开，检查接缝。"
    bench={<>
      <Row values={m.input} />
      <Slider label="把亮斑再移几格" max={3} value={turn} onChange={move} />
      <Readings rows={[['整排响应', tuple(m.actual), 'blue'], ['最大值', Math.max(...m.actual)], ['第一格', m.actual[0], 'amber']]} />
      {ready && <div className="ds-rule ds-stack">
        <h3>剪开第 4 格和第 1 格之间的接缝</h3>
        <Row values={edge} />
        <Strip title="还连成环 · 第一格的左邻是末格" values={[6, 8, 2]} active={[1]} />
        <Strip title="拆成一排 · 约定缺失左邻复制首格" values={[8, 8, 2]} active={[1]} />
        <p>仍用自己减两邻的平均，再取正部。</p>
      </div>}
    </>}>
    <h2>只交付刚好够用的读数</h2>
    {tasks.map((q, i) => <div key={q} className="ds-stack">
      <b>{q}</b>
      <Choices label={q} compact options={outputs} value={p.outputKinds[i]} onChange={v => set({ outputKinds: withCell(p.outputKinds, i, v), detectorEdgePassed: false })} />
      {p.outputKinds[i] >= 0 && p.outputKinds[i] !== correct[i] && <Feedback tone="retry">{response[i]}</Feedback>}
    </div>)}
    {ready && <>
      <Feedback tone="good">定位需要跟着移动，有无可以保持不变。出口固定时，绝对位置本身有意义。现在看看边界也变了会怎样。</Feedback>
      {!p.detectorEdgePassed ? <TryNumbers labels={['连成环时第一格', '复制端点时第一格']} values={p.edgeValues} edit={edgeValues => set({ edgeValues })} text="比较接缝"
        submit={() => {
          if (!sameNumeric(p.edgeValues, [4, 3])) return '中心始终是 8。两次要减的平均值分别是 (6+2)/2 和 (8+2)/2。';
          set({ detectorEdgePassed: true }); return '';
        }} /> : <Feedback tone="good">同一个单元，响应从 4 变 3。边界决定谁和谁相邻。若要找的记录离我很远，能按内容而非格距去找吗？</Feedback>}
    </>}
    <details><summary>如果窗户连成一张图？</summary>
      <p>把“左右邻居”改成图上相连的节点，把方向性的规则改成对邻居一起求和或平均。重新编号时，连线也要跟着重排。这样同一组局部运算仍能复用。若左右次序有意义，还得保留方向。</p>
    </details>
  </Lesson>;
}

export function Query() {
  const [p, set] = useLesson();
  const t = p.lookupPassed ? p.lookupMode : 0;
  const q = p.lookupPassed ? p.lookupKey : 0;
  const a = lookupTrial(p.lookupReversed, t, q);
  const [msg, say] = useState('');
  return <Lesson title="按内容找到甲的记录，能读出最新的那一条吗？"
    intro="控制室收到三条亮度记录，从左到右越来越晚。甲出现两次，乙一次。当前只问甲最后一次报了多少。先按设备名给每条记录分票，再把最早和最晚的两条对调。"
    bench={<>
      <Choices label="调换日志" options={['原顺序', '交换首尾']} compact value={+p.lookupReversed} onChange={v => { say(''); set({ lookupReversed: !!v }); }} />
      {p.lookupPassed && <>
        <Choices label="要找哪台" options={['找甲', '找乙']} compact value={q} onChange={lookupKey => { say(''); set({ lookupKey }); }} />
        <Choices label="怎样分票" options={['只看名称', '越晚票越多', '只留最后匹配']} compact value={t} onChange={lookupMode => { say(''); set({ lookupMode }); }} />
      </>}
      <Strip title="设备名 · 键" values={LOG_KEYS} />
      <Strip title="各自的读数 · 值" values={a.values} tone="green" />
      <Strip title="分得票数" values={a.raw} tone="amber" />
      <p>总票数 {a.total}。{t === 0 ? '匹配给 2 票，不匹配给 1 票。' : t === 1 ? '在名称票数上，依次乘 1、2、4。' : '按次序找到最后一个匹配，只有它保留一票。'}</p>
      {p.lookupPassed && <>
        <Strip title="归一化权重" values={a.weights} digits={3} />
        <Readings rows={[['加权输出', fmt(a.result), 'blue'], ['真正的末次记录', a.wanted, 'green']]} />
        {!p.lookupSeen.every(Boolean) && <button type="button" className="ds-btn primary" onClick={() => {
          if (!t || q) return say('固定找甲，试后两种分票方法各一次。');
          say(''); set({ lookupSeen: withCell(p.lookupSeen, t - 1, true) });
        }}>记录查找结果</button>}
        {msg && <Feedback tone="retry">{msg}</Feedback>}
      </>}
    </>}>
    <h2>谁决定这把尺的权重？</h2>
    <p>卷积里，相同相对位置沿用同一权重。这里看你问谁、各条写着谁。先让每条读数乘自己的票数，加起来再除以总票数。</p>
    {!p.lookupPassed ? <TryNumbers labels={['原顺序加权输出', '交换后加权输出']} values={p.lookupNumbers} edit={lookupNumbers => set({ lookupNumbers })} text="核对两份日志"
      submit={() => {
        if (!sameNumeric(p.lookupNumbers, [4.4, 4.4])) return '原顺序的分子是 2×2+1×2+2×8。调换两条同名记录，票数怎么变？';
        set({ lookupPassed: true }); return '';
      }} /> : <>
      <Feedback tone="good">两次都读 4.4，但甲的末次值从 8 变成 2。交换的两条票数一样，顺序在相加时丢了。</Feedback>
      <p>这是一次简化的点积注意力。换成找乙，看看权重是否跟着变。再固定找甲，比较给后面更多票和只留最后匹配。</p>
      <Collected labels={['偏爱晚到', '只选末条']} found={p.lookupSeen} />
      {p.lookupSeen.every(Boolean) && <Question title="要准确取出最后一次，哪条结论可靠？" label="注意力与顺序" value={p.lookupRule} choose={lookupRule => set({ lookupRule })} answer={1}
        options={['归一化后一定是正交投影', '要有次序信息，精确查找还要相应的选择规则', '只要偏爱晚到，输出就一定等于末条']}
        responses={['归一化只让票数之和为 1。这一步未要求误差正交，也没保证重复操作结果不变。', '本页最后一档按名字和次序做硬选择。加位置偏好会改变比例，却未必精确取出一条。下一步减少的是传感器读数，能靠先验补回来吗？', '原顺序下偏爱晚到时算得 6，末条却是 8。']} />}
    </>}
    <details><summary>对应到查询、键、值与 softmax</summary>
      <p>用 (1,0) 代表甲，(0,1) 代表乙。问题 q 和名签 k 的点积为 1 或 0。令打分为 <MathTex tex="(\ln 2)q^\top k_i" />，取指数就是 2 或 1。除以总票数得到 <MathTex tex="\mathrm{softmax}" /> 权重，再加权读数 v。</p>
      <p>第二种方法给打分加上与次序有关的偏置。第三种直接屏蔽其余记录。进阶的 RoPE 在旋转后的点积中表达相对位置，和这里手写的票数规则不同。</p>
    </details>
  </Lesson>;
}
