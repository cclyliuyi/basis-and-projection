import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compareDataOnlyVsPinn, makeFnoSig, runFnoLayerDemo } from '../../math/u19';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';


export const PinnFnoLab: React.FC = () => {
  const [mu, setMu] = useState<number>(0.8);
  const [freqK, setFreqK] = useState<number>(2);
  const [fnoModes, setFnoModes] = useState<number>(6);
  const [gridN, setGridN] = useState<32 | 64 | 128>(64);
  const [high, setHigh] = useState(14);

  const wrapRef = useRef<HTMLDivElement>(null);
  const pinnRef = useRef<HTMLCanvasElement>(null);
  const fnoRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pinn = useMemo(() => compareDataOnlyVsPinn({ freqK, physicsWeight: mu, basisCount: 6 }), [freqK, mu]);
  const fnoSig = useMemo(() => makeFnoSig(gridN, high), [gridN, high]);
  const fno = useMemo(() => runFnoLayerDemo(fnoSig, fnoModes, 0.25), [fnoSig, fnoModes]);

  useEffect(() => {
    const c1 = pinnRef.current, c2 = fnoRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 340, h = 215;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 46, r: 14, t: 28, b: 26 });
    const peak = Math.max(0.02, ...pinn.exact.map(Math.abs), ...pinn.dataOnly.map(Math.abs), ...pinn.pinn.map(Math.abs)) * 1.25;
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([freqK >= 2 ? -peak : -peak * 0.45, peak], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '0' }, { value: peak * 0.8, label: (peak * 0.8).toFixed(3) }],
      yLabel: `μ=${mu.toFixed(1)} · 蓝虚线为真，红为数据，绿加配点`,
    });
    drawCurve(ctx1, pinn.xs, pinn.exact, mx1, my1, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx1, pinn.xs, pinn.dataOnly, mx1, my1, COLORS.error, { lineWidth: 1.8 });
    drawCurve(ctx1, pinn.xs, pinn.pinn, mx1, my1, COLORS.proj, { lineWidth: 2.3 });
    for (const pt of pinn.dataPts) { ctx1.fillStyle = COLORS.basis; ctx1.beginPath(); ctx1.arc(mx1(pt.x), my1(pt.y), 4.5, 0, Math.PI * 2); ctx1.fill(); }

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const xs2 = fnoSig.map((_, i) => i / gridN);
    const mx2 = linearScale([0, 1], [r2.left, r2.right]);
    const my2 = linearScale([-1.7, 1.7], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `频域层 · N=${gridN}，截止 ${fnoModes} 周`,
    });
    drawCurve(ctx2, xs2, fnoSig, mx2, my2, COLORS.signal, { lineWidth: 1.4, dashed: true });
    drawCurve(ctx2, xs2, fno.output, mx2, my2, COLORS.accent, { lineWidth: 2.4 });
  }, [pinn, mu, freqK, fnoSig, fno, fnoModes, gridN, width]);

  return (
    <div className="lab-card" id="u19-pinn-fno">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">物理 × AI</span>
          <h4 className="lab-title">隔离 PINN 的配点项，再给 FNO 的频域层换网格</h4>
        </div>
        <div className="seg-group">
          {([32, 64, 128] as const).map((n) => (
            <button key={n} type="button" className={`seg-btn ${gridN === n ? 'active' : ''}`} onClick={() => setGridN(n)}>N={n}</button>
          ))}
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <p className="hint-text">左图只保留配点机制。用 6 个满足零边界的多项式 x(1−x)xᵐ 拟合 4 个稀疏读数，绿色另在 18 处检验 −u″ = sin(kπx)。调成 μ = 0 时，两条拟合线应重合。</p>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 170 }}><div className="slider-label"><span>PINN 物理权重 μ</span><span className="slider-value">{mu.toFixed(1)}</span></div><input type="range" className="styled-range" min={0} max={2.0} step={0.1} value={mu} onChange={(e) => setMu(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 155 }}><div className="slider-label"><span>源项频率 k</span><span className="slider-value">{freqK}</span></div><input type="range" className="styled-range" min={1} max={3} step={1} value={freqK} onChange={(e) => setFreqK(parseInt(e.target.value, 10))} /></div>
          <div className="slider-control" style={{ minWidth: 175 }}><div className="slider-label"><span>FNO 保留频模数</span><span className="slider-value">{fnoModes}</span></div><input type="range" className="styled-range" min={1} max={15} step={1} value={fnoModes} onChange={(e) => setFnoModes(parseInt(e.target.value, 10))} /></div>
        </div>
        <div className="lab-controls">
          <span>右图最高输入频率</span>
          <div className="seg-group">{[14, 30].map(v => <button key={v} type="button" className={`seg-btn ${high === v ? 'active' : ''}`}
            onClick={() => setHigh(v)}>{v} 周</button>)}</div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={pinnRef} /></div>
          <div className="canvas-frame"><canvas ref={fnoRef} /></div>
        </div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">纯数据拟合误差</div><div className="metric-val red">{pinn.dataOnlyErr.toFixed(4)}</div></div>
          <div className="metric-card"><div className="metric-label">加配点后误差</div><div className={`metric-val ${pinn.pinnErr < pinn.dataOnlyErr * 0.4 ? 'green' : 'orange'}`}>{pinn.pinnErr.toFixed(4)}</div></div>
          <div className="metric-card"><div className="metric-label">输入 2 周分量的振幅</div><div className="metric-val">{(2 * fno.inputMag[2] / Math.sqrt(gridN)).toFixed(2)}</div></div>
        </div>
        <p className="hint-text">右图虚线由 2、5、{high} 周三项合成，实线是固定复乘子的输出。这里演示频域运算，没有训练完整网络。
          {high === 30 && gridN === 32 ? ' 在 32 点上，30 周正弦恰等于负的 2 周正弦。原本 0.90 的振幅被抵消成 0.55。换成 64 点复查。' :
            ' 选 30 周，固定截止为 6，切换 32 点和 64 点。高频不在保留范围内，为什么仍会影响输出？'}</p>
      </div>
    </div>
  );
};
