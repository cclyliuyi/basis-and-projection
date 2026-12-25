import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { basisParts, collocation, distinguish, family, MASKS, oneAt, probeXs, readMasks, SPARSE, stringCheck, tieIssue, usableMask } from '../../../math/sparseDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { finishedLaw } from '../../../state/act5Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, withCell } from '../Elements';
import { Collected, Lesson, Slider, useLesson } from '../second/Bench';
import { Question, samples, TryNumbers, tuple } from '../third/Tools';
import { Plot, Readings, Strip } from '../fourth/Instruments';
import { Grid, Switches } from './Desk';

export function Encode() {
  const [p, set] = useLesson();
  const [where, at] = useState(2);
  const [msg, say] = useState('');
  const x = oneAt(where);
  const result = distinguish([MASKS[0], MASKS[1], p.maskRow]);
  const inspect = () => {
    if (!p.firstMask) set({ firstMask: tuple(p.maskRow) });
    if (p.sparseBasis !== 0) return say('先比较两排非零数的个数。哪一排只要指出位置和一个份数？');
    if (!usableMask(p.maskRow)) {
      const [i, j] = result.collision[0];
      return say(`第 ${i + 1} 格和第 ${j + 1} 格的三次读数完全一样。让第三行给它们不同的符号。`);
    }
    say(''); set({ maskPassed: true });
  };
  return <Lesson title="四格只有一格变了，传三个数够不够？"
    intro="展台要省线路。每拍只传三个带符号的和。维修员给了一个可检验的承诺，偏离正常亮度的格子至多一个，偏差可正可负。先让它在四个位置轮流出现，再自己接第三路。"
    bench={<>
      <Slider label="移动一处偏差" min={1} max={4} value={where + 1} onChange={v => at(v - 1)} />
      <Strip title="只量偏差 · 用四把单格尺记" values={x} active={[where]} />
      <Strip title="换成四条正负模板的份数" values={basisParts(x)} tone="green" />
      <Grid label="四条正负模板" heads={['模板', '①', '②', '③', '④']} rows={MASKS.map((r, i) => [['总和', '左右', '交替', '两头'][i], ...r])} />
      <p className="ds-small">每一份等于点积除以 4。四条模板彼此垂直，各自的平方长度都是 4。</p>
      {p.sparseBasis === 0 && <>
        <Switches label="第三路的四个符号" row={p.maskRow} edit={maskRow => { say(''); set({ maskRow, maskPassed: false }); }} />
        <Grid label="逐格注入一份" heads={['偏差 +1', '总和', '左右', '第三路']} rows={result.signatures.map((r, i) => [`第 ${i + 1} 格`, ...r])} focus={where} />
        <button type="button" className="ds-btn primary" onClick={inspect}>检查四种位置</button>
        {msg && <Feedback tone="retry">{msg}</Feedback>}
      </>}
    </>}>
    <h2>稀疏，是在哪套坐标里说的？</h2>
    <p>同一处偏差，换两套尺记。要让非零份数尽量少，你选哪一套？</p>
    <Choices label="稀疏表示" options={['每格一把尺', '四把正负模板', '只要正交，都一样少']} value={p.sparseBasis}
      onChange={sparseBasis => { say(''); set({ sparseBasis, maskPassed: false }); }} />
    {p.sparseBasis > 0 && <Feedback tone="retry">两组模板都能无损记录。可在正负模板下，一格变化会分散到四个数里。再数一遍。</Feedback>}
    {p.sparseBasis === 0 && <>
      <p>第一路存总和，第二路存左两格减右两格。若偏差只有一处，总和先告诉你偏差是多少。拿 +1 轮流测试，各位置的三次读数还会撞在一起吗？</p>
      <p>点击第三路的加减号。要让四行两两不同。把“用什么表示”和“拿什么去测”分开考虑。</p>
      {p.maskPassed && <Feedback tone="good">每个位置都有自己的符号组合。总和不为零时，除以总和就能认出位置。总和为零时，依靠“至多一处”才知道全零。这种先找稀疏表示、再设计较少测量的想法，通向压缩感知。</Feedback>}
      {p.maskPassed && <p>你选的第三路是 {tuple(p.maskRow)}。接下来统一用 {tuple(MASKS[2])} 作为第三路，再采一份新记录。先把“至多一处”的承诺放在一旁，看看两种算法各自偏爱什么。</p>}
    </>}
    <details><summary>和第四幕的采样定理冲突吗？</summary>
      <p>本题限制了允许的记录，还把点采样改成带符号的混合测量。若允许四格随意变化，三条线性读数仍会漏掉方向。压缩感知中常写 <MathTex tex="y=A\Psi c" />，Ψ 负责从少数坐标拼回对象，A 负责测它。</p>
    </details>
  </Lesson>;
}

