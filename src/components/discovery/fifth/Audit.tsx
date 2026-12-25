import { useMemo, useState } from 'react';
import { MathTex } from '../../MathTex';
import { AUDIT_NAMES, blindIssue, blindRun, ROUTES, TARGET, TILES } from '../../../math/act5Transfer';
import { allChecked, REVIEW_FIVE } from '../../../state/act5Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, withCell } from '../Elements';
import { Lesson, useLesson } from '../second/Bench';
import { Question, TryNumbers } from '../third/Tools';
import { Readings } from '../fourth/Instruments';
import { Grid } from './Desk';
import { stepHash } from '../../../data/questionGuides';

const links = ['residual', 'machines', 'listen', 'window', 'twins'] as const;
const jobs = ['两张照片', '环形灯带', '两支话筒', '一段录音', '补齐缺格'];
const recap = ['测量与份数', '变换与对称', '边界与盲点', '精度与取舍', '先验与证据'];
const asks = ['换掉相同的平均，再问什么读数会变？', '挪一格，答案要跟着去哪儿？', '两种不同的变化能否在仪器上几乎抵消？', '采到了哪一段，想分清什么？', '哪个结论是观测逼出来的，哪个是模型偏好的？'];

export function Diagnose() {
  const [p, set] = useLesson();
  const [index, show] = useState(() => Math.max(0, ROUTES.findIndex((q, i) => p.routeVotes[i] !== q.answer)));
  const q = ROUTES[index], choice = p.routeVotes[index];
  const complete = allChecked(p);
  const next = ROUTES.findIndex((v, i) => p.routeVotes[i] !== v.answer);
  return <Lesson title="先找出哪一步失效，再决定用什么办法"
    intro="轮班题里，一个差就够用。剧场里，同样两条摘要，能确定晚场总数，却不能排除有人数特别多的一场。现在从五幕各取一件事。先用自己的话说出可能漏掉的区别，再选最该检查的一步。"
    bench={<>
      <h2>五次小判断</h2>
      <div className="a5-review-list">{recap.map((title, i) => <button key={title} type="button" onClick={() => show(i)} aria-pressed={index === i}>
        {i + 1}　{p.routeVotes[i] === ROUTES[i].answer ? title : jobs[i]}<span>{p.routeVotes[i] === ROUTES[i].answer ? '✓ 已核对' : p.routeVotes[i] < 0 ? '待判断' : '再想想'}</span>
      </button>)}</div>
      <p className="ds-small">点任一项可以再看。手记会区分首答和核对后的结果。</p>
      {complete && <div className="a5-card">
        <h3>把五次判断带到同一件事上</h3>
        <ol className="ds-notes">{REVIEW_FIVE.map(v => <li key={v}>{v}</li>)}</ol>
      </div>}
    </>}>
    <span className="a5-marker">委托 {index + 1}</span>
    <h2>{q.case}</h2>
    <Choices label="选择优先检查" options={q.options} value={choice} onChange={v => set({
      routeVotes: withCell(p.routeVotes, index, v),
      routeFirst: p.routeFirst[index] < 0 ? withCell(p.routeFirst, index, v) : p.routeFirst,
    })} />
    {choice >= 0 && <Feedback tone={choice === q.answer ? 'good' : 'retry'}>
      {choice === q.answer ? q.reason : asks[index]}
    </Feedback>}
    {choice === q.answer && next >= 0 && <button type="button" className="ds-btn primary" onClick={() => show(next)}>继续核对下一项</button>}
    {choice >= 0 && <a className="a5-link" href={stepHash(links[index])}>回到这次实验</a>}
    {complete && <Feedback tone="good">把这几个问题当成检查顺序。接下来的修图报告允许你看输入、换输出和质疑评分。最后一次委托不指定模型，测量也交给你设计。</Feedback>}
  </Lesson>;
}

