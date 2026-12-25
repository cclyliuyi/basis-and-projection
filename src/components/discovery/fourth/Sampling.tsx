import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { alternativeTrace, CLOCK_CASES, clockTrace, hallAt, slowTrace, STOP_NAMES, thirdProbe, threeModes, TICKS } from '../../../math/samplingDiscovery';
import { sameNumeric, tidy } from '../../../math/shiftDiscovery';
import { CENTRE_PREDICTIONS } from '../../../state/act4Progress';
import { Choices, Feedback, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Collected, Lesson, Slider, useLesson } from '../second/Bench';
import { Profile, Question, TryNumbers, tuple } from '../third/Tools';
import { Readings, Strip } from './Instruments';

export function ThirdMic() {
  const [p, set] = useLesson();
  const c = p.micSwap, guessed = p.thirdGuess >= 0;
  const trial = thirdProbe(c, p.thirdSite);
  const [issue, show] = useState('');
  const inspect = () => {
    if (!c) return show('先把至少一份第一种换成第三种。两场完全相同的声音不能检验话筒。');
    if (!p.middleTried) { show(''); set({ middleTried: true }); return; }
    if (!trial.detects) return show('仍是同一组数。找一个能让蓝线和绿线分开的位置。');
    show(''); set({ clearSite: p.thirdSite });
  };
  return <Lesson title="礼堂多了一种振动。两支话筒还够吗？"
    intro="第三幕的验管实验只允许两种振动。回到礼堂，看看放宽这个限制会怎样。两面墙各放一支话筒，同一瞬间，第一种有 4 份、第二种有 1 份。若把第一种的几份让给新来的第三种，只看墙上的读数能察觉吗？"
    bench={<>
      <Profile name="同一时刻沿礼堂的声压，比较原声场和改变后的声场" max={5.4}
        wave={u => hallAt(c, u)} guide={u => hallAt(0, u)} legend={['换过的声场', '原来的声场']}
        marks={[{ u: 0, label: '左墙' }, ...(guessed ? [{ u: trial.at, label: STOP_NAMES[p.thirdSite] }] : []), { u: 1, label: '右墙' }]} />
      <Slider label="把第一种换给第三种" max={4} value={c} valueText={c + ' 份'} onChange={micSwap => { show(''); set({ micSwap }); }} />
      <Strip title="三种振动各有几份 · 蓝为现在，绿为原来" values={[4 - c, 1, c]} compare={[4, 1, 0]} />
      <Readings rows={[
        ['左墙、右墙 · 原来', tuple(trial.original.slice(0, 2)), 'green'],
        ['左墙、右墙 · 现在', tuple(trial.changed.slice(0, 2)), 'blue'],
        ...(guessed ? [[STOP_NAMES[p.thirdSite] + ' · 原来 → 现在', fmt(trial.original[2]) + ' → ' + fmt(trial.changed[2])] as [string, string]] : []),
      ]} />
      {p.middleTried && <Choices label="移动第三支话筒" options={STOP_NAMES} compact value={p.thirdSite} onChange={thirdSite => { show(''); set({ thirdSite }); }} />}
      {guessed && <button type="button" className="ds-btn primary" onClick={inspect}>{p.middleTried ? '检验这个补测点' : '核对中央的读数'}</button>}
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>先让两条线分开，看两端</h2>
    <p>这里的“份”跟四格照片里的一样。一种固定形状乘上一个数，再把几种叠起来。第一种从左到右走半个波，第二种走两个半波，第三种走三个。</p>
    {!guessed && c === 0 && <Feedback>拉动滑块。只看两面墙，你能知道换走了几份吗？</Feedback>}
    {!guessed && c > 0 && <>
      <h2>再加一支放正中央，能分开吗？</h2>
      <Choices label="预测中央的话筒" options={CENTRE_PREDICTIONS} value={-1} onChange={thirdGuess => set({ thirdGuess })} />
    </>}
    {guessed && <Feedback>你先猜“{CENTRE_PREDICTIONS[p.thirdGuess]}”。{!p.middleTried ? '看两条曲线在中央的高度，再核对一次。' : '中央只听见第二种。请把新话筒挪开，找一个能揭穿调换的位置。'}</Feedback>}
    {p.middleTried && <div>
      <h3>每种只放一份，各支话筒能听到多少？</h3>
      <div className="a4-table">{['位置', '一', '二', '三', ...trial.matrix.flatMap((r, i) =>
        [['左墙', '右墙', STOP_NAMES[p.thirdSite]][i], ...r.map(v => fmt(v))])].map((v, i) => <span key={i} className={i % 2 ? 'ds-blue' : ''}>{v}</span>)}</div>
    </div>}
    {p.clearSite > 0 && <Question title={`在${STOP_NAMES[p.clearSite]}分开了。为什么光数话筒不行？`} label="多少支才够" options={['三支放哪儿都够', '要让三列各有独立的作用', '至少需要四支，越多越好']}
      value={p.countRule} choose={countRule => set({ countRule })} answer={1}
      responses={['左墙、右墙和中央就是三支。第一列和第三列仍一样。', '本题有三个可独立改变的实数，一支给一个数。两墙先分出第二种和另外两种的总和。新话筒只要对第一种、第三种给出不同权重，就能拆开总和。下一页亲手试。', '在这个无噪的三模式模型里，已经能从三次独立测量求出三份数。添点可以用来查错。']} />}
    {p.countRule === 1 && <details><summary>三列长得不一样就够了吗？</summary>
      <p>试一张别的表。第一列是 (1, 0, 1)，第二列是 (0, 1, 1)，第三列是 (1, 1, 2)。列列不同，可放一份第三种，和第一、二种各放一份，所有读数都一样。要检查的是有没有一种变化能被其余几种合起来冒充。</p>
    </details>}
    <details><summary>为什么第一、三种总能在墙上冒充对方？</summary>
      <p>沿厅长记位置 u，左墙为 0，右墙为 1。硬墙要求声压斜率为零，三种模板取 <MathTex tex="\cos(m\pi u),\ m=1,2,3" />。奇数阶在两墙都是 (1, −1)，中央都过零。这里暂不计常量与更高模式。</p>
    </details>
  </Lesson>;
}

export function Separate() {
  const [p, set] = useLesson();
  const a = p.splitPassed ? 1 : 0;
  return <Lesson title="三支话筒报了三个数，怎样算回三份振动？"
    intro="新一轮录音，只允许刚才的三种形状。墙上仍是 5 和 −3。第三支在 ⅓ 处，读到 0。还有一支在 ⅔ 处，读数先封起来，只用它验算。"
    bench={<>
      <h2>每一行都是一把尺</h2>
      <div className="a4-table five">{['位置', '一', '二', '三', '实测', ...[0, 1, 1 / 3, 2 / 3].flatMap((u, i) =>
        [['左墙', '右墙', '⅓ 处', '⅔ 处'][i], ...threeModes(u).map(v => fmt(v)), i === 3 && !a ? '?' : fmt(hallAt(1, u))])].map((v, i) => <span key={i} className={i % 5 === 4 ? 'ds-blue' : ''}>{v}</span>)}</div>
      <p className="ds-small">例如左墙的三个 1 表示，每份都会加 1。把三个权重分别乘上份数 a、b、c，再相加，就是话筒的读数。</p>
      <Readings rows={[['左墙', 'a + b + c = 5'], ['右墙', '−a + b − c = −3'], ['⅓ 处', '0.5a − 0.5b − c = 0']]} />
      {p.splitPassed && <Profile name="三种模式叠成的声压与留作核对的测点" max={5.4} wave={u => hallAt(1, u)}
        marks={[{ u: 0, label: '5' }, { u: 1 / 3, label: '0' }, { u: 2 / 3, label: '−1', hollow: true }, { u: 1, label: '−3' }]} legend={['拼回的声场 · 空心为预留点']} />}
    </>}>
    <h2>先把两墙的读数相加，再相减</h2>
    {!p.wallPassed ? <TryNumbers labels={['第二种 b', '一、三之和 a+c']} values={p.modeSums} edit={modeSums => set({ modeSums })} text="核对两墙"
      submit={() => {
        set({ firstSplit: p.firstSplit || `第二种 ${p.modeSums[0]} 份，另两种合计 ${p.modeSums[1]} 份。` });
        if (!sameNumeric(p.modeSums, [1, 4])) return '相加得 2b，左减右得 2(a+c)。右边本来就带负号，记得最后除以 2。';
        set({ wallPassed: true }); return '';
      }} hint="在左右两行里圈出符号相反的两列。相加时它们恰好抵消。" />
      : <Feedback tone="good">相加得 2b = 2，相减得 2(a+c) = 8。所以 b = 1，a+c = 4。现在只差拆开这个 4。</Feedback>}
    {p.wallPassed && !p.splitPassed && <>
      <p>把 b = 1 代入第三行。试着用 4 − a 代替 c。算好后，用最下面一行的权重预测预留点。</p>
      <TryNumbers labels={['第一种 a', '第三种 c', '⅔ 处的预测']} values={p.modeSplit} edit={modeSplit => set({ modeSplit })} allowSign text="打开预留读数"
        submit={() => {
          if (!sameNumeric(p.modeSplit.slice(0, 2), [3, 1])) return '把第三行乘 2，得到 a − 2c = 1。拿 a+c = 4 减去它，剩下几份 c？';
          if (!sameNumeric([p.modeSplit[2]], [-1])) return '份数正确。⅔ 处的权重是 (−0.5, −0.5, 1)，不是 ⅓ 处那一行。';
          set({ splitPassed: true }); return '';
        }} hint="第三支读 0，可能是不同模式恰好抵消。不要把三份都当成 0。" />
    </>}
    {p.splitPassed && <>
      <Feedback tone="good">预留点实测 −1。用 (3, 1, 1) 算得 −1.5 − 0.5 + 1，正好对上。</Feedback>
      <h2>为什么还要多留一支？</h2>
      <p>三次读数用来定份数，第四次才在独立检查模型。若对不上，就要查校准、噪声或漏掉的模式。若对上，也只说明这次检查通过。</p>
      <p>刚才在不同位置测同一瞬间。把一支话筒固定，在不同瞬间测，怎样避免两种快慢冒充对方？</p>
    </>}
  </Lesson>;
}

export function SamplingClock() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const f = p.clockRate, k = p.clockPair;
  const pair = clockTrace(f, k);
  const ready = p.clockFound.every(Boolean);
  const test = () => {
    if (!ready) {
      if (!pair.alias) return show(f > 6 ? '这档下三对都能分开。先试每秒 4、5、6 点。' : '这对曲线的读数有差异。保持采样点数，换一对变化，看看有没有完全重合的。');
      if (f !== k + 4) return show('这也是个例子。现在要依次检验每秒 4、5、6 点。');
      const next = withCell(p.clockFound, k, true);
      const missing = next.indexOf(false);
      show(''); set({ clockFound: next, ...(missing >= 0 ? { clockRate: missing + 4 } : {}) });
      return;
    }
    set({ firstClock: p.firstClock < 0 ? f : p.firstClock });
    if (f <= 6) return show(`每秒 ${f} 点时，“${CLOCK_CASES[f - 4]}”就可能完全重合。`);
    if (f > 7) return show('这档留有余量。要找的是能避开临界情况的最低整档。');
    show(''); set({ clockSafe: true });
  };
  return <Lesson title="把话筒留在原地，每秒记几次？"
    intro="把声音慢放。这里最快的变化每秒转 3 圈，也就是 3 Hz。只留下一秒内等间隔的圆点。橙点和绿圈如果全部套住，录音里还能分辨这两种变化吗？"
    bench={<>
      <Choices label="比较两种变化" compact options={CLOCK_CASES} value={k} onChange={clockPair => { show(''); set({ clockPair }); }} />
      <Profile name={`每秒 ${f} 点时比较 ${CLOCK_CASES[k]}`} wave={pair.a} guide={pair.b} left="0" right="1 秒"
        legend={k === 2 ? ['3 Hz 正弦', '静止'] : [`${k + 1} Hz 余弦`, '3 Hz 余弦']} marks={pair.times.map(u => ({ u }))} />
      <Slider label="每秒采样点数" value={f} min={4} max={10} onChange={clockRate => { show(''); set({ clockRate, clockSafe: false }); }} />
      <figure>
        <figcaption className="ds-cap">两条录音 · 上下一对是同一时刻</figcaption>
        <div className="a4-strip a4-digits">{pair.x.map((v, i) =>
          <div key={i}><span className="ds-blue">{fmt(v, 2)}</span><span className="ds-green">{fmt(pair.y[i], 2)}</span></div>)}</div>
      </figure>
      <p className="ds-small">从 0 秒开始，1 秒整是下一段的起点。{pair.alias ? '两排全相同，连下一秒也分不出来。' : '两排至少有一处不一样。这只排除了眼前这对。'}</p>
      <button type="button" className="ds-btn primary" onClick={test}>{ready ? '提交最低安全整档' : '收下这对相同的录音'}</button>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>先让三种采样办法各失手一次</h2>
    <p>前两对从最高处起步，第三对改从过零处起步。每收下一对，仪器就换一档。上一对能分开了，换一对还能分开吗？</p>
    {!ready && <Feedback>找一对每秒 {p.clockFound.indexOf(false) + 4} 点时读数完全相同的变化。留意采样点之间发生了什么。</Feedback>}
    <Collected labels={['4 点重合', '5 点重合', '6 点漏听']} found={p.clockFound} />
    {p.clockFound[0] && <p>每秒 4 点，3 Hz 每步转 ¾ 圈，相当于反转 ¼ 圈。只看水平投影，正转和反转一样。1 Hz 就这样冒充了 3 Hz。这叫<strong>混叠</strong>。</p>}
    {p.clockFound[1] && <p>每秒 5 点，原来那一对分开了。这回 3 Hz 又能冒充 2 Hz。只解决一对，不能保证整段频带都安全。</p>}
    {p.clockFound[2] && <p>每秒 6 点，3 Hz 每步走半圈。从过零处出发，所有读数都是零。任意初相都要照顾到，恰好两倍有风险。</p>}
    {ready && !p.clockSafe && <Feedback>现在选一个整数档。要让最快的波每一步也走不到半圈，最低每秒要记几次？</Feedback>}
    {p.clockSafe && <>
      <Feedback tone="good">选每秒 7 点，最快只走 3/7 圈。若只允许 −3 到 3 圈的整数频率，常量 1 个数，再加 3 对正弦、余弦，恰有 7 个实数。均匀的 7 点能分开它们。</Feedback>
      <details open><summary>一般信号只记 7 个数也够吗？</summary>
        <p>任意带限信号未必一秒重复一次。理想采样定理假设已限制到 |f| ≤ B，采样率取 fₛ &gt; 2B，使用整条无噪等间隔记录。频谱的副本相隔 fₛ，互不重叠，才能把中间那份取出来。有限片段还要处理截断。实际先滤掉带外成分，再留出过渡带。</p>
        <p>下一步故意丢掉一个点。能否补上，先得说清你还知道什么。</p>
      </details>
    </>}
    {!ready && <details><summary>怎样给每对找反例？</summary><p>把一次拍照间隔内两根针各走的圈数相加。如果正好一圈，从最高处起步时，它们每拍离最高处一样远。最后一对从零出发，想想每隔半圈会拍到什么。</p></details>}
  </Lesson>;
}

export function Missing() {
  const [p, set] = useLesson();
  const d = p.gapExtra;
  const alt = (t: number) => alternativeTrace(t, d);
  const full = TICKS.map(t => tidy(alt(t)));
  return <Lesson title="第四拍丢了，还能找回来吗？"
    intro="换一段确定每秒重复的录音。每秒四拍，留下 5、4、1，最后一拍丢了。先相信标定记录，它只有一个底数，加上每秒正好一圈的变化，起点可以任意。"
    bench={<>
      <Strip title="实测 · 0、¼、½、¾ 秒" values={[5, 4, 1, '?']} active={[3]} />
      {!p.gapPassed ? <>
        <div className="a4-table five">{['模板', '0', '¼', '½', '¾', '底数', 1, 1, 1, 1, '余弦', 1, 0, -1, 0, '正弦', 0, 1, 0, -1].map((v, i) =>
          <span key={i}>{v}</span>)}</div>
        <p>每个模板取一份时，表里是它对四拍的贡献。两列相加，哪些行会抵消？</p>
      </> : <>
        <Profile name="前三个点相同的候选录音" max={Math.max(6, full[3] + 1, d === 2 ? 12 : 7)}
          wave={alt} guide={slowTrace} legend={['新候选', '原模型']} right="1 秒"
          marks={TICKS.map((u, i) => ({ u, label: ['0', '¼', '½', '¾'][i], hollow: i === 3 }))} />
        <Slider label="另加一组变化" valueText={d + ' 份'} min={-1} max={2} value={d} onChange={gapExtra => set({ gapExtra, gapFound: p.gapFound || gapExtra !== 0 })} />
        <Strip title="蓝是新候选，绿是原模型" values={full} compare={[5, 4, 1, 2]} active={[3]} />
        <p className="ds-small">当前底数 {3 + d}，一圈的余弦 2 份、正弦 {1 - 2 * d} 份，两圈的余弦 {0 - d} 份。</p>
        <details><summary>怎么造出只改末拍的变化？</summary>
          <p>一份常量，减两份每秒一圈的正弦，再减一份每秒两圈的余弦。按列算一遍。</p>
          <div className="a4-table five">{['时刻', '0', '¼', '½', '¾', '常量', 1, 1, 1, 1, '−2sin', 0, -2, 0, 2, '−cos₂', -1, 1, -1, 1, '合计', 0, 0, 0, 4].map((v, i) => <span key={i}>{v}</span>)}</div>
        </details>
      </>}
    </>}>
    {!p.gapPassed ? <>
      <h2>隔半圈的两拍相加</h2>
      <p>转过半圈，起伏翻面，底数不变。第 1 拍和第 3 拍是一对，第 2 拍和丢掉的第 4 拍也是一对。</p>
      <TryNumbers labels={['底数', '补出的第 4 拍']} values={p.gapAnswers} edit={gapAnswers => set({ gapAnswers })} text="试着补回末拍"
        submit={() => {
          if (!sameNumeric(p.gapAnswers, [3, 2])) return '第 1 拍和第 3 拍的平均是底数。拿两倍底数减去第 2 拍试试。';
          set({ gapPassed: true }); return '';
        }} hint="5 和 1 的和，应该等于 4 和未知数的和。" />
    </> : <>
      <Feedback tone="good">底数 (5 + 1) ÷ 2 = 3，末拍是 6 − 4 = 2。在这个模型里，它是唯一的。</Feedback>
      <h2>如果标定记录漏写了一种快波呢？</h2>
      <p>再允许一项每秒两圈的余弦。滑块每加一份，仪器会一起改动底数、慢正弦和快余弦。先核对前三拍，再看末拍。</p>
      {p.gapFound && <Question title="现在 AI 把末拍补成 2。能签字确认吗？" label="末拍的证据" value={p.gapRule} choose={gapRule => set({ gapRule })} answer={2}
        options={['能，它完全符合前三拍', '不能，丢掉的点永远都找不回', '先核实有没有快波，或再测一次']}
        responses={['把滑块从 0 改成 1。末拍 6 也完全符合前三拍。', '回到原来的三项模型，前三拍已经能把末拍算定。', '测量没变，允许的形状变了，答案就不再唯一。下一步保留全部四拍，再问两拍中间发生了什么。']} />}
    </>}
    <details><summary>和进阶里的 sinc 怎么接上？</summary>
      <p>一秒循环时用有限个整圈模板。在整条理想带限记录上，可以改用无穷多个平移的 sinc。每个模板在自己的采样点取 1，在其余采样点取 0。这样全部样本就直接给出了这套模板的份数。缺点能否恢复还要看是否留有冗余。</p>
    </details>
  </Lesson>;
}