export function Sparse() {
  const [p, set] = useLesson();
  const [msg, say] = useState('');
  const t = p.sparseSlide, r = family(t);
  const collected = p.sparseSeen.every(Boolean);
  const record = () => {
    const first = !p.sparseSeen[0];
    if (first ? r.l2sq !== 12 : r.l1 !== 4) return say(first ? '表里还有更小的平方和。比较相邻两档。' : '总和为 4，绝对值和不会更小。试着让负数消失。');
    say(''); set({ sparseSeen: withCell(p.sparseSeen, first ? 0 : 1, true) });
  };
  return <Lesson title="三路都对得上，为什么两种算法各选一张？"
    intro="换一条记录。三路固定为总和、左两格减右两格、正负交替，实测 (4,−4,4)。把它们除以 4 当三份坐标，拼出 (1,−1,3,1)。还有一把两头加、中间减的尺没测，它的份数 t 留给你调。"
    bench={<>
      <Strip title="底稿 + t 倍 (1, −1, −1, 1)" values={r.x} />
      <Slider label="漏测方向的份数 t" min={-2} max={2} value={t} onChange={sparseSlide => { say(''); set({ sparseSlide }); }} />
      <Strip title="代回三条线 · 都得和仪器相同" values={r.readings} compare={[4, -4, 4]} />
      <Grid label="不同算法的偏好" heads={['t', '平方和', '绝对值和', '非零格']} focus={t + 2} rows={[-2, -1, 0, 1, 2].map(v => {
        const f = family(v);
        return [v, f.l2sq, f.l1, f.count];
      })} />
      {!collected && <button type="button" className="ds-btn primary" onClick={record}>{p.sparseSeen[0] ? '记下绝对值和最小的解' : '记下平方和最小的解'}</button>}
      {msg && <Feedback tone="retry">{msg}</Feedback>}
    </>}>
    <h2>只在原来的读数里检查，谁都能交卷</h2>
    <details><summary>回到第一幕 · 这张底稿怎么算出来的？</summary>
      <p>每把尺量自己都读 4，量另外两把都读 0。用读数除以 4，再乘回各自的四个符号。最后像拼回四格照片一样，竖着相加。</p>
      <Grid label="三份投影加回底稿" heads={['份数', '一', '二', '三', '四']} rows={[
        ...MASKS.slice(0, 3).map((row, i) => {
          const coefficient = r.readings[i] / 4;
          return [coefficient, ...row.map(v => coefficient * v)];
        }),
        ['底稿', ...r.base],
      ]} focus={3} />
      <p>例如第三格是 1 + 1 + 1 = 3。三份测量只确定底稿，剩余一份的系数 t 还未知。</p>
    </details>
    <p>把 t 从 0 调到 1，相当于给四格分别加上 (1, −1, −1, 1)。第一路增加 1 − 1 − 1 + 1 = 0。把另外两路也乘加一遍，读数变了吗？先找平方和最小的解，再找绝对值和最小的解。</p>
    <Collected labels={['最小平方和', '最小绝对值和']} found={p.sparseSeen} />
    {p.sparseSeen[0] && <p>平方和为 12+4t²，在 t=0 最小。底稿离零最近，却动了四格。想让许多格直接归零，换一个衡量办法。</p>}
    {collected && <>
      <Feedback tone="good">t=−1 给出 (0,0,4,0)。绝对值和只用 4，恰好等于总和。它叫最小 ℓ¹ 解。较小的 ℓ¹ 在这里选出了较少的非零格。</Feedback>
      {!p.sparsePassed ? <TryNumbers labels={['用稀疏解预测两头减中间']} values={p.sparseHidden} edit={sparseHidden => set({ sparseHidden })} allowSign text="拆封第四路"
        submit={() => {
          if (!sameNumeric(p.sparseHidden, [readMasks(SPARSE, [MASKS[3]])[0]])) return '第四行的符号是 (+,−,−,+)。预测的是原始读数，别除以 4。';
          set({ sparsePassed: true }); return '';
        }} /> : <Feedback tone="good">预留一路实测 −4，底稿预测 0。这次数据支持稀疏解。下一次若允许两格同时变化，最小绝对值和还够吗？</Feedback>}
    </>}
    <details><summary>滑块只有五档，怎么证明连续取值也一样？</summary>
      <p>绝对值和是 3|1+t|+|3−t|。前三路已知总和 4，因此绝对值和不小于 4。当 −1≤t≤3 时，绝对值和为 6+2t，在 t=−1 取 4。再往左或往右都更大。</p>
      <p>也可从符号看。前两格中 1+t 与 −1−t 互为相反数。要让四格全非负使绝对值和等于总和，它们都必须为 0。</p>
    </details>
  </Lesson>;
}

