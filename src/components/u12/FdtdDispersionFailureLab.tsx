import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { fdtd1DDispersionRatio } from '../../math/u12';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const FdtdDispersionFailureLab: React.FC = () => {
  const [courantS, setCourantS] = useState<number>(0.55);
  const [coarsePpw, setCoarsePpw] = useState<number>(6);
  const [playing, setPlaying] = useState<boolean>(true);
  const [t, setT] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const raceRef = useRef<HTMLCanvasElement>(null);
  const dispRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setT((prev) => (prev + dt * 1.1) % 6.0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    const c1 = raceRef.current, c2 = dispRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 190;

    // 左：粗细网格波包赛跑
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 40, r: 14, t: 28, b: 26 });
    const xs = Array.from({ length: 160 }, (_, i) => (10 * i) / 159);
    const vFine = fdtd1DDispersionRatio(courantS, 24);
    const vCoarse = fdtd1DDispersionRatio(courantS, coarsePpw);
    const fineY = xs.map((x) => {
      const c = 1.5 + vFine * t * 1.15;
      return Math.exp(-((x - c) ** 2) / 0.35) * Math.cos(6 * (x - c));
    });
    const coarseY = xs.map((x) => {
      const c = 1.5 + vCoarse * t * 1.15;
      // 粗网格相速度偏慢并伴随色散尾迹
      return Math.exp(-((x - c) ** 2) / (0.35 + t * 0.08)) * Math.cos(6 * (x - c) - 0.14 * t * (x - c));
    });
    const mx1 = linearScale([0, 10], [r1.left, r1.right]);
    const my1 = linearScale([-1.25, 1.25], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 5, label: '5' }, { value: 10, label: '10' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `波包赛跑：细网格 24 PPW(绿) vs 粗网格 ${coarsePpw} PPW(红)`,
    });
    drawCurve(ctx1, xs, fineY, mx1, my1, COLORS.proj, { lineWidth: 2.2 });
    drawCurve(ctx1, xs, coarseY, mx1, my1, COLORS.error, { lineWidth: 2.0, dashed: true });

    // 右：数值色散曲线
    const ppws = Array.from({ length: 80 }, (_, i) => 2.3 + (27.7 * i) / 79);
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 44, r: 28, t: 28, b: 26 });
    const mx2 = linearScale([2, 30], [r2.left, r2.right]);
    const my2 = linearScale([0.65, 1.05], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 4, label: '4' }, { value: 15, label: '15' }, { value: 30, label: '30 PPW' }],
      yTicks: [{ value: 0.7, label: '0.7' }, { value: 1, label: '1.0' }],
      yLabel: `数值相速度比 v/c（S=${courantS.toFixed(2)}）`,
    });
    drawCurve(ctx2, ppws, ppws.map(() => 1), mx2, my2, COLORS.proj, { lineWidth: 1.8 });
    drawCurve(ctx2, ppws, ppws.map((p) => fdtd1DDispersionRatio(courantS, p)), mx2, my2, COLORS.error, { lineWidth: 2.2 });
    ctx2.fillStyle = COLORS.error;
    ctx2.beginPath(); ctx2.arc(mx2(coarsePpw), my2(vCoarse), 4.8, 0, Math.PI * 2); ctx2.fill();
  }, [courantS, coarsePpw, t, width]);

  return (
    <div className="lab-card" id="u12-dispersion">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">粗网格波包赛跑：FDTD 网格太稀会导致“跑慢 + 色散拖尾”</h4>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="lab-btn primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? <><Pause size={13} /> 暂停</> : <><Play size={13} /> 播放赛跑</>}
          </button>
          <button type="button" className="lab-btn" onClick={() => setT(0)}><RotateCcw size={13} /> 重跑</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>粗网格密度 (PPW)</span><span className="slider-value">{coarsePpw} 点/波长</span></div>
            <input type="range" className="styled-range" min={3} max={18} step={1} value={coarsePpw} onChange={(e) => setCoarsePpw(parseInt(e.target.value, 10))} />
          </div>
          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>Courant 数 S</span><span className="slider-value">{courantS.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.35} max={1.0} step={0.05} value={courantS} onChange={(e) => setCourantS(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={raceRef} /></div>
          <div className="canvas-frame"><canvas ref={dispRef} /></div>
        </div>
      </div>
    </div>
  );
};
