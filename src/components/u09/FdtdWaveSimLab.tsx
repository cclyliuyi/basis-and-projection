import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const NX = 80;

function initWave(): { prev: number[]; curr: number[]; step: number; maxAmp: number } {
  const curr = new Array<number>(NX).fill(0);
  for (let i = 1; i < NX - 1; i++) {
    const d = (i - NX / 2) / 5.0;
    curr[i] = Math.exp(-d * d);
  }
  return { prev: [...curr], curr, step: 0, maxAmp: 1 };
}

export const FdtdWaveSimLab: React.FC = () => {
  const [S, setS] = useState<number>(0.9);
  const [playing, setPlaying] = useState<boolean>(false);
  const [state, setState] = useState(() => initWave());

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const advance = useCallback((steps = 1) => {
    setState((prevState) => {
      let prev = [...prevState.prev];
      let curr = [...prevState.curr];
      let step = prevState.step;
      let maxAmp = prevState.maxAmp;
      const s2 = S * S;
      for (let k = 0; k < steps; k++) {
        if (maxAmp > 40) break;
        const next = new Array<number>(NX).fill(0);
        for (let i = 1; i < NX - 1; i++) {
          next[i] = 2 * curr[i] - prev[i] + s2 * (curr[i + 1] - 2 * curr[i] + curr[i - 1]);
        }
        prev = curr;
        curr = next;
        step++;
        for (let i = 0; i < NX; i++) {
          const a = Math.abs(curr[i]);
          if (a > maxAmp) maxAmp = a;
        }
      }
      return { prev, curr, step, maxAmp };
    });
  }, [S]);

  const stopped = state.maxAmp > 40;
  useEffect(() => {
    if (stopped) { setPlaying(false); return; }
    if (!playing) return;
    const t = window.setInterval(() => advance(2), 50);
    return () => window.clearInterval(t);
  }, [playing, advance, stopped]);

  const diverged = state.maxAmp > 2.2;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const h = 190;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 46, r: 16, t: 28, b: 26 });
    const mx = linearScale([0, NX - 1], [r.left, r.right]);
    const my = linearScale([-1.8, 1.8], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 40, label: '40' }, { value: 79, label: '79' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `第 ${state.step} 步 · S=${S.toFixed(2)} · 历史峰值 ${state.maxAmp.toFixed(2)}`,
    });
    const clipped = state.curr.map((v) => Math.max(-1.76, Math.min(1.76, Number.isFinite(v) ? v : 0)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.left, r.top, r.width, r.height);
    ctx.clip();
    drawCurve(ctx, clipped.map((_, i) => i), clipped, mx, my, diverged ? COLORS.error : COLORS.proj, { lineWidth: 2.3 });
    ctx.restore();
  }, [state, S, diverged, width]);

  return (
    <div className="lab-card" id="u09-fdtd-sim">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">可播放仿真</span>
          <h4 className="lab-title">同一段波包，只改计算步长，为什么会冒出越来越高的锯齿？</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" disabled={stopped} className="lab-btn primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? <><Pause size={13} /> 暂停</> : <><Play size={13} /> 播放波包</>}
          </button>
          <button type="button" disabled={stopped} className="lab-btn" onClick={() => { setPlaying(false); advance(5); }}><StepForward size={13} /> +5 步</button>
          <button type="button" className="lab-btn" onClick={() => { setPlaying(false); setState(initWave()); }}><RotateCcw size={13} /> 重置</button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="seg-group">
            <button type="button" className="seg-btn" onClick={() => { setS(0.9); setState(initWave()); setPlaying(true); }}>稳定 S=0.90</button>
            <button type="button" className="seg-btn" onClick={() => { setS(1.06); setState(initWave()); setPlaying(true); }}>越界 S=1.06</button>
          </div>
          <div className="slider-control" style={{ minWidth: 240 }}>
            <div className="slider-label"><span>Courant 数 S = cΔt / Δx</span><span className="slider-value">{S.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.4} max={1.15} step={0.01} value={S} onChange={(e) => { setS(parseFloat(e.target.value)); setState(initWave()); }} />
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={canvasRef} /></div>
        <div className={`status-banner ${S > 1 ? 'warn' : 'info'}`}>
          {S > 1 ? '步长超过这里的一维 CFL 上限。高频误差会被数值更新放大，初期可能还不显眼。' :
            '当前满足一维 CFL 步长条件。观察波包到达固定端后的反射，比较 S = 1 和 0.90。'}
          {stopped && ' 历史峰值已超过 40，已暂停。可重置或改步长再试。'}
          {' '}图上仅显示 ±1.76 内的振幅。判断数值失稳前，保持同一个初态，用更小步长做对照。
        </div>
      </div>
    </div>
  );
};