function Pixels({ values, label, mark }: { values: number[]; label: string; mark?: boolean }) {
  return <figure>
    <figcaption className="ds-cap">{label}</figcaption>
    <div className="a5-tiles">{values.map((v, i) => <span key={i} className={mark && i === TARGET ? 'chosen' : undefined}
      style={{ background: `hsl(215 8% ${6 + v * 8.8}%)`, color: v < 5 ? 'white' : '#07162d' }}>{fmt(v, 2)}</span>)}</div>
  </figure>;
}
const verdicts = ['能排除亮格', '一定有亮格', '只凭输入还不能断定'];
export function Blind() {
  const [p, set] = useLesson();
  const trial = useMemo(() => blindRun(true, p.blindEngine), [p.blindEngine]);
  const e = AUDIT_NAMES[p.blindEngine];
  return <Lesson title="修复得很像，就能签下“没有亮格”吗？"
    intro="第五幕综合实验。展览的一张 16×16 灰度照片被缩成 4×4。每个数都是一个 4×4 小块的均值，亮度从 0 到 10。只查橙框里的小块，原图是否有像素达到 8？先不看原图。"
    bench={<>
      <Pixels label="相机实测 · 16 个块均值" values={TILES} mark />
      <Choices label="查看修复方案" compact options={AUDIT_NAMES.map(v => v + ' 方案')} value={p.blindEngine} onChange={blindEngine => set({ blindEngine })} />
      <div className={p.blindPassed ? 'a5-dashboard' : ''}>
        <Pixels label={`${e}补出的 16 个像素`} values={trial.patch} />
        {p.blindPassed && <Pixels label="拆封的原图小块" values={trial.truth} />}
      </div>
      <Readings rows={[[`${e}的块均值`, fmt(trial.mean, 4)], [`${e}的块内峰值`, fmt(trial.max)], ...(p.blindPassed ? [
        ['实物峰值', fmt(trial.target), 'amber'], ['全图峰值信噪比', fmt(trial.psnr, 2) + ' dB'],
      ] as [string, string, string?][] : [])]} />
      <p className="ds-small">三种方案用同一份输入做演示。暂时不知道程序还看过什么。像素显示到小数点后两位，评分使用未舍入的值。</p>
    </>}>
    <h2>相机看到了什么，算法又添了什么？</h2>
    {!p.blindPassed ? <>
      <p>助手说“三种修复的最高值都没到 8，可以排除亮格”。你怎样看？先留下判断，核对前不公布答案。</p>
      <Choices label="修图首判" options={verdicts} value={p.blindGuess} onChange={blindGuess => set({ blindGuess, firstBlind: p.firstBlind || `${verdicts[blindGuess]}。当时在看${e}方案。` })} />
      {p.blindGuess >= 0 && <>
        <p>试着推翻助手。第一张候选全是 5。另造一块，四列按甲、乙、甲、乙交替。整块平均仍为 5，其中至少一格达到 8。</p>
        <TryNumbers labels={['甲列亮度', '乙列亮度']} values={p.blindPair} edit={blindPair => set({ blindPair })} text="提交反例并拆封原图"
          submit={() => {
            const why = blindIssue(p.blindPair);
            if (why) return why;
            set({ blindPassed: true }); return '';
          }} />
      </>}
    </> : <>
      <Feedback tone="good">你造出的 {p.blindPair.join('、')} 和全 5 都能拍出同一个均值。实物刚好由 8、2 交替。现在有原图才能核对这一次确实有亮格。</Feedback>
      <Grid label="三份修图的两种成绩" heads={['方案', '整图 dB', '局部峰值', '判对没']} rows={AUDIT_NAMES.map((s, i) => {
        const v = blindRun(true, i);
        return [s, fmt(v.psnr, 2), fmt(v.max, 3), v.max >= 8 ? '对' : '漏报'];
      })} />
      <p>在同一张原图上，峰值信噪比越高，整图均方误差越小。展览要求哪一种成绩？</p>
      <Question title="这张评分表能支持哪句话？" label="局部与整图" options={['得分最高的能排除亮格', '乙的整图误差较小，三种方案仍都漏报', '三份图都符合原始像素']}
        value={p.blindRule} choose={blindRule => set({ blindRule })} answer={1}
        responses={['实际峰值是 8。即使预测 7.99 仍会判错。', '检查评分还差一步。乙好得格外突出，怎样查它有没有利用本该封存的资料？', '回看橙框，直接测到的只有一个均值。哪怕代回均值完全一致，也未必确定内部像素。']} />
    </>}
  </Lesson>;
}

