import { useState } from 'react';

const px = (i: number) => 162 + 11 * i;
const height = (i: number) => 77 - 51 * Math.sin((i / 8 - 1) * Math.PI);
const tip = (i: number) => 69 + 51 * Math.cos((i / 8 - 1) * Math.PI);
const round = (x: number) => +x.toFixed(3);

/** The horizontal positions are angles, not time or brightness. */
export function ClockTrace() {
  const [step, choose] = useState(4);
  const degrees = (step - 8) * 22.5;
  const h = round((77 - height(step)) / 51);
  const curve = (to: number) => Array.from({ length: to * 6 + 1 }, (_, j) => `${px(j / 6)},${height(j / 6)}`).join(' ');
  return <details className="bp-lesson">
    <summary>第一次遇见正弦和 π？跟着一根指针走一圈</summary>
    <p>指针长 1，从朝左出发，逆时针转一圈。每走一步，量一下针尖比圆心高多少。下面记负数，上面记正数。把这些高度从左到右排开，就画出了正弦。</p>
    <svg viewBox="0 0 356 165" role="img" aria-label={`角度 ${degrees} 度，针尖高度 ${h}。圆和曲线上两点一样高。`}>
      <circle cx="69" cy="77" r="51" stroke="#8a9cbc" fill="#fafcff" />
      <path d="M9 77H129M69 17V137M154 77H348M250 16V138" stroke="#b4bfd1" fill="none" />
      <polyline points={curve(16)} fill="none" stroke="#c8d1e2" strokeWidth="2.5" />
      <polyline points={curve(step)} fill="none" stroke="#a95012" strokeWidth="3" />
      <path d={`M69 77L${tip(step)} ${height(step)}`} stroke="#245aba" strokeWidth="3" />
      <path d={`M${tip(step)} ${height(step)}H${px(step)}V77`} stroke="#a95012" strokeDasharray="4 3" fill="none" />
      {[tip(step), px(step)].map((x, i) => <circle key={i} cx={x} cy={height(step)} r={4.5} fill="#a95012" />)}
      <g textAnchor="middle" fontSize={13} fill="#425375">
        <text x={69} y={158}>指针</text><text x={162} y={158}>−π</text>
        <text x={250} y={158}>0</text><text x={338} y={158}>π</text>
        <text x={69} y={16}>1</text><text x={29} y={134}>−1</text>
      </g>
    </svg>
    <label className="ds-line">指针转到 {degrees}° <strong>高度 {h}</strong></label>
    <input type="range" aria-label="沿圆周转动指针" min={0} max={16} value={step}
      aria-valuetext={`${degrees} 度，高度 ${h}`} onChange={e => choose(+e.target.value)} />
    <p>正右方记作 0。顺时针半圈记作 −π，逆时针半圈记作 π。这里的 π 约为 3.14。横轴从 −π 到 π，正好整整一圈。</p>
    <p>把整圈平分四格，取各格中间的高度，约为 −0.707、−0.707、0.707、0.707。回到蓝、橙两条线，点积时就用这四个数。</p>
  </details>;
}

export function NoiseCheck() {
  const [a, set] = useState('');
  const [checked, check] = useState(false);
  const ok = Number(a) === 4;
  return <div className="bp-lesson bp-try">
    <h3>换一格试试，不看柱子</h3>
    <p>换一台相机。只有第 2 格误差幅度是别处的两倍，各格仍独立、正负等可能。若第 2 格只算 1 票，每个正常格该算几票？目标仍是让平均平方误差最小。</p>
    <form onSubmit={e => { e.preventDefault(); check(true); }}>
      <label>每个正常格　<input type="number" min={1} step="any" required value={a} onChange={e => { set(e.target.value); check(false); }} /> 票</label>
      <button className="ds-link" type="submit">核对票数</button>
    </form>
    {checked && <p role="status">{ok ? '对。2 的平方是 4。把票数 4、1、4、4 一起除以 4，跟 1、¼、1、1 是同一份估计。' :
      '想想加权前，各格误差先平方，哪一格的平均代价放大了几倍？再从这个比值反过来分票。'}</p>}
  </div>;
}

export function ScaleExample({ wavelet = false }: { wavelet?: boolean }) {
  const [unit, toggle] = useState(false);
  const length = wavelet ? 8 : 4;
  const value = wavelet ? 3 : 5;
  const weight = unit ? 1 / Math.sqrt(length) : 1;
  const readout = weight * value * length;
  const self = unit ? 1 : length;
  const copies = readout / self;
  return <details className="bp-lesson">
    <summary>{wavelet ? '刚才均值是 3，底色那一项怎么变成了 8.5？' : '同一张甲图，为什么底色会从 5 变成 10？'}</summary>
    <p>用{wavelet ? '原位的八拍' : '甲图 (2, 4, 6, 8)'}，只看底色。从每格都写 1 的尺子开始。让它量自己的结果等于 1，就叫单位化。</p>
    <button type="button" className="bp-outline" onClick={() => toggle(!unit)}>{unit ? '换回每格 1' : '把底色尺缩到单位长度'}</button>
    <div className="ds-evidence" aria-live="polite">
      <div>每格权重 <b>{round(weight)}</b></div>
      <div>读数　{length * value} × {round(weight)} <b>≈ {round(readout)}</b></div>
      <div>这把尺量自己 <b>{self}</b></div>
      <div>读数 ÷ 自测 <b>≈ {round(copies)} 份</b></div>
      <div>份数 × 每格权重 <b className="ds-green">仍为 {value}</b></div>
    </div>
    <p>{wavelet ? '原尺有八个 1，平方长度是 8。缩短到每格 1/√8，份数变为 3√8 ≈ 8.49。表上保留一位小数。' :
      '新尺每格只有 0.5。放上 10 份，才和旧尺的 5 份一样亮。'} 换了刻度，拼出来的底色没有变。</p>
  </details>;
}
