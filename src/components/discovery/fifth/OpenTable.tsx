import { useState } from 'react';
import { checkOpenTable, coordinatesFor, observationPair, TABLE_BASES, tableConclusion, TARGETS } from '../../../math/openMeasurement';
import { tidy } from '../../../math/shiftDiscovery';
import { NumberPair } from '../ActOneElements';
import { Choices, Feedback } from '../Elements';
import { useLesson } from '../second/Bench';
import { TryNumbers, tuple } from '../third/Tools';
import { Grid, Switches } from './Desk';

export function OpenTable() {
  const [p, set] = useLesson();
  const [version, refresh] = useState(0);
  const change = (update: Partial<typeof p>) => {
    set({ ...update, ownWork: ['', ''], ownDone: false, ownTried: true });
    refresh(v => v + 1);
  };
  const t = observationPair(p.ownValues, p.ownSettings, p.ownTask, p.ownWire);
  const basis = TABLE_BASES[p.ownBasis];
  const coeffs = t && coordinatesFor(t.change, p.ownBasis);
  return <details className="a5-retest a5-custom">
    <summary>自己出题 · 用两份四格检验我的方案{p.ownDone && '　已记入手记'}</summary>
    <p className="ds-small">举例，教室四个座位中有一处达到 30 ℃ 就换位置。仪器只报总和。甲、乙是你提出的两种可能，传感器看不到这两排原数。可以换成自己的四处、四拍或四组数据。</p>
    <div className="ds-stage a2-stage">
      <div className="ds-bench ds-stack">
        <h2>先写两份允许的记录</h2>
        <Choices label="我想判断什么" options={TARGETS} value={p.ownTask} onChange={ownTask => change({ ownTask })} />
        <NumberPair labels={['决定门槛', '每路误差至多']} value={p.ownSettings} allowSign onChange={ownSettings => change({ ownSettings })} />
        {['甲', '乙'].map((name, i) => <div className="a5-values" key={name}>
          <NumberPair labels={[1, 2, 3, 4].map(k => name + ' ' + k)} value={p.ownValues.slice(i * 4, i * 4 + 4)} allowSign
            onChange={v => change({ ownValues: i ? [...p.ownValues.slice(0, 4), ...v] : [...v, ...p.ownValues.slice(4)] })} />
        </div>)}
        {!t ? <Feedback tone="retry">请填满记录。误差非负，每个数的绝对值不超过十万，最多四位小数。</Feedback> : <>
          <Grid label="判断与原读数" heads={['候选', '目标值', '达到吗', '原总和']} rows={['甲', '乙'].map((k, i) => [k, t.targets[i], t.verdict[i] ? '是' : '否', t.total.pair[i]])} />
          <h2>换一组坐标看差别</h2>
          <p>乙减甲为 {tuple(t.change, 4)}。想让这处差别只占少数几项，可以怎么选？</p>
          <Choices label="观察差值的基" options={TABLE_BASES.map(b => b.label)} compact value={p.ownBasis} onChange={ownBasis => set({ ownBasis, ownTried: true })} />
          <Grid label="差值的展开" heads={['这把尺', '四个乘数', '差几份']} rows={basis.rows.map((r, j) => [basis.names[j], tuple(r), coeffs?.[j]])} />
          <p className="ds-small">份数等于读数除以尺量自己的读数。这张表是你在纸上比较两种猜想的结果。换一组坐标，仪器接线和旧总和都不变。</p>
        </>}
      </div>
      <div className="ds-side ds-stack">
        <h2>只许再接一路</h2>
        <p>挑一把看得见差别的尺，或点开关自制。想一想，这两份记录能否让仪器报出完全一样的两路数？</p>
        <div role="group" aria-label="选一把实际去量的尺" className="a5-picks">{basis.rows.map((row, i) =>
          <button type="button" key={i} aria-pressed={p.ownWire.join() === row.join()} onClick={() => change({ ownWire: [...row] })}>{basis.names[i]}</button>)}</div>
        <Switches label="我的补测乘数" allowZero row={p.ownWire} edit={ownWire => change({ ownWire })} />
        <p className="ds-small">每次点击在 +1、−1、0 间轮换。各路误差可独立变化，误差界用加权相加后的仪表单位。</p>
        {t && !p.ownDone && <TryNumbers key={version} labels={['补测读数乙减甲', '尺量自己']} values={p.ownWork} allowSign
          edit={ownWork => set({ ownWork, ownTried: true })} text="代回两份记录，检验结论"
          submit={() => {
            const issue = checkOpenTable(p);
            if (!issue) set({ ownDone: true, ownTried: true });
            return issue;
          }} hint={<p>把四格差分别乘开关的值再加起来。若两路都可能读到两份预测的中点，这两种候选就可能混淆。</p>} />}
        {t && p.ownDone && <>
          <Grid label="两份记录代回仪器" heads={['通道', '甲读数', '乙读数', '区间相交']} rows={['总和', '补测'].map((name, i) => {
            const r = i ? t.extra : t.total;
            return [name, ...r.pair, r.overlap ? '是' : '否'];
          })} />
          <p>补测相差 {t.extra.delta}，尺量自己得 {t.self}。每份读数都可左右动 {t.eps}，所以两次预测的距离要<strong>大于 {tidy(2 * t.eps)}</strong> 才能保证这一通道分得开。</p>
          <Feedback tone={t.split && t.total.overlap && !t.ambiguous ? 'good' : 'info'}>{tableConclusion(t)}</Feedback>
          <p className="ds-small">本次检验随手记导出。再改一处设置试试。要对照两次检验，可以先下载手记，或把上次结果写到下面的实验方案里。</p>
        </>}
      </div>
    </div>
  </details>;
}
