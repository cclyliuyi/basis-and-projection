import React, { useEffect, useMemo, useRef, useState } from 'react';
import { dpssSpectrumAndTapers } from '../../math/u13';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const N = 28;

export const DofCliffHook: React.FC = () => {
  const [W, setW] = useState<number>(0.15);
  const [selK, setSelK] = useState<number>(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const taperRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const st = useMemo(() => dpssSpectrumAndTapers(N, W), [W]);
  const safeK = Math.min(N - 1, Math.max(0, selK));
  const effDof = 2 * N * W;

  const pickK = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = specRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 42, plotR = rect.width - 14;
    const idx = Math.round(((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * (N - 1));
    if (idx >= 0 && idx < N) setSelK(idx);
  };

  useEffect(() => {
    const c1 = specRef.current, c2 = taperRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 190;

    // 左：DPSS 悬崖台阶（可点击查看任意第 k 个 Slepian 窗）
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const mx1 = linearScale([0, N - 1], [r1.left, r1.right]);
    const my1 = linearScale([-0.05, 1.12], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 14, label: '14' }, { value: N - 1, label: `${N - 1}` }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `点击挑模式！2NW ≈ ${effDof.toFixed(1)}（悬崖位置）`,
    });
    drawCurve(ctx1, st.values.map((_, i) => i), st.values, mx1, my1, COLORS.accent, { lineWidth: 2.3 });
    const stepX = mx1(Math.min(N - 1, effDof));
    ctx1.strokeStyle = COLORS.proj; ctx1.setLineDash([4, 3]);
    ctx1.beginPath(); ctx1.moveTo(stepX, r1.top); ctx1.lineTo(stepX, r1.bottom); ctx1.stroke();
    ctx1.setLineDash([]);
    ctx1.fillStyle = st.values[safeK] > 0.5 ? COLORS.proj : COLORS.error;
    ctx1.beginPath(); ctx1.arc(mx1(safeK), my1(st.values[safeK]), 5.8, 0, Math.PI * 2); ctx1.fill();

    // 右：对应的第 k 个 Slepian 窗波形
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const taper = st.tapers[safeK];
    const peak = Math.max(0.2, ...taper.map(Math.abs)) * 1.18;
    const mx2 = linearScale([0, N - 1], [r2.left, r2.right]);
    const my2 = linearScale([-peak, peak], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 14, label: '14' }, { value: N - 1, label: `${N - 1}` }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `第 ${safeK} 阶 Slepian 窗（带内能量 ${(st.values[safeK] * 100).toFixed(2)}%）`,
    });
    drawCurve(ctx2, taper.map((_, i) => i), taper, mx2, my2, st.values[safeK] > 0.5 ? COLORS.proj : COLORS.error, { lineWidth: 2.2 });
  }, [st, W, safeK, effDof, width]);

  return (
    <div className="lab-card" id="u13-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">点选与直觉</span>
          <h4 className="lab-title">自由度不是斜坡，是一道悬崖！点击任意模式看它的“Slepian 波形”</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 230 }}>
            <div className="slider-label"><span>半带宽 W（周/样本）</span><span className="slider-value">{W.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.06} max={0.38} step={0.01} value={W} onChange={(e) => setW(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label"><span>模式阶数</span><span className="slider-value">k = {safeK}（λ = {st.values[safeK].toFixed(3)}）</span></div>
            <input type="range" className="styled-range" min={0} max={N - 1} step={1} value={safeK} onChange={(e) => setSelK(parseInt(e.target.value, 10))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={specRef} style={{ cursor: 'pointer' }} onClick={pickK} /></div>
          <div className="canvas-frame"><canvas ref={taperRef} /></div>
        </div>
        <div className={`status-banner ${st.values[safeK] > 0.5 ? 'ok' : 'warn'}`}>
          <strong>第 {safeK + 1} 个方向</strong>有约 {(100 * st.values[safeK]).toFixed(2)}% 的能量留在带内。全部集中率相加是 <code>2NW = {effDof.toFixed(2)}</code>，其中至少有九成能量通过的方向共 <strong>{st.values.filter(v => v >= .9).length}</strong> 个。把 W 换一档，再比较两个数。
        </div>
      </div>
    </div>
  );
};
