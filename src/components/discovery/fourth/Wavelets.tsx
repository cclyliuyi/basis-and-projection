import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { ScaleExample } from '../course/Foundations';
import { halves, imprint, keepLargest, SEATS, stamp, STEADY } from '../../../math/limitDiscovery';
import { right, sameNumeric } from '../../../math/shiftDiscovery';
import { validStamps } from '../../../state/act4Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, signed, withCell } from '../Elements';
import { Lesson, Slider, useLesson } from '../second/Bench';
import { Question, TryNumbers, tuple } from '../third/Tools';
import { Plot, Readings, Strip } from './Instruments';

const first = halves(SEATS), second = halves(first.means), last = halves(second.means);
export function Pairing() {
  const [p, set] = useLesson();
  const [scale, change] = useState(0);
  const stage = [first, second, last][scale];
  const w = p.pairWeight;
  return <Lesson title="只存平均，最后那一下去哪儿了？"
    intro="回到礼堂。座椅上的传感器连续记了八拍。甲平稳，乙最后颠了一下。我们想用长尺看整段，又想用短尺留下这一下。先把相邻两拍合成一个数，看丢了什么。"
    bench={<>
      <Strip title="甲 · 平稳" values={STEADY} tone="green" active={[6, 7]} />
      <Strip title="乙 · 有一颠" values={SEATS} active={[6, 7]} />
      <Strip title="每两拍求平均 · 上乙下甲" values={first.means} compare={halves(STEADY).means} />
      {!p.pairPassed && <>
        <div className="ds-rule ds-stack">
          <h3>自己做一把只对起伏有反应的尺</h3>
          <p>前一拍乘 1，后一拍乘你选的数，再相加。要求平稳时读 0，两拍一起加 2 也不改读数。</p>
          <Slider label="后一拍的权重" value={w} min={-2} max={2} onChange={pairWeight => set({ pairWeight })} />
          <Readings rows={[
            [`甲　4 + 4 × (${w})`, 4 + 4 * w, w === -1 ? 'green' : 'amber'],
            [`乙　8 + 0 × (${w})`, 8, 'blue'],
            [`乙两拍各加 2 后　10 + 2 × (${w})`, 10 + 2 * w, w === -1 ? 'green' : 'amber'],
          ]} />
        </div>
        {w !== -1 && <p className="ds-small">{w === 1 ? '甲、乙都读到 8。这把尺和刚才求平均的尺，真有区别吗？' :
          w === 0 ? '只看第一拍能分开甲乙。可乙一起抬高后，读数也跟着抬高了。' :
            '两拍同时抬高 1，读数就会多出两个权重的和。怎样才能让这个和为零？'}</p>}
      </>}
      {p.pairPassed && <>
        <div className="ds-rule">
          <h3>拿乙反复做同一件事</h3>
          <Choices label="配对范围" options={['两拍一组', '四拍一组', '八拍一组']} value={scale} compact onChange={change} />
        </div>
        <Strip title="这一次拿来配对的数" values={[SEATS, first.means, second.means][scale]} />
        <div className="a3-duo"><Strip title="均值 · 交给下一层" values={stage.means} tone="green" />
          <Strip title="半差 · 留在这一层" values={stage.details} tone="amber" /></div>
        <p className="ds-small">四拍一组时，拿前两拍的均值和后两拍的均值做一对。到八拍时，比较的就是前半段和后半段。</p>
      </>}
    </>}>
    <h2>缺的那一个数，该量什么？</h2>
    <p>甲末尾是 (4, 4)，乙是 (8, 0)。均值听不出前后。假如整排座椅一起被抬高，我们仍希望那一下读起来一样大。</p>
    {w !== -1 ? <Feedback>调一调后一拍的权重。要同时做到甲读零、乙有反应、乙一起抬高后读数不变。</Feedback> : <>
    <p>你选的 (1, −1) 正好垂直于共同起伏 (1, 1)。这和比较两盏灯是同一个办法。两把尺的平方长度都是 2，所以各自的读数还要除以 2，得到均值和半差。</p>
    {!p.pairPassed ? <TryNumbers labels={['乙末两拍的均值', '乙末两拍的半差']} values={p.pairAmount} edit={pairAmount => set({ pairAmount })} text="试存这两个数"
      submit={() => {
        if (!sameNumeric(p.pairAmount, [4, 4])) return '均值是 (8+0)÷2，半差是 (8−0)÷2。留意两把尺都有两格。';
        set({ pairPassed: true }); return '';
      }} /> : <>
      <Feedback tone="good">均值 4，半差 4。把它们相加得到 8，相减得到 0。甲的均值也是 4，半差却为 0。</Feedback>
      {!p.decoded ? <>
        <h2>不用看原数，解开另一对</h2>
        <p>这次均值 7，半差 −2。哪一拍更大？先还原，再把两数代回去。</p>
        <TryNumbers labels={['前一拍', '后一拍']} values={p.pairDecoded} edit={pairDecoded => set({ pairDecoded })} text="核对这两拍"
          submit={() => {
            if (!sameNumeric(p.pairDecoded, [5, 9])) return '前一拍是均值加半差。半差为负，前一拍应低于均值。';
            set({ decoded: true }); return '';
          }} />
      </> : <>
        <Feedback tone="good">5 和 9。合起来不丢信息，但两个数仍然是两个数。什么时候可以少存？</Feedback>
        <p>切到四拍和八拍，看看乙在哪些层的半差恰好是零。下一步只拿一条长短可变的正负模板，试着拼回整段。</p>
      </>}
    </>}
    </>}
    <details><summary>与四格照片里的投影有什么关系？</summary>
      <p>对两拍 (x,y)，拿 (1,1) 和 (1,−1) 去量。模板的平方长度都是 2，所以份数是 (x+y)/2 和 (x−y)/2。这正是第一幕“读数除以一份值多少”。</p>
    </details>
  </Lesson>;
}

