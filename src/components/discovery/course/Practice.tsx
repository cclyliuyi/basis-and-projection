import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Check, ChevronRight, PenLine, X } from 'lucide-react';
import {
  dyeDesign, dyeInstrument, EDITIONS, numericAnswer, practiceProblem, PRACTICE_STOPS, UNITS, type Unit,
} from '../../../math/independentPractice';
import {
  newAttempt, newSeries, nextEdition, pickReview, practiceSummary, recordAttempt, saveAttempt, solved, status, validResponse,
  type Attempt, type Help,
} from '../../../state/practiceProgress';
import { useLesson } from '../second/Bench';
import { Feedback, withCell } from '../Elements';
import { STEP_BY_ID, stepHash } from '../../../data/questionGuides';

export function PracticeDoor({ unit }: { unit: Unit }) {
  const [{ practice }] = useLesson();
  const [open, toggle] = useState(false);
  const series = practice[unit];
  const i = series?.current ?? 0;
  const problem = practiceProblem(unit, i);
  const label = status(problem, series?.rows[i]);
  return <>
    <div className="bp-door">
      <div>
        <div className="bp-overline">{unit === 'U20' ? '全书独立任务' : '换题试一试'} · 选做</div>
        <h3>{problem.title}</h3>
        <p>{series?.rows[i] ? `${EDITIONS[i]}卷 · ${label}。可接着做，也可以换卷。` :
          unit === 'U20' ? '只给委托和仪表。你来设计测量，先写预测，再打开复测。' : '合上示范。换一个情境，先自己算，再看提示。'}</p>
      </div>
      <button type="button" className="bp-outline" onClick={() => toggle(true)}><PenLine size={16} />{series?.rows[i] ? '回到换题练习' : '合上示范做题'}</button>
    </div>
    {open && <PracticeDialog unit={unit} close={() => toggle(false)} />}
  </>;
}

