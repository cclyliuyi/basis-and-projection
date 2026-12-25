import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateConcentricCircles, pca2D } from '../../math/u10';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const NonlinearManifoldFailureLab: React.FC = () => {
  const [projDeg, setProjDeg] = useState<number>(0);
  const [radial, setRadial] = useState(false);
  const [threshold, setThreshold] = useState(.2);
  const wrapRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pts = useMemo(() => generateConcentricCircles(36, 7), []);
  const res = useMemo(() => pca2D(pts), [pts]);
  const readings = useMemo(() => {
    const rad = projDeg * Math.PI / 180;
    return pts.map(p => radial ? p.x ** 2 + p.y ** 2 : p.x * Math.cos(rad) + p.y * Math.sin(rad));
  }, [pts, radial, projDeg]);
  const limits = [0, 1].map(c => {
    const row = readings.filter((_, i) => pts[i].cls === c);
    return [Math.min(...row), Math.max(...row)];
  });
  const errors = readings.filter((v, i) => +(v > threshold) !== pts[i].cls).length;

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
    const size = Math.min(wHalf - 48, h - 54);
    const r1 = makeRect(wHalf, h, { l: (wHalf - size) / 2, r: (wHalf - size) / 2, t: (h - size) / 2 + 1, b: (h - size) / 2 - 1 });
    const mx1 = linearScale([-1.6, 1.6], [r1.left, r1.right]);
    const my1 = linearScale([-1.6, 1.6], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 1, label: '1' }],
      yLabel: radial ? '与原点的距离平方' : `试探轴 ${projDeg}° · 蓝内红外`,
    });
    ctx1.strokeStyle = COLORS.basis; ctx1.lineWidth = 2.2;
    ctx1.beginPath();
    if (radial) ctx1.arc(mx1(0), my1(0), size * Math.sqrt(threshold) / 3.2, 0, 2 * Math.PI);
    else { ctx1.moveTo(mx1(-ux * 1.5), my1(-uy * 1.5)); ctx1.lineTo(mx1(ux * 1.5), my1(uy * 1.5)); }
    ctx1.stroke();
    pts.forEach((p) => {
      ctx1.fillStyle = p.cls === 0 ? COLORS.signal : COLORS.error;
      ctx1.beginPath(); ctx1.arc(mx1(p.x), my1(p.y), 3.6, 0, Math.PI * 2); ctx1.fill();
    });

    // 右：一维投影数轴重叠条
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 40, r: 16, t: 28, b: 26 });
    const mx2 = linearScale(radial ? [0, 2] : [-1.5, 1.5], [r2.left, r2.right]);
    const my2 = linearScale([-0.5, 1.5], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: (radial ? [0, 1, 2] : [-1, 0, 1]).map(value => ({ value, label: String(value) })),
      yTicks: [{ value: 0, label: '外红' }, { value: 1, label: '内蓝' }],
      yLabel: radial ? '橙线右侧判为外圈' : '两组的投影范围有交集吗？',
    });
    if (radial) {
      ctx2.strokeStyle = COLORS.basis;
      ctx2.lineWidth = 2;
      ctx2.beginPath(); ctx2.moveTo(mx2(threshold), r2.top); ctx2.lineTo(mx2(threshold), r2.bottom); ctx2.stroke();
    }
    pts.forEach((p, i) => {
      const z = readings[i];
      ctx2.fillStyle = p.cls === 0 ? 'rgba(37,99,235,0.65)' : 'rgba(220,38,38,0.55)';
      ctx2.beginPath(); ctx2.arc(mx2(z), my2(p.cls === 0 ? 1 : 0), 4.2, 0, Math.PI * 2); ctx2.fill();
    });
  }, [pts, readings, radial, threshold, projDeg, width]);

  return (
    <div className="lab-card" id="u10-nonlinear-fail">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">每个点只能留一个数，怎样分出内外圈？</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${radial ? '' : 'active'}`} aria-pressed={!radial} onClick={() => setRadial(false)}>直线投影</button>
          <button type="button" className={`seg-btn ${radial ? 'active' : ''}`} aria-pressed={radial} onClick={() => setRadial(true)}>半径平方</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ width: '100%' }}>
            <div className="slider-label"><span>{radial ? '半径平方的分界值' : '转动投影线'}</span><span className="slider-value">{radial ? threshold.toFixed(2) : projDeg + '°'}</span></div>
            {radial ? <input type="range" className="styled-range" aria-label="半径平方的分界值" min={0} max={2} step={.05} value={threshold} onChange={e => setThreshold(+e.target.value)} />
              : <input type="range" className="styled-range" aria-label="转动投影线" min={0} max={180} step={2} value={projDeg} onChange={e => setProjDeg(+e.target.value)} />}
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={c1Ref} /></div>
          <div className="canvas-frame"><canvas ref={c2Ref} /></div>
        </div>
        <div className={`status-banner ${radial && !errors ? 'ok' : 'info'}`}>
          <strong>本批读数范围</strong>　{limits.map(([lo, hi], i) => `${i ? '外' : '内'}圈 [${lo.toFixed(3)}, ${hi.toFixed(3)}]`).join('，')}。
          {radial ? <>取 x²+y²，大于分界值就判为外圈。<strong>{pts.length} 个点中误判 {errors} 个。</strong>
            {errors ? '移动分界线，试着让误判变为零。' : '这批点能用一个数分开。若下批数据圆心变了，你会先校准什么？'}</>
            : <>第一主轴能保留约 {(res.ratio1 * 100).toFixed(1)}% 的方差。转动直线，两组投影的范围仍然重叠。试着换成半径平方，再找一条分界线。</>}
        </div>
      </div>
    </div>
  );
};
