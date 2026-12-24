import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateConcentricCircles, pca2D } from '../../math/u10';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const NonlinearManifoldFailureLab: React.FC = () => {
  const [projDeg, setProjDeg] = useState<number>(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pts = useMemo(() => generateConcentricCircles(36, 7), []);
  const res = useMemo(() => pca2D(pts), [pts]);

  useEffect(() => {
    const c1 = c1Ref.current;
    const c2 = c2Ref.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 215;
    const rad = (projDeg * Math.PI) / 180;
    const ux = Math.cos(rad), uy = Math.sin(rad);

    // 左：同心圆 + 投影直线
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const size = Math.min(wHalf - 30, h);
    const r1 = makeRect(wHalf, h, { l: (wHalf - size) / 2, r: (wHalf - size) / 2, t: 28, b: 26 });
    const mx1 = linearScale([-1.6, 1.6], [r1.left, r1.right]);
    const my1 = linearScale([-1.6, 1.6], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 1, label: '1' }],
      yLabel: `怎么转直线都会把内外圈压扁叠在一起`,
    });
    ctx1.strokeStyle = COLORS.basis; ctx1.lineWidth = 2.2;
    ctx1.beginPath(); ctx1.moveTo(mx1(-ux * 1.5), my1(-uy * 1.5)); ctx1.lineTo(mx1(ux * 1.5), my1(uy * 1.5)); ctx1.stroke();
    pts.forEach((p) => {
      ctx1.fillStyle = p.cls === 0 ? COLORS.signal : COLORS.error;
      ctx1.beginPath(); ctx1.arc(mx1(p.x), my1(p.y), 3.6, 0, Math.PI * 2); ctx1.fill();
    });

    // 右：一维投影数轴重叠条
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 40, r: 16, t: 28, b: 26 });
    const mx2 = linearScale([-1.5, 1.5], [r2.left, r2.right]);
    const my2 = linearScale([-0.5, 1.5], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '外红' }, { value: 1, label: '内蓝' }],
      yLabel: `投影到 1D 后完全重叠（方差比仅 ${(res.ratio1 * 100).toFixed(0)}%）`,
    });
    pts.forEach((p) => {
      const z = p.x * ux + p.y * uy;
      ctx2.fillStyle = p.cls === 0 ? 'rgba(37,99,235,0.65)' : 'rgba(220,38,38,0.55)';
      ctx2.beginPath(); ctx2.arc(mx2(z), my2(p.cls === 0 ? 1 : 0), 4.2, 0, Math.PI * 2); ctx2.fill();
    });
  }, [pts, res, projDeg, width]);

  return (
    <div className="lab-card" id="u10-nonlinear-fail">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">当数据长成弯曲同心圆：线性 PCA 投影全面叠压失效！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label"><span>不管把投影线转到哪个角度</span><span className="slider-value">{projDeg}°</span></div>
            <input type="range" className="styled-range" min={0} max={180} step={2} value={projDeg} onChange={(e) => setProjDeg(parseInt(e.target.value, 10))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={c1Ref} /></div>
          <div className="canvas-frame"><canvas ref={c2Ref} /></div>
        </div>
        <div className="status-banner warn">
          <strong>直通第五幕 U16：</strong>蓝圈全被压进了红圈肚子中间！只要数据落在弯曲流形上，任何线性投影基都分不开——必须像 U16 一样<strong>升维到抛物面或上核技巧</strong>！
        </div>
      </div>
    </div>
  );
};
