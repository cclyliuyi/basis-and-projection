import React, { useEffect, useMemo, useRef, useState } from 'react';
import { minL1OnLine, minL2OnLine } from '../../math/u19';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const L1DiamondHook: React.FC = () => {
  const [slopeA, setSlopeA] = useState<number>(2.1);
  const [offsetC, setOffsetC] = useState<number>(2.0);
  const dragging = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const l2Pt = useMemo(() => minL2OnLine(slopeA, 1, offsetC), [slopeA, offsetC]);
  const l1Pt = useMemo(() => minL1OnLine(slopeA, 1, offsetC), [slopeA, offsetC]);

  const dragSlope = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = cRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const xRel = (e.clientX - rect.left) / rect.width;
    const yRel = (e.clientY - rect.top) / rect.height;
    setSlopeA(Number(Math.max(0.4, Math.min(3.0, 0.4 + xRel * 2.6)).toFixed(1)));
    setOffsetC(Number(Math.max(1.0, Math.min(2.6, 2.6 - yRel * 1.6)).toFixed(1)));
  };

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 235;
    const ctx = setupHiDPICanvas(c, width, h);
    const size = Math.min(width - 40, h);
    const r = makeRect(width, h, { l: (width - size) / 2, r: (width - size) / 2, t: 30, b: 26 });
    const lim = 2.4;
    const mx = linearScale([-lim, lim], [r.left, r.right]);
    const my = linearScale([-lim, lim], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yLabel: `拖拽倾斜解直线：${slopeA.toFixed(1)}s₁ + s₂ = ${offsetC.toFixed(1)}`,
    });

    ctx.strokeStyle = COLORS.error; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.ellipse(mx(0), my(0), Math.abs(mx(l2Pt.norm) - mx(0)), Math.abs(my(l2Pt.norm) - my(0)), 0, 0, Math.PI * 2); ctx.stroke();

    const d = l1Pt.norm;
    ctx.strokeStyle = COLORS.proj; ctx.fillStyle = 'rgba(5,150,105,0.12)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(mx(d), my(0)); ctx.lineTo(mx(0), my(d)); ctx.lineTo(mx(-d), my(0)); ctx.lineTo(mx(0), my(-d)); ctx.closePath(); ctx.fill(); ctx.stroke();

    drawCurve(ctx, [-lim, lim], [offsetC + slopeA * lim, offsetC - slopeA * lim], mx, my, COLORS.signal, { lineWidth: 2.3 });
    ctx.fillStyle = COLORS.error; ctx.beginPath(); ctx.arc(mx(l2Pt.x), my(l2Pt.y), 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = COLORS.proj; ctx.beginPath(); ctx.arc(mx(l1Pt.x), my(l1Pt.y), 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 11px "Inter", sans-serif';
    ctx.textAlign = l1Pt.x > 0.35 ? 'right' : 'left';
    ctx.fillText(`L¹ 尖角(${l1Pt.x.toFixed(2)}, ${l1Pt.y.toFixed(2)})`, mx(l1Pt.x) + (l1Pt.x > 0.35 ? -8 : 8), my(l1Pt.y) + 16);
  }, [slopeA, offsetC, l2Pt, l1Pt, width]);

  return (
    <div className="lab-card" id="u19-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">拖拽几何证明</span>
          <h4 className="lab-title">直接拖斜解直线：亲眼看 L¹ 菱形尖角总把另一个坐标摁死成 0！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="canvas-frame">
          <canvas
            ref={cRef}
            style={{ cursor: 'move', touchAction: 'none' }}
            onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); dragSlope(e); }}
            onPointerMove={(e) => { if (dragging.current) dragSlope(e); }}
            onPointerUp={() => { dragging.current = false; }}
          />
        </div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">L² 圆滑切点（全非零）</div><div className="metric-val red" style={{ fontSize: 15 }}>({l2Pt.x.toFixed(2)}, {l2Pt.y.toFixed(2)})</div></div>
          <div className="metric-card"><div className="metric-label">L¹ 尖角切点（必稀疏！）</div><div className="metric-val green" style={{ fontSize: 15 }}>({l1Pt.x.toFixed(2)}, {l1Pt.y.toFixed(2)})</div></div>
        </div>
      </div>
    </div>
  );
};
