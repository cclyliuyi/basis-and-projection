import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeRffConvergence, curseOfDimStats } from '../../math/u16';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const RffAndCurseLab: React.FC = () => {
  const [seed, setSeed] = useState<number>(202699);
  const [gamma, setGamma] = useState<number>(1.8);
  const [dimD, setDimD] = useState<number>(6);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rffRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const rffCurve = useMemo(() => computeRffConvergence(gamma, [4, 8, 16, 32, 64, 128, 256], seed), [gamma, seed]);
  const dimStats = useMemo(() => curseOfDimStats(dimD, 10, 3), [dimD]);

  useEffect(() => {
    const c = rffRef.current;
    if (!c) return;
    const h = 180;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 52, r: 24, t: 28, b: 30 });
    const xs = rffCurve.map((_, i) => i);
    const rmseYs = rffCurve.map((pt) => pt.rmse);
    const maxErrY = Math.max(0.25, ...rmseYs) * 1.15;
    const mx = linearScale([0, xs.length - 1], [r.left, r.right]);
    const my = linearScale([0, maxErrY], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: rffCurve.map((pt, i) => ({ value: i, label: `D=${pt.D}` })),
      yTicks: [{ value: 0, label: '0' }, { value: maxErrY * 0.5, label: (maxErrY * 0.5).toFixed(2) }, { value: maxErrY, label: maxErrY.toFixed(2) }],
      yLabel: 'Bochner RFF 随机余弦逼近 RBF 核误差（按 1/√D 收敛）',
    });
    drawCurve(ctx, xs, rmseYs, mx, my, COLORS.accent, { lineWidth: 2.5 });
    rffCurve.forEach((pt, i) => {
      ctx.beginPath(); ctx.arc(mx(i), my(pt.rmse), 4.2, 0, Math.PI * 2); ctx.fillStyle = COLORS.accent; ctx.fill();
      ctx.fillStyle = COLORS.textDark; ctx.font = '10.5px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(pt.rmse.toFixed(3), mx(i), my(pt.rmse) - 9);
    });
  }, [rffCurve, width]);

  return (
    <div className="lab-card" id="u16-rff-curse">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>近似 &amp; 失效</span>
          <h4 className="lab-title">Bochner 随机傅里叶特征重采样 &amp; 维度灾难 10ᵈ 计数</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={() => setSeed((s) => s + 17)}>重抽随机频率种子</button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>核带宽 γ</span><span className="slider-value">{gamma.toFixed(1)}</span></div>
            <input type="range" className="styled-range" min={0.4} max={4.5} step={0.1} value={gamma} onChange={(e) => setGamma(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>输入维度 d（每轴 10 格）</span><span className="slider-value">d = {dimD}</span></div>
            <input type="range" className="styled-range" min={1} max={12} step={1} value={dimD} onChange={(e) => setDimD(parseInt(e.target.value, 10))} />
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={rffRef} /></div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">D=256 随机特征误差</div><div className="metric-val blue">{rffCurve[rffCurve.length - 1].rmse.toFixed(3)}</div></div>
          <div className="metric-card"><div className="metric-label">固定网格基数 10ᵈ</div><div className="metric-val red">{dimStats.gridPoints >= 1e6 ? `10^${dimD}` : dimStats.gridPoints.toLocaleString()}</div></div>
          <div className="metric-card"><div className="metric-label">3 阶多项式基数</div><div className="metric-val orange">{dimStats.polyFeatures} 项</div></div>
        </div>
      </div>
    </div>
  );
};
