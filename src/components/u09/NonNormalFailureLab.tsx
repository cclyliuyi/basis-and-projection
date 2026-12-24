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
        ? '加入 tanh 非线性限幅（红虚=线性暴涨，绿=被限幅器压住）'
        : `非正规矩阵能量 ‖x(t)‖（特征值全是稳定 −0.2，却先飙到 ${nn.peakNorm.toFixed(1)}×！）`,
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
          <h4 className="lab-title">特征值全在左半平面，还是出事了？（非正规瞬态暴涨 &amp; 非线性限幅）</h4>
        </div>
        <button type="button" className={`lab-btn ${limitCycle ? 'success-active' : ''}`} onClick={() => setLimitCycle((v) => !v)}>
          {limitCycle ? '已开启 tanh 限幅保护' : '模拟真实电路饱和限幅'}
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
          <strong>失效红灯：</strong>矩阵 <MathTex tex="\boldsymbol{A}=\begin{bmatrix}-0.2&amp;b\\0&amp;-0.2\end{bmatrix}" /> 两个特征值稳稳躺在左半平面，但因为特征向量近乎平行（亏损），能量会先猛飙十几倍再慢慢掉头！而在真实振荡器/AI 中，非线性饱和（<code>tanh</code> / 限幅）会把失控的指数增长压成稳态极限环。
        </div>
      </div>
    </div>
  );
};
