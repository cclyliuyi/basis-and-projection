import { useState } from 'react';
import { boxPath, micTest, pipeCheck, pipeData, pipeMatrix, PIPE_SPOTS, SECOND_VISIT } from '../../../math/act3Transfer';
import { stringShape } from '../../../math/modeDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { MODE_REVIEW } from '../../../state/act3Progress';
import { Choices, Feedback } from '../Elements';
import { fmt, NumberPair } from '../ActOneElements';
import { Lesson, Slider, useLesson } from '../second/Bench';
import { Matrix, Profile, TryNumbers, tuple } from './Tools';

const verdicts = ['两个模式都在衰减', '第二种等幅翻转', '第二种在增长，报告漏判'];
const hints = [
  '画正弦，从左端的零线出发。右端要让曲线水平。第一处合格位置在峰顶还是在过零点？',
  '第二支探头放在哪里，最弱读数也最长？比较每一组测量矩阵的最小奇异值。第一支探头始终在封口。',
  '把第一、第二种份数分别记为 a、b。封口读到 a−b。选对补测位置后，把封口读数乘一半，再从补测读数中减掉它，可以消掉 a。',
];

function Boxes() {
  const [p, set] = useLesson();
  const [n, seek] = useState(2);
  return (
    <details className="ds-challenge ds-retest">
      <summary>隔几天独立复测 · 一步拉得一样长，长期也一样吗？{p.boxPassed && '　已验证'}</summary>
      <p>{SECOND_VISIT}</p>
      <div className="ds-stage a2-stage">
        <div className="ds-stack">
          <div className="a3-layers">
            <Matrix title="甲" matrix={[[2, 0], [0, .25]]} />
            <Matrix title="乙" matrix={[[0, 2], [.25, 0]]} />
          </div>
          {p.boxPassed && <>
            <Slider label="演算几拍" max={8} value={n} onChange={seek} />
            <div className="ds-evidence">{[0, 1].map(i => <div key={i}>{i ? '乙' : '甲'}<strong>{tuple(boxPath(i, n)[n], 5)}</strong></div>)}</div>
          </>}
        </div>
        <div className="ds-stack">
          {!p.boxPassed ? <>
            <Choices label="所有初态最终趋零" options={['只有甲', '只有乙', '两台都不能']} value={p.boxChoice} onChange={boxChoice => set({ boxChoice })} />
            <TryNumbers labels={['甲两拍后的长度', '乙两拍后的长度']} values={p.boxAmounts} edit={boxAmounts => set({ boxAmounts })}
              submit={() => {
                if (!sameNumeric(p.boxAmounts, [4, .5])) return '乙的第一步把横向变成纵向。第二步要用新的坐标再算。';
                if (p.boxChoice !== 1) return '试从一般的 (x, y) 起步，把乙的规则代入自己两次。每个数变成多少？';
                set({ boxPassed: true }); return '';
              }} text="核对两台装置" />
          </> : <Feedback tone="good">甲从 (1, 0) 出发，每拍翻倍。乙把 (x, y) 送到 (2y, x/4)，再送到 (x/2, y/2)。所以乙每两拍缩短一半。一步的伸长一样，输出能否继续沿最强输入方向走，却不同。</Feedback>}
        </div>
      </div>
    </details>
  );
}

function TestReadings({ site, passed }: { site: number; passed: boolean }) {
  const A = pipeMatrix(site);
  const result = micTest(A);
  return (
    <>
      <Matrix matrix={A} title="标定表 · 每行是一支探头，列是两种模式" />
      <p className="ds-small">第一行固定在封口，第二行是补测点。每格表示只有该模式 1 份时，这支探头读多少。数值显示到小数点后三位。</p>
      <div className="ds-line">单位输入下，最弱读数的长度<strong className="ds-green">{fmt(result.floor)}</strong></div>
      <div className="a3-log">
        <div><span>拍次</span><span>封口</span><span>{PIPE_SPOTS[site]}</span></div>
        {[0, 1, 2].map(n => <div key={n}>
          <span>第 {n} 拍</span>{pipeData(site, n).readings.map((x, i) => <strong key={i}>{n === 2 && !passed ? '?' : fmt(x, 4)}</strong>)}
        </div>)}
      </div>
    </>
  );
}

