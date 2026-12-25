import { useEffect, useRef, useState } from 'react';
import { BEACON, MIN_CONTRAST, NIGHT_SIZE, nightStudy, nightTrial, RANKS, spotContrast } from '../../../math/act3Transfer';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, withCell } from '../Elements';
import { Lesson, useLesson } from '../second/Bench';
import { Question } from './Tools';

type Study = ReturnType<typeof nightStudy>;
function Photo({ pixels, label }: { pixels: number[][]; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const map = ctx.createImageData(NIGHT_SIZE, NIGHT_SIZE);
    pixels.flat().forEach((value, i) => {
      const v = value * 255;
      map.data.set([v, v, v, 255], i * 4);
    });
    ctx.putImageData(map, 0, 0);
  }, [pixels]);
  const contrast = spotContrast(pixels);
  return (
    <figure>
      <figcaption>{label}</figcaption>
      <div className="a3-photo">
        <canvas width={NIGHT_SIZE} height={NIGHT_SIZE} ref={canvas} role="img" aria-label={`${label}，灯点对比度 ${fmt(contrast)}`} />
        <svg viewBox={`0 0 ${NIGHT_SIZE} ${NIGHT_SIZE}`} aria-hidden="true">
          <rect x={BEACON.x - 2} y={BEACON.y - 2} width="5" height="5" fill="none" stroke="#ffc854" strokeWidth=".3" />
        </svg>
      </div>
      <div className="a3-zoom" aria-hidden="true">
        {Array.from({ length: 25 }, (_, i) => {
          const dx = i % 5 - 2, dy = Math.floor(i / 5) - 2;
          const n = pixels[BEACON.y + dy][BEACON.x + dx];
          return <i key={i} className={i === 12 ? 'core' : ''} style={{ background: `hsl(0 0% ${100 * Math.max(0, Math.min(n, 1))}%)` }} />;
        })}
      </div>
      <div className="a3-number">对比度 {fmt(contrast)}</div>
    </figure>
  );
}

function Scores({ study, pick, select, reveal }: { study: Study; pick: number; select: (i: number) => void; reveal: boolean }) {
  return (
    <div className="a3-scores">
      <div><span>层数</span><span>全图误差</span><span>亮帧</span><span>灭帧</span></div>
      {study.on.layers.map((layer, i) => <button type="button" key={i} aria-label={`查看 ${layer.rank} 层`}
        aria-pressed={pick === i} onClick={() => select(i)}>
        <span>{layer.rank}</span>
        <span className={reveal && i === study.best ? 'ds-green' : ''}>{layer.mse.toFixed(5)}</span>
        <span className={reveal && i === study.first ? 'ds-green' : ''}>{fmt(layer.contrast, 3)}</span>
        <span>{fmt(study.off.layers[i].contrast, 3)}</span>
      </button>)}
    </div>
  );
}

let second: Study | undefined;

