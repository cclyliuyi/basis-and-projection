import React, { useEffect, useMemo, useRef, useState } from 'react';
import { makeTestImage16, svdErrorStats, svdReal, svdReconstruct } from '../../math/u10';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

function drawGrayMatrix(canvas: HTMLCanvasElement, mat: readonly (readonly number[])[], title: string, diverging = false) {
  const w = canvas.parentElement?.clientWidth || 200;
  const h = 200;
  const ctx = setupHiDPICanvas(canvas, w, h);
  const padTop = 28;
  const size = Math.min(w - 22, h - padTop - 12);
  const ox = (w - size) / 2;
  const oy = padTop;
  const N = mat.length;
  const cell = size / N;
  let maxA = 1;
  if (diverging) {
    maxA = 1e-6;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) maxA = Math.max(maxA, Math.abs(mat[r][c]));
  }
  ctx.save();
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, 17);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (diverging) {
        const t = mat[r][c] / maxA;
        if (t >= 0) ctx.fillStyle = `rgb(${Math.round(255 - 218 * t)},${Math.round(255 - 156 * t)},${Math.round(255 - 20 * t)})`;
        else { const k = -t; ctx.fillStyle = `rgb(${Math.round(255 - 35 * k)},${Math.round(255 - 217 * k)},${Math.round(255 - 217 * k)})`; }
      } else {
        const g = Math.round(Math.max(0, Math.min(1, mat[r][c])) * 255);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
      }
      ctx.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(ox, oy, size, size);
  ctx.restore();
}

export const SvdCompressHook: React.FC = () => {
  const [img, setImg] = useState<number[][]>(() => makeTestImage16());
  const [K, setK] = useState<number>(3);
  const [hoverRank, setHoverRank] = useState<number | null>(null);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const painting = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const origRef = useRef<HTMLCanvasElement>(null);
  const recRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const svd = useMemo(() => svdReal(img), [img]);
  const rec = useMemo(() => svdReconstruct(svd, K), [svd, K]);
  const singleLayer = useMemo(() => {
    if (hoverRank === null) return null;
    const s = svd.S[hoverRank];
    return Array.from({ length: 16 }, (_, r) =>
      Array.from({ length: 16 }, (_, c) => s * svd.U[r][hoverRank] * svd.V[c][hoverRank]),
    );
  }, [svd, hoverRank]);
  const stats = useMemo(() => svdErrorStats(img, rec), [img, rec]);

  const paintPixel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = origRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const padTop = 28;
    const size = Math.min(rect.width - 22, rect.height - padTop - 12);
    const ox = (rect.width - size) / 2;
    const c = Math.floor(((e.clientX - rect.left - ox) / size) * 16);
    const r = Math.floor(((e.clientY - rect.top - padTop) / size) * 16);
    if (r < 0 || r >= 16 || c < 0 || c >= 16) return;
    setImg((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? (e.shiftKey ? 0.05 : 0.96) : v))));
  };

  useEffect(() => {
    if (origRef.current) drawGrayMatrix(origRef.current, img, '涂画原图 16×16（Shift 擦除）');
    if (recRef.current) {
      if (singleLayer && hoverRank !== null) {
        drawGrayMatrix(recRef.current, singleLayer, `单独第 ${hoverRank + 1} 层 σ${hoverRank + 1}u vᵀ`, true);
      } else {
        drawGrayMatrix(recRef.current, rec, `前 ${K} 层叠加近似（${(stats.energyKept * 100).toFixed(1)}%）`);
      }
    }
    const c = specRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || 200;
    const h = 200;
    const ctx = setupHiDPICanvas(c, w, h);
    const r = makeRect(w, h, { l: 38, r: 10, t: 28, b: 26 });
    const mx = linearScale([1, svd.S.length], [r.left, r.right]);
    const maxS = Math.max(1, svd.S[0]) * 1.1;
    const my = linearScale([0, maxS], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 1, label: '1' }, { value: 8, label: '8' }, { value: 16, label: '16' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: '悬停任意奇异值柱预览单层',
    });
    for (let i = 0; i < svd.S.length; i++) {
      const px = mx(i + 1);
      const py = my(svd.S[i]);
      const isHi = hoverRank === i;
      ctx.strokeStyle = isHi ? COLORS.accent : i < K ? COLORS.proj : '#cbd5e1';
      ctx.fillStyle = isHi ? COLORS.accent : i < K ? COLORS.proj : '#94a3b8';
      ctx.lineWidth = isHi ? 4 : 2.6;
      ctx.beginPath(); ctx.moveTo(px, r.bottom); ctx.lineTo(px, py); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py, isHi ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    }
  }, [img, rec, singleLayer, hoverRank, svd, K, stats, activeToken, width]);

  const probeSpec = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = specRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 38, plotR = rect.width - 10;
    const idx = Math.round(((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * 15);
    if (idx >= 0 && idx < 16) setHoverRank(idx);
    else setHoverRank(null);
  };

  const paramRatio = (K * (16 + 16 + 1)) / 256;

  return (
    <div className="lab-card" id="u10-svd">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">手绘与拆解</span>
          <h4 className="lab-title">亲手涂画矩阵 + 悬停奇异值柱透视每一张“秩 1 透明胶片”</h4>
        </div>
        <div className="seg-group">
          <button type="button" className="seg-btn" onClick={() => setImg(makeTestImage16())}>十字方框</button>
          <button type="button" className="seg-btn" onClick={() => setImg(Array.from({ length: 16 }, () => new Array<number>(16).fill(0.08)))}>清空</button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="H" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="\boldsymbol{H}" title="左图 16×16 矩阵" />
          <span>=</span>
          <span style={{ color: 'var(--text-muted)' }}>Σ</span>
          <LinkedToken id="sigma" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="\sigma_k" title="右图按大小排队的权重柱" />
          <LinkedToken id="uv" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="\boldsymbol{u}_k \boldsymbol{v}_k^{\mathrm{H}}" title="悬停右图柱子即可单独透视这一层胶片" />
        </div>

        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 240 }}>
            <div className="slider-label"><span>保留前 K 个奇异值（秩 K）</span><span className="slider-value">{K} / 16</span></div>
            <input type="range" className="styled-range" min={1} max={16} step={1} value={K} onChange={(e) => setK(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-3">
          <div className="canvas-frame">
            <canvas
              ref={origRef}
              style={{ cursor: 'crosshair', touchAction: 'none' }}
              onPointerDown={(e) => { painting.current = true; e.currentTarget.setPointerCapture(e.pointerId); paintPixel(e); }}
              onPointerMove={(e) => { if (painting.current) paintPixel(e); }}
              onPointerUp={() => { painting.current = false; }}
            />
          </div>
          <div className="canvas-frame"><canvas ref={recRef} /></div>
          <div className="canvas-frame">
            <canvas ref={specRef} style={{ cursor: 'pointer' }} onMouseMove={probeSpec} onMouseLeave={() => setHoverRank(null)} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">保留能量比例</div><div className="metric-val green">{(stats.energyKept * 100).toFixed(1)}%</div></div>
          <div className="metric-card"><div className="metric-label">存储参数占比</div><div className="metric-val blue">{(paramRatio * 100).toFixed(0)}%</div></div>
          <div className="metric-card"><div className="metric-label">Frobenius 误差</div><div className="metric-val orange">{stats.frobErr.toFixed(3)}</div></div>
        </div>
      </div>
    </div>
  );
};