const label = (i: number) => {
  const s = stamp(i);
  return i === 0 ? '均值' : `${s.start + 1}–${s.start + s.size} 拍`;
};
export function Haar() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const i = p.stampFocus, s = stamp(i), view = imprint(SEATS, p.stamps);
  const count = p.stamps.filter(Boolean).length;
  const inspect = () => {
    if (count > 3) return show('最多只许留三个数。去掉读数恰好为零的模板，再试一次。');
    if (!validStamps(p.stamps)) {
      if (!p.stamps[0]) return show('所有正负模板的总和都是 0，谁能托起整段的平均高度？');
      if (!p.stamps[1]) return show('前四拍的均值是 2，后四拍是 4。哪一把尺正好比较这两半？');
      return show('末尾还有一个 8 和一个 0。找一把只碰这两格的尺。');
    }
    show(''); set({ stampPassed: true });
  };
  return <Lesson title="把一把正负尺缩短、挪动，三项能拼回八拍吗？"
    intro="先量全段均值。再把“左边加、右边减”的尺对折，放到不同位置。每一行都用刚才的八拍做一次投影。请挑三行，让拼回的记录一拍不差。"
    bench={<>
      <Strip title="原记录" values={SEATS} />
      <div>
        <p className="ds-cap">点行名查算法，点右边的数保留或撤销</p>
        <div className="a4-stamps">
          {view.amounts.map((amount, j) => <div key={j}>
            <button type="button" onClick={() => set({ stampFocus: j })} aria-pressed={j === i} aria-label={`查看${label(j)}的模板`}>
              <span>{label(j)}</span>
              {stamp(j).shape.map((v, k) => <i className={v > 0 ? 'up' : v ? 'down' : ''} key={k}>{v ? signed(v) : '·'}</i>)}
            </button>
            <button type="button" aria-label={`保留${label(j)}的份数 ${amount}`} aria-pressed={p.stamps[j]} onClick={() => {
              show(''); set({ stampFocus: j, stamps: withCell(p.stamps, j, !p.stamps[j]), stampPassed: false });
            }}>{p.stamps[j] ? '✓ ' : ''}{fmt(amount)}</button>
          </div>)}
        </div>
      </div>
      <Strip title={`拼回 · 已选 ${count} 行，误差平方和 ${view.error}`} values={view.result} tone="green" />
      <div className="ds-line"><button type="button" className="ds-btn primary" onClick={inspect}>核对这三项</button>
        <button type="button" className="ds-link" onClick={() => { show(''); set({ stamps: p.stamps.map(() => false), stampPassed: false }); }}>清空选择</button></div>
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>跟着看一行怎样算</h2>
    <p>蓝格加，橙格减，点号不碰。每个非零格的平方都是 1，所以这把尺的平方长度就是它占的格数。</p>
    <div className="a2-formula ds-stack">
      <strong>{label(i)} · 逐格相乘</strong>
      <Strip title="带着正负号相加" values={s.shape.map((v, j) => v * SEATS[j])} />
      <p>读数 {view.amounts[i] * s.size} ÷ {s.size} 格 = <strong>{view.amounts[i]} 份</strong></p>
      <Strip title="这一行单独贡献" values={s.shape.map(v => v * view.amounts[i])} tone="green" />
    </div>
    <p>全段的长尺只问前后两半差多少。只占两拍的短尺能定位到很小的范围。哪几行要留下？</p>
    {p.stampPassed && <>
      <Feedback tone="good">均值 3 托起整段。全段半差 −1 把左右变成 2 和 4。末两拍半差 4 把一对 4 变成 8 和 0。短尺是长尺的缩小、平移版本。这一族叫 <strong>Haar 小波</strong>。</Feedback>
      <Question title="为什么别的半差不被这三项带出来？" label="Haar 正交" value={p.stampRule} choose={stampRule => set({ stampRule })} answer={2}
        options={['所有模板都不重叠', '因为小波能同时无限看清时间和频率', '要么错开，要么短尺的正负在长尺上抵消']}
        responses={['最后一对和全段两行就有重叠。', '短尺定位准，却没有精确的单一频率。它也不违反宽度下界。', '按这棵二分树对齐，每对不同的行内积都为零。八个非零正交方向刚好张成八拍。要是把记录挪一拍，仍只用三项吗？']} />
    </>}
    <details><summary>从手算的份数走到正交归一小波</summary>
      <p>宽 m 格的模板除以 √m 后长度为 1，单位模板的系数是刚才的份数乘 √m。比较保留能量时必须用同一种刻度。八个系数存全才总能还原，省下的是这份记录里恰好为零的项。</p>
      <p>把一层均值再拆成更粗的均值与细节，记作 <MathTex tex="V_{j+1}=V_j\oplus W_j" />。这里比较相邻区间的均值，可以看出局部突变，并不直接报出某个精确频率。</p>
    </details>
  </Lesson>;
}

