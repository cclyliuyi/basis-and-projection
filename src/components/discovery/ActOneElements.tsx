import { RotateCcw } from 'lucide-react';
import { SIDES } from '../../math/discovery';
import { Row, signed, withCell } from './Elements';

export const fmt = (x: number, places = 3) => String(+x.toFixed(places)).replace('-', '−');
export const pairText = (pair: readonly number[]) => '(' + pair.map(x => fmt(x, 6)).join(', ') + ')';

export function SignEditor({ value, onChange }: { value: number[]; onChange: (next: number[]) => void }) {
  return (
    <div>
      <div className="ds-cap">
        <span className="ds-amber">点每一格改变加减号</span>
        <button className="ds-link" type="button" onClick={() => onChange([...SIDES])}>
          <RotateCcw size={14} /> 重置
        </button>
      </div>
      <div className="ds-signs">
        {value.map((v, i) => (
          <button key={i} type="button" aria-pressed={v < 0} aria-label={`第 ${i + 1} 格权重 ${signed(v)}，点击变号`}
            onClick={() => onChange(withCell(value, i, -v))}>{signed(v)}</button>
        ))}
      </div>
    </div>
  );
}

export function NumberPair({ labels, value, onChange, allowSign = false }: {
  labels: string[];
  value: string[];
  onChange: (next: string[]) => void;
  allowSign?: boolean;
}) {
  return (
    <div className="a1-pair">
      {labels.map((label, i) => (
        <div key={label}>
          <label>{label}
            <input required type="number" step="any" inputMode="decimal" value={value[i]}
              onChange={e => onChange(withCell(value, i, e.target.value))} />
          </label>
          {allowSign && <button type="button" className="ds-link a1-flip" aria-label={label + '变号'}
            onClick={() => { if (value[i].trim()) onChange(withCell(value, i, String(-Number(value[i])))); }}>± 变号</button>}
        </div>
      ))}
    </div>
  );
}

export function HalfPhoto({ label, pair }: { label: string; pair: readonly number[] }) {
  return (
    <div>
      <div className="ds-cap">{label}</div>
      <Row values={[pair[0], pair[0], pair[1], pair[1]]} />
    </div>
  );
}

/** 一格一列，原始数字、观察窗和模板保持竖直对齐。 */
export function ScanStrip({ pixels, start, weights, label, voltage = false }: {
  pixels: readonly number[];
  start: number;
  weights: readonly number[];
  label: string;
  voltage?: boolean;
}) {
  return (
    <figure>
      <figcaption className="ds-cap">{label}</figcaption>
      <div className="a1-strip" style={{ gridTemplateColumns: `repeat(${pixels.length}, minmax(0,1fr))` }}>
        {pixels.map((_, i) => <small key={i}>{i + 1}</small>)}
        {pixels.map((v, i) => {
          const active = i >= start && i < start + weights.length;
          return (
            <span key={i} className={active ? 'in-view' : ''}
              style={voltage ? undefined : { background: `hsl(215 5% ${5 + 9 * v}%)`, color: v >= 5 ? '#08111e' : '#fff' }}>
              {fmt(v)}
            </span>
          );
        })}
        <div className="a1-window" style={{ gridColumn: `${start + 1} / span ${weights.length}` }} />
        {weights.map((w, i) => (
          <b key={i} style={{ gridColumn: start + i + 1 }}>{signed(w)}</b>
        ))}
      </div>
    </figure>
  );
}
