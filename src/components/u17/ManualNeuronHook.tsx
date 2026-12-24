import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const XS = Array.from({ length: 100 }, (_, i) => -1 + (2 * i) / 99);
const TARGET = XS.map((x) => 0.75 * Math.tanh(4 * x) - 0.5 * Math.exp(-(((x + 0.35) / 0.2) ** 2)) + 0.2);

export const ManualNeuronHook: React.FC = () => {
  const [a1, setA1] = useState(0.5);
  const [b1, setB1] = useState(0.0);
  const [a2, setA2] = useState(-0.3);
  const [b2, setB2] = useState(0.8);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pred = useMemo(
    () => XS.map((x) => a1 * Math.tanh(4.5 * x + b1) + a2 * Math.tanh(7 * x + b2) + 0.1),
    [a1, b1, a2, b2],
  );
  const mse = useMemo(() => pred.reduce((s, v, i) => s + (v - TARGET[i]) ** 2, 0) / XS.length, [pred]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 185;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx = linearScale([-1, 1], [r.left, r.right]);
    const my = linearScale([-1.3, 1.3], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `手动捏 2 个神经元基函数拟合目标（MSE = ${mse.toFixed(4)}）`,
    });
    drawCurve(ctx, XS, XS.map((x) => a1 * Math.tanh(4.5 * x + b1)), mx, my, COLORS.basis, { lineWidth: 1.5, alpha: 0.7 });
    drawCurve(ctx, XS, XS.map((x) => a2 * Math.tanh(7 * x + b2)), mx, my, COLORS.accent, { lineWidth: 1.5, alpha: 0.7 });
    drawCurve(ctx, XS, TARGET, mx, my, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx, XS, pred, mx, my, COLORS.proj, { lineWidth: 2.5 });
  }, [a1, b1, a2, b2, pred, mse, width]);

  return (
    <div className="lab-card" id="u17-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁与直觉</span>
          <h4 className="lab-title">亲手挪 2 个神经元“小滑梯”：体会什么是可移动的基函数！</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={() => { setA1(0.75); setB1(0); setA2(-0.22); setB2(2.4); }}>
          参考好位置
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 140 }}><div className="slider-label"><span>滑梯1 高低 a₁</span><span className="slider-value">{a1.toFixed(2)}</span></div><input type="range" className="styled-range" min={-1} max={1} step={0.05} value={a1} onChange={(e) => setA1(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 140 }}><div className="slider-label"><span>滑梯1 左右 b₁</span><span className="slider-value">{b1.toFixed(1)}</span></div><input type="range" className="styled-range" min={-3} max={3} step={0.1} value={b1} onChange={(e) => setB1(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 140 }}><div className="slider-label"><span>滑梯2 高低 a₂</span><span className="slider-value">{a2.toFixed(2)}</span></div><input type="range" className="styled-range" min={-1} max={1} step={0.05} value={a2} onChange={(e) => setA2(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 140 }}><div className="slider-label"><span>滑梯2 左右 b₂</span><span className="slider-value">{b2.toFixed(1)}</span></div><input type="range" className="styled-range" min={-3} max={3} step={0.1} value={b2} onChange={(e) => setB2(parseFloat(e.target.value))} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};