function PracticeDialog({ unit, close, mixed = false }: { unit: Unit; close: () => void; mixed?: boolean }) {
  const [{ practice }, set] = useLesson();
  const series = practice[unit] ?? newSeries();
  const index = series.current;
  const q = practiceProblem(unit, index);
  const r = series.rows[index] ?? newAttempt(q);
  const done = solved(q, r);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const [message, say] = useState('');
  const next = nextEdition(series);

  const design = unit === 'U20';
  const planning = !!q.brief && !r.opened;
  const phase = design && !done ? !r.connected ? 1 : !r.prediction.length ? 2 : 3 : 3;
  const until = phase === 1 ? 4 : phase === 2 ? 6 : q.labels.length;
  const help = design ? r.dyeHelp?.[phase - 1] ?? 0 : r.help;
  const showing = done || help === 2;
  const masked = mixed && !(showing && phase === 3);
  const hint = phase === 1 ? '先让一桶碰到返工线，另一桶要配到多少？如果两桶同时多 1，两个权重加起来应是多少？'
    : phase === 2 ? '一轮后，甲有自己的四分之三和乙的四分之一，乙恰好相反。两桶的差变成几倍？仪表的误差也要跟着换刻度。' : q.hint;
  const steps = phase === 1 ? '两桶起初的和是均值的两倍。可让一桶比均值多 2，另一桶少 2。要让两桶一起增加时读数不变，两个权重得一正一负、大小相等，例如 1 和 −1。'
    : phase === 2 ? '每轮一交换，两桶的差就减半。用读数除以甲的权重，得到交换后的差，误差界除以权重的绝对值。还原两轮前的差要乘 4。较浓的一桶比均值多半个原始差的绝对值。' : q.explain;
  const put = (patch: Partial<Attempt>) => set({ practice: saveAttempt(practice, unit, index, { ...r, ...patch }) });
  const other = (i: number) => {
    say('');
    set({ practice: saveAttempt(practice, unit, i) });
  };
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [index, planning]);
  const follow = () => requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: 'nearest' }));
  const notify = (s: string) => { say(s); follow(); };
  function check(e: FormEvent) {
    e.preventDefault();
    if (done) return;
    if (planning) {
      put({ opened: true });
      return;
    }
    const a = validResponse(r.draft.slice(0, until));
    if (!a) {
      const id = r.draft.slice(0, until).findIndex(x => numericAnswer(x) === undefined);
      dialog.current?.querySelectorAll('input')[id]?.focus();
      notify(`“${q.labels[id]}”还需要一个有效的数。小数和分数都可以，例如 −0.5 或 −1/2。`);
      return;
    }
    if (phase === 1) {
      const connected = dyeDesign(index, a);
      put({ firstDesign: r.designs ? r.firstDesign : r.draft.slice(0, 4), designs: r.designs + 1, connected });
      if (!connected) {
        notify('这份反例或接线还不能成立。把浓度代回原记录，再用两桶同时增浓的情况检验权重。');
        return;
      }
    } else if (phase === 2) {
      put({ prediction: r.draft.slice(4, 6) });
    } else {
      const submitted = recordAttempt(r);
      put(submitted);
      if (!solved(q, submitted)) {
        notify('这组数还不能同时满足要求。请代回题目检查。可以自己改，或按需打开一条提示。');
        return;
      }
    }
    say('');
    requestAnimationFrame(() => {
      if (phase < 3) dialog.current?.querySelector<HTMLElement>('.bp-case-step:last-of-type')?.scrollIntoView({ block: 'start' });
      else follow();
    });
  }
  const inputs = (from: number, to: number, locked = false) => (
    <div className="bp-fields">
      {q.labels.slice(from, to).map((label, ix) => {
        const j = ix + from;
        return <label key={label}>{label}
          <input type="text" inputMode="text" autoComplete="off" spellCheck={false} maxLength={22} readOnly={done || locked}
            value={r.draft[j]} onChange={e => {
              put({ draft: withCell(r.draft, j, e.target.value) }); say('');
            }} />
        </label>;
      })}
    </div>
  );
  const reports = design && r.connected ? dyeInstrument(index, numericAnswer(r.draft[2])!) : null;
  return <dialog className="bp-paper" ref={dialog} aria-labelledby="bp-paper-title"
    onKeyDown={e => { if (e.key === 'Escape' || e.ctrlKey || e.metaKey) e.stopPropagation(); }}
    onCancel={e => { e.preventDefault(); close(); }}>
    <header>
      <strong>{masked ? '随机抽查' : '第 ' + (UNITS.indexOf(unit) + 1) + ' 组 · 独立换题'}</strong>
      <button type="button" className="ds-link" onClick={close}>保存并返回<X size={17} /></button>
    </header>
    <div className="bp-page">
      <h2 id="bp-paper-title" ref={heading} tabIndex={-1}>{masked ? '先看委托，自己选办法' : q.title}</h2>
      <div className="bp-editions" role="group" aria-label="选择换题练习">
        {EDITIONS.map((key, j) => <button key={key} type="button" aria-pressed={j === index} onClick={() => other(j)}>
          {key}卷 {series.rows[j] && solved(practiceProblem(unit, j), series.rows[j]!) && <Check size={14} aria-label="已核对" />}
        </button>)}
        <span>{status(q, series.rows[index])}</span>
      </div>
      <form onSubmit={check} noValidate>
        <p>{q.given}</p>
        {q.table && <table aria-label="题目数据"><thead><tr>{q.table[0].map(x => <th key={x}>{x}</th>)}</tr></thead>
          <tbody>{q.table.slice(1).map((row, j) => <tr key={j}>{row.map((x, k) => <td key={k}>{x}</td>)}</tr>)}</tbody></table>}
        {q.brief && <p>{q.brief}</p>}
        {planning ? <>
          <label className="bp-why">还没看解题步骤时，我会这样做
            <textarea rows={5} maxLength={750} value={r.plan ?? ''} onChange={e => put({ plan: e.target.value })} />
          </label>
          <p className="ds-small">可以写在纸上。展开验算后，屏幕上的初稿会保留供你前后对照，文字不自动评分。</p>
          <div className="bp-actions"><button type="submit" className="ds-btn primary">
            {r.plan?.trim() ? '保留初稿，开始验算' : '直接展开验算要求'}
          </button></div>
        </> : <>
        {r.plan?.trim() && <details><summary>回看我没见过步骤时的方案</summary><p className="bp-draft">{r.plan}</p></details>}
        <p>{q.ask}</p>
        {masked && <p className="bp-evidence">先在纸上写下你会怎样做。核对后再回看这道题来自哪里。</p>}
        <p className="ds-small">可以用纸笔。输入整数、小数或分数，负号可以写成 − 或 -。</p>
        {inputs(0, design ? 4 : q.labels.length, r.connected)}
        {reports && <section className="bp-case-step">
          <h3>初测　{reports[0][0]} ± {reports[0][1]}</h3>
          <p>这是两轮交换后，甲、乙的浓度各自乘上你选的权重再相加的读数。± 后写的是误差的绝对值上限。算出<strong>交换前较浓一桶</strong>所有可能浓度的最小值和最大值。先交区间，暂不评判。开封后可以订正，原预测会保留。</p>
          {inputs(4, 6)}
        </section>}
        {reports && phase === 3 && <section className="bp-case-step">
          <h3>复测　{reports[1][0]} ± {reports[1][1]}</h3>
          <p>打开前你写的是 [{r.prediction.join(', ')}]。同一批染料、同一副接线，复测更精确。两次都要符合。再写交换前较浓一桶的范围。一定返工填 1，能放行填 0，仍不能定填 2。</p>
          {inputs(6, 9)}
        </section>}
        <label className="bp-why">我凭什么这样判断？<span> 可选，留给自己复查</span>
          <textarea rows={2} maxLength={450} value={r.why} onChange={e => put({ why: e.target.value })} />
        </label>
        {!done && <div className="bp-actions">
          <button type="submit" className="ds-btn primary">{phase === 1 ? '接上仪表' : phase === 2 ? '记下区间，打开复测' : '核对我的答案'}</button>
          {!showing && <button className="ds-link" type="button" onClick={() => { say('');
            const level = help === 0 ? 1 : 2;
            put({ help: Math.max(r.help, level) as Help,
              dyeHelp: design ? withCell<Help>(r.dyeHelp ?? [0, 0, 0], phase - 1, level) : undefined });
            follow(); }}>
            {help ? '看一次拆解' : '给一点提示'}
          </button>}
        </div>}
        </>}
      </form>
      <div ref={feedback} className="bp-results">
        {message && <Feedback tone="retry">{message}</Feedback>}
        {help === 1 && !done && <Feedback>{hint}</Feedback>}
        {showing && <>
          <Feedback tone={done ? 'good' : 'info'}>
            <strong>{done ? status(q, r) + '。' : '拆开看一步。'}</strong>{steps}
          </Feedback>
          {phase === 3 && <p><strong>留给自己的追问　</strong>{q.reflect}</p>}
        </>}
        {r.tries > 0 && <p className="ds-small">首次提交　{r.first.join(' / ')}　共 {r.tries} 次{r.help ? '，使用过帮助' : ''}</p>}
        {design && r.designs > 0 && <p className="ds-small">初次反例与接线　{r.firstDesign.join(' / ')}　共 {r.designs} 次</p>}
        {done && design && r.plan?.trim() && <div className="bp-evidence">
          <strong>验算前我写的是</strong><p className="bp-draft">{r.plan}</p>
          <p>圈出初稿里你真正量到的数，给按假设推回去的数画下划线。哪一条证据若改变，你会撤回刚才的决定？</p>
        </div>}
        {showing && phase === 3 && <div className="bp-actions">
          {next >= 0 && <button type="button" className="bp-outline" onClick={() => other(next)}>换一题，独立再试<ArrowRight size={16} /></button>}
          <button type="button" className="ds-link" onClick={close}>回到教材</button>
          {mixed && !design && <a href={stepHash(PRACTICE_STOPS[unit])} onClick={close}>回看导学 · {STEP_BY_ID[PRACTICE_STOPS[unit]].label}</a>}
        </div>}
      </div>
      <p className="ds-small">只核对可计算的答案。记下本卷的首次作答和提示使用情况，文字理由留给你自己判断。进度保存在本机。</p>
    </div>
  </dialog>;
}

