import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compareDataOnlyVsPinn, runFnoLayerDemo } from '../../math/u19';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

function makeFnoSig(N: number) {
  return Array.from({ length: N }, (_, n) => {
    const t = (2 * Math.PI * n) / N;
    return 0.9 * Math.sin(2 * t) + 0.45 * Math.cos(5 * t) + 0.35 * Math.sin(14 * t);
  });
}

export const PinnFnoLab: React.FC = () => {
  const [mu, setMu] = useState<number>(0.8);
  const [freqK, setFreqK] = useState<number>(2);
  const [fnoModes, setFnoModes] = useState<number>(6);
  const [gridN, setGridN] = useState<32 | 64 | 128>(64);

  const wrapRef = useRef<HTMLDivElement>(null);
  const pinnRef = useRef<HTMLCanvasElement>(null);
  const fnoRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pinn = useMemo(() => compareDataOnlyVsPinn({ freqK, physicsWeight: mu, basisCount: 6 }), [freqK, mu]);
  const fnoSig = useMemo(() => makeFnoSig(gridN), [gridN]);
  const fno = useMemo(() => runFnoLayerDemo(fnoSig, fnoModes, 0.25), [fnoSig, fnoModes]);

  useEffect(() => {
    const c1 = pinnRef.current, c2 = fnoRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 340, h = 215;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 46, r: 14, t: 28, b: 26 });
    const peak = Math.max(0.02, ...pinn.exact.map(Math.abs), ...pinn.pinn.map(Math.abs)) * 1.25;
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([freqK >= 2 ? -peak : -peak * 0.45, peak], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '0' }, { value: peak * 0.8, label: (peak * 0.8).toFixed(3) }],
      yLabel: `PINN μ=${mu.toFixed(1)} · 蓝虚=真 红=数据 绿=PINN`,
    });
    drawCurve(ctx1, pinn.xs, pinn.exact, mx1, my1, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx1, pinn.xs, pinn.dataOnly, mx1, my1, COLORS.error, { lineWidth: 1.8 });
    drawCurve(ctx1, pinn.xs, pinn.pinn, mx1, my1, COLORS.proj, { lineWidth: 2.3 });
    for (const pt of pinn.dataPts) { ctx1.fillStyle = COLORS.basis; ctx1.beginPath(); ctx1.arc(mx1(pt.x), my1(pt.y), 4.5, 0, Math.PI * 2); ctx1.fill(); }

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const xs2 = fnoSig.map((_, i) => i / (gridN - 1));
    const mx2 = linearScale([0, 1], [r2.left, r2.right]);
    const my2 = linearScale([-1.7, 1.7], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `FNO 分辨率无关：N=${gridN}，保留前 ${fnoModes} 模`,
    });
    drawCurve(ctx2, xs2, fnoSig, mx2, my2, COLORS.signal, { lineWidth: 1.4, dashed: true });
    drawCurve(ctx2, xs2, fno.output, mx2, my2, COLORS.accent, { lineWidth: 2.4 });
  }, [pinn, mu, freqK, fnoSig, fno, fnoModes, gridN, width]);

  return (
    <div className="lab-card" id="u19-pinn-fno">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">物理 × AI</span>
          <h4 className="lab-title">PINN 配点补空白 &amp; FNO 跨分辨率（N=32 / 64 / 128）算子不变性！</h4>
        </div>
        <div className="seg-group">
          {([32, 64, 128] as const).map((n) => (
            <button key={n} type="button" className={`seg-btn ${gridN === n ? 'active' : ''}`} onClick={() => setGridN(n)}>N={n}</button>
          ))}
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 170 }}><div className="slider-label"><span>PINN 物理权重 μ</span><span className="slider-value">{mu.toFixed(1)}</span></div><input type="range" className="styled-range" min={0} max={2.0} step={0.1} value={mu} onChange={(e) => setMu(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 155 }}><div className="slider-label"><span>源项频率 k</span><span className="slider-value">{freqK}</span></div><input type="range" className="styled-range" min={1} max={3} step={1} value={freqK} onChange={(e) => setFreqK(parseInt(e.target.value, 10))} /></div>
          <div className="slider-control" style={{ minWidth: 175 }}><div className="slider-label"><span>FNO 保留频模数</span><span className="slider-value">{fnoModes}</span></div><input type="range" className="styled-range" min={1} max={15} step={1} value={fnoModes} onChange={(e) => setFnoModes(parseInt(e.target.value, 10))} /></div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={pinnRef} /></div>
          <div className="canvas-frame"><canvas ref={fnoRef} /></div>
        </div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">纯数据拟合误差</div><div className="metric-val red">{pinn.dataOnlyErr.toFixed(4)}</div></div>
          <div className="metric-card"><div className="metric-label">PINN 误差</div><div className={`metric-val ${pinn.pinnErr < pinn.dataOnlyErr * 0.4 ? 'green' : 'orange'}`}>{pinn.pinnErr.toFixed(4)}</div></div>
        </div>
      </div>
    </div>
  );
};
