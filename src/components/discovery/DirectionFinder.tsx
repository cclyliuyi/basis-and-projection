import { useState } from 'react';
import { testDirection } from '../../math/act1Discovery';
import type { Vec2 } from '../../math/u03';
import { useStudyStore } from '../../state/studyStore';
import { Feedback, signed, withCell } from './Elements';
import { fmt, pairText } from './ActOneElements';

const ticks = [-2, -1, 0, 1, 2];
const cx = (x: number) => 110 + x * 39;
const cy = (y: number) => 110 - y * 39;

function AxisPicture({ input, output, saved }: { input: Vec2; output: Vec2; saved: number[] }) {
  return (
    <svg viewBox="0 0 220 220" role="img" aria-label={`左右亮度的变化从 ${pairText(input)} 变为 ${pairText(output)}`}>
      {ticks.map(v => <g key={v} stroke={v === 0 ? '#9da9b8' : '#dfe5eb'}>
        <path d={`M22,${cy(v)}H198 M${cx(v)},22V198`} />
      </g>)}
      <g fill="#495d74" fontSize={11}>
        <text x="110" y="14" textAnchor="middle">右半变化</text>
        <text x="110" y="216" textAnchor="middle">左半变化</text>
        {ticks.map(v => <g key={v}>
          <text x={cx(v)} y={203} textAnchor="middle">{v}</text>
          <text x={17} y={cy(v) + 4} textAnchor="middle">{v}</text>
        </g>)}
      </g>
      {saved.map((v, k) => k % 2 ? null : (
        <path key={k} d={`M32,${cy(-2 * saved[k + 1] / v)}L188,${cy(2 * saved[k + 1] / v)}`}
          stroke="#788799" strokeWidth="1.5" strokeDasharray="4 3" />
      ))}
      <line x1="110" y1="110" x2={cx(input[0])} y2={cy(input[1])} stroke="#1f54bd" strokeWidth="5" />
      <circle cx={cx(input[0])} cy={cy(input[1])} r="7" stroke="#1f54bd" strokeWidth="2.5" fill="white" />
      <line x1="110" y1="110" x2={cx(output[0])} y2={cy(output[1])} stroke="#007453" strokeWidth="2.5" />
      <circle cx={cx(output[0])} cy={cy(output[1])} r="4.5" fill="#007453" />
      <circle cx={110} cy={110} r="3" fill="#26384e" />
    </svg>
  );
}

export function DirectionFinder() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [tried, setTried] = useState(false);
  const input: Vec2 = [p.direction[0], p.direction[1]];
  const saved = p.axes.slice(0, p.axes[2] ? 4 : p.axes[0] ? 2 : 0);
  const { output, factor, issue } = testDirection(input, saved);
  const complete = saved.length === 4;
  return (
    <div className="ds-stack">
      <h2>自己找两种能分开算的变化</h2>
      <p>用同一台相机拍两次。第二次只把左半调亮 1。两张图相减，混光前的变化是 (1, 0)，混光后变成 (0.75, 0.25)。右半跟着变了。</p>
      <p>试试两边一起调。<strong>能不能让左右的变化量乘同一个数，就得到混光后的变化量？</strong>负号表示调暗。</p>
      <div className="a1-finder">
        <AxisPicture input={input} output={output} saved={saved} />
        <div>
          {['左半', '右半'].map((name, i) =>
            <div key={name}>
              <label className="ds-line" htmlFor={'a1-dir-' + i}>{name}变化 <b className="ds-blue">{signed(input[i])}</b></label>
              <input type="range" id={'a1-dir-' + i} min={-2} max={2} step={1} value={input[i]} onChange={e => {
                setTried(false); updateDiscovery({ direction: withCell(p.direction, i, +e.target.value) });
              }} />
            </div>
          )}
          <p className="ds-small">两条线都从中心出发。看蓝圈和绿点是否在同一条直线上。</p>
        </div>
      </div>
      <div className="ds-evidence" aria-live="polite">
        <div className="ds-blue">蓝圈 · 混光前的变化 <strong>{pairText(input)}</strong></div>
        <div className="ds-green">绿点 · 混光后的变化 <strong>{pairText(output)}</strong></div>
      </div>
      {!complete && <button className="ds-btn" type="button" onClick={() => {
        if (issue) { setTried(true); return; }
        setTried(false);
        updateDiscovery({ axes: saved.length ? [...saved, ...input] : [...input, 0, 0] });
      }}>检验并记下方向 · {saved.length / 2} / 2</button>}
      {tried && issue && <Feedback tone="retry">
        {issue === 'zero' ? '两个数都是 0，什么都没改。这样的输入无法检验方向。' :
          issue === 'turn' ? '没有一个倍数能同时解释两边。试着让左右的改动一样大，方向可以相同也可以相反。' :
            '这只是同一条直线。把两个数一起翻倍或同时反号，都不能增加一种新变化。试着只改一边的正负号。'}
      </Feedback>}
      {saved.length > 0 && (
        <div>
          <div className="ds-cap">已找到的方向
            <button className="ds-link" type="button" onClick={() => {
              setTried(false); updateDiscovery({ axes: [0, 0, 0, 0], direction: [1, 0] });
            }}>重新找</button>
          </div>
          {saved.map((x, k) => k % 2 ? null : (
            <div key={k} className="a1-flow">
              <span>{pairText([x, saved[k + 1]])}</span>
              <strong>{x === saved[k + 1] ? '同增同减 · 乘 1' : '一增一减 · 乘 0.5'}</strong>
            </div>
          ))}
        </div>
      )}
      {complete && <Feedback tone="good">这两种变化恰好对应底色和半差。换个正负号或刻度也行，只要它们是两条不同的直线。任意一对左右变化都能由这两种拼出来。</Feedback>}
      <details>
        <summary>不用看图也能核对</summary>
        <p>左边　(3 × {input[0]} + {input[1]}) ÷ 4 = {fmt(output[0])}。右边　({input[0]} + 3 × {input[1]}) ÷ 4 = {fmt(output[1])}。</p>
        <p>{factor == null ? '检查两边是否都满足“输出变化量 = 同一个数 × 输入变化量”。如果输入的某一格是零，那一格输出也应该是零。' :
          `两边都乘 ${factor} 就得到输出。`}</p>
      </details>
    </div>
  );
}
