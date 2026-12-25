import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { slabEigen } from '../../math/u08';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken, MathTex } from '../MathTex';

export const StringResonanceHook: React.FC = () => {
  const [L, setL] = useState<number>(1.0);
  const [k, setK] = useState<number>(Math.PI * 2.35);
  const [playing, setPlaying] = useState<boolean>(true);
  const [timePhase, setTimePhase] = useState<number>(0);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTimePhase((t) => (t + dt * k * .55) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, k]);

  const nRatio = (k * L) / Math.PI;
  const isResonant = Math.abs(nRatio - Math.round(nRatio)) < 1e-9 && nRatio >= 0.5;
  const kMax = 16;
  const eigVals = useMemo(() => slabEigen(L, 20), [L]);

  const handleSpecClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = specRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 42;
    const plotR = rect.width - 16;
    const kClick = ((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * kMax;
    // 吸着到最近允许的本征波数 k_n
    let best = Math.PI / L;
    let bestDist = Infinity;
    for (const lam of eigVals) {
      const kn = Math.sqrt(lam);
      if (kn > kMax) break;
      const d = Math.abs(kn - kClick);
      if (d < bestDist) { bestDist = d; best = kn; }
    }
    setK(best);
  };

  useEffect(() => {
    const c1 = waveRef.current;
    const c2 = specRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 200;

    // 左图：动态驻波与右墙碰撞点
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 28, t: 28, b: 26 });
    const mx1 = linearScale([0, L], [r1.left, r1.right]);
    const my1 = linearScale([-1.2, 1.2], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '左墙 0' }, { value: L, label: `右墙 ${L.toFixed(1)}` }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `kL/π = ${nRatio.toFixed(3)} · ${isResonant ? '固定端通过' : '右端不满足约束'}`,
    });
    const osc = Math.cos(timePhase);
    const xs: number[] = [];
    const env: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= 180; i++) {
      const x = (L * i) / 180;
      const s = Math.sin(k * x);
      xs.push(x);
      env.push(s);
      ys.push(s * osc);
    }
    drawCurve(ctx1, xs, env, mx1, my1, 'rgba(148,163,184,0.45)', { lineWidth: 1.3, dashed: true });
    drawCurve(ctx1, xs, ys, mx1, my1, isResonant ? COLORS.proj : COLORS.error, { lineWidth: 2.5 });
    ctx1.fillStyle = isResonant ? COLORS.proj : COLORS.error;
    ctx1.beginPath();
    ctx1.arc(mx1(L), my1(Math.sin(k * L) * osc), 6, 0, Math.PI * 2);
    ctx1.fill();

    // 右图：可点击吸附的离散本征谱线
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx2 = linearScale([0, kMax], [r2.left, r2.right]);
    const my2 = linearScale([0, 1.15], [r2.bottom, r2.top]);
    if (activeToken === 'kn') {
      ctx2.fillStyle = 'rgba(217, 119, 6, 0.08)';
      ctx2.fillRect(r2.left, r2.top, r2.width, r2.height);
    }
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 8, label: '8' }, { value: 16, label: '16' }],
      yTicks: [],
      yLabel: `点击谱线选波数 kₙ · L=${L.toFixed(1)}`,
    });
    for (const lam of eigVals) {
      const kn = Math.sqrt(lam);
      if (kn > kMax) break;
      const px = mx2(kn);
      const near = Math.abs(kn - k) < 1e-9;
      ctx2.strokeStyle = near ? COLORS.proj : COLORS.basis;
      ctx2.lineWidth = near ? 3.5 : 2.3;
      ctx2.beginPath();
      ctx2.moveTo(px, r2.bottom);
      ctx2.lineTo(px, my2(0.85));
      ctx2.stroke();
    }
    ctx2.strokeStyle = COLORS.signal;
    ctx2.setLineDash([4, 3]);
    ctx2.lineWidth = 1.6;
    ctx2.beginPath();
    ctx2.moveTo(mx2(k), r2.top);
    ctx2.lineTo(mx2(k), r2.bottom);
    ctx2.stroke();
  }, [L, k, isResonant, nRatio, eigVals, playing, timePhase, activeToken, width]);

  return (
    <div className="lab-card" id="u08-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">动态驻波</span>
          <h4 className="lab-title">试一条弦形，点谱线核对允许的驻波</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="lab-btn primary" onClick={() => setPlaying((p) => !p)}>
            {playing ? <><Pause size={13} /> 暂停振动</> : <><Play size={13} /> 播放驻波</>}
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="kn" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="k_n" title="右图可点击吸附的离散本征波数" />
          <span>=</span>
          <MathTex tex="\dfrac{n\pi}{L}" />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>（墙距 L 越大，谱线挤得越密！）</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setK(2.35 * Math.PI / L)}
          >
            试 2.35 段半波
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setK(Math.PI / L)}
          >
            n=1 基音
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setK(3 * Math.PI / L)}
          >
            n=3 泛音
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setL(3.6)}
          >
            拉开墙距看谱线变密
          </button>
        </div>

        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>尝试波数 k</span><span className="slider-value">{k.toFixed(2)}</span></div>
            <input type="range" aria-label="进阶试探波数" className="styled-range" min={0.75} max={kMax} step={0.01} value={k} onChange={e => {
              const requested = Number(e.target.value);
              const closest = Math.round(requested * L / Math.PI) * Math.PI / L;
              setK(Math.abs(closest - requested) <= .005 ? closest : requested);
            }} />
          </div>
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label"><span>把两堵墙拉开 L</span><span className="slider-value">{L.toFixed(1)}</span></div>
            <input type="range" aria-label="进阶弦长" className="styled-range" min={0.6} max={4.0} step={0.1} value={L} onChange={(e) => setL(parseFloat(e.target.value))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={waveRef} /></div>
          <div className="canvas-frame"><canvas ref={specRef} style={{ cursor: 'pointer' }} onClick={handleSpecClick} /></div>
        </div>

        <div className={`live-narrator-bar${isResonant ? '' : ' warn'}`}>
          {isResonant ? (
            <>
              <strong>两端都通过。</strong>当前 <code>kL/π = {Math.round(nRatio)}</code>，右端的最大位移为零。这条形状可以单独振动。
            </>
          ) : (
            <>
              <strong>右端不合格。</strong>当前 <code>kL/π = {nRatio.toFixed(5)}</code>，右端最大偏离为 <code>{Math.abs(Math.sin(k * L)).toPrecision(3)}</code>。
              即使某一帧整条曲线都为零，也不能保证这一端始终不动。点选谱线或基音再试。
            </>
          )}{' '}
          当前谱线间距 <code>Δk = π/L = {(Math.PI / L).toFixed(2)}</code>
          。有限长度下谱线仍然分开。图中波速固定，角频率与 k 成正比，灰虚线表示试探形状。
        </div>
      </div>
    </div>
  );
};
