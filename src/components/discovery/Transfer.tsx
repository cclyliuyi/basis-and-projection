import { useState } from 'react';
import { Download } from 'lucide-react';
import { OpenTable } from './fifth/OpenTable';
import { Fieldbook, fieldbookText } from './fifth/Fieldbook';
import { BLIND_TEST_CASES } from '../../math/u20';
import { TANK_TASK } from '../../math/act1Link';
import { RETEST } from '../../math/act2Retest';
import { SYMMETRY_REVIEW } from '../../state/act2Progress';
import { EVIDENCE_REVIEW } from '../../state/act4Progress';
import { RECHECK } from '../../math/act4Transfer';
import { MODE_REVIEW } from '../../state/act3Progress';
import { SECOND_VISIT } from '../../math/act3Transfer';
import {
  checkAudience, checkLight, checkShifts, LIGHT, LIGHT_FIELDS, LIGHT_GROUPS, mean, measure,
  REPORT, SHIFTS, SHIFT_FIELDS, SHIFT_LABELS,
} from '../../math/discovery';
import { pocketMethod } from '../../data/throughline';
import { archives, CourseNotes } from './course/CourseNotes';
import { highlights } from '../../state/courseEvidence';
import { FiveQuestions } from './course/Bridge';
import { PracticeBook, PracticeDoor } from './course/Practice';
import { downloadMarkdown } from './course/download';
import { practiceNotes } from '../../state/practiceProgress';
import { describeDecisions, describeShift, EXTRA, VERDICTS } from '../../state/discoveryProgress';
import { useStudyStore } from '../../state/studyStore';
import { Choices, Feedback, Prompt, Row, signed, withCell } from './Elements';

const shiftHints = [
  '先把同一种班次圈在一起。希望哪组增加时读数也跟着增加？',
  '想一想，假如原始记录恰好等于一份模板，机器会读到几？',
  '夜班是第 2、4 格。用原始读数除以一份模板量自己的读数。再分别求两类班次的均值。',
];
const witnessHints = [
  '试着保持两组的总人数各自不变，只在同一组内部调动人数。',
  '从 AI 给的记录出发，找一个离 15 最近的数。让它多出几人，再从另一场扣掉同样的人数。',
  '保持早场不动。一个晚场填 15，另一个仍是 12，最后一场应该填多少才能凑出 36？',
];

function Hints({ items, count, onHint }: { items: string[]; count: number; onHint: () => void }) {
  return (
    <div className="ds-hints">
      {items.slice(0, count).map((hint, i) => <p key={i}>{hint}</p>)}
      {count < items.length && <button className="ds-link" type="button" onClick={onHint}>
        {count ? '再提示一步' : '我需要提示'} ({count}/{items.length})
      </button>}
    </div>
  );
}

