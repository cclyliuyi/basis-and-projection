import type { ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cAbs, type Complex } from '../../../math/common';
import { close, tidy } from '../../../math/shiftDiscovery';
import { useStudyStore } from '../../../state/studyStore';
import { fmt } from '../ActOneElements';
import { Prompt } from '../Elements';

export function useLesson() {
  const { state: { discovery }, updateDiscovery } = useStudyStore();
  return [discovery, updateDiscovery] as const;
}

export function Lesson({ title, intro, bench, children, below }: {
  title: string; intro: ReactNode; bench: ReactNode; children: ReactNode; below?: ReactNode;
}) {
  return (
    <>
      <Prompt title={title}>{intro}</Prompt>
      <div className="ds-stage a2-stage">
        <div className="ds-bench ds-stack">{bench}</div>
        <div className="ds-side ds-stack">{children}</div>
      </div>
      {below}
    </>
  );
}

export function Slider({ label, value, min = 0, max, step = 1, valueText, onChange }: {
  label: string; value: number; min?: number; max: number; step?: number; valueText?: string; onChange: (x: number) => void;
}) {
  const move = (delta: number) => onChange(tidy(Math.max(min, Math.min(max, value + step * delta))));
  return (
    <div className="a2-slider">
      <div className="ds-line">{label}<b className="ds-blue">{valueText ?? fmt(value)}</b></div>
      <div>
        <button type="button" disabled={value <= min} aria-label={label + '减少'} onClick={() => move(-1)}><Minus size={16} /></button>
        <input type="range" aria-label={label} aria-valuetext={valueText} min={min} max={max} step={step}
          value={value} onChange={e => onChange(+e.target.value)} />
        <button type="button" disabled={value >= max} aria-label={label + '增加'} onClick={() => move(1)}><Plus size={16} /></button>
      </div>
    </div>
  );
}

export function zText(z: Complex, digits = 2) {
  const re = tidy(z.re, digits), im = tidy(z.im, digits);
  if (!im) return fmt(re, digits);
  const v = Math.abs(im) === 1 ? '' : fmt(Math.abs(im), digits);
  return (re ? fmt(re, digits) : '') + (im < 0 ? '−' : re ? '+' : '') + v + 'i';
}

function NumberLabel({ text }: { text: string }) {
  const parts = text.match(/^([−\d.]+)([+−][\d.]*i)$/);
  return parts && text.length > 6 ? <span className="a2-complex">{parts[1]}<wbr /><i>{parts[2]}</i></span> : <>{text}</>;
}

export function Arrow({ z, color = 'var(--ds-blue)', dashed = false }: { z: Complex; color?: string; dashed?: boolean }) {
  const length = cAbs(z) * 31;
  if (close(length, 0)) return <circle cx="0" cy="0" r="3.8" fill={color} />;
  const angle = -Math.atan2(z.im, z.re) * 180 / Math.PI;
  const head = Math.min(9, length * .65);
  return (
    <g transform={`rotate(${angle})`}>
      <path d={`M0 0 H${length - head * .7}`} stroke={color} strokeWidth={dashed ? 2 : 3} strokeDasharray={dashed ? '4 3' : undefined} />
      <path d={`M${length} 0 l${-head} ${head * .52} v${-head * 1.04}Z`} fill={color} />
    </g>
  );
}

export function Dials({ values, caption, labels, last, color, ghosts }: {
  values: Complex[]; caption: ReactNode; labels?: string[]; last?: string; color?: string; ghosts?: Complex[];
}) {
  return (
    <figure>
      <figcaption className="ds-cap">{caption}</figcaption>
      <div className="a2-dials">
        {values.map((z, i) => {
          const value = labels?.[i] ?? zText(z, 3);
          const ink = i === values.length - 1 && last ? last : color ?? 'var(--ds-blue)';
          return (
            <div key={i} style={{ color: ink }}>
              <svg viewBox="-39 -39 78 78" aria-hidden="true">
                <circle r="31" fill="#f6f9fc" stroke="#bac9dd" strokeWidth="1.5" />
                <path d="M-34 0H34M0 -34V34" stroke="#cbd6e7" />
                {ghosts && <Arrow z={ghosts[i]} dashed color="#95a2b5" />}
                <Arrow z={z} color={ink} />
              </svg>
              <b><NumberLabel text={value} /></b>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

export function Series({ x, y, legend, seam, limits }: {
  x: readonly number[]; y?: readonly number[]; legend: [string, string?];
  seam?: number; limits?: [number, number];
}) {
  const all = [...x, ...(y ?? [])];
  const [lo, hi] = limits ?? [Math.min(0, ...all), Math.max(...all, 1)];
  const width = 392, height = 125;
  const X = (index: number) => 49 + (width - 67) * index / (x.length - 1);
  const Y = (value: number) => 12 + (height - 28) * (hi - value) / (hi - lo || 1);
  const levels = [...new Set(lo < 0 && hi > 0 ? [lo, 0, hi] : [lo, (lo + hi) / 2, hi])];
  return (
    <figure className="a2-series">
      <figcaption className="ds-legend">
        <span className="ds-blue">{legend[0]}</span>
        {legend[1] && <span className="ds-green">{legend[1]}</span>}
      </figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={legend.join(' 与 ')}>
        {levels.map(v => <g key={v}>
          <path d={`M45 ${Y(v)}H385`} stroke="#dce3ee" />
          <text x="40" y={Y(v) + 4} textAnchor="end" fill="#627184">{fmt(v, 1)}</text>
        </g>)}
        {seam !== undefined && <path d={`M${X(seam - .5)} 3 V120`} stroke="var(--ds-amber)" strokeDasharray="5 3" strokeWidth="2" />}
        {[x, y].map((series, j) => series && <g key={j} color={j ? 'var(--ds-green)' : 'var(--ds-blue)'}>
          <polyline points={series.map((v, i) => `${X(i)},${Y(v)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={j ? 2.6 : 3.3} strokeDasharray={j ? '6 4' : undefined} />
          {series.length <= 20 && series.map((v, i) =>
            <circle key={i} cx={X(i)} cy={Y(v)} r={j ? 3.5 : 4.7} stroke="currentColor" strokeWidth="2" fill={j ? 'currentColor' : 'white'} />)}
        </g>)}
      </svg>
    </figure>
  );
}

export function Cols({ entries, tone = 'blue' }: { entries: string[]; tone?: 'blue' | 'green' | 'amber' | 'red' }) {
  return <div className={`a2-tiles ds-${tone}`}>{entries.map((v, i) => <span key={i}><NumberLabel text={v} /></span>)}</div>;
}

export function Collected({ labels, found }: { labels: string[]; found: boolean[] }) {
  return (
    <div className="a2-collect">
      {labels.map((label, i) => <span className={found[i] ? 'found' : ''} key={label}>{found[i] ? `✓ ${label}` : '待发现'}</span>)}
    </div>
  );
}
