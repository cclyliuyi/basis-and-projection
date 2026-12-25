import type { ReactNode } from 'react';
import { TRAIN_X, TRAIN_Y, VALID_X, VALID_Y } from '../../../math/featureDiscovery';
import { fmt } from '../ActOneElements';
import { signed, withCell } from '../Elements';
import { amber, blue, green, samples } from '../third/Tools';

export function Grid({ heads, rows, label, focus = -1 }: {
  heads: string[]; rows: ReactNode[][]; label: string; focus?: number;
}) {
  return <table className="a5-grid" aria-label={label}>
    <thead><tr>{heads.map((v, i) => <th key={i} scope="col">{v}</th>)}</tr></thead>
    <tbody>{rows.map((row, j) => <tr className={focus === j ? 'a5-focus' : undefined} key={j}>
      {row.map((v, i) => <td key={i}>{v}</td>)}
    </tr>)}</tbody>
  </table>;
}

export function Switches({ label, row, edit, allowZero }: {
  label: string; row: number[]; edit: (r: number[]) => void; allowZero?: boolean;
}) {
  return <div role="group" aria-label={label}>
    <p className="ds-cap">{label}</p>
    <div className="a5-switches">{row.map((v, i) =>
      <button type="button" key={i} aria-label={`${label} 第 ${i + 1} 格，现在 ${signed(v)}`}
        onClick={() => edit(withCell(row, i, v === 1 ? -1 : v === -1 && allowZero ? 0 : 1))}
        className={v === 1 ? 'plus' : v === -1 ? 'minus' : ''}>{signed(v)}</button>)}</div>
  </div>;
}

export function Curve({ fn, other, validation = false, caption, x, mark }: {
  fn: (x: number) => number; other?: (x: number) => number; caption: string;
  validation?: boolean; x?: number; mark?: [number, number];
}) {
  const xx = (u: number) => 30 + 65 * u;
  const values = samples(160, t => fn(t * 5));
  const low = Math.min(-1, Math.floor(Math.min(...values))), high = Math.max(6, Math.ceil(Math.max(...values)));
  const yy = (v: number) => 165 - (v - low) * 146 / (high - low);
  const pts = (v: number[]) => v.map((a, i) => `${xx(5 * i / 160)},${yy(a)}`).join(' ');
  return <figure className="a5-plot">
    <figcaption>{caption}</figcaption>
    <svg viewBox="0 0 378 192" role="img" aria-label={caption}>
      {[low, 0, 2, 4, high].map(v => <g key={v}>
        <path d={`M30 ${yy(v)}H355`} stroke={v ? '#d5dfed' : '#a3b5cc'} />
        <text x="23" y={yy(v) + 4} textAnchor="end">{fmt(v, 1)}</text>
      </g>)}
      {[0, 1, 2, 3, 4, 5].map(v => <g key={v}>
        <path d={`M${xx(v)} 15V165`} stroke="#d5dfed" strokeDasharray="2 3" />
        <text x={xx(v)} y="183" textAnchor="middle">{v}</text>
      </g>)}
      {x !== undefined && <path d={`M${xx(x)} 15V165`} stroke={amber} strokeWidth={2} strokeDasharray="4 3" />}
      <polyline points={pts(values)} stroke={blue} fill="none" strokeWidth="2.5" />
      {other && <polyline points={pts(samples(160, t => other(t * 5)))} stroke={green} strokeDasharray="5 4" strokeWidth="2.5" fill="none" />}
      {TRAIN_X.map((v, i) => <circle key={i} cx={xx(v)} cy={yy(TRAIN_Y[i])} r="4.5" stroke="#172d4d" strokeWidth="2" fill="white" />)}
      {validation && VALID_X.map((v, i) => <rect key={i} x={xx(v) - 4} y={yy(VALID_Y[i]) - 4} width="8" height="8" fill={amber} />)}
      {mark && <rect x={xx(mark[0]) - 4.5} y={yy(mark[1]) - 4.5} width="9" height="9" fill={amber} />}
    </svg>
  </figure>;
}