export function ShiftTask() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [error, setError] = useState<string | null>(null);
  const edit = (change: Partial<typeof p>) => {
    setError(null);
    updateDiscovery({ ...change, shiftDone: false });
  };

  return (
    <>
      <Prompt title="哪种班次的产量更高？">
        {p.lawChecked && '在弦的实验里，换一个检验点就看见了细波。现在换一个行业，先想清一个读数够不够用。'}
        一条生产线记录了连续四个班次的产量。机器把每一格乘上你选的权重，再把结果相加。班长想比较夜班和白班的平均产量。你会怎么设置机器？
      </Prompt>
      <form className="ds-stage" onSubmit={e => {
        e.preventDefault();
        const issue = checkShifts(p.weights, p.answers);
        setError(issue);
        updateDiscovery({
          firstShift: p.firstShift || describeShift(p),
          shiftCount: p.shiftCount + 1,
          shiftDone: !issue,
          shiftAssisted: p.shiftHints > 0,
        });
      }}>
        <div className="ds-bench ds-stack">
          <div>
            <div className="ds-cap">生产记录 · 件</div>
            <div className="ds-headings">{SHIFT_LABELS.map(v => <span key={v}>{v}</span>)}</div>
            <Row values={SHIFTS} tone="signal" />
          </div>
          <div className="ds-rule">
            <h3>给每格选一个权重</h3>
            <p>只能用 −2 或 +2。夜班均值更高时读数应为正，两组均值相同时读数应为零。换一批记录也要成立。</p>
          </div>
          <div className="ds-selects">
            {p.weights.map((value, i) => (
              <label key={i}>{SHIFT_LABELS[i]}
                <select required aria-label={SHIFT_LABELS[i] + '权重'} value={value}
                  onChange={e => edit({ weights: withCell(p.weights, i, e.target.value) })}>
                  <option value="">选</option><option value="-2">−2</option><option value="2">+2</option>
                </select>
              </label>
            ))}
          </div>
          <p className="ds-small">还原时，先让每格都等于总体均值，再加上若干份你设置的模板。</p>
        </div>
        <div className="ds-side ds-stack">
          <h2>独立算一遍</h2>
          {SHIFT_FIELDS.map((field, i) => (
            <label className="ds-line" key={field}>{field}
              <input type="number" step="any" inputMode="decimal" value={p.answers[i]} required
                onChange={e => edit({ answers: withCell(p.answers, i, e.target.value) })} />
            </label>
          ))}
          {!p.shiftDone && <button className="ds-btn primary" type="submit">核对我的计算</button>}
          {error && <Feedback tone="retry">{error}</Feedback>}
          {p.shiftDone ? (
            <>
              <Feedback tone="good">
                −6 + 18 − 10 + 14 = 16，模板量自己也是 16，所以只用 1 份。夜班平均 8 件，白班平均 4 件，相差 4 件。
              </Feedback>
              <div><div className="ds-cap">均值 6 加一份模板，重建得到</div>
                <Row values={p.weights.map(v => 6 + Number(v))} tone="result" /></div>
              <p>两类均值都保住了。同一类班次内部的高低还看得见吗？下一位委托人恰好关心单场峰值。</p>
            </>
          ) : <Hints items={shiftHints} count={p.shiftHints} onHint={() => updateDiscovery({ shiftHints: p.shiftHints + 1 })} />}
        </div>
      </form>
    </>
  );
}

const sessions = ['早一', '晚一', '早二', '晚二', '早三', '晚三'];
const claims = ['三个晚场合计来了 36 人。', '没有任何一场达到 15 人。'];

