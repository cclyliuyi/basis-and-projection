import React, { useEffect, useMemo, useRef, useState } from 'react';
import { lShapeEigenModes, rectModeField, solveCustomCavityModes } from '../../math/u08';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

function makeDefaultMask(): boolean[][] {
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => r > 0 && r < 7 && c > 0 && c < 7 && !(r === 3 && c === 3)),
  );
}

function drawDivergingField(canvas: HTMLCanvasElement, grid: readonly (readonly number[])[], title: string) {
  const w = canvas.parentElement?.clientWidth || 300;
  const h = 225;
  const ctx = setupHiDPICanvas(canvas, w, h);
  const rows = grid.length;
  const cols = grid[0].length;
  const padTop = 30;
  const availW = w - 28;
  const availH = h - padTop - 16;
  const cell = Math.min(availW / cols, availH / rows);
  const ox = (w - cell * cols) / 2;
  const oy = padTop + (availH - cell * rows) / 2;

  ctx.save();
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, 18);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = grid[r][c];
      if (Number.isNaN(val)) {
        ctx.fillStyle = '#475569';
      } else {
        const t = Math.max(-1, Math.min(1, val));
        if (t >= 0) {
          ctx.fillStyle = `rgb(${Math.round(255 - 218 * t)},${Math.round(255 - 156 * t)},${Math.round(255 - 20 * t)})`;
        } else {
          const k = -t;
          ctx.fillStyle = `rgb(${Math.round(255 - 35 * k)},${Math.round(255 - 217 * k)},${Math.round(255 - 217 * k)})`;
        }
      }
      ctx.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox, oy, cell * cols, cell * rows);
  ctx.restore();
}

