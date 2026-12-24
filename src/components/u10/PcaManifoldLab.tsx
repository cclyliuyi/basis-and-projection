import React, { useEffect, useMemo, useRef, useState } from 'react';
import { generateConcentricCircles, generateCorrelatedCloud, pca2D } from '../../math/u10';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const PcaManifoldLab: React.FC = () => {
  const [mode, setMode] = useState<'linear' | 'circle'>('linear');
  const [angleDeg, setAngleDeg] = useState<number>(36);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pts = useMemo(
    () => (mode === 'linear' ? generateCorrelatedCloud(75, angleDeg, 0.25, 42) : generateConcentricCircles(36, 7)),
    [mode, angleDeg],
  );
  const res = useMemo(() => pca2D(pts), [pts]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 250;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const size = Math.min(width - 40, h);
    const r = makeRect(width, h, { l: (width - size) / 2, r: (width - size) / 2, t: 28, b: 26 });
    const mx = linearScale([-2.4, 2.4], [r.left, r.right]);
    const my = linearScale([-1.8, 1.8], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel:
        mode === 'linear'
          ? `PCA 自动找出主方向（解释 ${(res.ratio1 * 100).toFixed(1)}% 方差！）`
          : `失效测试：同心圆投影到任意直线都严重叠在一起（解释仅 ${(res.ratio1 * 100).toFixed(1)}%）`,
    });

    ctx.save();
    for (const p of pts) {
      ctx.fillStyle = mode === 'circle' ? (p.cls === 0 ? COLORS.signal : COLORS.error) : COLORS.signal;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(mx(p.x), my(p.y), 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 画出两根主轴 PC1 / PC2
    const drawAxis = (pc: readonly [number, number], len: number, color: string, label: string) => {
      const o = { x: mx(res.mean.x), y: my(res.mean.y) };
      const e = { x: mx(res.mean.x + pc[0] * len), y: my(res.mean.y + pc[1] * len) };
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 11.5px "Inter", sans-serif';
      ctx.fillText(label, e.x + 5, e.y - 3);
    };
    drawAxis(res.pc1, Math.max(0.5, Math.sqrt(res.var1) * 1.9), COLORS.proj, 'PC1');
    drawAxis(res.pc2, Math.max(0.35, Math.sqrt(res.var2) * 1.9), COLORS.basis, 'PC2');
    ctx.restore();
  }, [pts, res, mode, width]);

  return (
    <div className="lab-card" id="u10-pca">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: mode === 'circle' ? COLORS.error : COLORS.proj }}>
            跨域 &amp; 失效
          </span>
          <h4 className="lab-title">数据驱动基 PCA：旋转条状云秒懂，碰上同心圆直接抓瞎</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${mode === 'linear' ? 'active' : ''}`} onClick={() => setMode('linear')}>
            线性拉长点云
          </button>
          <button type="button" className={`seg-btn ${mode === 'circle' ? 'active' : ''}`} onClick={() => setMode('circle')}>
            同心圆（失效测试）
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        {mode === 'linear' && (
          <div className="lab-controls">
            <div className="slider-control" style={{ minWidth: 240 }}>
              <div className="slider-label">
                <span>旋转点云倾角</span>
                <span className="slider-value">{angleDeg}°</span>
              </div>
              <input type="range" className="styled-range" min={-80} max={80} step={2} value={angleDeg} onChange={(e) => setAngleDeg(parseInt(e.target.value, 10))} />
            </div>
          </div>
        )}
        <div className="canvas-frame">
          <canvas ref={canvasRef} />
        </div>
        <div className={`status-banner ${mode === 'circle' ? 'warn' : 'ok'}`}>
          {mode === 'circle'
            ? '失效红灯：蓝圈和红圈是完美的非线性流形，任何一根直线（PC1）都把它们压成一坨分不清——这正是第五幕 U16“核技巧/升维”与 U17“神经网络”登场的直接动机！'
            : '没有现成几何公式没关系，数据本身会说话：PCA 自动把第一根正交基（绿轴 PC1）旋转到数据最分散的方向上。'}
        </div>
      </div>
    </div>
  );
};