export function Twins() {
  const [p, set] = useLesson();
  const t = p.twinSlide, r = family(t, true);
  return <Lesson title="如果两格都可能变化，最稀的答案还唯一吗？"
    intro="维修员撤回了上一页的承诺。这次允许至多两格有偏差，三路实测是 (4,0,0)。AI 给出 (2,0,0,2)，说找到了唯一的稀疏答案。请给这句话做一次压力测试。"
    bench={<>
      <Strip title="从 (1,1,1,1) 沿第四把尺移动" values={r.x} />
      <Slider label="候选的份数 t" min={-2} max={2} value={t} onChange={twinSlide => set({ twinSlide })} />
      <Readings rows={[['三次测量', tuple(r.readings), 'blue'], ['绝对值和', r.l1], ['变化几格', r.count, r.count <= 2 ? 'green' : 'amber']]} />
      {p.twinPassed && <Grid label="两份候选" heads={['t', '原记录', '第四路']} rows={p.twinNumbers.map(s => {
        const u = family(+s, true);
        return [s, tuple(u.x), u.hidden];
      })} />}
    </>}>
    <h2>找两份都符合承诺的记录</h2>
    <p>各自至多两格非零，绝对值和都达到最低的 4，送进仪器又完全相同。只需记下它们各自对应的 t。</p>
    {!p.twinPassed ? <TryNumbers labels={['第一份 t', '另一份 t']} values={p.twinNumbers} edit={twinNumbers => set({ twinNumbers })} allowSign
      text="检验两份候选" submit={() => {
        const issue = tieIssue(p.twinNumbers[0], p.twinNumbers[1]);
        if (issue) return issue;
        set({ twinPassed: true }); return '';
      }} /> : <>
      <Feedback tone="good">两份都只动两格，差值恰好沿着漏测方向。谁更稀、谁的绝对值和更小、谁拟合得更好？这三条都分不出胜负。</Feedback>
      <Question title="还有一次机会，申请什么？" label="拆开稀疏双解" options={['让求解器多运行几轮', '把三路读数送到更高维', '补测两头之和减中间之和']}
        value={p.twinRule} choose={twinRule => set({ twinRule })} answer={2}
        responses={['迭代久一点可以选出一份，但哪份是真实的仍没有证据。', '相同输入经过同一映射依然相同。', '第四路分别读到 4 和 −4。接下来试着把“一共只有几处变化”的承诺换成“应该满足某个方程”。']} />
    </>}
    <details><summary>要保证恢复所有稀疏向量，真正要排除什么？</summary>
      <p>两个至多 s 项的向量之差至多有 2s 项。对全部实数稀疏系数，唯一性等价于零空间里没有非零的至多 2s 项向量。反过来，这样的向量也能拆成两个 s 项向量之差。</p>
      <p>本例漏测方向有四个非零数，因此可以区分每个单格信号，但无法区分所有两格信号。若还要求最小 ℓ¹ 一定找对，条件更强。进阶用三角不等式检查。</p>
    </details>
  </Lesson>;
}