export const WaveguideModeLab: React.FC = () => {
  const [shape, setShape] = useState<'rect' | 'lshape' | 'custom'>('rect');
  const [modeType, setModeType] = useState<'TE' | 'TM'>('TE');
  const [m, setM] = useState<number>(1);
  const [n, setN] = useState<number>(0);
  const [lIdx, setLIdx] = useState<number>(0);
  const [freqRatio, setFreqRatio] = useState<number>(1.35);
  const [mask, setMask] = useState<boolean[][]>(() => makeDefaultMask());

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const lModes = useMemo(() => lShapeEigenModes(10, 4), []);
  const customModes = useMemo(() => solveCustomCavityModes(mask, 4), [mask]);
  const rectField = useMemo(
    () => rectModeField(modeType, modeType === 'TM' ? Math.max(1, m) : m, modeType === 'TM' ? Math.max(1, n) : n, 36, 20),
    [modeType, m, n],
  );

  const toggleWallCell = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (shape !== 'custom' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const padTop = 30;
    const availW = rect.width - 28;
    const availH = rect.height - padTop - 16;
    const cell = Math.min(availW / 8, availH / 8);
    const ox = (rect.width - cell * 8) / 2;
    const oy = padTop + (availH - cell * 8) / 2;
    const c = Math.floor((e.clientX - rect.left - ox) / cell);
    const r = Math.floor((e.clientY - rect.top - oy) / cell);
    if (r <= 0 || r >= 7 || c <= 0 || c >= 7) return;
    setMask((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? !v : v))));
  };

  useEffect(() => {
    if (canvasRef.current) {
      if (shape === 'rect') {
        const mm = modeType === 'TM' ? Math.max(1, m) : m;
        const nn = modeType === 'TM' ? Math.max(1, n) : n;
        drawDivergingField(canvasRef.current, rectField, `矩形波导 ${modeType}${mm}${nn} 横截面（蓝正红负）`);
      } else if (shape === 'lshape') {
        drawDivergingField(canvasRef.current, lModes.fields[lIdx], `异形 L 形腔体第 ${lIdx + 1} 模（灰区为金属墙）`);
      } else {
        const safeIdx = Math.min(lIdx, Math.max(0, customModes.fields.length - 1));
        const field = customModes.fields[safeIdx];
        if (field) {
          drawDivergingField(
            canvasRef.current,
            field,
            `点击增删深灰金属柱 · 第 ${safeIdx + 1} 模 (λ=${customModes.values[safeIdx].toFixed(1)})`,
          );
        }
      }
    }
    const c2 = propRef.current;
    if (c2) {
      const w2 = c2.parentElement?.clientWidth || 300;
      const h2 = 225;
      const ctx2 = setupHiDPICanvas(c2, w2, h2);
      const r2 = makeRect(w2, h2, { l: 42, r: 16, t: 30, b: 28 });
      const xs = Array.from({ length: 120 }, (_, i) => (4 * i) / 119);
      const isPass = freqRatio >= 1;
      const ys = xs.map((z) =>
        isPass
          ? Math.cos(Math.sqrt(freqRatio * freqRatio - 1) * 5.2 * z)
          : Math.exp(-Math.sqrt(1 - freqRatio * freqRatio) * 3.8 * z),
      );
      const mx2 = linearScale([0, 4], [r2.left, r2.right]);
      const my2 = linearScale([-1.2, 1.2], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: '入口 0' }, { value: 2, label: '2' }, { value: 4, label: '4' }],
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: isPass
          ? `f/fc = ${freqRatio.toFixed(2)} ≥ 1（导通传播波！）`
          : `f/fc = ${freqRatio.toFixed(2)} < 1（低于截止，指数衰减！）`,
      });
      drawCurve(ctx2, xs, ys, mx2, my2, isPass ? COLORS.proj : COLORS.error, { lineWidth: 2.4 });
    }
  }, [shape, modeType, m, n, lIdx, rectField, lModes, customModes, freqRatio, width]);

  return (
    <div className="lab-card" id="u08-modes">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">2D 波导模式 + 亲手砌墙腔体求解器 + 截止衰减判定</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${shape === 'rect' ? 'active' : ''}`} onClick={() => setShape('rect')}>矩形波导</button>
          <button type="button" className={`seg-btn ${shape === 'lshape' ? 'active' : ''}`} onClick={() => setShape('lshape')}>L 形腔体</button>
          <button type="button" className={`seg-btn ${shape === 'custom' ? 'active' : ''}`} onClick={() => setShape('custom')}>自定义画墙</button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          {shape === 'rect' ? (
            <>
              <div className="seg-group">
                <button type="button" className={`seg-btn ${modeType === 'TE' ? 'active' : ''}`} onClick={() => setModeType('TE')}>TE (Neumann)</button>
                <button type="button" className={`seg-btn ${modeType === 'TM' ? 'active' : ''}`} onClick={() => { setModeType('TM'); if (m === 0) setM(1); if (n === 0) setN(1); }}>TM (Dirichlet)</button>
              </div>
              <div className="slider-control" style={{ minWidth: 110 }}>
                <div className="slider-label"><span>m</span><span className="slider-value">{modeType === 'TM' ? Math.max(1, m) : m}</span></div>
                <input type="range" className="styled-range" min={modeType === 'TM' ? 1 : 0} max={4} step={1} value={m} onChange={(e) => setM(parseInt(e.target.value, 10))} />
              </div>
              <div className="slider-control" style={{ minWidth: 110 }}>
                <div className="slider-label"><span>n</span><span className="slider-value">{modeType === 'TM' ? Math.max(1, n) : n}</span></div>
                <input type="range" className="styled-range" min={modeType === 'TM' ? 1 : 0} max={3} step={1} value={n} onChange={(e) => setN(parseInt(e.target.value, 10))} />
              </div>
            </>
          ) : (
            <div className="seg-group">
              {[0, 1, 2, 3].map((idx) => (
                <button key={idx} type="button" className={`seg-btn ${lIdx === idx ? 'active' : ''}`} onClick={() => setLIdx(idx)}>
                  第 {idx + 1} 模
                </button>
              ))}
            </div>
          )}

          {shape === 'custom' && (
            <button type="button" className="lab-btn" onClick={() => setMask(makeDefaultMask())}>重置金属柱</button>
          )}

          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>工作频率 f / f<sub>c</sub></span><span className="slider-value">{freqRatio.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.4} max={2.2} step={0.05} value={freqRatio} onChange={(e) => setFreqRatio(parseFloat(e.target.value))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas ref={canvasRef} style={{ cursor: shape === 'custom' ? 'pointer' : 'default' }} onClick={toggleWallCell} />
          </div>
          <div className="canvas-frame">
            <canvas ref={propRef} />
          </div>
        </div>

        <div className="status-banner info">
          {shape === 'custom'
            ? '点击左图内部任意格子可实时放/拆金属柱！底层用 Jacobi 特征分解瞬间重算任意奇形怪状边界下的本征模式——没有公式解析解？矩阵数值照样算出来！'
            : '波导是一台天然“频率筛子”：把上方滑块拖到 f / f_c < 1，电磁波根本塞不进两堵墙之间，只能在入口处指数衰减死去！'}
        </div>
      </div>
    </div>
  );
};
