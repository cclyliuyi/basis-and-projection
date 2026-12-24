import React, { useEffect, useRef, useState } from 'react';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const OpenBoundaryFailureLab: React.FC = () => {
  const [leak, setLeak] = useState<number>(0.35);
  const wrapRef = useRef<HTMLDivElement>(null);
  const poleRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    const c1 = poleRef.current;
    const c2 = ringRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 185;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx1 = linearScale([-1.2, 0.25], [r1.left, r1.right]);
    const my1 = linearScale([-6.5, 6.5], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -1, label: '-1.0' }, { value: 0, label: '实轴0(封闭)' }],
      yTicks: [{ value: -4, label: '-4j' }, { value: 0, label: '0' }, { value: 4, label: '+4j' }],
      yLabel: `复频率极点 ω = ±4j − ${leak.toFixed(2)}（漏能越强越往左漂）`,
    });
    const freqs = [2.2, 4.0, 5.6];
    freqs.forEach((f, idx) => {
      const alpha = leak * (0.7 + idx * 0.35);
      for (const sgn of [1, -1]) {
        ctx1.strokeStyle = leak < 0.02 ? COLORS.proj : COLORS.error;
        ctx1.lineWidth = 2.6;
        const px = mx1(-alpha);
        const py = my1(sgn * f);
        ctx1.beginPath();
        ctx1.moveTo(px - 5, py - 5); ctx1.lineTo(px + 5, py + 5);
        ctx1.moveTo(px + 5, py - 5); ctx1.lineTo(px - 5, py + 5);
        ctx1.stroke();
      }
    });

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const ts = Array.from({ length: 180 }, (_, i) => (10 * i) / 179);
    const ys = ts.map((t) => Math.exp(-leak * t) * Math.sin(4.0 * t));
    const mx2 = linearScale([0, 10], [r2.left, r2.right]);
    const my2 = linearScale([-1.15, 1.15], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 5, label: '5' }, { value: 10, label: '10 s' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: leak < 0.02 ? '封闭无损腔体：永久等幅振荡' : `开放辐射腔体：准正规模衰减 (Q ≈ ${(4 / (2 * leak)).toFixed(1)})`,
    });
    drawCurve(ctx2, ts, ys, mx2, my2, leak < 0.02 ? COLORS.proj : COLORS.error, { lineWidth: 2.2 });
  }, [leak, width]);

  return (
    <div className="lab-card" id="u08-open-fail">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">把金属墙开个口子（开放辐射边界）：纯实谱漂进复平面！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label"><span>辐射/损耗泄漏强度 α</span><span className="slider-value">{leak.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0} max={0.95} step={0.05} value={leak} onChange={(e) => setLeak(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={poleRef} /></div>
          <div className="canvas-frame"><canvas ref={ringRef} /></div>
        </div>
        <div className="status-banner warn">
          <strong>直通下一讲 U09：</strong>封闭无损腔体算子自伴，所有本征频率稳稳躺在虚轴上；一旦开口漏能量，算子不再自伴，模式退化为<strong>复频率“准正规模”（QNM）</strong>——实部直接记录能量漏光的速度！
        </div>
      </div>
    </div>
  );
};
