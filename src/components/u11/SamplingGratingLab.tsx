import React, { useEffect, useMemo, useRef, useState } from 'react';
import { aliasFrequency, arrayFactor, hasGratingLobe, sinc, sincReconstruct } from '../../math/u11';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

export const SamplingGratingLab: React.FC = () => {
  const [f0, setF0] = useState<number>(0.72);
  const [dOverLam, setDOverLam] = useState<number>(0.5);
  const [steerDeg, setSteerDeg] = useState<number>(0);
  const [hoverSample, setHoverSample] = useState<number>(2);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLCanvasElement>(null);
  const arrayRef = useRef<HTMLCanvasElement>(null);
  const sincRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const fAlias = aliasFrequency(f0, 1);
  const isAliased = f0 > 0.5;
  const grating = hasGratingLobe(dOverLam, steerDeg);
  const thetas = useMemo(() => Array.from({ length: 361 }, (_, i) => ((i - 180) / 2) * (Math.PI / 180)), []);
  const af = useMemo(() => arrayFactor(8, dOverLam, steerDeg, thetas), [dOverLam, steerDeg, thetas]);

  const probeSample = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = sincRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 44, plotR = rect.width - 14;
    const t = -5 + ((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * 10;
    const n = Math.max(-9, Math.min(9, Math.round(t / 0.5)));
    setHoverSample(n);
  };

  useEffect(() => {
    const c1 = timeRef.current, c2 = arrayRef.current, c3 = sincRef.current;
    if (!c1 || !c2 || !c3) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 190;

    // 左：时间采样混叠
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const mx1 = linearScale([0, 8], [r1.left, r1.right]);
    const my1 = linearScale([-1.3, 1.3], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 4, label: '4' }, { value: 8, label: '8' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: isAliased ? `混叠 · ${f0.toFixed(2)}fs 与 ${fAlias.toFixed(2)}fs` : f0 === .5 ? '临界 · 初相可能丢失' : `带内单音 · f₀=${f0.toFixed(2)}fs`,
    });
    const ts = Array.from({ length: 240 }, (_, i) => (8 * i) / 239);
    drawCurve(ctx1, ts, ts.map((t) => Math.cos(2 * Math.PI * f0 * t)), mx1, my1, COLORS.signal, { lineWidth: 1.7, alpha: 0.65 });
    if (isAliased) drawCurve(ctx1, ts, ts.map((t) => Math.cos(2 * Math.PI * fAlias * t)), mx1, my1, COLORS.error, { lineWidth: 2.1, dashed: true });
    for (let n = 0; n <= 8; n++) {
      ctx1.fillStyle = isAliased ? COLORS.error : COLORS.proj;
      ctx1.beginPath(); ctx1.arc(mx1(n), my1(Math.cos(2 * Math.PI * f0 * n)), 4.6, 0, Math.PI * 2); ctx1.fill();
    }

    // 右：空间阵列栅瓣
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const mx2 = linearScale([-90, 90], [r2.left, r2.right]);
    const my2 = linearScale([0, 1.15], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -90, label: '-90°' }, { value: 0, label: '0°' }, { value: 90, label: '90°' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: grating ? `出现栅瓣！d=${dOverLam.toFixed(2)}λ` : `干净无栅瓣（d=${dOverLam.toFixed(2)}λ）`,
    });
    drawCurve(ctx2, thetas.map((th) => (th * 180) / Math.PI), af, mx2, my2, grating ? COLORS.error : COLORS.proj, { lineWidth: 2.1 });

    // 下：可悬停高亮单朵 sinc 积木
    const h3 = 170;
    const ctx3 = setupHiDPICanvas(c3, width, h3);
    const r3 = makeRect(width, h3, { l: 44, r: 14, t: 28, b: 26 });
    const mx3 = linearScale([-5, 5], [r3.left, r3.right]);
    const my3 = linearScale([-1.35, 1.35], [r3.bottom, r3.top]);
    const fn = (t: number) => Math.sin(0.65 * Math.PI * t);
    const Ts = 0.5;
    drawGridAndAxes(ctx3, r3, mx3, my3, {
      xTicks: [{ value: -4, label: '-4' }, { value: 0, label: '0' }, { value: 4, label: '4' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `悬停查看第 n=${hoverSample} 颗采样点展开的 sinc 积木（权重=${fn(hoverSample * Ts).toFixed(2)}）`,
    });
    const xs = Array.from({ length: 240 }, (_, i) => -5 + (10 * i) / 239);
    drawCurve(ctx3, xs, xs.map(fn), mx3, my3, COLORS.signal, { lineWidth: activeToken === 'f' ? 2.8 : 1.7, dashed: true });
    drawCurve(ctx3, xs, xs.map((t) => sincReconstruct(fn, t, Ts, -14, 14)), mx3, my3, COLORS.proj, { lineWidth: 2.1 });
    drawCurve(ctx3, xs, xs.map((t) => fn(hoverSample * Ts) * sinc((t - hoverSample * Ts) / Ts)), mx3, my3, COLORS.basis, { lineWidth: activeToken === 'sinc' ? 3.2 : 2.3 });
    for (let n = -9; n <= 9; n++) {
      ctx3.fillStyle = n === hoverSample ? COLORS.accent : COLORS.proj;
      ctx3.beginPath(); ctx3.arc(mx3(n * Ts), my3(fn(n * Ts)), n === hoverSample ? 5.6 : 3.2, 0, Math.PI * 2); ctx3.fill();
    }
  }, [f0, fAlias, isAliased, dOverLam, grating, thetas, af, hoverSample, activeToken, width]);

  return (
    <div className="lab-card" id="u11-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">时间混叠 = 空间栅瓣 + 悬停透视单颗采样点的 sinc 基函数</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="f" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="f(t)" title="连续带限信号" />
          <span>=</span>
          <span style={{ color: 'var(--text-muted)' }}>Σ</span>
          <LinkedToken id="coeff" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="f(nT_{\mathrm{s}})" title="紫色高亮采样点就是系数本身！" />
          <span>·</span>
          <LinkedToken id="sinc" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="\mathrm{sinc}((t-nT_{\mathrm{s}})/T_{\mathrm{s}})" title="橙色高亮单朵 sinc 正交基函数" />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setF0(0.28); setDOverLam(0.5); setSteerDeg(0); }}
          >
            安全采样无栅瓣 ✓
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setF0(0.78); setDOverLam(0.5); setSteerDeg(0); }}
          >
            时间混叠假低频 ⚠
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setF0(0.28); setDOverLam(0.95); setSteerDeg(25); }}
          >
            空间栅瓣冒假目标 ⚠
          </button>
        </div>

        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label"><span>信号频率 f₀ / fₛ</span><span className="slider-value">{f0.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.15} max={0.9} step={0.01} value={f0} onChange={(e) => setF0(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control">
            <div className="slider-label"><span>阵元间距 d / λ</span><span className="slider-value">{dOverLam.toFixed(2)} λ</span></div>
            <input type="range" className="styled-range" min={0.35} max={1.25} step={0.02} value={dOverLam} onChange={(e) => setDOverLam(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control">
            <div className="slider-label"><span>波束扫描角 θ₀</span><span className="slider-value">{steerDeg}°</span></div>
            <input type="range" className="styled-range" min={-45} max={45} step={5} value={steerDeg} onChange={(e) => setSteerDeg(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div className="canvas-frame"><canvas ref={timeRef} /></div>
          <div className="canvas-frame"><canvas ref={arrayRef} /></div>
        </div>
        <div className="canvas-frame">
          <canvas ref={sincRef} style={{ cursor: 'crosshair' }} onMouseMove={probeSample} />
        </div>

        <div className={`live-narrator-bar${f0 >= .5 || grating ? ' warn' : ''}`}>
          <strong>实时解说（时空同一条公式）：</strong>
          {isAliased ? (
            <>
              时间端<strong>混叠 ⚠</strong>：<code>f₀ = {f0.toFixed(2)} fₛ &gt; 0.5 fₛ</code>，
              采样点把高频真信号伪装成了 <code>{fAlias.toFixed(2)} fₛ</code> 的假低频！
            </>
          ) : f0 === .5 ? (
            <>时间端在临界点。余弦留下交替的 ±1，同频正弦却每次都读到 0。无法保证恢复任意初相。</>
          ) : (
            <>
              时间端的 <code>f₀ = {f0.toFixed(2)} fₛ &lt; 0.5 fₛ</code>。
              若已知只含这个频带内的单音，可以排除带外替身。
            </>
          )}{' '}
          {grating ? (
            <>
              空间端<strong>出现栅瓣 ⚠</strong>：<code>d = {dOverLam.toFixed(2)}λ</code> 配合扫描{' '}
              <code>{steerDeg}°</code> 满足了 <code>d(1+|sin θ₀|) ≥ λ</code>，雷达方向图冒出了等高的假目标！
            </>
          ) : (
            <>
              空间端<strong>无栅瓣 ✓</strong>：间距 <code>d = {dOverLam.toFixed(2)}λ</code> 足够密，
              扫描到 <code>{steerDeg}°</code> 时只有唯一主瓣。
            </>
          )}{' '}
          在下图中移动鼠标可高亮第 <strong>n = {hoverSample}</strong> 颗采样点展开的 sinc 正交积木。
        </div>
      </div>
    </div>
  );
};
