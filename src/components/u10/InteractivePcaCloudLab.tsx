import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateCorrelatedCloud, pca2D, type Point2 } from '../../math/u10';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

// 同一直线的方向差 180°。保持角度在滑轨内，纵横坐标用相同的单位长度。
const lineAngle = (deg: number) => ((deg + 270) % 180) - 90;
// 包含全部固定样本，添加点时保持刻度。重算主轴不会造成画面缩放。
const X_MAX = 4.4, Y_MAX = 3.3;
function plotArea(w: number, h: number) {
  const scale = Math.max(1, Math.min((w - 42) / (2 * X_MAX), (h - 54) / (2 * Y_MAX)));
  const side = w / 2 - scale * X_MAX;
  const gap = h / 2 - scale * Y_MAX;
  return makeRect(w, h, { l: side, r: side, t: gap + 1, b: gap - 1 });
}

export const InteractivePcaCloudLab: React.FC = () => {
  const [pts, setPts] = useState<Point2[]>(() => generateCorrelatedCloud(55, 34, 0.28, 42));
  const [trialDeg, setTrialDeg] = useState<number>(-25);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const res = useMemo(() => pca2D(pts), [pts]);
  const pc1Deg = lineAngle((Math.atan2(res.pc1[1], res.pc1[0]) * 180) / Math.PI);

  const trialVar = useMemo(() => {
    const rad = (trialDeg * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const s = pts.reduce((acc, p) => {
      const proj = (p.x - res.mean.x) * ux + (p.y - res.mean.y) * uy;
      return acc + proj * proj;
    }, 0) / Math.max(1, pts.length);
    return s / Math.max(1e-12, res.var1 + res.var2);
  }, [pts, trialDeg, res]);

  const addPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const r = plotArea(rect.width, rect.height);
    const x = X_MAX * (2 * (e.clientX - rect.left - r.left) / r.width - 1);
    const y = Y_MAX * (1 - 2 * (e.clientY - rect.top - r.top) / r.height);
    if (Math.abs(x) <= X_MAX - .15 && Math.abs(y) <= Y_MAX - .15) {
      setPts((prev) => [...prev, { x, y }]);
    }
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const h = Math.min(330, 54 + (width - 42) * Y_MAX / X_MAX);
    const ctx = setupHiDPICanvas(c, width, h);
    const r = plotArea(width, h);
    const mx = linearScale([-X_MAX, X_MAX], [r.left, r.right]);
    const my = linearScale([-Y_MAX, Y_MAX], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [-4, -2, 0, 2, 4].map(value => ({ value, label: String(value) })),
      yTicks: [-3, 0, 3].map(value => ({ value, label: String(value) })),
      yLabel: `试探轴 ${(trialVar * 100).toFixed(1)}% · PC1 ${(res.ratio1 * 100).toFixed(1)}%`,
    });

    const rad = (trialDeg * Math.PI) / 180;
    const ux = Math.cos(rad), uy = Math.sin(rad);

    ctx.save();
    ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip();
    // 垂直残差
    ctx.strokeStyle = 'rgba(217,119,6,0.22)';
    ctx.lineWidth = 1;
    pts.forEach((p) => {
      const proj = (p.x - res.mean.x) * ux + (p.y - res.mean.y) * uy;
      const qx = res.mean.x + proj * ux;
      const qy = res.mean.y + proj * uy;
      ctx.beginPath(); ctx.moveTo(mx(p.x), my(p.y)); ctx.lineTo(mx(qx), my(qy)); ctx.stroke();
    });

    // 点云
    ctx.fillStyle = COLORS.signal;
    ctx.globalAlpha = 0.78;
    pts.forEach((p) => {
      ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), 4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 试探轴（橙色虚线）
    ctx.strokeStyle = COLORS.basis;
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(mx(res.mean.x - ux * 12), my(res.mean.y - uy * 12));
    ctx.lineTo(mx(res.mean.x + ux * 12), my(res.mean.y + uy * 12));
    ctx.stroke();
    ctx.setLineDash([]);

    // 最优 PC1（绿色实线）
    ctx.strokeStyle = COLORS.proj;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(mx(res.mean.x - res.pc1[0] * 12), my(res.mean.y - res.pc1[1] * 12));
    ctx.lineTo(mx(res.mean.x + res.pc1[0] * 12), my(res.mean.y + res.pc1[1] * 12));
    ctx.stroke();
    ctx.beginPath(); ctx.arc(mx(res.mean.x), my(res.mean.y), 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0f253e'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }, [pts, res, trialDeg, trialVar, width]);

  return (
    <div className="lab-card" id="u10-pca-interactive">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">点选与对齐</span>
          <h4 className="lab-title">自己转轴、添加数据点，检验 PCA 的垂距平方和</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="lab-btn primary" onClick={() => setTrialDeg(pc1Deg)}>一键对齐最优 PC1</button>
          <button type="button" className="lab-btn" onClick={() => setPts(generateCorrelatedCloud(55, 34, 0.28, 42))}>重置点云</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTrialDeg(lineAngle(pc1Deg + 90))}>
            垂直最差轴 ⚠
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTrialDeg(lineAngle(pc1Deg - 30))}>
            斜偏 30° 对比
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTrialDeg(pc1Deg)}>
            一键对齐最优 PC1 ✓
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setPts((prev) => [...prev, { x: 2.05, y: -1.45 }, { x: 2.15, y: -1.35 }, { x: -2.05, y: 1.45 }, { x: -2.15, y: 1.35 }])}>
            加一组离群点
          </button>
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label"><span>手动旋转橙色试探轴</span><span className="slider-value">{trialDeg.toFixed(1)}°</span></div>
            <input type="range" className="styled-range" aria-label="旋转试探轴" min={-90} max={90} step={.1} value={trialDeg} onChange={e => setTrialDeg(+e.target.value)} />
          </div>
          <span className="hint-text" style={{ marginTop: 0 }}>共 {pts.length} 个点。黑点是均值 ({res.mean.x.toFixed(2)}, {res.mean.y.toFixed(2)})。点击图内就能加点。</span>
        </div>
        <div className="canvas-frame">
          <canvas ref={canvasRef} style={{ cursor: 'crosshair' }} onClick={addPoint} />
        </div>
        <div className="energy-bar-track"><div className="energy-bar-fill" style={{ width: `${Math.min(100, (trialVar / Math.max(1e-6, res.ratio1)) * 100)}%` }} /></div>
        <div className="hint-text">当前试探轴保留方差 = {(trialVar * 100).toFixed(1)}%（理论上限 PC1 = {(res.ratio1 * 100).toFixed(1)}%）</div>
        <div className={`live-narrator-bar${res.ratio1 - trialVar > 0.12 ? ' warn' : ''}`}>
          以均值为起点，橙色轴保留了 <strong>{(trialVar * 100).toFixed(1)}%</strong> 的总方差，
          残差占 <strong>{((1 - trialVar) * 100).toFixed(1)}%</strong>。垂距平方和为
          <strong> {((1 - trialVar) * pts.length * (res.var1 + res.var2)).toFixed(3)}</strong>。
          {res.ratio1 - trialVar < 1e-8
            ? ` 已对齐第一主轴（${pc1Deg.toFixed(1)}°）。垂距平方和最小，但单独某一点的垂距未必最短。`
            : ` 与第一主轴还差 ${((res.ratio1 - trialVar) * 100).toFixed(2)} 个百分点。添加远离中心的点后，哪一条轴会转动？`}
        </div>
      </div>
    </div>
  );
};
