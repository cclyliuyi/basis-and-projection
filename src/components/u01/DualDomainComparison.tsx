import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { demodulateIQ, evaluateIQModulation } from '../../math/u01';
import {
  COLORS,
  PI_TICKS,
  drawCurve,
  drawGridAndAxes,
  drawSignedArea,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const QPSK_POINTS = [
  { label: 'QPSK (1,1)', i: 0.9, q: 0.9 },
  { label: '16-QAM 外点', i: 1.0, q: -0.33 },
  { label: '纯同相 I', i: 1.1, q: 0 },
  { label: '纯正交 Q', i: 0, q: 1.1 },
];

export const DualDomainComparison: React.FC = () => {
  const [iq, setIq] = useState<{ i: number; q: number }>({ i: 0.9, q: 0.6 });
  const [rxMode, setRxMode] = useState<'I' | 'Q'>('I');
  const draggingRef = useRef(false);

  const constelWrapRef = useRef<HTMLDivElement>(null);
  const constelRef = useRef<HTMLCanvasElement>(null);
  const waveWrapRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const prodRef = useRef<HTMLCanvasElement>(null);

  const constelW = useContainerWidth(constelWrapRef, 360);
  const waveW = useContainerWidth(waveWrapRef, 480);

  const demod = useMemo(() => demodulateIQ((t) => evaluateIQModulation(iq.i, iq.q, t)), [iq]);

  const updatePointFromEvent = useCallback((clientX: number, clientY: number) => {
    const canvas = constelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const size = Math.min(rect.width, 290);
    const pad = 34;
    const plotW = Math.max(10, size - pad * 2);
    const plotH = Math.max(10, 290 - pad * 2);
    const offsetX = (rect.width - size) / 2;
    const iRaw = ((clientX - rect.left - offsetX - pad) / plotW) * 2.8 - 1.4;
    const qRaw = 1.4 - ((clientY - rect.top - pad) / plotH) * 2.8;
    const clamp = (v: number) => Math.max(-1.25, Math.min(1.25, v));
    setIq({ i: clamp(iRaw), q: clamp(qRaw) });
  }, []);

  useEffect(() => {
    const up = () => {
      draggingRef.current = false;
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  // 左图：可拖拽 2D 星座图
  useEffect(() => {
    const canvas = constelRef.current;
    if (!canvas) return;
    const h = 308;
    const ctx = setupHiDPICanvas(canvas, constelW, h);
    const size = Math.min(constelW, h);
    const offsetX = (constelW - size) / 2;
    const pad = 34;
    const left = offsetX + pad;
    const right = offsetX + size - pad;
    const top = pad;
    const bottom = h - pad;
    const mapX = linearScale([-1.4, 1.4], [left, right]);
    const mapY = linearScale([-1.4, 1.4], [bottom, top]);

    ctx.save();
    // 背景网格
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (const v of [-1, -0.5, 0.5, 1]) {
      ctx.beginPath();
      ctx.moveTo(mapX(v), top);
      ctx.lineTo(mapX(v), bottom);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(left, mapY(v));
      ctx.lineTo(right, mapY(v));
      ctx.stroke();
    }

    // 主坐标轴 I / Q
    const ox = mapX(0);
    const oy = mapY(0);
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(left, oy);
    ctx.lineTo(right, oy);
    ctx.moveTo(ox, top);
    ctx.lineTo(ox, bottom);
    ctx.stroke();

    // 单位参考圆
    ctx.strokeStyle = '#e5e2dc';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(ox, oy, Math.abs(mapX(1) - ox), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 辅助 16-QAM 淡点
    const qam = [-1, -0.33, 0.33, 1];
    ctx.fillStyle = '#d4cfc6';
    for (const qi of qam) {
      for (const qq of qam) {
        ctx.beginPath();
        ctx.arc(mapX(qi), mapY(qq), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 投影虚线
    const px = mapX(iq.i);
    const py = mapY(iq.q);
    ctx.strokeStyle = COLORS.proj;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, oy);
    ctx.stroke();

    ctx.strokeStyle = COLORS.basis;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ox, py);
    ctx.stroke();
    ctx.setLineDash([]);

    // 矢量箭头
    ctx.strokeStyle = COLORS.signal;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(px, py);
    ctx.stroke();

    // 轴上投影高亮线段
    ctx.strokeStyle = COLORS.proj;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(px, oy);
    ctx.stroke();

    ctx.strokeStyle = COLORS.basis;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox, py);
    ctx.stroke();

    // 拖拽圆点
    ctx.fillStyle = COLORS.signal;
    ctx.beginPath();
    ctx.arc(px, py, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 标签
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillStyle = COLORS.proj;
    ctx.textAlign = 'center';
    ctx.fillText(`I = ${iq.i.toFixed(2)}`, (ox + px) / 2, oy + (iq.q >= 0 ? 18 : -10));
    ctx.fillStyle = COLORS.basis;
    ctx.textAlign = iq.i >= 0 ? 'right' : 'left';
    ctx.fillText(`Q = ${iq.q.toFixed(2)}`, ox + (iq.i >= 0 ? -8 : 8), (oy + py) / 2 + 4);

    ctx.fillStyle = COLORS.textDark;
    ctx.font = '11px "Inter", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('cos(t) 同相轴', right, oy - 6);
    ctx.textAlign = 'left';
    ctx.fillText('sin(t) 正交轴', ox + 6, top + 10);
    ctx.restore();
  }, [iq, constelW]);

  // 右图：已调波形 + 接收端相干解调面积
  useEffect(() => {
    const waveCanvas = waveRef.current;
    const prodCanvas = prodRef.current;
    if (!waveCanvas || !prodCanvas) return;

    const N = 240;
    const xs: number[] = [];
    const sVals: number[] = [];
    const refVals: number[] = [];
    const prodVals: number[] = [];
    for (let k = 0; k <= N; k++) {
      const t = -Math.PI + (2 * Math.PI * k) / N;
      const s = evaluateIQModulation(iq.i, iq.q, t);
      const ref = rxMode === 'I' ? Math.cos(t) : Math.sin(t);
      xs.push(t);
      sVals.push(s);
      refVals.push(ref);
      prodVals.push(s * ref);
    }

    const h1 = 148;
    const ctx1 = setupHiDPICanvas(waveCanvas, waveW, h1);
    const r1 = makeRect(waveW, h1, { l: 42, r: 12, t: 26, b: 24 });
    const mapX1 = linearScale([-Math.PI, Math.PI], [r1.left, r1.right]);
    const mapY1 = linearScale([-1.8, 1.8], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mapX1, mapY1, {
      xTicks: PI_TICKS,
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: '发射波形 s(t) 与本地载波',
    });
    drawCurve(ctx1, xs, refVals, mapX1, mapY1, rxMode === 'I' ? COLORS.proj : COLORS.basis, {
      lineWidth: 1.5,
      dashed: true,
    });
    drawCurve(ctx1, xs, sVals, mapX1, mapY1, COLORS.signal, { lineWidth: 2.2 });

    const h2 = 148;
    const ctx2 = setupHiDPICanvas(prodCanvas, waveW, h2);
    const r2 = makeRect(waveW, h2, { l: 42, r: 12, t: 26, b: 24 });
    const ymax = Math.max(1.2, ...prodVals.map(Math.abs)) * 1.15;
    const mapX2 = linearScale([-Math.PI, Math.PI], [r2.left, r2.right]);
    const mapY2 = linearScale([-ymax, ymax], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mapX2, mapY2, {
      xTicks: PI_TICKS,
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `解调乘积 s(t)·${rxMode === 'I' ? 'cos(t)' : 'sin(t)'} ⇒ 净面积/π = ${rxMode === 'I' ? demod.i.toFixed(3) : demod.q.toFixed(3)}`,
    });
    drawSignedArea(ctx2, xs, prodVals, mapX2, mapY2);
    drawCurve(ctx2, xs, prodVals, mapX2, mapY2, '#334155', { lineWidth: 1.3 });
  }, [iq, rxMode, waveW, demod]);

  return (
    <div className="lab-card" id="u01-iq">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">跨域深剖</span>
          <h4 className="lab-title">拖动星座图上的点：亲眼看 I/Q 解调就是二维内积投影</h4>
        </div>
        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${rxMode === 'I' ? 'active' : ''}`}
            onClick={() => setRxMode('I')}
          >
            解调 I 支路（×cos t）
          </button>
          <button
            type="button"
            className={`seg-btn ${rxMode === 'Q' ? 'active' : ''}`}
            onClick={() => setRxMode('Q')}
          >
            解调 Q 支路（×sin t）
          </button>
        </div>
      </div>

      <div className="lab-body">
        <div className="lab-controls">
          {QPSK_POINTS.map((pt) => (
            <button
              key={pt.label}
              type="button"
              className="lab-btn"
              onClick={() => setIq({ i: pt.i, q: pt.q })}
            >
              {pt.label}
            </button>
          ))}
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="canvas-frame" ref={constelWrapRef} style={{ minWidth: 0 }}>
            <canvas
              ref={constelRef}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                draggingRef.current = true;
                updatePointFromEvent(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (draggingRef.current) updatePointFromEvent(e.clientX, e.clientY);
              }}
            />
          </div>

          <div ref={waveWrapRef} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <div className="canvas-frame">
              <canvas ref={waveRef} />
            </div>
            <div className="canvas-frame">
              <canvas ref={prodRef} />
            </div>
          </div>
        </div>

        <div className="status-banner info" style={{ marginTop: 14 }}>
          发射端把两个比特符号装进坐标 <MathTex tex="(I,Q)" />，乘上正交基拼成{' '}
          <MathTex tex="s(t)=I\cos t + Q\sin t" />；接收端只需与本地载波做内积，因{' '}
          <MathTex tex="\langle \cos t, \sin t\rangle=0" />，另一支路面积正负完全抵消，精确还原出{' '}
          <strong>
            Î = {demod.i.toFixed(3)}，Q̂ = {demod.q.toFixed(3)}
          </strong>
          。
        </div>
      </div>
    </div>
  );
};
