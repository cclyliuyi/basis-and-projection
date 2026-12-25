import { useState } from 'react';
import { birdCheck, BRIGHT_RANGE, DIM_RANGE, lampCheck, LAMP_ACTIONS, LAMP_CHANNELS, LAMP_MEANS, LAMP_OPTIONS, lampVerdict, RECHECK } from '../../../math/act4Transfer';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { EVIDENCE_REVIEW } from '../../../state/act4Progress';
import { NumberPair } from '../ActOneElements';
import { Choices, Feedback } from '../Elements';
import { Lesson, useLesson } from '../second/Bench';
import { TryNumbers, tuple } from '../third/Tools';
import { Readings, Strip } from './Instruments';

const hints = [
  '一组里两个数的和已经知道。哪一组有可能让其中一个数达到 8？',
  '让两轮先一样亮，再从一轮挪一点给另一轮。找一个能对调换作出反应的读数。',
  '若 z = 倍率 × d + e，先让 e 取最小、最大两端。求出 d 的范围后，用均值加 |d| 求较亮的一轮。',
];

function Bird() {
  const [p, set] = useLesson();
  return <details className="a4-retest">
    <summary>隔几天再做 · 一台鸟鸣记录器</summary>
    <p>{RECHECK}</p>
    {!p.birdPassed ? <TryNumbers labels={['每秒取几点']} values={[p.birdRate]} edit={([birdRate]) => set({ birdRate })} text="核对复测结果"
      submit={() => {
        if (!birdCheck(p.birdRate, p.birdPick)) return '先查最快一圈的相位步长，再把两项标准差相乘。一个是采样率的条件，一个是分析窗的条件。';
        set({ birdPassed: true }); return '';
      }}>
      <Choices label="鸟鸣分析窗" options={['只要采得够密，单窗可行', '单窗不可行，应分开分析', '选高斯窗一定够用']} value={p.birdPick} onChange={birdPick => set({ birdPick })} />
    </TryNumbers> : <Feedback tone="good">每秒 12 点在临界处，15 点是三档里最低的稳妥选择。0.05 × 1 小于 1/(4π)，单窗无法同时满足。可以用两种长度分别分析这段包络。</Feedback>}
  </details>;
}

