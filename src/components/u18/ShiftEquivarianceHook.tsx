import React, { useEffect, useMemo, useRef, useState } from 'react';
import { makeRandomFcMatrix, measureTranslationEquivariance } from '../../math/u18';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const BASE_SIGNAL = [0, 0.1, 1.0, -0.45, 0.25, 0, 0, 0, -0.2, 0.15];
const CONV_KERNEL = [0.25, 0.85, -0.35];
const RANDOM_FC = makeRandomFcMatrix(BASE_SIGNAL.length, 202618);

export const ShiftEquivarianceHook: React.FC = () => {
  const [shift, setShift] = useState<number>(3);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const dragging = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const eqRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const eq = useMemo(() => measureTranslationEquivariance(BASE_SIGNAL, CONV_KERNEL, RANDOM_FC, shift), [shift]);

  const dragShift = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = eqRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const s = Math.max(0, Math.min(9, Math.round(((e.clientX - rect.left) / rect.width) * 9)));
    setShift(s);
  };

  useEffect(() => {
    const c = eqRef.current;
    if (!c) return;
    const h = 175;
    const ctx = setupHiDPICanvas(c, width, h);
    const halfW = (width - 24) / 2;
    const xs = BASE_SIGNAL.map((_, i) => i);

    const drawPair = (ox: number, a: number[], b: number[], title: string, ca: string, cb: string, highlight: boolean) => {
      const r = makeRect(halfW, h, { l: 38, r: 12, t: 28, b: 26 });
      ctx.save();
      ctx.translate(ox, 0);
      if (highlight) { ctx.fillStyle = 'rgba(124,58,237,0.06)'; ctx.fillRect(r.left, r.top, r.width, r.height); }
      const mx = linearScale([0, xs.length - 1], [r.left, r.right]);
      const my = linearScale([-1.25, 1.35], [r.bottom, r.top]);
      drawGridAndAxes(ctx, r, mx, my, {
        xTicks: [{ value: 0, label: '0' }, { value: 4, label: '4' }, { value: 9, label: '9' }],
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: title,
      });
      drawCurve(ctx, xs, a, mx, my, ca, { lineWidth: 2.5 });
      drawCurve(ctx, xs, b, mx, my, cb, { lineWidth: 2.0, dashed: true });
      ctx.restore();
    };
    drawPair(0, eq.convOfShift, eq.shiftOfConv, `卷积 CNN（移位 s=${shift}）：误差 ${eq.convError.toExponential(0)}`, COLORS.proj, COLORS.signal, activeToken === 'cnn');
    drawPair(halfW + 24, eq.fcOfShift, eq.shiftOfFc, `全连接 FC：彻底错乱（误差 ${eq.fcError.toFixed(3)}）`, COLORS.error, COLORS.basis, activeToken === 'fc');
  }, [eq, shift, activeToken, width]);

  return (
    <div className="lab-card" id="u18-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">拖拽对比</span>
          <h4 className="lab-title">左右拖动输入脉冲：为什么 CNN 严丝合缝而全连接 FC 彻底乱套？</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="cnn" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="f_{\mathrm{CNN}}(T_s\boldsymbol{x}) = T_s f_{\mathrm{CNN}}(\boldsymbol{x})" title="左图绿蓝完全重合" />
          <span style={{ color: 'var(--text-muted)' }}>vs</span>
          <LinkedToken id="fc" activeId={activeToken} onActiveChange={setActiveToken} tone="error" tex="f_{\mathrm{FC}}(T_s\boldsymbol{x}) \neq T_s f_{\mathrm{FC}}(\boldsymbol{x})" title="右图红橙彻底错位" />
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 240 }}>
            <div className="slider-label"><span>输入移位步数 s（也可直接拖画布）</span><span className="slider-value">{shift}</span></div>
            <input type="range" className="styled-range" min={0} max={9} step={1} value={shift} onChange={(e) => setShift(parseInt(e.target.value, 10))} />
          </div>
        </div>
        <div className="canvas-frame">
          <canvas
            ref={eqRef}
            style={{ cursor: 'ew-resize', touchAction: 'none' }}
            onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); dragShift(e); }}
            onPointerMove={(e) => { if (dragging.current) dragShift(e); }}
            onPointerUp={() => { dragging.current = false; }}
          />
        </div>
      </div>
    </div>
  );
};
