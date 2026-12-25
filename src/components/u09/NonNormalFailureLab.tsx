import React, { useEffect, useMemo, useRef, useState } from 'react';
import { nonNormalTransientCurve } from '../../math/u09';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const NonNormalFailureLab: React.FC = () => {
  const [coupling, setCoupling] = useState<number>(6);
  const [limitCycle, setLimitCycle] = useState<boolean>(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const nn = useMemo(() => nonNormalTransientCurve(-0.2, coupling, 22, 220), [coupling]);
  const curveYs = useMemo(
    () => (limitCycle ? nn.norms.map((v) => 3.5 * Math.tanh(v / 3.5)) : nn.norms),
    [nn, limitCycle],
  );

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const h = 195;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 48, r: 16, t: 30, b: 28 });
    const ymax = Math.max(2, ...nn.norms) * 1.1;
    const mx = linearScale([0, 22], [r.left, r.right]);
    const my = linearScale([0, ymax], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 11, label: '11 s' }, { value: 22, label: '22 s' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }, { value: Math.round(ymax), label: `${Math.round(ymax)}` }],
      yLabel: limitCycle
        ? '红虚线为原长度，绿色为限幅显示'
        : `状态长度 ‖x(t)‖ · 采样峰值 ${nn.peakNorm.toFixed(2)} 倍`,
    });
    drawCurve(ctx, nn.ts, nn.norms, mx, my, COLORS.error, { lineWidth: 2.0, dashed: limitCycle });
    if (limitCycle) {
      drawCurve(ctx, nn.ts, curveYs, mx, my, COLORS.proj, { lineWidth: 2.4 });
    }
  }, [nn, curveYs, limitCycle, width]);

  return (
    <div className="lab-card" id="u09-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">特征值都为 −0.2，长度在中途能放大多少？</h4>
        </div>
        <button type="button" className={`lab-btn ${limitCycle ? 'success-active' : ''}`} onClick={() => setLimitCycle((v) => !v)}>
          {limitCycle ? '关闭 tanh 显示限幅' : '加入 tanh 显示限幅'}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label"><span>右上非正规耦合强度 b</span><span className="slider-value">{coupling.toFixed(1)}</span></div>
            <input type="range" className="styled-range" min={0} max={10} step={0.5} value={coupling} onChange={(e) => setCoupling(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={canvasRef} /></div>
        <div className="status-banner warn">
          矩阵 <MathTex tex="A=\begin{bmatrix}-0.2&amp;b\\0&amp;-0.2\end{bmatrix}" /> 的两个特征值相同。b 非零时只有一条独立特征方向。图上量的是状态长度，若把长度平方定义为能量，峰值约为初始能量的 <b>{(nn.peakNorm ** 2).toFixed(2)}</b> 倍。绿色曲线只对读数作 tanh 限幅，状态仍按原方程演化。
        </div>
      </div>
    </div>
  );
};