export function PracticeBook() {
  const [{ practice }, update] = useLesson();
  const [unit, open] = useState<Unit | null>(null);
  const [mixed, hideUnit] = useState(false);
  const canMix = !!pickReview(practice, 0);
  const draw = () => {
    const picked = pickReview(practice);
    if (!picked) return;
    update({ practice: saveAttempt(practice, picked.unit, picked.index) });
    hideUnit(true);
    open(picked.unit);
  };
  const rows = UNITS.map(u => practiceSummary(practice, u));
  const passed = rows.filter(s => s.passed).length, first = rows.filter(s => s.first).length;
  return <details className="bp-index">
    <summary>全书换题册　{passed} / {UNITS.length} 组有做对的记录</summary>
    <p>其中 {first} 组至少有一卷首次提交就做对，且没有打开提示。只说明这一题的数字核对通过。换个情境还能解释为什么，才值得带走。</p>
    <p className="ds-small">每组三卷。隔几天再来，抽查会优先从做过却还没有独立首答通过的组里选一份空白卷。组号和题名暂时隐藏。你也可以自己挑一组。</p>
    {canMix ? <button type="button" className="bp-outline" onClick={draw}>随机抽查 · 隐去题名</button> :
      <p>每卷都有记录了。可以从下面挑一题复盘，或带着自己的测量方案去做新实验。</p>}
    <div>{UNITS.map((u, j) => {
      const s = rows[j];
      return <button type="button" key={u} onClick={() => { hideUnit(false); open(u); }}>
        <b>{String(j + 1).padStart(2, '0')}</b><span>{practiceProblem(u, 0).title}</span>
        <small className={s.first ? 'ds-green' : ''}>{s.first ? '首试通过' : s.passed ? '改后通过' : s.count ? '待复查' : '未试'}</small>
        <ChevronRight size={15} />
      </button>;
    })}</div>
    {unit && <PracticeDialog unit={unit} mixed={mixed} close={() => open(null)} />}
  </details>;
}