export function AuditTask() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const confirmed = p.decisionsChecked;
  return (
    <>
      <Prompt title="这份 AI 报告，哪句话能签字？">
        一家小剧场连续三天每天各开一个早场、一个晚场。原始记录丢了，只剩两项摘要。请逐句判断哪些结论有数据支持。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <h2>剧场留下的摘要</h2>
          <div className="ds-evidence">
            <div>六场平均每场 <strong>10 人</strong></div>
            <div>晚场平均比早场多 <strong>4 人</strong></div>
          </div>
          <div className="ds-rule">
            <div className="ds-cap">AI 给出的一种还原 · 人</div>
            <div className="ds-headings ds-six">{sessions.map(label => <span key={label}>{label}</span>)}</div>
            <Row values={REPORT} tone="signal" />
          </div>
          <p className="ds-small">示例报告由教材提供。判断时只用上面两项摘要。</p>
        </div>
        <div className="ds-side ds-stack">
          {claims.map((claim, i) => (
            <div key={claim}>
              <h3>{claim}</h3>
              {confirmed ? <p className="ds-green">{VERDICTS[p.decisions[i]]}</p>
                : <Choices label={claim} compact options={VERDICTS} value={p.decisions[i]} onChange={n => {
                    setFeedback(null);
                    updateDiscovery({ decisions: withCell(p.decisions, i, n) });
                  }} />}
            </div>
          ))}
          {!confirmed && (
            <button className="ds-btn primary" type="button" onClick={() => {
              if (p.decisions.includes(-1)) { setFeedback('请给两句话各选一个判断。'); return; }
              const issue = p.decisions[0] !== 0 ? '先算六场总人数。三场晚场合计比三场早场多几人？能反推出晚场总数吗？'
                : p.decisions[1] !== 2 ? 'AI 的还原符合摘要。可是所有符合摘要的记录，都只能长成这样吗？' : null;
              setFeedback(issue);
              updateDiscovery({ firstDecision: p.firstDecision || describeDecisions(p.decisions), decisionsChecked: !issue });
            }}>提交判断</button>
          )}
          {feedback && <Feedback tone="retry">{feedback}</Feedback>}
          {confirmed && <Feedback tone="good">六场共有 60 人，晚场合计比早场多 12 人，所以晚场总数一定是 36。第二句还需要证据。请在下面亲自验证。</Feedback>}
        </div>
      </div>
      {confirmed && (
        <form className="ds-challenge ds-stack" onSubmit={e => {
          e.preventDefault();
          const issue = checkAudience(p.audience);
          setEvidenceError(issue);
          updateDiscovery({
            firstWitness: p.firstWitness || p.audience.join(', '),
            witnessCount: p.witnessCount + 1, witnessDone: !issue, witnessAssisted: p.witnessHints > 0,
          });
        }}>
          <h2>用同一份摘要，造出另一种可能</h2>
          <p>填六个非负整数。两项摘要必须都吻合，但至少有一场达到 15 人。</p>
          <div className="ds-counts">
            {sessions.map((label, i) => (
              <label key={label}>{label}
                <input aria-label={label + '人数'} type="number" inputMode="numeric" min={0} step={1} required
                  value={p.audience[i]} onChange={e => {
                    setEvidenceError(null);
                    updateDiscovery({ audience: withCell(p.audience, i, e.target.value), witnessDone: false, extra: -1 });
                  }} />
              </label>
            ))}
          </div>
          {!p.witnessDone && <button type="submit" className="ds-btn primary">检验这份反例</button>}
          {evidenceError && <Feedback tone="retry">{evidenceError}</Feedback>}
          {p.witnessDone ? (
            <>
              <Feedback tone="good">两份记录都满足摘要。AI 的最大值是 12 人，你的是 {Math.max(...p.audience.map(Number))} 人。
                <strong>摘要相同，问题的答案却相反。</strong>任何只看到这份摘要的程序都无法保证判断正确。</Feedback>
              <div className="ds-stack">
                <div>
                  <div className="ds-cap ds-red">你的记录减去 AI 的重建 · 人</div>
                  <div className="ds-headings ds-six">{sessions.map(label => <span key={label}>{label}</span>)}</div>
                  <Row values={REPORT.map((v, i) => Number(p.audience[i]) - v)} tone="error" showSign />
                </div>
                <p>把三个早场的差值加起来，再把三个晚场的差值加起来。两次都得到 0。<strong>这就是四格照片里那种残差。</strong>两项摘要都量不到它，偏偏它决定了有没有一场达到 15 人。</p>
              </div>
              <h3>如果下次只想知道有没有一场达到 15 人，最少还要多记什么？</h3>
              <Choices label="选择最少的额外记录" options={EXTRA} value={p.extra} onChange={extra => updateDiscovery({ extra })} />
              {p.extra >= 0 && <Feedback tone={p.extra === 1 ? 'good' : 'retry'}>{[
                '总人数已经能从均值算出来。两份记录的总数相同，仍然区分不开。',
                '一个标志就能回答这道题。如果还要追查是哪场，就得另外记场次。',
                '完整记录当然够用。如果只关心有没有达到 15 人，还可以再少记一点吗？',
              ][p.extra]}</Feedback>}
            </>
          ) : <Hints items={witnessHints} count={p.witnessHints} onHint={() => updateDiscovery({ witnessHints: p.witnessHints + 1 })} />}
        </form>
      )}
    </>
  );
}

const allowedWeights = Array.from({ length: 13 }, (_, i) => i - 6);