export function Law() {
  const [p, set] = useLesson();
  const d = p.lawAmount, at = probeXs[p.lawSite];
  const sample = stringCheck(at, d);
  return <Lesson title="把物理方程交给网络，能替我们把空白都填对吗？"
    intro="还记得第四幕两端固定的弦吗？同样的均匀推力下，甲给出原来的弧线。乙叠加了一段细波。它们都满足两端固定，还得接受方程检查。先猜五个老位置能不能查出差别。"
    bench={<>
      <Plot label="乙 · 多一段细波" legend="甲 · 原来的弦" values={samples(160, x => stringCheck(x, d).value)}
        ghost={samples(160, x => stringCheck(x, 0).reference)} ticks={collocation.map(x => [160 * x, String(x)])}
        dots={[0, 40, 80, 120, 160]} lineAt={p.lawGuess < 0 ? undefined : 160 * at} lo={-2} hi={6} />
      {!p.lawChecked && <Slider label="细波的份数" min={-2} max={2} value={d} onChange={lawAmount => set({ lawAmount })} />}
      {p.lawGuess >= 0 && <>
        <Strip title="老位置 x" values={collocation} />
        <Strip title="乙比甲高多少" values={collocation.map(x => stringCheck(x, d).error)} />
        <Strip title="乙的方程残差 · 负的二阶导数减 32" values={collocation.map(x => stringCheck(x, d).residual)} tone="green" />
        {!p.lawChecked && <Choices label="弦上新的检验点" options={probeXs.map(String)} value={p.lawSite} compact onChange={lawSite => set({ lawSite })} />}
        <p className="ds-small">x={at} 处，细波的单位高度是 {fmt(Math.sin(4 * Math.PI * at))}。甲的高度为 16x(1−x)。</p>
      </>}
    </>}>
    <h2>用方程当一把检验尺</h2>
    <p>在第四幕的弦上，拿“两倍自己减去左右两邻”去量弯曲，间距为 h 时应读到 32h²。除以 h²，再让间距趋近零，就得到负的二阶导数。按这里的方程，它应处处等于 32。训练时把差的平方加到损失里，便是物理信息神经网络（PINN）常用的做法。这里直接检查两条候选函数，无需先训练网络。</p>
    {p.lawGuess < 0 ? <Choices label="原配点的判断" options={['原点位能发现高度差', '高度相同，方程肯定查得出', '两种检查都可能漏掉它']} value={-1}
      onChange={lawGuess => set({ lawGuess, lawAmount: d || 1 })} /> : <>
      <Feedback>老位置都是每隔 ¼ 取一次。细波 sin(4πx) 在那里过零。求两次导数只把它乘了一个常数，所以第二轮也没查出来。</Feedback>
      {!p.lawChecked ? <TryNumbers labels={['新位置甲的高度', '新位置乙的高度']} allowSign values={p.lawValues} edit={lawValues => set({ lawValues })}
        text="换个位置查验" submit={() => {
          if (d === 0) return '先给乙加一份非零的细波。';
          if (sample.error === 0) return '这个位置仍然过零。到两个老测点中间试。';
          if (!finishedLaw(p)) return '先把 x 代入 16x(1−x)，再加上细波的份数乘单位高度。';
          set({ lawChecked: true }); return '';
        }} hint="可试 x=0.125，也就是八分之一。此处单位细波恰好为 1。" /> : <>
        <Feedback tone="good">这里的高度差是 {sample.error}，方程残差约为 {fmt(sample.residual)}。同一条方程，换个检验位置，判断就变了。</Feedback>
        <Question title="同事想把训练点的残差当成全域保证。" label="配点能保证什么" options={['训练点都为零就够了', '另抽点查方程与边界，改变载荷再验证', '只把输出曲线画密一点']}
          value={p.lawRule} choose={lawRule => set({ lawRule })} answer={1}
          responses={['刚才的乙就是反例。', '从方程或数据引入假设，都得问它在哪里受过检验。下面撤掉熟悉的背景，把这些问题带回真实委托。', '多画点能暴露形状，仍需用方程或新测量去判断。']} />
      </>}
    </>}
    <details><summary>从求一条弦到学一族解 · 神经算子</summary>
      <p>给定负载 f，求满足边界的 u 是一次求解。若要从许多对 (f,u) 学到换载荷后怎样预测，目标成了函数到函数的映射。</p>
      <p>本题把 f 分成满足边界的正弦项，第 n 项解的系数等于载荷系数除以 (nπ)²。这是一个已知的谱乘子。傅里叶神经算子（FNO）的一层可在频域学习保留模式的混合权重，再结合逐点分支与非线性。只留低频可能漏掉细波。更密的输出网格没有自动验证新频率。</p>
    </details>
  </Lesson>;
}