export function Leak() {
  const [p, set] = useLesson();
  const pair = useMemo(() => [false, true].map(s => AUDIT_NAMES.map((_, j) => blindRun(s, j))), []);
  const rows = pair[p.leakTruth], seen = p.leakSeen.every(Boolean);
  const [i, select] = useState(0);
  const [peek, show] = useState(false);
  if (!p.blindPassed && !peek && !p.leakSeen.some(Boolean)) {
    return <Lesson title="要先试一次盲审吗？" intro="这一页会拆开上一步封存的原图。先在没见过原图时做判断，才能检验自己会不会被高分说服。"
      bench={<><h2>原图还在信封里</h2><a className="a5-link" href={stepHash('blind')}>先去盲审修图 →</a></>}>
      <p>如果只想研究如何检查程序用过哪些数据，也可以直接进入对照实验。</p>
      <button type="button" className="ds-btn" onClick={() => show(true)}>直接查看泄漏对照</button>
    </Lesson>;
  }
  return <Lesson title="锁住相机输入，偷偷调换封存的原图"
    intro="在实验室做一次对照。把橙框内原图换成全 5 或 8、2 交替，其余地方完全一样。相机送给程序的 16 个数逐个相同。三个程序版本和参数都固定，也没有随机性。只换评分用的原图，输出该变吗？"
    bench={<>
      <Choices label="替换隐藏原图" options={['全是 5', '8 与 2 交替']} compact value={p.leakTruth} onChange={leakTruth => set({ leakTruth })} />
      <Readings rows={[['两份低清输入不同的格数', pair[0][0].values.filter((v, k) => v !== pair[1][0].values[k]).length, 'green']]} />
      <Choices label="查看程序输出" options={AUDIT_NAMES} compact value={i} onChange={select} />
      <div className="a5-dashboard">
        <Pixels label="评分者保管的原图块" values={rows[i].truth} />
        <Pixels label={`程序${AUDIT_NAMES[i]}的输出`} values={rows[i].patch} />
      </div>
      <Grid label="同样输入的峰值" heads={['输出峰值', ...AUDIT_NAMES]} rows={pair.map((r, k) => [k ? '有条纹' : '全是 5', ...r.map(v => k === p.leakTruth || p.leakSeen[k] ? fmt(v.max) : '待测')])} focus={p.leakTruth} />
      {!seen && <button className="ds-btn primary" type="button" disabled={p.leakSeen[p.leakTruth]} onClick={() => set({ leakSeen: withCell(p.leakSeen, p.leakTruth, true) })}>
        {p.leakSeen[p.leakTruth] ? '切换隐藏原图再试' : '记下三份输出'}</button>}
    </>}>
    <h2>盯住输出本身</h2>
    <p>评分当然会随着参考图改变。这里不看分数，直接看同一位置的像素。若程序只读这 16 个数，它怎么知道刚才换过原图？</p>
    {seen && <>
      <p>哪一份输出值得追查？</p>
      <Choices label="定位泄漏" options={AUDIT_NAMES} value={p.leakPick} compact onChange={leakPick => set({ leakPick })} />
      {p.leakPick >= 0 && p.leakPick !== 1 && <Feedback tone="retry">对照两行。这个程序给出的峰值没变。哪一列出现了变化？</Feedback>}
      {p.leakPick === 1 && <>
        <Feedback tone="good">乙读到了答案。它把丙的插值结果加上 0.88 × (原图 − 插值)。知道原图后只剩 12% 的误差，当然容易拿高分。这叫<strong>数据泄漏</strong>。</Feedback>
        <p>丙只用周围块均值插值。甲用另一批合成图块学到固定特征的权重，再用低清输入推测细节。两者都看不到这次的原图。</p>
        <Question title="如果真实任务没有原图可供核对呢？" label="没有真值怎样检验" options={['多数程序意见一致就够了', '把原图换一换没有变化就证明绝无泄漏', '复算现有读数，设计独立检查，保留未排除的解释']}
          value={p.leakRule} choose={leakRule => set({ leakRule })} answer={2}
          responses={['三份答案刚才一起漏报。它们可能有相同的盲点。', '交换一次只能检出部分问题。还要检查训练资料、特征生成和选参过程。', '下一站没有原图。你将从接线开始，负责自己的证据。']} />
      </>}
    </>}
    <details><summary>这几张图是怎样算的？</summary>
      <p>三种输出由本地程序实时计算。甲用 640 个独立生成的斜边、波纹和缓坡图块学习。每个低清块与八个邻居作差，计算线性、正弦和 ReLU 特征，再用岭回归学习 16 个细节读数。预测后让细节均值为零。</p>
      <p>有原图时，按 0 到 10 的亮度计算 <MathTex tex="\mathrm{PSNR}=10\log_{10}(10^2/\mathrm{MSE})" />。乙把误差乘 0.12，分数比丙虚高约 18.42 dB。进阶的彩色照片实验保留了这组对照。</p>
    </details>
  </Lesson>;
}