export function Beacon() {
  const [p, set] = useLesson();
  const [source, change] = useState(0);
  const [issue, show] = useState('');
  const [batch, switchBatch] = useState(0);
  const next = p.nightPassed && batch === 1;
  const study = next ? second ??= nightStudy(202615) : nightTrial();
  const { on, off } = study;
  const j = p.nightPick;
  const pass = on.layers[j].contrast >= MIN_CONTRAST && off.layers[j].contrast < MIN_CONTRAST;
  function vote() {
    const [a, b] = p.nightVotes;
    set({ nightFirst: p.nightFirst || `全图选 ${RANKS[a]} 层，判灯选 ${RANKS[b]} 层。` });
    if (a !== study.best) { show('看亮灯照片和干净原图的差。只比较第二列，注意小数点后第 4 位。'); return; }
    if (on.layers[b].contrast < MIN_CONTRAST) { show('这档的亮帧还没达到 0.4。图像比较平滑，灯点也可能被一起抹掉。'); return; }
    if (b !== study.first) { show('请从上往下查，第一次亮帧达到 0.4、灭帧仍低于 0.4 的是哪一档？'); return; }
    show(''); set({ nightPassed: true, nightPick: a }); change(0);
  }
  return (
    <Lesson title="全图误差最小，能保证看见小灯吗？"
      intro="演出结束，导播要从夜景画面辨认一盏信号灯。把上次机器的六个格子换成整张照片，每格写亮度，照样能用 SVD 一层层拆。现在一亮一灭两张图加了同一层模拟噪声。画面组关心整张图，值班员只关心灯，两人会选同一档吗？"
      bench={<>
        {p.nightPassed && <Choices label="测试样本" compact value={batch} options={['首次标定', '换一组噪声']}
          onChange={i => { change(0); switchBatch(i); set({ nightPick: p.nightVotes[0] }); }} />}
        <Choices compact label="照片版本" value={source} options={['截断重建', '带噪原片', '干净参考']} onChange={change} />
        <div className="a3-duo">
          {[on, off].map((frame, i) => <Photo key={i} pixels={[frame.layers[j].values, frame.noisy, frame.clean][source]}
            label={`${i ? '灭帧' : '亮帧'} · ${source === 0 ? RANKS[j] + ' 层' : source === 1 ? '带噪' : '参考'}`} />)}
        </div>
        <p className="ds-small">放大框正中是灯。取中心亮度减去上、下、左、右四格的平均，得到对比度。达到 0.4 就报亮。</p>
        <div className="ds-cap">点一行查看重建<span>后两列是对比度</span></div>
        <Scores study={study} pick={j} select={nightPick => { change(0); set({ nightPick }); }} reveal={p.nightPassed && (!next || p.nightCheck === 1)} />
        <div className="ds-line">{RANKS[j]} 层重建的灯检验<strong className={pass ? 'ds-green' : 'ds-red'}>{pass ? '两帧都判对' : '有误判'}</strong></div>
      </>}>
      <h2>先分别写下两份委托</h2>
      <p>画面组拿亮帧与干净参考逐格相减，算误差平方的平均，越小越好。值班员要亮时能发现，灭时不误报，选择达标的最低档。</p>
      {!p.nightPassed ? <>
        <form className="ds-stack" onSubmit={e => { e.preventDefault(); vote(); }}>
          {['全图误差最小', '判灯达标的最低档'].map((label, i) =>
            <label key={label} className="ds-line">{label}
              <select required value={p.nightVotes[i] < 0 ? '' : p.nightVotes[i]} onChange={e => {
                show(''); set({ nightVotes: withCell(p.nightVotes, i, e.target.value === '' ? -1 : +e.target.value) });
              }}>
                <option value="">选择层数</option>{RANKS.map((k, index) => <option value={index} key={k}>{k} 层</option>)}
              </select>
            </label>)}
          <button type="submit" className="ds-btn primary">提交两项选择</button>
          {issue && <Feedback tone="retry">{issue}</Feedback>}
        </form>
      </> : <>
        <Feedback tone="good">第一组里，6 层的全图误差最小，亮灯对比度只有 {fmt(nightTrial().on.layers[2].contrast)}。直到 24 层才过线。保住一处细节和改善全图，是两种验收。</Feedback>
        {!next ? <button type="button" className="ds-btn" onClick={() => { switchBatch(1); change(0); }}>换一组噪声，复查两个标准</button> :
          <Question title="只换噪声，第二组的两份委托选哪档？" label="第二次夜景验收"
            options={['仍是 6 和 24 层', '这次都选 12 层', '一定得保留全部 36 层']} answer={1} value={p.nightCheck} choose={nightCheck => set({ nightCheck })}
            responses={['看 6 和 12 层的全图误差，谁更小？再比较这一档的亮灭读数。', '两种标准这次恰好选中同一档。选中的层数会变，先说任务、再用没参与选择的数据复测，这个做法能带走。两对样本还不能保证下一次也判对。', '全留会把带噪原片原样还原。达到判灯要求可能只需要一部分层。']} />}
        <button type="button" className="ds-link" onClick={() => { switchBatch(0); change(0); set({ nightPassed: false, nightVotes: [-1, -1], nightCheck: -1 }); }}>重做选层</button>
      </>}
      <details><summary>为什么留得越多，全图误差反而会上升？</summary>
        <p>这里的一层是一张秩 1 的灰度图。SVD 分解的是带噪照片。当前保留 {RANKS[j]} 层，与带噪亮帧的误差平方和为 {fmt(on.layers[j].tail)}，正好是丢掉的奇异值平方和。</p>
        <p>留得越多，越接近带噪照片。表中比较的是干净参考。删掉的可能有噪声，也可能有小灯。真实夜拍往往没有参考，要另做标定或留出测试数据。</p>
        <p>图像为 36 × 36 的模拟夜景，表中用未裁剪重建值计算，显示时才将超出范围的亮度截到黑白两端。每对亮灭帧使用同一份噪声以控制变量。</p>
      </details>
    </Lesson>
  );
}
