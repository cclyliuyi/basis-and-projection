import React, { useEffect, useMemo, useRef, useState } from 'react';
import { galerkinExactSolution, galerkinRhs } from '../../math/u12';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const ResidualHook: React.FC = () => {
  const [c1, setC1] = useState<number>(0.05);
  const [c3, setC3] = useState<number>(0.02);
  const [c5, setC5] = useState<number>(-0.01);

  const wrapRef = useRef<HTMLDivElement>(null);
  const uRef = useRef<HTMLCanvasElement>(null);
  const rRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const xs = useMemo(() => Array.from({ length: 100 }, (_, i) => i / 99), []);
  const exact = useMemo(() => xs.map((x) => galerkinExactSolution(x, 1.0)), [xs]);
  const approx = useMemo(
    () => xs.map((x) => c1 * Math.sin(Math.PI * x) + c3 * Math.sin(3 * Math.PI * x) + c5 * Math.sin(5 * Math.PI * x)),
    [xs, c1, c3, c5],
  );
  // 残差 R(x) = -u'' - u - f(x)
  const residual = useMemo(
    () =>
      xs.map(
        (x) =>
          c1 * (Math.PI * Math.PI - 1) * Math.sin(Math.PI * x) +
          c3 * (9 * Math.PI * Math.PI - 1) * Math.sin(3 * Math.PI * x) +
          c5 * (25 * Math.PI * Math.PI - 1) * Math.sin(5 * Math.PI * x) -
          galerkinRhs(x),
      ),
    [xs, c1, c3, c5],
  );
  const resRms = Math.sqrt(residual.reduce((s, v) => s + v * v, 0) / residual.length);

  useEffect(() => {
    const cu = uRef.current, cr = rRef.current;
    if (!cu || !cr) return;
    const wHalf = cu.parentElement?.clientWidth || 300;
    const h = 180;

    const ctx1 = setupHiDPICanvas(cu, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 24 });
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([-0.04, 0.14], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '0' }, { value: 0.1, label: '0.1' }],
      yLabel: '尝试解 uₕ(绿) vs 解析真解(蓝虚)',
    });
    drawCurve(ctx1, xs, exact, mx1, my1, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx1, xs, approx, mx1, my1, COLORS.proj, { lineWidth: 2.3 });

    const ctx2 = setupHiDPICanvas(cr, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 24 });
    const mx2 = linearScale([0, 1], [r2.left, r2.right]);
    const my2 = linearScale([-2.0, 2.0], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `方程残差 R(x)（RMS = ${resRms.toFixed(4)}）`,
    });
    drawCurve(ctx2, xs, residual, mx2, my2, resRms < 0.02 ? COLORS.proj : COLORS.error, { lineWidth: 2.1 });
  }, [xs, exact, approx, residual, resRms, width]);

  const snapGalerkin = () => {
    setC1(Number((1 / (Math.PI * Math.PI - 1)).toFixed(4)));
    setC3(0);
    setC5(Number((0.5 / (25 * Math.PI * Math.PI - 1)).toFixed(4)));
  };

  return (
    <div className="lab-card" id="u12-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁与直觉</span>
          <h4 className="lab-title">手动把方程残差 R(x) 摁扁，还是交给 Galerkin 一步正交投影？</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={snapGalerkin}>一键 Galerkin 投影</button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 165 }}>
            <div className="slider-label"><span>c₁ (sin πx)</span><span className="slider-value">{c1.toFixed(3)}</span></div>
            <input type="range" className="styled-range" min={0} max={0.18} step={0.002} value={c1} onChange={(e) => setC1(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 165 }}>
            <div className="slider-label"><span>c₃ (sin 3πx)</span><span className="slider-value">{c3.toFixed(3)}</span></div>
            <input type="range" className="styled-range" min={-0.04} max={0.04} step={0.001} value={c3} onChange={(e) => setC3(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 165 }}>
            <div className="slider-label"><span>c₅ (sin 5πx)</span><span className="slider-value">{c5.toFixed(4)}</span></div>
            <input type="range" className="styled-range" min={-0.01} max={0.015} step={0.0005} value={c5} onChange={(e) => setC5(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={uRef} /></div>
          <div className="canvas-frame"><canvas ref={rRef} /></div>
        </div>
      </div>
    </div>
  );
};