function LightTest() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [error, setError] = useState<string | null>(null);
  const edit = (change: Partial<typeof p>) => {
    setError(null);
    updateDiscovery({ ...change, lightDone: false });
  };
  const weights = p.lightWeights.map(Number);
  const solution = p.lightDone ? measure(LIGHT, weights) : null;
  return (
    <details className="ds-challenge ds-retest">
      <summary>独立复测 · 两组测点数量不同，怎样比较采光？{p.lightDone && '　已验证'}</summary>
      <p>温室有两个窗边测点、四个里侧测点，数值越大越亮。只能再传一个加权和。窗边平均更亮时读数要为正，两组一样亮时读数要为零。组内对调测点，读数不能变。规则要对下一批数据也成立。</p>
      <form className="ds-stage" onSubmit={e => {
        e.preventDefault();
        const issue = checkLight(p.lightWeights, p.lightAnswers);
        setError(issue);
        updateDiscovery({
          lightCount: p.lightCount + 1, lightDone: !issue,
          firstLight: p.firstLight || `权重 (${p.lightWeights.join(', ')})，读数 ${p.lightAnswers[0]}，份数 ${p.lightAnswers[1]}，均值差 ${p.lightAnswers[2]}。`,
        });
      }}>
        <div className="ds-stack">
          <p>每个测点可选 −6 到 +6 的整数权重。</p>
          <div className="ds-selects ds-six">
            {LIGHT_GROUPS.map((label, i) => (
              <label key={i}>{i + 1} · {label}
                <b>{LIGHT[i]}</b>
                <select required aria-label={`第 ${i + 1} 点${label}权重`} value={p.lightWeights[i]}
                  onChange={e => edit({ lightWeights: withCell(p.lightWeights, i, e.target.value) })}>
                  <option value="">选</option>
                  {allowedWeights.map(n => <option key={n} value={n}>{signed(n)}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="ds-small">接收端知道六个测点的总体均值。请让它只用这个均值和你的模板，拼出能保留两组平均值的记录。</p>
        </div>
        <div className="ds-stack">
          {LIGHT_FIELDS.map((field, i) => (
            <label key={field} className="ds-line">{field}
              <input required type="number" inputMode="decimal" step="any" value={p.lightAnswers[i]}
                onChange={e => edit({ lightAnswers: withCell(p.lightAnswers, i, e.target.value) })} />
            </label>
          ))}
          {!solution && <button className="ds-btn primary" type="submit">检验我的方案</button>}
          {error && <Feedback tone="retry">{error}</Feedback>}
          {solution && <Feedback tone="good">
            你的模板量自己得到 {solution.self}，{solution.reading} ÷ {solution.self} = {solution.coefficient}。
            窗边均值为 12，里侧为 3。窗边的测点只有一半，每个测点的权重绝对值恰好要加倍。
          </Feedback>}
        </div>
      </form>
      {solution && <div className="ds-stack">
        <div className="ds-cap">用你的方案重建 · 总体均值 {mean(LIGHT)} 加 {solution.coefficient} 份模板</div>
        <Row tone="result" values={weights.map(v => mean(LIGHT) + v * solution.coefficient)} />
        <p>把这组权重全部换一个刻度，读数、份数和最终的均值差，哪个会保持不变？你可以直接修改上面的方案再试。</p>
      </div>}
    </details>
  );
}

const review = '隔几天再试。两张照片的平均亮度都是 5，右半都比左半平均亮 4。能确定它们都有像素达到 8 吗？给出证据。';

export function Notebook() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const download = () => {
    const notes = archives(p).flatMap(g => g.lines.length ? ['### ' + g.name, ...g.lines] : []);
    const exams = practiceNotes(p.practice);
    const content = [
      '# 基与投影 · 我的学习手记', ...highlights(p), ...pocketMethod(),
      '## 我修正了什么', p.revision || '尚未填写',
      '## 我会怎样处理下一个新问题', p.reflection || '尚未填写',
      '## 隔几天，合上手记再做', review,
      ...(p.probePassed ? ['## 第二幕 · 下次怎样从对称性找基', ...SYMMETRY_REVIEW.map((q, i) => `${i + 1}. ${q}`)] : []),
      ...(p.pipePassed ? ['## 第三幕 · 下次怎样检验模式与测量', ...MODE_REVIEW.map((q, i) => `${i + 1}. ${q}`)] : []),
      ...(p.flashPassed ? ['## 第四幕 · 复原的证据够不够', ...EVIDENCE_REVIEW.map((q, i) => `${i + 1}. ${q}`)] : []),
      '## 第一幕选做复测 · 两个水箱', TANK_TASK, '在第一幕“独立验收”末尾可核对答案。',
      '## 第二幕选做复测 · 六路调光器', RETEST, '在第二幕“独立布点”末尾可操作两台机器并核对答案。',
      '## 第三幕选做复测 · 两台装置', SECOND_VISIT, '在第三幕“独立验管”末尾核对两步结果。',
      '## 第四幕选做复测 · 鸟鸣记录器', RECHECK, '在第四幕“独立验灯”末尾复测。',
      ...fieldbookText(p.myStudy),
      ...p.caseDrafts.flatMap((note, i) => note.trim() ? [
        '## 案例预测　' + BLIND_TEST_CASES[i].title, BLIND_TEST_CASES[i].prompt, note,
      ] : []),
      ...(exams.length ? ['## 我的独立换题记录', ...exams] : []),
      ...(notes.length ? ['## 完整实验记录', ...notes] : []),
    ].join('\n\n');
    downloadMarkdown('基与投影-我的手记.md', content);
  };
  return (
    <>
      <Prompt title="我的手记">
        按幕回看实验、初次判断和订正。想试试离开提示还能不能做，可以先从换题册抽一道新题。
      </Prompt>
      <PracticeBook />
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <CourseNotes progress={p} />
          {(!p.shiftDone || !p.witnessDone || p.extra !== 1) &&
            <p className="ds-small">第五幕还有待检验的任务　{!p.shiftDone && <a href="#/guide/5/shifts">轮班计算</a>}　{!p.witnessDone || p.extra !== 1 ? <a href="#/guide/5/audit">{!p.witnessDone ? '客流反例' : '最少补测'}</a> : null}</p>}
        </div>
        <div className="ds-side ds-stack">
          <label>我原先怎么想？哪个结果让我改了主意？
            <textarea rows={3} maxLength={1000} value={p.revision} placeholder="我原来以为……，后来看到……"
              onChange={e => updateDiscovery({ revision: e.target.value })} />
          </label>
          <label>我想带走的一条方法
            <textarea rows={4} maxLength={1000} value={p.reflection} placeholder="遇到……时，我会先量……，再用……检查。如果仍然分不清，我会……"
              onChange={e => updateDiscovery({ reflection: e.target.value })} />
          </label>
          <button className="ds-btn primary" type="button" onClick={download}><Download size={16} /> 下载我的手记</button>
          <p className="ds-small">记录保存在当前浏览器。下载的 Markdown 文件包括五幕复测、自己的实验方案和给 AI 的复核问题。</p>
          <p className="ds-small">还拿不准该选哪把尺？去<a href="#/playbook">五步方法论</a>，按遇到的困难查找实验。</p>
          <details><summary>隔几天，再用一张白纸试试</summary>
            <p>{review}</p>
            <details><summary>写下两份记录后再核对</summary>
              <p>比较 (2, 4, 6, 8) 和 (3, 3, 7, 7)。两项摘要一样，后者没有像素达到 8。只需一个反例，就能否定“都达到”的保证。</p>
            </details>
          </details>
        </div>
      </div>
      <section className="ds-stack notebook-transfer">
        <h2>下次遇到一个新问题，你会先做什么？</h2>
        <p>合上记录，先试一件新委托。再用下面的五个问题，检查自己做过的判断。</p>
        <PracticeDoor unit="U20" />
      </section>
      <FiveQuestions />
      <OpenTable />
      <Fieldbook />
      <button className="ds-btn primary" type="button" onClick={download}><Download size={16} /> 下载手记与我的实验方案</button>
      <LightTest />
    </>
  );
}
