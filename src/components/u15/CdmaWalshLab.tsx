import React, { useEffect, useMemo, useRef, useState } from 'react';
import { simulateCdma } from '../../math/u15';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const CdmaWalshLab: React.FC = () => {
  const [bits, setBits] = useState<number[]>([1, -1, 1, -1]);
  const [delay, setDelay] = useState<number>(0);
  const [user, setUser] = useState(2);
  const wrapRef = useRef<HTMLDivElement>(null);
  const matRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const cdma = useMemo(() => simulateCdma(bits, delay, user), [bits, delay, user]);
  const other = cdma.projection.findIndex((v, u) => v !== 0 && u !== user);

  useEffect(() => {
    const c = matRef.current;
    if (!c) return;
    const w = Math.min(340, c.parentElement?.clientWidth || 300);
    const h = 155;
    const ctx = setupHiDPICanvas(c, w, h);
    const padL = 56, padT = 28;
    const cw = (w - padL - 16) / 4;
    const ch = (h - padT - 14) / 4;
    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx.fillText('接收端固定的四把尺 · Walsh H₄', 12, 16);
    for (let u = 0; u < 4; u++) {
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 11px "Inter", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`用户 ${u}`, padL - 8, padT + u * ch + ch * 0.62);
      for (let chip = 0; chip < 4; chip++) {
        const val = cdma.codes[u][chip];
        ctx.fillStyle = val > 0 ? 'rgba(37,99,235,0.2)' : 'rgba(220,38,38,0.18)';
        ctx.fillRect(padL + chip * cw, padT + u * ch, cw - 3, ch - 3);
        ctx.fillStyle = val > 0 ? COLORS.signal : COLORS.error;
        ctx.font = 'bold 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(val > 0 ? '+1' : '−1', padL + chip * cw + (cw - 3) / 2, padT + u * ch + ch * 0.63);
      }
    }
  }, [cdma, width]);

  return (
    <div className="lab-card" id="u15-cdma">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>跨域 &amp; 失效</span>
          <h4 className="lab-title">CDMA 正交扩频码 · 错开一格，谁的读数变了？</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          {bits.map((b, u) => (
            <button
              key={u}
              type="button"
              className={`lab-btn ${b > 0 ? 'active' : ''}`}
              onClick={() => setBits((prev) => prev.map((v, i) => (i === u ? -v : v)))}
            >
              用户 {u} 发送：{b > 0 ? '+1' : '−1'}
            </button>
          ))}
        </div>
        <div className="lab-controls">
          {[2, 1].map(u => <button key={u} type="button" className={`lab-btn ${u === user ? 'active' : ''}`}
            aria-pressed={u === user} onClick={() => setUser(u)}>移动用户 {u} 的码</button>)}
          <div className="slider-control" style={{ minWidth: 180 }}>
            <div className="slider-label"><span>循环右移（码片）</span><span className="slider-value">{delay}</span></div>
            <input type="range" aria-label="循环右移码片" className="styled-range" min={0} max={2} step={1} value={delay} onChange={(e) => setDelay(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="canvas-frame" style={{ display: 'flex', justifyContent: 'center', padding: 6 }}>
            <canvas ref={matRef} style={{ maxWidth: 340 }} />
          </div>
          <div className="metrics-row" style={{ marginTop: 0 }}>
            {cdma.recovered.map((val, u) => {
              const ok = Math.abs(val - bits[u]) < 0.05;
              return (
                <div className="metric-card" key={u}>
                  <div className="metric-label">用户 {u} 解扩读出（真值 {bits[u] > 0 ? '+1' : '−1'}）</div>
                  <div className={`metric-val ${ok ? 'green' : 'red'}`}>{val.toFixed(2)} {ok ? '✓' : u === user ? (val === 0 ? '漏读' : '变号') : '串扰'}</div>
                </div>
              );
            })}
          </div>
        </div>
        <div className={`status-banner ${cdma.projection[user] === 1 ? 'good' : 'warn'}`} aria-live="polite">
          <strong>先单看用户 {user} 的码</strong>　({cdma.shifted.join(', ')}) 和原来四行分别点乘，再除以 4，得到 ({cdma.projection.join(', ')})。
          {other >= 0 ? <>它变成了用户 {other} 那一行的相反数。用户 {user} 自己读到 0，用户 {other} 的读数里多了 −1 倍用户 {user} 的发送值。试着翻转发送值核对。</>
            : cdma.projection[user] < 0 ? '它恰好变成自己的相反数，只有自己读反。换一种码试试。'
              : delay ? '交替两个码片就重复一次，错两格又和原来一样。' : '只有自己的方向读到 1。现在右移一格，看看 1 去了哪里。'}
        </div>
      </div>
    </div>
  );
};
