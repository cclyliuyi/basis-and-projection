import { useState, type ReactNode } from 'react';
import { fmt, NumberPair } from '../ActOneElements';
import { Choices, Feedback } from '../Elements';

export const tuple = (v: readonly number[], digits = 3) => '(' + v.map(a => fmt(a, digits)).join(', ') + ')';

export function Question({ title, label, options, value, choose, answer, responses, compact }: {
  title: ReactNode; label: string; options: string[]; value: number; choose: (v: number) => void;
  answer: number; responses: ReactNode[]; compact?: boolean;
}) {
  return (
    <div className="ds-rule ds-stack">
      <h2>{title}</h2>
      <Choices label={label} options={options} value={value} onChange={choose} compact={compact} />
      {value >= 0 && <Feedback tone={value === answer ? 'good' : 'retry'}>{responses[value]}</Feedback>}
    </div>
  );
}

export function TryNumbers({ labels, values, edit, submit, text, hint, allowSign, children }: {
  labels: string[]; values: string[]; edit: (v: string[]) => void; submit: () => string;
  text: string; hint?: ReactNode; allowSign?: boolean; children?: ReactNode;
}) {
  const [error, show] = useState('');
  return (
    <form className="ds-stack" onSubmit={e => { e.preventDefault(); show(submit()); }}>
      <NumberPair labels={labels} value={values} allowSign={allowSign} onChange={v => { show(''); edit(v); }} />
      {children}
      <button type="submit" className="ds-btn primary">{text}</button>
      {error && <Feedback tone="retry">{error}</Feedback>}
      {hint && <details><summary>给一点提示</summary>{hint}</details>}
    </form>
  );
}

export function Matrix({ matrix, title, tone = 'blue' }: { matrix: number[][]; title: string; tone?: string }) {
  return (
    <figure className="a3-matrix">
      <figcaption>{title}</figcaption>
      <div className={`ds-${tone}`} style={{ gridTemplateColumns: `repeat(${matrix[0].length}, minmax(0,1fr))` }}>
        {matrix.flat().map((v, i) => <span key={i}>{fmt(v)}</span>)}
      </div>
    </figure>
  );
}

export const blue = 'var(--ds-blue)', green = 'var(--ds-green)', red = 'var(--ds-red)', amber = 'var(--ds-amber)';
export const samples = (steps: number, fn: (x: number) => number) => Array.from({ length: steps + 1 }, (_, i) => fn(i / steps));

type Mark = { u: number; label?: string; color?: string; hollow?: boolean };
type ProfileProps = {
  name: string; wave: (u: number) => number; guide?: (u: number) => number;
  marks?: Mark[]; max?: number; ends?: 'fixed' | 'free'; slope?: number; valid?: boolean;
  legend: [string, string?]; left?: string; right?: string;
};

