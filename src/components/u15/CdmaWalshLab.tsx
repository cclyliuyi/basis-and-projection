import React, { useEffect, useMemo, useRef, useState } from 'react';
import { simulateCdma } from '../../math/u15';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const CdmaWalshLab: React.FC = () => {
  const [bits, setBits] = useState<number[]>([1, -1, 1, -1]);
  const [delay, setDelay] = useState<number>(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const matRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const cdma = useMemo(() => simulateCdma(bits, delay), [bits, delay]);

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
    ctx.fillText('Walsh–Hadamard H₄ 扩频码（纯 ±1，零乘法！）', 12, 16);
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
          <h4 className="lab-title">CDMA 有限群 ±1 正交扩频码：同步零串扰 vs 延迟 1 码片破功！</h4>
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
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label"><span>用户 1 多径延迟（码片）</span><span className="slider-value">{delay}</span></div>
            <input type="range" className="styled-range" min={0} max={2} step={1} value={delay} onChange={(e) => setDelay(parseInt(e.target.value, 10))} />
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
                  <div className={`metric-val ${ok ? 'green' : 'red'}`}>{val.toFixed(2)} {ok ? '✓' : '串扰!'}</div>
                </div>
              );
            })}
          </div>
        </div>
        {delay > 0 && (
          <div className="status-banner warn">
            <strong>红灯失效：</strong>只错开 <strong>{delay} 个码片</strong>，Walsh 正交码瞬间互相串台！现实 3G CDMA 通信必须靠极其严苛的同步导频与 RAKE 接收机补救。
          </div>
        )}
      </div>
    </div>
  );
};