export function Commission() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const [view, select] = useState(0);
  const [comparison, compare] = useState<number | null>(null);
  const { pipeShapes: q, pipeSite: site, pipeAmounts: y, pipeVerdict: verdict, pipePassed: passed } = p;
  const displayed = passed ? comparison ?? site : site;
  const describe = () => `半波数 (${q.join(', ')})，补测选${PIPE_SPOTS[site]}，第二种从 ${y[0]} 到 ${y[1]}，乘数 ${y[2]}，下一拍封口 ${y[3]}。判断为“${verdicts[verdict]}”。`;
  function submit() {
    if (site < 0) { show('先选择一处补测位置，拿到第二支探头的记录。'); return; }
    if (verdict < 0) { show('请先写下你对报告的判断。'); return; }
    const code = pipeCheck(q, site, y, verdict);
    set({ pipePassed: !code, firstPipe: p.firstPipe || describe(), pipeAttempts: p.pipeAttempts + 1 });
    show({
      '': '',
      shapes: '从零出发画一段完整半波。到右端时斜率是零吗？检查两项是否是最先合格的两种。',
      spot: '这个位置的最弱读数还能提高。在三个允许位置比较同一个指标。',
      amounts: '把每拍求出的两种份数，分别乘回标定表。能同时对上两支探头吗？请保留正负号。',
      prediction: '两拍的份数对了。分别用各自的乘数往前走一步，最后再算封口的读数。',
      conclusion: '预测正确。第二种的长度倍率与 1 比，能支持报告的结论吗？',
    }[code]);
  }
  return (
    <Lesson title="验收一根管子，能签下这份报告吗？"
      intro="独立任务。左端开口，要求声压偏差为零。右端封死，要求声压曲线的斜率为零。只允许最前两种非零的正弦形状。反馈装置每拍把各自的份数乘一个固定实数，无额外输入。"
      bench={<>
        <blockquote>AI 试算报告（模拟）<br />封口的读数从 5 变成 0.5。两种振动都在衰减，可以停止观测。</blockquote>
        <h2>你可以补装一支同精度的探头</h2>
        {passed ? <p>验收时你选了{PIPE_SPOTS[site]}。现在可移动探头，比较同样三拍在不同位置的读数，验收记录会保留。</p> :
          <p>选一个位置，使所有单位长度的模式组合中，最弱的一组读数也尽量大。下面可以轮流查看三个位置的标定与前两拍记录。第 2 拍留作盲验。</p>}
        <Choices label="管中补测位置" options={PIPE_SPOTS} value={displayed} compact
          onChange={pipeSite => { if (passed) compare(pipeSite); else { show(''); set({ pipeSite }); } }} />
        {displayed >= 0 && <TestReadings site={displayed} passed={passed} />}
        {passed && <>
          <Choices compact label="查看验管模式" options={['第一种', '第二种']} value={view} onChange={select} />
          <Profile name={`管内 ${q[view]} 段半波`} wave={u => stringShape(+q[view], u)} slope={0} valid ends="free"
            left="开口" right="封口" legend={[`${q[view]} 段半波 · 声压`]} marks={[{ u: displayed / 3, label: displayed ? '补测' : undefined }]} />
          <p className="ds-small">图上标的是声压的边界要求。封口让空气不能穿墙，声压可以非零，切线要水平。</p>
        </>}
      </>} below={<Boxes />}>
      {!passed ? <>
        <form className="ds-stack" onSubmit={e => { e.preventDefault(); submit(); }}>
          <h2>留下能复算的证据</h2>
          <p>从左边过零点起算，每段半波从零走到下一次过零。两种模式依次能容下几段半波？</p>
          <NumberPair labels={['第一种半波数', '第二种半波数']} value={q} onChange={pipeShapes => { show(''); set({ pipeShapes }); }} />
          <p>用选中的两行标定数据，求出第二种模式的两次份数。再预测第 2 拍，封口会读到多少。请用带正负号的小数。</p>
          <NumberPair labels={['第 0 拍的第二种', '第 1 拍的第二种', '第二种每拍乘数', '第 2 拍封口读数']}
            value={y} allowSign onChange={pipeAmounts => { show(''); set({ pipeAmounts }); }} />
          <Choices label="签署验管结论" value={verdict} options={verdicts} onChange={pipeVerdict => { show(''); set({ pipeVerdict }); }} />
          <div className="ds-line">
            <button className="ds-btn primary" type="submit">提交并核验</button>
            {p.pipeHints < 3 && <button className="ds-link" type="button" onClick={() => set({ pipeHints: p.pipeHints + 1 })}>给一点提示</button>}
          </div>
          {issue && <Feedback tone="retry">{issue}</Feedback>}
          {p.pipeHints > 0 && <div className="a2-formula">{hints.slice(0, p.pipeHints).map(h => <p key={h}>{h}</p>)}</div>}
        </form>
      </> : <>
        <Feedback tone="good">第 2 拍封口实测 3.25，与你的预测一致。单只探头上两路恰好抵消了一部分，第二种其实每拍变为原来的 −1.5 倍。</Feedback>
        <h2>把两个读数放回两条等式</h2>
        <p>封口量 a − b，⅓ 处量 a/2 + b。两式相加，得到 1.5a。三拍的 (a, b) 依次是 (4, −1)、(2, 1.5)、(1, −2.25)。这就解释了 5、0.5、3.25。</p>
        <p>若还允许第三种模式，或者乘数会随时间变，这两次记录就不够了。你会在哪里再量一次？</p>
        <label>写给下一次独立判断的自己
          <textarea rows={4} maxLength={1600} value={p.modeNote} placeholder="再有人拿一条下降的记录来找我，我会先……"
            onChange={e => set({ modeNote: e.target.value })} />
        </label>
        <details><summary>写完再和这四个问题对照</summary>
          <ol className="ds-notes">{MODE_REVIEW.map(q => <li key={q}>{q}</li>)}</ol>
        </details>
        <p className="ds-small">首次答案、提示使用情况、验收结果和这段话会写进“我的手记”。</p>
        <button type="button" className="ds-link" onClick={() => {
          show(''); compare(null); set({ pipePassed: false, pipeShapes: ['', ''], pipeAmounts: ['', '', '', ''], pipeVerdict: -1, pipeSite: -1 });
        }}>保留首次记录，重新验管</button>
      </>}
    </Lesson>
  );
}
