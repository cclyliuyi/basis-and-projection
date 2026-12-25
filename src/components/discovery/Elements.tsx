import type { ReactNode } from 'react';

export const signed = (n: number) => n > 0 ? '+' + n : String(n).replace('-', '−');
export const sumLine = (values: number[]) => values.map((v, i) =>
  i === 0 ? String(v).replace('-', '−') : (v < 0 ? ' − ' : ' + ') + Math.abs(v)).join('');

export function withCell<T>(values: T[], index: number, value: T) {
  return values.map((v, i) => i === index ? value : v);
}

export function Prompt({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="ds-prompt">
      <h1 tabIndex={-1}>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

export function Tone({ value }: { value?: number }) {
  if (value === undefined) return <span className="ds-unknown">?</span>;
  const light = Math.max(0, Math.min(10, value));
  return <span style={{ background: `hsl(215 5% ${5 + 9 * light}%)`, color: light >= 5 ? '#0a1015' : 'white' }}>{value}</span>;
}

interface RowProps {
  values: readonly number[];
  tone?: 'photo' | 'basis' | 'signal' | 'error' | 'result';
  showSign?: boolean;
}
export function Row({ values, tone = 'photo', showSign = false }: RowProps) {
  return (
    <div className={`ds-row ds-${tone}`} style={{ gridTemplateColumns: `repeat(${values.length}, 1fr)` }}>
      {values.map((v, i) => tone === 'photo' ? <Tone value={v} key={i} /> :
        <span key={i}>{showSign ? signed(v) : v}</span>)}
    </div>
  );
}

export function Feedback({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'good' | 'retry' }) {
  return <div className={`ds-feedback ${tone}`} role="status">{children}</div>;
}

interface ChoicesProps {
  label: string;
  options: readonly string[];
  value: number;
  onChange: (index: number) => void;
  compact?: boolean;
}
export function Choices({ label, options, value, onChange, compact }: ChoicesProps) {
  return (
    <div className={compact ? 'ds-segments' : 'ds-choices'} role="group" aria-label={label}>
      {options.map((name, i) => (
        <button type="button" key={name} onClick={() => onChange(i)} aria-pressed={i === value}>{name}</button>
      ))}
    </div>
  );
}
