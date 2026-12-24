import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const CircleWaveHook: React.FC = () => {
  const [m, setM] = useState<number>(2.4);
  const [phase, setPhase] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [inspectAngle, setInspectAngle] = useState<number>(0);
  const dragging = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const isInt = Math.abs(m - Math.round(m)) < 0.03;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase((p) => (p + dt * 2.4) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const updateAngle = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = rect.height / 2 + 4 - (e.clientY - rect.top);
    const a = Math.atan2(dy, dx);
    setInspectAngle(a >= 0 ? a : a + Math.PI * 2);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 400;
    const h = 240;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const cx = w / 2;
    const cy = h / 2 + 4;
    const R = Math.min(w, h) * 0.3;
    const A = R * 0.28;

    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = isInt ? COLORS.proj : COLORS.error;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const steps = 220;
    let startX = 0, startY = 0, endX = 0, endY = 0;
    for (let i = 0; i <= steps; i++) {
      const phi = (2 * Math.PI * i) / steps;
      const r = R + A * Math.cos(m * phi - phase);
      const px = cx + r * Math.cos(phi);
      const py = cy - r * Math.sin(phi);
      if (i === 0) { startX = px; startY = py; ctx.moveTo(px, py); }
      else ctx.lineTo(px, py);
      if (i === steps) { endX = px; endY = py; }
    }
    ctx.stroke();

    // 可拖拽观察探针
    const pr = R + A * Math.cos(m * inspectAngle - phase);
    const ppx = cx + pr * Math.cos(inspectAngle);
    const ppy = cy - pr * Math.sin(inspectAngle);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ppx, ppy);
    ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(ppx, ppy, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // 起点与终点接缝标记
    ctx.fillStyle = COLORS.signal;
    ctx.beginPath();
    ctx.arc(startX, startY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isInt ? COLORS.proj : COLORS.error;
    ctx.beginPath();
    ctx.arc(endX, endY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    if (!isInt) {
      ctx.strokeStyle = COLORS.error;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 12px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isInt ? `m = ${Math.round(m)}（整数）：绕一圈严丝合缝！` : `m = ${m.toFixed(2)}（小数）：绕一圈头尾错位！`,
      w / 2,
      20,
    );
    ctx.fillStyle = COLORS.text;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(`探针 φ = ${((inspectAngle * 180) / Math.PI).toFixed(0)}°`, w / 2, h - 10);
    ctx.restore();
  }, [m, isInt, phase, inspectAngle, width]);

  return (
    <div className="lab-card" id="u07-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">旋转与闭合</span>
          <h4 className="lab-title">为什么绕圆一圈，波数 m 只能是整数？（拖探针 + 播放行波）</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="lab-btn primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? <><Pause size={13} /> 暂停</> : <><Play size={13} /> 旋转行波</>}
          </button>
          {[1, 2, 3, 4].map((v) => (
            <button key={v} type="button" className="lab-btn" onClick={() => setM(v)}>m={v}</button>
          ))}
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label"><span>角向波数 m</span><span className="slider-value">{m.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0} max={5} step={0.05} value={m} onChange={(e) => setM(parseFloat(e.target.value))} />
          </div>
          <span className="hint-text" style={{ marginTop: 0 }}>在圆周上拖动紫色探针检查接缝处相位</span>
        </div>
        <div className="canvas-frame">
          <canvas
            ref={canvasRef}
            style={{ cursor: 'grab', touchAction: 'none' }}
            onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); updateAngle(e); }}
            onPointerMove={(e) => { if (dragging.current) updateAngle(e); }}
            onPointerUp={() => { dragging.current = false; }}
          />
        </div>
        <div className={`status-banner ${isInt ? 'ok' : 'warn'}`}>
          圆周群 <MathTex tex="S^1" /> 绕满 <MathTex tex="2\pi" /> 必须回到原位。只有当{' '}
          <MathTex tex="\mathrm{e}^{\mathrm{j}m\cdot 2\pi}=1" />（即 <MathTex tex="m\in\mathbb{Z}" />）时波形才能头尾接上——
          <strong>圆波导角向模式和量子角动量为什么“只能取整数”，根源就这么朴素！</strong>
        </div>
      </div>
    </div>
  );
};
