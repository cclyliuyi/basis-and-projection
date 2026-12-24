import React, { useEffect, useMemo, useRef, useState } from 'react';
import { cAbs, unitaryDft } from '../../math/common';
import { haarDwt1D, haarIdwt1D } from '../../math/u15';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const N = 64;
const PRESET_SPIKE = Array.from({ length: N }, (_, i) => {
  const slow = 0.55 * Math.sin((2 * Math.PI * i) / N);
  return slow + (i >= 42 && i <= 46 ? 1.5 : 0);
});
const PRESET_PURE_SINE = Array.from({ length: N }, (_, i) => Math.sin((2 * Math.PI * 3 * i) / N));

export const FreehandWaveletLab: React.FC = () => {
  const [sig, setSig] = useState<number[]>(() => [...PRESET_SPIKE]);
  const [keepK, setKeepK] = useState<number>(8);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const drawing = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const race = useMemo(() => {
    // 小波前 K 项
    const wCoeffs = haarDwt1D(sig);
    const wTop = new Set(wCoeffs.map((v, i) => ({ i, m: Math.abs(v) })).sort((a, b) => b.m - a.m).slice(0, keepK).map((x) => x.i));
    const wRec = haarIdwt1D(wCoeffs.map((v, i) => (wTop.has(i) ? v : 0)));
    const wRmse = Math.sqrt(wRec.reduce((s, v, i) => s + (v - sig[i]) ** 2, 0) / N);

    // 傅里叶前 K 项
    const fSpec = unitaryDft(sig);
    const fTop = new Set(fSpec.map((z, i) => ({ i, m: cAbs(z) })).sort((a, b) => b.m - a.m).slice(0, keepK).map((x) => x.i));
    const fRec = unitaryDft(fSpec.map((z, i) => (fTop.has(i) ? z : { re: 0, im: 0 })), true).map((z) => z.re);
    const fRmse = Math.sqrt(fRec.reduce((s, v, i) => s + (v - sig[i]) ** 2, 0) / N);
    return { wRec, wRmse, fRec, fRmse };
  }, [sig, keepK]);

  const paintSig = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = cRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 44, plotR = rect.width - 16, plotT = 28, plotB = rect.height - 26;
    const idx = Math.round(((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * (N - 1));
    if (idx < 0 || idx >= N) return;
    const val = Math.max(-1.2, Math.min(2.2, -1.2 + (1 - (e.clientY - rect.top - plotT) / Math.max(1, plotB - plotT)) * 3.4));
    setSig((prev) => prev.map((v, i) => (i === idx ? val : v)));
  };

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 210;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const mx = linearScale([0, N - 1], [r.left, r.right]);
    const my = linearScale([-1.25, 2.3], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 32, label: '32' }, { value: 63, label: '63' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1.5, label: '1.5' }],
      yLabel: `按住涂画加尖峰 · 仅留 ${keepK}/64 项：小波(绿) vs 傅里叶(红)`,
    });
    const xs = sig.map((_, i) => i);
    drawCurve(ctx, xs, sig, mx, my, COLORS.signal, { lineWidth: 1.7, dashed: true });
    drawCurve(ctx, xs, race.fRec, mx, my, COLORS.error, { lineWidth: activeToken === 'fft' ? 3 : 1.9 });
    drawCurve(ctx, xs, race.wRec, mx, my, COLORS.proj, { lineWidth: activeToken === 'dwt' ? 3.2 : 2.3 });
  }, [sig, race, keepK, activeToken, width]);

  return (
    <div className="lab-card" id="u15-race">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">手绘 PK</span>
          <h4 className="lab-title">同样只留 K 个系数：小波 vs 傅里叶谁把尖峰抓得准？</h4>
        </div>
        <div className="seg-group">
          <button type="button" className="seg-btn" onClick={() => setSig([...PRESET_SPIKE])}>慢波 + 尖峰</button>
          <button type="button" className="seg-btn" onClick={() => setSig([...PRESET_PURE_SINE])}>纯正弦（傅里叶赢！）</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="dwt" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="V_{j}\oplus W_{j}=V_{j+1}" title="绿色 Haar 小波多分辨分解" />
          <span style={{ color: 'var(--text-muted)' }}>vs</span>
          <LinkedToken id="fft" activeId={activeToken} onActiveChange={setActiveToken} tone="error" tex="\mathrm{DFT\ top\text{-}}K" title="红色全局傅里叶截断" />
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 230 }}>
            <div className="slider-label"><span>保留系数个数 K</span><span className="slider-value">{keepK} / 64</span></div>
            <input type="range" className="styled-range" min={2} max={28} step={1} value={keepK} onChange={(e) => setKeepK(parseInt(e.target.value, 10))} />
          </div>
        </div>
        <div className="canvas-frame">
          <canvas
            ref={cRef}
            style={{ cursor: 'crosshair', touchAction: 'none' }}
            onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); paintSig(e); }}
            onPointerMove={(e) => { if (drawing.current) paintSig(e); }}
            onPointerUp={() => { drawing.current = false; }}
          />
        </div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">Haar 小波误差</div><div className={`metric-val ${race.wRmse <= race.fRmse ? 'green' : 'orange'}`}>{race.wRmse.toFixed(3)}</div></div>
          <div className="metric-card"><div className="metric-label">DFT 傅里叶误差</div><div className={`metric-val ${race.fRmse < race.wRmse ? 'green' : 'red'}`}>{race.fRmse.toFixed(3)}</div></div>
        </div>
      </div>
    </div>
  );
};
