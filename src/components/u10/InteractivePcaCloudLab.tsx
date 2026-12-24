import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateCorrelatedCloud, pca2D, type Point2 } from '../../math/u10';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const InteractivePcaCloudLab: React.FC = () => {
  const [pts, setPts] = useState<Point2[]>(() => generateCorrelatedCloud(55, 34, 0.28, 42));
  const [trialDeg, setTrialDeg] = useState<number>(-25);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const res = useMemo(() => pca2D(pts), [pts]);
  const pc1Deg = (Math.atan2(res.pc1[1], res.pc1[0]) * 180) / Math.PI;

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
    const size = Math.min(rect.width - 40, rect.height);
    const l = (rect.width - size) / 2;
    const r = rect.width - l;
    const t = 28, b = rect.height - 26;
    const x = -2.4 + ((e.clientX - rect.left - l) / Math.max(1, r - l)) * 4.8;
    const y = 1.8 - ((e.clientY - rect.top - t) / Math.max(1, b - t)) * 3.6;
    if (Math.abs(x) <= 2.35 && Math.abs(y) <= 1.75) {
      setPts((prev) => [...prev, { x, y }]);
    }
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const h = 250;
    const ctx = setupHiDPICanvas(c, width, h);
    const size = Math.min(width - 40, h);
    const r = makeRect(width, h, { l: (width - size) / 2, r: (width - size) / 2, t: 28, b: 26 });
    const mx = linearScale([-2.4, 2.4], [r.left, r.right]);
    const my = linearScale([-1.8, 1.8], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `点击空白处加点！试探轴=${(trialVar * 100).toFixed(1)}% vs 最优 PC1=${(res.ratio1 * 100).toFixed(1)}%`,
    });

    const rad = (trialDeg * Math.PI) / 180;
    const ux = Math.cos(rad), uy = Math.sin(rad);

    // 投影垂线（直观看到丢失的信息长度！）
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
    ctx.moveTo(mx(res.mean.x - ux * 2.1), my(res.mean.y - uy * 2.1));
    ctx.lineTo(mx(res.mean.x + ux * 2.1), my(res.mean.y + uy * 2.1));
    ctx.stroke();
    ctx.setLineDash([]);

    // 最优 PC1（绿色实线）
    ctx.strokeStyle = COLORS.proj;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(mx(res.mean.x - res.pc1[0] * 1.9), my(res.mean.y - res.pc1[1] * 1.9));
    ctx.lineTo(mx(res.mean.x + res.pc1[0] * 1.9), my(res.mean.y + res.pc1[1] * 1.9));
    ctx.stroke();
  }, [pts, res, trialDeg, trialVar, width]);

  return (
    <div className="lab-card" id="u10-pca-interactive">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">点选与对齐</span>
          <h4 className="lab-title">自己转试探轴 + 点击加点：验证 PCA 主轴为何方差最大、垂线最短！</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="lab-btn primary" onClick={() => setTrialDeg(Math.round(pc1Deg))}>一键对齐最优 PC1</button>
          <button type="button" className="lab-btn" onClick={() => setPts(generateCorrelatedCloud(55, 34, 0.28, 42))}>重置点云</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTrialDeg(Math.round(pc1Deg + (pc1Deg >= 0 ? -90 : 90)))}>
            垂直最差轴 ⚠
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTrialDeg(Math.round(pc1Deg - 30))}>
            斜偏 30° 对比
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setTrialDeg(Math.round(pc1Deg))}>
            一键对齐最优 PC1 ✓
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setPts((prev) => [...prev, { x: 2.05, y: -1.45 }, { x: 2.15, y: -1.35 }, { x: -2.05, y: 1.45 }, { x: -2.15, y: 1.35 }])}>
            加远距离群点看绿轴被拽歪 ⚠
          </button>
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label"><span>手动旋转橙色试探轴</span><span className="slider-value">{trialDeg}°</span></div>
            <input type="range" className="styled-range" min={-90} max={90} step={1} value={trialDeg} onChange={(e) => setTrialDeg(parseInt(e.target.value, 10))} />
          </div>
          <span className="hint-text" style={{ marginTop: 0 }}>在空白处单击可添加异常点，看绿轴立刻被拽走！</span>
        </div>
        <div className="canvas-frame">
          <canvas ref={canvasRef} style={{ cursor: 'crosshair' }} onClick={addPoint} />
        </div>
        <div className="energy-bar-track"><div className="energy-bar-fill" style={{ width: `${Math.min(100, (trialVar / Math.max(1e-6, res.ratio1)) * 100)}%` }} /></div>
        <div className="hint-text">当前试探轴保留方差 = {(trialVar * 100).toFixed(1)}%（理论上限 PC1 = {(res.ratio1 * 100).toFixed(1)}%）</div>
        <div className={`live-narrator-bar${res.ratio1 - trialVar > 0.12 ? ' warn' : ''}`}>
          <strong>实时解说（投影与方差是一枚硬币两面）：</strong>
          把所有点垂直投影到橙色试探轴上，留住了 <strong>{(trialVar * 100).toFixed(1)}%</strong> 的方差，
          橙色垂线丢掉了 <strong>{((1 - trialVar) * 100).toFixed(1)}%</strong> 的误差能量！
          {res.ratio1 - trialVar < 0.015
            ? ` 你已几乎精准贴合最优 PC1（${pc1Deg.toFixed(0)}°），方差最大与垂线最短同时达成！`
            : ` 离理论最优绿轴 PC1（${(res.ratio1 * 100).toFixed(1)}%）还差 ${((res.ratio1 - trialVar) * 100).toFixed(1)}%——试试点「一键对齐最优 PC1」或点击「加远距离群点」看 L² 平方惩罚为何怕离群点！`}
        </div>
      </div>
    </div>
  );
};