export function Lamps() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const check = () => {
    const problem = lampCheck(p.lampPair, p.flashWitness, p.lampChannel);
    set({ lampAttempts: p.lampAttempts + 1, lampConfirmed: !problem,
      firstFlash: p.firstFlash || `查${LAMP_OPTIONS[p.lampPair]}，甲 (${p.flashWitness.slice(0, 2).join(', ')})，乙 (${p.flashWitness.slice(2).join(', ')})，${LAMP_CHANNELS[p.lampChannel]}。` });
    show(problem);
  };
  const expose = () => {
    if (!sameNumeric(p.lampLimits, DIM_RANGE)) return show('把读数允许的误差也算进去。最后提交的是亮度的界，不是仪表上那个数的界。');
    if (p.lampAction !== 2) return show('把最低和最高的可能值分别拿来做判断。两个结论一样吗？');
    show(''); set({ lampExposed: true });
  };
  return <Lesson title="独立验灯。只剩四个平均数，能排除一次闪光吗？"
    intro="展馆调试灯光，依次亮了八轮。每轮亮度在 0 到 10 之间，达到 8 就记作闪光。旧表每两轮只存一次平均。助手说“最高平均才 5，可以确认没闪过”。你来签这份报告。"
    bench={<>
      <h2>值班表 · 八轮都没有漏记</h2>
      <Strip title="每列是相邻两轮的平均亮度" values={LAMP_MEANS} active={p.lampPair >= 0 ? [p.lampPair] : []} />
      <p className="ds-small">从左到右依次为第 1、2 轮，第 3、4 轮，第 5、6 轮，第 7、8 轮。</p>
      {!p.lampConfirmed ? <>
        <p>需要重点查哪一对？其余各对先假设两轮一样亮。</p>
        <Choices label="选择追查的两轮" compact options={LAMP_OPTIONS} value={p.lampPair} onChange={lampPair => { show(''); set({ lampPair }); }} />
      </> : <>
        <Readings rows={[[LAMP_OPTIONS[p.lampPair] + ' · 甲', tuple(p.flashWitness.slice(0, 2).map(Number))], ['同一对 · 乙', tuple(p.flashWitness.slice(2).map(Number))]]} />
        <Feedback tone="good">两份记录读数相同，闪光结论却相反。其他三组的总数都不到 8。你锁定了唯一需要拆开的一组。</Feedback>
        <h2>调出同一轮的备用记录</h2>
        <p>备用仪表记半差 d，也就是前一轮减后一轮，再除以 2。第一档只传过四分之一，另有不超过 0.25 的正负读数误差。</p>
        <Readings rows={[['第一档 · 0.25 × d + e', '0.75'], ...(p.lampExposed ? [['第二档 · 1 × d + e′', '3.5', 'green'] as [string, string, string]] : [])]} />
        {p.lampExposed && <p>第二档的误差仍不超过 0.25。两档同时符合时，较亮的那一轮能落在哪个范围？</p>}
      </>}
      {!p.flashPassed && <div className="ds-rule ds-stack">
        {p.lampHints < hints.length && <button className="ds-link" type="button" onClick={() => set({ lampHints: p.lampHints + 1 })}>给一点提示 · {p.lampHints}/3</button>}
        {hints.slice(0, p.lampHints).map(h => <p key={h} className="ds-small">{h}</p>)}
      </div>}
    </>} below={<Bird />}>
    {!p.lampConfirmed ? <form className="ds-stack" onSubmit={e => { e.preventDefault(); check(); }}>
      <h2>先让自己的说法经得起检查</h2>
      <p>只改选中的那一对，写出两份都符合旧表的记录。甲从未闪光，乙至少闪过一次。</p>
      <NumberPair labels={['甲 · 前一轮', '甲 · 后一轮', '乙 · 前一轮', '乙 · 后一轮']} value={p.flashWitness} onChange={flashWitness => { show(''); set({ flashWitness }); }} />
      <p>如果当时还可以多保存一个数，你会怎样区分这两份记录？</p>
      <Choices label="备份哪个量" options={LAMP_CHANNELS} value={p.lampChannel} onChange={lampChannel => { show(''); set({ lampChannel }); }} />
      <button type="submit" className="ds-btn primary" disabled={p.lampPair < 0 || p.lampChannel < 0}>提交两份记录和补测方案</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </form> : !p.lampExposed ? <form className="ds-stack" onSubmit={e => { e.preventDefault(); expose(); }}>
      <h2>先审第一档的证据</h2>
      <p>写出那两轮中较亮一轮可能达到的最低值和最高值，再决定要不要开第二档。</p>
      <NumberPair labels={['最低亮度', '最高亮度']} value={p.lampLimits} onChange={lampLimits => { show(''); set({ lampLimits }); }} />
      <Choices label="第一档后怎么签" options={LAMP_ACTIONS} value={p.lampAction} onChange={lampAction => { show(''); set({ lampAction }); }} />
      <button type="submit" className="ds-btn primary" disabled={p.lampAction < 0}>核对第一档</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </form> : !p.flashPassed ? <>
      <Feedback tone="good">第一档允许 d 从 2 到 4，峰值从 7 到 9。门槛在中间，先不下结论。现在才打开第二档。</Feedback>
      <h2>交出最终范围</h2>
      <TryNumbers labels={['峰值下界', '峰值上界']} values={p.lampNarrow} edit={lampNarrow => set({ lampNarrow })} text="核验最终范围"
        submit={() => {
          const problem = lampVerdict(p.lampLimits, p.lampAction, p.lampNarrow, p.lampSign);
          if (!problem) set({ flashPassed: true });
          return problem;
        }}>
        <Choices label="最终验灯结论" options={['要知道精确峰值才敢签字', '可以确认至少闪过一次', '平均不到 8，可以排除闪光']}
          value={p.lampSign} onChange={lampSign => set({ lampSign })} />
      </TryNumbers>
    </> : <>
      <Feedback tone="good">可以确认闪过。第二档把半差收紧到 3.25 至 3.75。加上均值 5，峰值落在 [{BRIGHT_RANGE.join(', ')}]。即使把误差往最不利的方向算，它也超过 8。</Feedback>
      <h2>没有精确复原，为什么仍然能签字？</h2>
      <p>起先有两种结论都说得通。补测以后，虽然还不知道精确亮度，但所有合格记录对这个问题给出了同一答案。</p>
      <p>再想一步。若把这两轮的顺序调换，峰值不变，半差却会变号。只给仪器一条直线打分，能同时照顾两个方向吗？下一页用三对灯试一试。</p>
      <label>下次 AI 给我一张复原图，我会怎样检查它？
        <textarea rows={4} value={p.evidenceNote} maxLength={1600} placeholder="先说我要判断什么，再写哪两种可能会混淆、怎么把它们分开……"
          onChange={e => set({ evidenceNote: e.target.value })} />
      </label>
      <details><summary>写完再看 · 五个可带走的问题</summary>
        <ol className="ds-notes">{EVIDENCE_REVIEW.map(q => <li key={q}>{q}</li>)}</ol>
      </details>
      <p className="ds-small">第一次提交、使用提示情况、检验结果和你的方法会保存在“我的手记”里。</p>
      <button type="button" className="ds-link" onClick={() => { show(''); set({
        lampConfirmed: false, flashPassed: false, lampExposed: false, lampPair: -1, lampChannel: -1, flashWitness: ['', '', '', ''],
        lampAction: -1, lampSign: -1, lampLimits: ['', ''], lampNarrow: ['', ''],
      }); }}>保留首次记录，重做验灯</button>
    </>}
  </Lesson>;
}
