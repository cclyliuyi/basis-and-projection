import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { poleImpulseResponse, poleQualityFactor } from '../../math/u09';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const DT = 0.22;

export const PoleDragHook: React.FC = () => {
  const [plane, setPlane] = useState<'s' | 'z'>('s');
  const [sigma, setSigma] = useState<number>(-0.28);
  const [omegaD, setOmegaD] = useState<number>(4.2);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const draggingRef = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLCanvasElement>(null);
  const respRef = useRef<HTMLCanvasElement>(null);
  const freqRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const Q = useMemo(() => poleQualityFactor(sigma, omegaD), [sigma, omegaD]);
  const resp = useMemo(() => poleImpulseResponse(sigma, omegaD, 12, 240), [sigma, omegaD]);
  const zMag = Math.exp(sigma * DT);

  const updatePole = useCallback((clientX: number, clientY: number) => {
    const canvas = planeRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const padL = 42, padR = 16, padT = 28, padB = 26;
    const tx = (clientX - rect.left - padL) / Math.max(10, rect.width - padL - padR);
    const ty = 1 - (clientY - rect.top - padT) / Math.max(10, rect.height - padT - padB);
    if (plane === 's') {
      const nextSig = Math.max(-1.5, Math.min(0.6, -1.6 + tx * 2.3));
      const nextW = Math.max(0.5, Math.min(8.5, Math.abs(-9 + ty * 18)));
      setSigma(Math.abs(nextSig) < 0.03 ? 0 : nextSig);
      setOmegaD(nextW);
    } else {
      const span = Math.max(1, Math.min(rect.width - padL - padR, rect.height - padT - padB));
      const re = (clientX - rect.left - (rect.width + padL - padR) / 2) * 2.8 / span;
      const im = (rect.top + (rect.height + padT - padB) / 2 - clientY) * 2.8 / span;
      const r = Math.max(0.2, Math.min(1.25, Math.hypot(re, im)));
      const ang = Math.max(0.15, Math.min(2.6, Math.abs(Math.atan2(im, re))));
      const nextSig = Math.log(r) / DT;
      setSigma(Math.abs(nextSig) < 0.03 ? 0 : Math.max(-1.5, Math.min(0.6, nextSig)));
      setOmegaD(Math.max(0.5, Math.min(8.5, ang / DT)));
    }
  }, [plane]);

  useEffect(() => {
    const up = () => { draggingRef.current = false; };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  useEffect(() => {
    const c1 = planeRef.current;
    const c2 = respRef.current;
    const c3 = freqRef.current;
    if (!c1 || !c2 || !c3) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 230;
    const color = sigma < 0 ? COLORS.proj : sigma === 0 ? COLORS.basis : COLORS.error;

    // 1. s 平面 / z 平面单位圆拖拽
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    if (plane === 's') {
      const mx1 = linearScale([-1.6, 0.7], [r1.left, r1.right]);
      const my1 = linearScale([-9, 9], [r1.bottom, r1.top]);
      ctx1.fillStyle = 'rgba(220,38,38,0.07)';
      ctx1.fillRect(mx1(0), r1.top, r1.right - mx1(0), r1.height);
      ctx1.fillStyle = 'rgba(5,150,105,0.05)';
      ctx1.fillRect(r1.left, r1.top, mx1(0) - r1.left, r1.height);
      drawGridAndAxes(ctx1, r1, mx1, my1, {
        xTicks: [{ value: -1.5, label: '-1.5' }, { value: 0, label: '0 (虚轴)' }, { value: 0.5, label: '+0.5' }],
        yTicks: [{ value: -6, label: '-6j' }, { value: 0, label: '0' }, { value: 6, label: '+6j' }],
        yLabel: '极点 s = σ ± jω · 横向看衰减',
      });
      ctx1.strokeStyle = '#64748b';
      ctx1.lineWidth = 1.6;
      ctx1.setLineDash([4, 3]);
      ctx1.beginPath(); ctx1.moveTo(mx1(0), r1.top); ctx1.lineTo(mx1(0), r1.bottom); ctx1.stroke();
      ctx1.setLineDash([]);
      for (const sgn of [1, -1]) {
        const px = mx1(sigma), py = my1(sgn * omegaD);
        ctx1.strokeStyle = color; ctx1.lineWidth = 2.8;
        ctx1.beginPath(); ctx1.moveTo(px - 6, py - 6); ctx1.lineTo(px + 6, py + 6); ctx1.moveTo(px + 6, py - 6); ctx1.lineTo(px - 6, py + 6); ctx1.stroke();
      }
    } else {
      const span = Math.min(r1.width, r1.height);
      const x0 = (r1.left + r1.right) / 2, y0 = (r1.top + r1.bottom) / 2;
      const mx1 = linearScale([-1.4, 1.4], [x0 - span / 2, x0 + span / 2]);
      const my1 = linearScale([-1.4, 1.4], [y0 + span / 2, y0 - span / 2]);
      drawGridAndAxes(ctx1, r1, mx1, my1, {
        xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yTicks: [{ value: -1, label: '-j' }, { value: 0, label: '0' }, { value: 1, label: '+j' }],
        yLabel: `z 平面 · |z| = ${zMag.toFixed(3)}`,
      });
      const rx = Math.abs(mx1(1) - mx1(0)), ry = Math.abs(my1(1) - my1(0));
      ctx1.fillStyle = 'rgba(5,150,105,0.08)';
      ctx1.strokeStyle = '#64748b';
      ctx1.lineWidth = 1.6;
      ctx1.setLineDash([4, 3]);
      ctx1.beginPath(); ctx1.ellipse(mx1(0), my1(0), rx, ry, 0, 0, Math.PI * 2); ctx1.fill(); ctx1.stroke();
      ctx1.setLineDash([]);
      for (const sgn of [1, -1]) {
        const zr = zMag * Math.cos(sgn * omegaD * DT);
        const zi = zMag * Math.sin(sgn * omegaD * DT);
        const px = mx1(zr), py = my1(zi);
        ctx1.strokeStyle = color; ctx1.lineWidth = 2.8;
        ctx1.beginPath(); ctx1.moveTo(px - 6, py - 6); ctx1.lineTo(px + 6, py + 6); ctx1.moveTo(px + 6, py - 6); ctx1.lineTo(px - 6, py + 6); ctx1.stroke();
      }
    }

    // 2. 时域冲激响应 + 包络线
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const ymax = Math.max(0.45, ...resp.ys.map(Math.abs), 1 / omegaD) * 1.18;
    const mx2 = linearScale([0, 12], [r2.left, r2.right]);
    const my2 = linearScale([-ymax, ymax], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 6, label: '6 s' }, { value: 12, label: '12 s' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: '冲激响应 h(t) 与包络',
    });
    const envTop = resp.ts.map((t) => Math.min(ymax, Math.exp(sigma * t) / omegaD));
    for (const sign of [-1, 1]) drawCurve(ctx2, resp.ts, envTop.map(v => sign * v), mx2, my2, COLORS.basis, { lineWidth: activeToken === 'sigma' ? 2.8 : 1.4, dashed: true });
    drawCurve(ctx2, resp.ts, resp.ys, mx2, my2, color, { lineWidth: activeToken === 'omega' ? 2.8 : 2.1 });

    // 3. 频域共振峰 |H(jω)|（直观展示 Q 值尖锐度）
    const wFull = c3.parentElement?.clientWidth || width;
    const h3 = 140;
    const ctx3 = setupHiDPICanvas(c3, wFull, h3);
    const r3 = makeRect(wFull, h3, { l: 46, r: 18, t: 26, b: 26 });
    const ws = Array.from({ length: 160 }, (_, i) => (10 * i) / 159);
    const mags = ws.map((w) => {
      const d1 = Math.hypot(sigma, w - omegaD);
      const d2 = Math.hypot(sigma, w + omegaD);
      return Math.min(25, 1 / Math.max(0.04, d1 * d2));
    });
    const peakM = Math.max(0.6, ...mags) * 1.1;
    const mx3 = linearScale([0, 10], [r3.left, r3.right]);
    const my3 = linearScale([0, peakM], [r3.bottom, r3.top]);
    drawGridAndAxes(ctx3, r3, mx3, my3, {
      xTicks: [{ value: 0, label: '0' }, { value: 4.5, label: '4.5' }, { value: 10, label: '10 rad/s' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: sigma < 0 ? '稳态频率响应 |H(jω)|' : '形式值 |H(jω)| · 非衰减系统无稳定的冲激响应积分',
    });
    drawCurve(ctx3, ws, mags, mx3, my3, COLORS.accent, { lineWidth: 2.3 });
  }, [plane, sigma, omegaD, zMag, resp, activeToken, width]);

  return (
    <div className="lab-card" id="u09-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">直接拖拽极点：s 平面 ↔ z 平面单位圆 · 包络与 Q 值共振峰联动</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${plane === 's' ? 'active' : ''}`} onClick={() => setPlane('s')}>s 平面（连续）</button>
            <button type="button" className={`seg-btn ${plane === 'z' ? 'active' : ''}`} onClick={() => setPlane('z')}>z 平面（单位圆）</button>
          </div>
          <button type="button" className="lab-btn" onClick={() => { setSigma(-0.32); setOmegaD(4.5); }}>谐振腔</button>
          <button type="button" className="lab-btn" onClick={() => { setSigma(0); setOmegaD(4.5); }}>振荡器</button>
          <button type="button" className="lab-btn" onClick={() => { setSigma(0.22); setOmegaD(4.5); }}>失稳爆</button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setSigma(-0.14); setOmegaD(5.0); }}>
            高 Q 尖峰谐振
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setSigma(-1.05); setOmegaD(4.2); }}>
            强阻尼速衰
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setSigma(0); setOmegaD(4.5); }}>
            虚轴临界振荡
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setSigma(0.24); setOmegaD(4.5); }}>
            右半平面失稳爆 ⚠
          </button>
        </div>

        <div className="formula-bar">
          <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>极点响应</span>
          <LinkedToken id="sigma" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="\mathrm{e}^{\sigma t}" title="实部 σ 控制衰减/爆炸包络（虚线）" />
          <span>·</span>
          <LinkedToken id="omega" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="\sin(\omega t)/\omega" title="虚部 ω 控制来回振荡快慢" />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>⇒</span>
          <span style={{ fontSize: 13 }}>Δt = {DT} 秒，|z| = e<sup>σΔt</sup> = <strong>{zMag.toFixed(3)}</strong></span>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div className="canvas-frame">
            <canvas
              ref={planeRef}
              style={{ cursor: 'crosshair', touchAction: 'none' }}
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); draggingRef.current = true; updatePole(e.clientX, e.clientY); }}
              onLostPointerCapture={() => { draggingRef.current = false; }}
              onPointerMove={(e) => { if (draggingRef.current) updatePole(e.clientX, e.clientY); }}
            />
          </div>
          <div className="canvas-frame"><canvas ref={respRef} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={freqRef} /></div>

        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">极点实部 σ</div><div className={`metric-val ${sigma < 0 ? 'green' : sigma === 0 ? 'orange' : 'red'}`}>{sigma.toFixed(2)}</div></div>
          <div className="metric-card"><div className="metric-label">品质因数 Q</div><div className="metric-val blue">{sigma > 0 ? '不适用' : Number.isFinite(Q) ? Q.toFixed(1) : '∞'}</div></div>
          <div className="metric-card"><div className="metric-label">自由响应</div><div className={`metric-val ${sigma < 0 ? 'green' : sigma === 0 ? 'orange' : 'red'}`} style={{ fontSize: 15 }}>{sigma < 0 ? '振荡衰减' : sigma === 0 ? '等幅振荡' : '振幅增长'}</div></div>
        </div>

        <div className={`live-narrator-bar${sigma >= 0 ? ' warn' : ''}`}>
          {sigma > 0 ? (
            <>
              <strong>处在右半平面。</strong>实部 σ = +{sigma.toFixed(2)}，|z| = {zMag.toFixed(3)} &gt; 1。线性模型的振幅指数增长。下图仍可计算有理式的大小，但不能把它当作稳定的稳态增益。
            </>
          ) : sigma === 0 ? (
            <>
              <strong>正好落在虚轴。</strong>这对单极点使自由响应等幅，|z| = 1。持续同频驱动却可能产生共振增长。图中为方便阅读，把频率曲线的高度限制为 25。
            </>
          ) : (
            <>
              <strong>冲激引起的振动正在衰减。</strong>σ = {sigma.toFixed(2)}，|z| = {zMag.toFixed(3)} &lt; 1，角频率 ω = {omegaD.toFixed(2)} rad/s。包络在 {(-1 / sigma).toFixed(2)} 秒后降到最初的 1/e。保持 ω 不变，向虚轴移动时衰减变慢。
            </>
          )}
        </div>
      </div>
    </div>
  );
};
