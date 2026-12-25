import type { ReactNode } from 'react';
import { fmt } from '../ActOneElements';
import { amber, blue, green } from '../third/Tools';

export function Readings({ rows }: { rows: [ReactNode, ReactNode, string?][] }) {
  return <div className="ds-evidence">{rows.map(([k, v, color], i) =>
    <div key={i}><span>{k}</span><strong className={color && `ds-${color}`}>{v}</strong></div>)}</div>;
}

export function Strip({ title, values, compare, active = [], tone = 'blue', digits = 2 }: {
  title: ReactNode; values: (string | number)[]; compare?: (string | number)[];
  active?: number[]; tone?: string; digits?: number;
}) {
  return <figure>
    <figcaption className="ds-cap">{title}</figcaption>
    <div className="a4-strip" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0,1fr))` }}>
      {[values, compare].map((vs, j) => vs?.map((v, i) => (
        <span key={`${j}-${i}`} className={`ds-${j ? 'green' : tone}${active.includes(i) ? ' selected' : ''}`}>
          {typeof v === 'number' ? fmt(v, digits) : v}
        </span>
      )))}
    </div>
  </figure>;
}

type PlotProps = {
  label: string; values: number[]; ghost?: number[]; legend?: string; lo?: number; hi?: number;
  ticks: [number, string][]; dots?: number[]; band?: [number, number]; lineAt?: number;
  // 对非负谱密度填充曲线以下的带内面积，端点落在绘图网格上。
  shadeEnergy?: [number, number];
};
// 纵轴可约定固定范围，横轴刻度、标注及阴影以数组下标定位，允许半个采样间隔。
export function Plot({ label, values, ghost, legend, lo = 0, hi = 1, ticks, dots, band, lineAt, shadeEnergy }: PlotProps) {
  const x = (i: number) => 40 + 315 * i / (values.length - 1);
  const y = (v: number) => 142 - 121 * (v - lo) / (hi - lo);
  return <figure className="a3-chart a4-plot">
    <figcaption className="ds-legend"><span className="ds-blue">{label}</span>
      {legend && <span className="ds-green">{legend}</span>}</figcaption>
    <svg viewBox="0 0 389 176" role="img" aria-label={label + (legend ? '，对照' + legend : '')}>
      {band && <rect x={x(band[0])} y="12" height="136" width={x(band[1]) - x(band[0])} fill="#fce9c4" />}
      {shadeEnergy && <polygon fill="#f9cc7a" points={[
        `${x(shadeEnergy[0])},${y(0)}`,
        ...values.slice(shadeEnergy[0], shadeEnergy[1] + 1).map((v, i) => `${x(i + shadeEnergy[0])},${y(v)}`),
        `${x(shadeEnergy[1])},${y(0)}`,
      ].join(' ')} />}
      {[hi, (hi + lo) / 2, lo].map(v => <g key={v}>
        <path d={`M38 ${y(v)}H357`} stroke="#ced9eb" />
        <text x="33" y={y(v) + 4} textAnchor="end">{fmt(v, 2)}</text>
      </g>)}
      {ticks.map(([i, s]) => <g key={s}>
        <path d={`M${x(i)} 16V148`} stroke="#cad5e6" strokeDasharray="3 3" />
        <text x={x(i)} y="166" textAnchor="middle">{s}</text>
      </g>)}
      {lineAt !== undefined && <path d={`M${x(lineAt)} 10V147`} stroke={amber} strokeWidth="2" strokeDasharray="5 3" />}
      {[ghost, values].map((v, i) => v && <polyline key={i} points={v.map((a, k) => `${x(k)},${y(a)}`).join(' ')}
        stroke={i ? blue : green} strokeWidth={i ? 2.7 : 2.1} strokeLinejoin="round" strokeDasharray={i ? undefined : '5 3'} fill="none" />)}
      {dots?.map(i => <circle key={i} cx={x(i)} cy={y(values[i])} r="4" fill="white" stroke={blue} strokeWidth="2" />)}
    </svg>
  </figure>;
}
