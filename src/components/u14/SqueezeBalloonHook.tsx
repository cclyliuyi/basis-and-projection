import React, { useEffect, useMemo, useRef, useState } from 'react';
import { pulseUncertainty } from '../../math/u14';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

export const SqueezeBalloonHook: React.FC = () => {
  const [pulseKind, setPulseKind] = useState<'gaussian' | 'rect'>('gaussian');
  const [sigma, setSigma] = useState<number>(1.0);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const dragging = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLCanvasElement>(null);
  const freqRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const pulse = useMemo(() => pulseUncertainty(pulseKind, sigma), [pulseKind, sigma]);

  const dragSigma = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = timeRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 42, plotR = rect.width - 14;
    const t = Math.abs(-4 + ((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * 8);
    setSigma(Math.max(0.45, Math.min(2.1, t)));
  };

  useEffect(() => {
    const c1 = timeRef.current, c2 = freqRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 185;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const mx1 = linearScale([-4, 4], [r1.left, r1.right]);
    const my1 = linearScale([-0.1, 1.15], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -3, label: '-3' }, { value: 0, label: '0' }, { value: 3, label: '3' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `左右拖动紫点捏扁/拉宽脉冲（Δt = ${pulse.dt.toFixed(2)}）`,
    });
    drawCurve(ctx1, pulse.ts, pulse.ft, mx1, my1, COLORS.signal, { lineWidth: activeToken === 'dt' ? 3.2 : 2.2 });
    // 拖拽手柄
    ctx1.fillStyle = COLORS.accent;
    ctx1.beginPath(); ctx1.arc(mx1(sigma), my1(pulseKind === 'gaussian' ? Math.exp(-0.5) : 0.5), 6.5, 0, Math.PI * 2); ctx1.fill();
    ctx1.beginPath(); ctx1.arc(mx1(-sigma), my1(pulseKind === 'gaussian' ? Math.exp(-0.5) : 0.5), 6.5, 0, Math.PI * 2); ctx1.fill();

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const wMax = pulseKind === 'gaussian' ? 6 : 12;
    const mx2 = linearScale([-wMax, wMax], [r2.left, r2.right]);
    const my2 = linearScale([-0.3, 1.15], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -wMax, label: `-${wMax}` }, { value: 0, label: '0' }, { value: wMax, label: `${wMax}` }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: pulseKind === 'gaussian' ? `角频谱 · Δω = ${pulse.dw.toFixed(2)}` : `仅在 ±12 内估算宽度 ${pulse.dw.toFixed(2)}`,
    });
    drawCurve(ctx2, pulse.ws, pulse.fw, mx2, my2, COLORS.basis, { lineWidth: activeToken === 'dw' ? 3.2 : 2.2 });
  }, [pulse, pulseKind, sigma, activeToken, width]);

  return (
    <div className="lab-card" id="u14-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">拖拽气球</span>
          <h4 className="lab-title">拖动紫点改变脉冲宽度，再比较频谱的尾部</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${pulseKind === 'gaussian' ? 'active' : ''}`} onClick={() => setPulseKind('gaussian')}>高斯脉冲（取等 0.50）</button>
          <button type="button" className={`seg-btn ${pulseKind === 'rect' ? 'active' : ''}`} onClick={() => setPulseKind('rect')}>矩形脉冲（全频二阶矩发散）</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="dt" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="\Delta t" title="左图时域脉冲胖瘦" />
          <span>·</span>
          <LinkedToken id="dw" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="\Delta \omega" title="右图频域频谱胖瘦" />
          <span>=</span>
          <strong style={{ fontFamily: 'var(--font-mono)', color: pulseKind === 'gaussian' ? COLORS.proj : COLORS.error }}>
            {pulseKind === 'rect' ? '∞' : pulse.product.toFixed(2)}
          </strong>
          <span style={{ color: 'var(--text-muted)' }}>≥ 0.50（角频率）</span>
        </div>

        {pulseKind === 'rect' && <p className="ds-small">理想矩形脉冲的频谱为 sinc，乘上 ω² 后能量尾部不再可积。只用图内 |ω| ≤ 12 估算，乘积约为 {pulse.product.toFixed(2)}。扩大积分范围会继续增大。</p>}
        <div className="grid-2">
          <div className="canvas-frame">
            <canvas
              ref={timeRef}
              style={{ cursor: 'ew-resize', touchAction: 'none' }}
              onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); dragSigma(e); }}
              onPointerMove={(e) => { if (dragging.current) dragSigma(e); }}
              onPointerUp={() => { dragging.current = false; }}
            />
          </div>
          <div className="canvas-frame"><canvas ref={freqRef} /></div>
        </div>
      </div>
    </div>
  );
};