export function Offset() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const shift = p.moveTicks, k = p.keepCount;
  const values = right(SEATS, shift);
  const m = keepLargest(values, k);
  const inspect = () => {
    if (shift !== 1) return show('让整段循环右移一拍。末尾掉下来的格子，从开头补回。');
    if (!p.offsetFound[0] && k !== 3) return show('先只留最大的三项，和刚才的办法公平地比一次。');
    if (p.offsetFound[0] && k !== m.count) return show(m.error ? '还有误差。再放回一个非零系数。' : '已经能拼回。还有一项等于零，能再省一点吗？');
    show(''); set({ offsetFound: withCell(p.offsetFound, p.offsetFound[0] ? 1 : 0, true) });
  };
  return <Lesson title="同一段颠簸晚来一拍，三项还够吗？"
    intro="保留这套小波尺的位置，把记录循环右移。每次都先把模板缩放到单位长度，再保留绝对值最大的几项。这样每一项的平方才真正等于它贡献的能量。"
    bench={<>
      <Choices label="循环右移几拍" options={['原位', '一拍', '两拍', '三拍']} compact value={shift}
        onChange={moveTicks => { show(''); set({ moveTicks }); }} />
      <Plot label="原记录" legend="按保留项拼回" values={values} ghost={m.result} ticks={values.map((_, i) => [i, String(i + 1)])}
        lo={-2} hi={10} dots={values.map((_, i) => i)} />
      <Strip title="单位模板的系数 · 标框的是保留项" values={m.coeffs} digits={1} active={m.chosen.flatMap((v, i) => v ? [i] : [])} />
      <Slider label="保留几项" value={k} min={1} max={8} onChange={keepCount => { show(''); set({ keepCount }); }} />
      <Readings rows={[[`非零系数`, m.count], ['误差平方和', fmt(m.error), m.error ? 'amber' : 'green']]} />
      {!p.offsetFound[1] && <button type="button" className="ds-btn primary" onClick={inspect}>{p.offsetFound[0] ? '提交一拍后最少项数' : '记下右移一拍的损失'}</button>}
      {issue && <Feedback tone="retry">{issue}</Feedback>}
    </>}>
    <h2>先把能保留的数固定在三个</h2>
    <p>原位时末两拍恰好一组。右移一拍，8 和 0 分到两头，各自又和别的数配对。这个改变会一路传到上面的均值和半差。</p>
    <Strip title="当前怎样配对" values={values} active={[0, 1, 4, 5]} />
    <p className="ds-small">每两格配一对，交替加框。四个半差是 {tuple(halves(values).details)}。</p>
    {p.offsetFound[0] && <Feedback>只留三项时，误差平方和从 0 增到 13。现在仍右移一拍，找到刚好能完整拼回的最少项数。</Feedback>}
    {p.offsetFound[1] && <Question title="挪一拍后得留 7 项。该怎么用这个发现？" label="换位置复验" value={p.offsetRule} choose={offsetRule => set({ offsetRule })} answer={1}
      options={['小波不适合任何突变', '把起点错开再测，检查关心的峰和误差', '有一次能用三项，所有位置都能']}
      responses={['原位时两把半差尺就留下了台阶和短响。要看位置和形状。', '正交 Haar 每层配对后点数减半，结果对起点敏感。稳定单音可以先试傅里叶，短响可以先试多尺度尺。下一步换到一辆车上，给判断找一份能复验的证据。', '同一份记录只移动一拍，结论已经不同了。']} />}
    <ScaleExample wavelet />
    <details><summary>这些尺和短时傅里叶有什么不同？</summary>
      <p>固定窗的短时傅里叶在每个位置用同样长的一段，内部换不同转速。小波把同一个局部模板拉长、缩短再移动，细节快的地方可用短尺，慢变化可用长尺。它没有缩小每把尺的时频面积到零。</p>
    </details>
  </Lesson>;
}
