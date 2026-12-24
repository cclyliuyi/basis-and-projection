import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateConcentricData } from '../../math/u16';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const DATA = generateConcentricData(20, 202616);

export const DrawLineFailHook: React.FC = () => {
  const [angleDeg, setAngleDeg] = useState<number>(25);
  const [offset, setOffset] = useState<number>(0.15);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const acc = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const nx = Math.cos(rad), ny = Math.sin(rad);
    const ok1 = DATA.filter((p) => (p.x * nx + p.y * ny >= offset ? 1 : -1) === p.label).length;
    const ok2 = DATA.length - ok1;
    return (Math.max(ok1, ok2) / DATA.length) * 100;
  }, [angleDeg, offset]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 215;
    const ctx = setupHiDPICanvas(c, width, h);
    const size = Math.min(width - 40, h);
    const r = makeRect(width, h, { l: (width - size) / 2, r: (width - size) / 2, t: 28, b: 26 });
    const mx = linearScale([-1.6, 1.6], [r.left, r.right]);
    const my = linearScale([-1.6, 1.6], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 1, label: '1' }],
      yLabel: `不管怎么挪直线，最高准确率也就 ${acc.toFixed(0)}%！`,
    });

    const rad = (angleDeg * Math.PI) / 180;
    const nx = Math.cos(rad), ny = Math.sin(rad);
    const tx = -ny, ty = nx;
    ctx.strokeStyle = COLORS.proj;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(mx(nx * offset - tx * 2.2), my(ny * offset - ty * 2.2));
    ctx.lineTo(mx(nx * offset + tx * 2.2), my(ny * offset + ty * 2.2));
    ctx.stroke();

    DATA.forEach((p) => {
      ctx.fillStyle = p.label === 1 ? COLORS.signal : COLORS.error;
      ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
    });
  }, [angleDeg, offset, acc, width]);

  return (
    <div className="lab-card" id="u16-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁与直觉</span>
          <h4 className="lab-title">试试用一根直线把红蓝同心圆分开——你怎么挪都会失败！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>直线角度 θ</span><span className="slider-value">{angleDeg}°</span></div>
            <input type="range" className="styled-range" min={0} max={180} step={2} value={angleDeg} onChange={(e) => setAngleDeg(parseInt(e.target.value, 10))} />
          </div>
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>平移距离 c</span><span className="slider-value">{offset.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={-1.2} max={1.2} step={0.04} value={offset} onChange={(e) => setOffset(parseFloat(e.target.value))} />
          </div>
          <div className="metric-card" style={{ padding: '6px 14px' }}>
            <span className="metric-label">当前线性准确率：</span>
            <strong style={{ color: COLORS.error, fontFamily: 'var(--font-mono)' }}>{acc.toFixed(1)}%</strong>
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};