// 所有曲线沿同一横轴、同一纵轴画。测点直接取函数值，避免读数随折线分辨率变化。
export function Profile({ name, wave, guide, marks = [], max = 1.2, ends, slope, valid, legend, left, right }: ProfileProps) {
  const x = (u: number) => 29 + 322 * u;
  const y = (v: number) => 82 - 63 * v / max;
  const plot = (fn: (u: number) => number) => samples(160, u => fn(u)).map((v, i) => `${x(i / 160)},${y(v)}`).join(' ');
  const tip = wave(1), rise = -(63 / max) * (slope ?? 0) / 322;
  const dx = 23 / Math.hypot(1, rise);
  return (
    <figure className="a3-chart">
      <figcaption className="ds-legend"><span className="ds-blue">{legend[0]}</span>{guide && <span className="ds-green">{legend[1]}</span>}</figcaption>
      <svg viewBox="0 0 380 188" role="img" aria-label={name}>
        {[0, .25, .5, .75, 1].map(u => <path key={u} d={`M${x(u)} 14V151`} stroke="#dbe3ef" />)}
        <path d="M13 82H367" stroke="#8797b1" strokeDasharray="4 3" />
        <text x="4" y="78" fill="#526480">0</text>
        {ends && <>
          <path d={`M29 54V110 M351 ${ends === 'free' ? '15V149' : '54V110'}`} stroke="#657590" strokeWidth="4" />
          <circle cx="29" cy="82" r="5" fill="#253b5b" />
          <circle cx="351" cy="82" r="5" fill="white" stroke="#253b5b" strokeWidth="2" />
        </>}
        {guide && <polyline points={plot(guide)} fill="none" stroke={green} strokeWidth="2.4" strokeDasharray="5 4" />}
        <polyline points={plot(wave)} fill="none" stroke={blue} strokeWidth="3.2" strokeLinejoin="round" />
        {ends && <g color={valid ? green : red}>
          {ends === 'fixed' ? <path d={`M351 82V${y(tip)}`} stroke="currentColor" strokeWidth="3" strokeDasharray="4 2" />
            : <path d={`M${351 - dx} ${y(tip) - dx * rise}l${dx * 2} ${2 * dx * rise}`} stroke="currentColor" strokeWidth="4" />}
          <circle cx="351" cy={y(tip)} r="5" fill="white" stroke="currentColor" strokeWidth="3" />
        </g>}
        {marks.map(({ u, label, color = amber, hollow }, i) => <g key={i}>
          <path d={`M${x(u)} 10V154`} stroke={color} strokeDasharray="3 3" />
          <circle cx={x(u)} cy={y(wave(u))} r="5" fill={hollow ? 'white' : color} stroke={color} strokeWidth="2" />
          {guide && <circle cx={x(u)} cy={y(guide(u))} r="4" fill="white" stroke={green} strokeWidth="2" />}
          {label && <text x={x(u)} y="174" textAnchor="middle" fill={color}>{label}</text>}
        </g>)}
        <g fill="#516078">
          <text x="9" y="174">{left}</text>
          <text x="371" y="174" textAnchor="end">{right}</text>
        </g>
      </svg>
    </figure>
  );
}

export function History({ curves, names, selected, label = '拍', bound }: {
  curves: number[][]; names: string[]; selected?: number; label?: string; bound?: number;
}) {
  const count = curves[0].length;
  const hi = bound ?? Math.max(1, ...curves.flat().map(Math.abs));
  const lo = curves.flat().some(v => v < 0) ? -hi : 0;
  const x = (i: number) => 61 + i * 287 / (count - 1);
  const y = (v: number) => 143 - (v - lo) * 125 / (hi - lo);
  return (
    <figure className="a3-chart">
      <figcaption className="ds-legend">{names.map((n, i) => <span key={n} className={i ? 'ds-green' : 'ds-blue'}>{n}</span>)}</figcaption>
      <svg viewBox="0 0 383 176" role="img" aria-label={names.join('与') + '随时间变化，横轴为' + label}>
        {[lo, (lo + hi) / 2, hi].map(q => <g key={q}>
          <path d={`M58 ${y(q)}H354`} stroke={q === 0 ? '#94a5bc' : '#d8e1ed'} />
          <text x="53" y={y(q) + 4} textAnchor="end" fill="#536780">{fmt(q, 2)}</text>
        </g>)}
        {curves[0].map((_, i) => <text key={i} x={x(i)} y="165" textAnchor="middle" fill="#536780">{i}</text>)}
        <text x="382" y="165" textAnchor="end" fill="#536780">{label}</text>
        {selected !== undefined && <path d={`M${x(selected)} 10V146`} stroke={amber} strokeDasharray="4 3" />}
        {curves.map((values, j) => <g key={j} color={j ? green : blue}>
          <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none"
            stroke="currentColor" strokeDasharray={j ? '5 3' : undefined} strokeWidth="2.5" />
          {values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === selected ? 5.5 : 3.3}
            stroke="currentColor" strokeWidth="2" fill={i === selected ? 'currentColor' : 'white'} />)}
        </g>)}
      </svg>
    </figure>
  );
}
