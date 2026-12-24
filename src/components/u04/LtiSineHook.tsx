import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IMPULSE_META,
  type ImpulseKey,
  type InputWaveKind,
  convolveWaveform,
  freqResponseAt,
  makeImpulseResponse,
} from '../../math/u04';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken, MathTex } from '../MathTex';

const H_LEN = 24;

function evalWave(kind: InputWaveKind, phase: number): number {
  if (kind === 'sine') return Math.cos(phase);
  if (kind === 'square') return Math.sin(phase) >= 0 ? 1 : -1;
  return (2 / Math.PI) * Math.asin(Math.sin(phase));
}

export const LtiSineHook: React.FC = () => {
  const [impulseKey, setImpulseKey] = useState<ImpulseKey>('expDecay');
  const [customH, setCustomH] = useState<number[]>(() => makeImpulseResponse('expDecay', H_LEN));
  const [isCustom, setIsCustom] = useState(false);
  const [waveKind, setWaveKind] = useState<InputWaveKind>('sine');
  const [omega, setOmega] = useState<number>(0.32);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const drawState = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const hRef = useRef<HTMLCanvasElement>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const freqRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const h = customH;
  const H = useMemo(() => freqResponseAt(h, omega), [h, omega]);
  const gain = Math.hypot(H.re, H.im);
  const phaseRad = Math.atan2(H.im, H.re);
  const sim = useMemo(() => convolveWaveform(waveKind, h, omega, 180), [waveKind, h, omega]);

  const freqCurve = useMemo(() => {
    const ws: number[] = [];
    const mags: number[] = [];
    for (let i = 0; i <= 100; i++) {
      const w = (Math.PI * i) / 100;
      const hw = freqResponseAt(h, w);
      ws.push(w);
      mags.push(Math.hypot(hw.re, hw.im));
    }
    return { ws, mags };
  }, [h]);

  const applyPreset = (k: ImpulseKey) => {
    setImpulseKey(k);
    setCustomH(makeImpulseResponse(k, H_LEN));
    setIsCustom(false);
  };

  const paintImpulse = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = hRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const plotL = 40;
    const plotR = rect.width - 12;
    const plotT = 28;
    const plotB = rect.height - 24;
    const idx = Math.round(((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * (H_LEN - 1));
    if (idx < 0 || idx >= H_LEN) return;
    const normY = 1 - (e.clientY - rect.top - plotT) / Math.max(1, plotB - plotT);
    const val = Math.max(-0.5, Math.min(0.8, -0.5 + normY * 1.3));
    setIsCustom(true);
    setCustomH((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  useEffect(() => {
    const c1 = hRef.current;
    const c2 = waveRef.current;
    const c3 = freqRef.current;
    if (!c1 || !c2 || !c3) return;

    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const hSmall = 160;

    // 1. 可手绘冲激响应 h[n]
    const ctx1 = setupHiDPICanvas(c1, wHalf, hSmall);
    const r1 = makeRect(wHalf, hSmall, { l: 40, r: 12, t: 28, b: 24 });
    const mx1 = linearScale([0, H_LEN - 1], [r1.left, r1.right]);
    const my1 = linearScale([-0.5, 0.8], [r1.bottom, r1.top]);
    if (activeToken === 'h') {
      ctx1.fillStyle = 'rgba(217, 119, 6, 0.08)';
      ctx1.fillRect(r1.left, r1.top, r1.width, r1.height);
    }
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 11, label: '11' },
        { value: H_LEN - 1, label: `${H_LEN - 1}` },
      ],
      yTicks: [{ value: -0.4, label: '-0.4' }, { value: 0, label: '0' }, { value: 0.6, label: '0.6' }],
      yLabel: isCustom ? '手绘自定义 h[n]（继续拖改）' : '按住上下涂画系统脾气 h[n]',
    });
    const zy = my1(0);
    ctx1.save();
    ctx1.strokeStyle = COLORS.basis;
    ctx1.fillStyle = COLORS.basis;
    ctx1.lineWidth = 2.2;
    for (let i = 0; i < H_LEN; i++) {
      const px = mx1(i);
      const py = my1(Math.max(-0.5, Math.min(0.8, h[i])));
      ctx1.beginPath();
      ctx1.moveTo(px, zy);
      ctx1.lineTo(px, py);
      ctx1.stroke();
      ctx1.beginPath();
      ctx1.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx1.fill();
    }
    ctx1.restore();

    // 2. 频率响应 |H(e^{jω})|
    const ctx3 = setupHiDPICanvas(c3, wHalf, hSmall);
    const r3 = makeRect(wHalf, hSmall, { l: 40, r: 12, t: 28, b: 24 });
    const maxF = Math.max(1.2, ...freqCurve.mags) * 1.15;
    const mx3 = linearScale([0, Math.PI], [r3.left, r3.right]);
    const my3 = linearScale([0, maxF], [r3.bottom, r3.top]);
    if (activeToken === 'H') {
      ctx3.fillStyle = 'rgba(124, 58, 237, 0.08)';
      ctx3.fillRect(r3.left, r3.top, r3.width, r3.height);
    }
    drawGridAndAxes(ctx3, r3, mx3, my3, {
      xTicks: [
        { value: 0, label: '0' },
        { value: Math.PI / 2, label: 'π/2' },
        { value: Math.PI, label: 'π' },
      ],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: '特征值幅值 |H(eʲω)|（专属放大倍数）',
    });
    drawCurve(ctx3, freqCurve.ws, freqCurve.mags, mx3, my3, COLORS.accent, { lineWidth: activeToken === 'H' ? 3 : 2.2 });
    ctx3.save();
    ctx3.strokeStyle = COLORS.proj;
    ctx3.setLineDash([4, 3]);
    ctx3.beginPath();
    ctx3.moveTo(mx3(omega), r3.top);
    ctx3.lineTo(mx3(omega), r3.bottom);
    ctx3.stroke();
    ctx3.fillStyle = COLORS.proj;
    ctx3.beginPath();
    ctx3.arc(mx3(omega), my3(gain), 5.2, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.restore();

    // 3. 输入 vs 输出波形（自适应视窗 + 640 点高密过采样，避免高频折线锯齿与假拍频）
    const hWave = 170;
    const wFull = c2.parentElement?.clientWidth || width;
    const ctx2 = setupHiDPICanvas(c2, wFull, hWave);
    const r2 = makeRect(wFull, hWave, { l: 44, r: 16, t: 28, b: 26 });
    const tStart = 40;
    const span = Math.min(139, Math.max(24, Math.round((8 * 2 * Math.PI) / Math.max(0.08, omega))));
    const tEnd = tStart + span;
    const samples = 640;
    const ts: number[] = [];
    const denseIn: number[] = [];
    const denseOut: number[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = tStart + (span * i) / samples;
      ts.push(t);
      denseIn.push(evalWave(waveKind, omega * t));
      let acc = 0;
      for (let k = 0; k < h.length; k++) {
        acc += h[k] * evalWave(waveKind, omega * (t - k));
      }
      denseOut.push(acc);
    }
    const maxY = Math.max(1.25, ...denseOut.map(Math.abs)) * 1.15;
    const mx2 = linearScale([tStart, tEnd], [r2.left, r2.right]);
    const my2 = linearScale([-maxY, maxY], [r2.bottom, r2.top]);
    if (activeToken === 'x' || activeToken === 'y') {
      ctx2.fillStyle = activeToken === 'x' ? 'rgba(37, 99, 235, 0.06)' : 'rgba(5, 150, 105, 0.06)';
      ctx2.fillRect(r2.left, r2.top, r2.width, r2.height);
    }
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [
        { value: tStart, label: String(tStart) },
        { value: Math.round((tStart + tEnd) / 2), label: String(Math.round((tStart + tEnd) / 2)) },
        { value: tEnd, label: String(tEnd) },
      ],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel:
        waveKind === 'sine'
          ? `正弦输入(蓝虚) vs 输出(绿实)${span <= 60 ? ' · 圆点为整数采样 n' : ''}：永远还是纯正弦！`
          : `非正弦输入(蓝虚) vs 输出(红实)${span <= 60 ? ' · 圆点为整数采样 n' : ''}：棱角被揉歪变形了！`,
    });
    drawCurve(ctx2, ts, denseIn, mx2, my2, COLORS.signal, { lineWidth: activeToken === 'x' ? 2.8 : 1.7, dashed: true });
    drawCurve(ctx2, ts, denseOut, mx2, my2, waveKind === 'sine' ? COLORS.proj : COLORS.error, { lineWidth: activeToken === 'y' ? 3 : 2.3 });
    if (span <= 60) {
      ctx2.save();
      for (let n = tStart; n <= tEnd; n++) {
        const px = mx2(n);
        ctx2.fillStyle = COLORS.signal;
        ctx2.beginPath();
        ctx2.arc(px, my2(sim.input[n]), 2.4, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.fillStyle = waveKind === 'sine' ? COLORS.proj : COLORS.error;
        ctx2.beginPath();
        ctx2.arc(px, my2(sim.output[n]), 2.4, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.restore();
    }
  }, [h, sim, freqCurve, omega, gain, waveKind, isCustom, activeToken, width]);

  return (
    <div className="lab-card" id="u04-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁与手绘</span>
          <h4 className="lab-title">亲手涂画任意系统 h[n]：对比正弦波 vs 方波/三角波谁不变形</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="y" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="y[n]" title="稳态输出波形" />
          <span>=</span>
          <LinkedToken id="h" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="h[n]" title="手绘系统冲激响应" />
          <span>*</span>
          <LinkedToken id="x" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="x[n]" title="输入波形" />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>⇒ 当输入为复指数：</span>
          <LinkedToken id="H" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="H(\mathrm{e}^{\mathrm{j}\omega})" title="频域特征值放大倍数" />
          <span>·</span>
          <LinkedToken id="x" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="\mathrm{e}^{\mathrm{j}\omega n}" title="平移算子本征函数" />
        </div>

        <div className="lab-controls">
          <div className="seg-group" aria-label="输入波形">
            {([
              ['sine', '正弦波（VIP）'],
              ['square', '方波（会变形）'],
              ['triangle', '三角波（会变形）'],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${waveKind === k ? 'active' : ''}`}
                onClick={() => setWaveKind(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="seg-group" aria-label="冲激响应预设">
            {(Object.keys(IMPULSE_META) as ImpulseKey[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${!isCustom && impulseKey === k ? 'active' : ''}`}
                onClick={() => applyPreset(k)}
              >
                {IMPULSE_META[k].label.split('（')[0]}
              </button>
            ))}
          </div>

          <div className="slider-control" style={{ minWidth: 190 }}>
            <div className="slider-label">
              <span>输入频率 ω</span>
              <span className="slider-value">{omega.toFixed(2)} rad/点</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0.08}
              max={2.2}
              step={0.02}
              value={omega}
              onChange={(e) => setOmega(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div className="canvas-frame">
            <canvas
              ref={hRef}
              style={{ cursor: 'crosshair', touchAction: 'none' }}
              onPointerDown={(e) => {
                drawState.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                paintImpulse(e);
              }}
              onPointerMove={(e) => {
                if (drawState.current) paintImpulse(e);
              }}
              onPointerUp={() => { drawState.current = false; }}
            />
          </div>
          <div className="canvas-frame">
            <canvas ref={freqRef} />
          </div>
        </div>

        <div className="canvas-frame">
          <canvas ref={waveRef} />
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">放大倍数 |H(eʲω)|</div>
            <div className="metric-val blue">{gain.toFixed(3)}×</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">相位延迟 ∠H(eʲω)</div>
            <div className="metric-val orange">{((phaseRad * 180) / Math.PI).toFixed(1)}°</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">波形畸变度（0 = 原样保形）</div>
            <div className={`metric-val ${sim.shapeError < 0.05 ? 'green' : 'red'}`}>
              {(sim.shapeError * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <div className={`status-banner ${waveKind === 'sine' ? 'ok' : 'warn'}`}>
          {waveKind === 'sine' ? (
            <>
              <strong>哪怕你在左上角把 h[n] 乱涂一通</strong>，只要系统是线性时不变的，正弦波出来的畸变度依然几乎是 0%——因为它是平移算子钦点的唯一本征基 <MathTex tex="\mathrm{e}^{\mathrm{j}\omega n}" />！
            </>
          ) : (
            <>
              <strong>抓到变形了！</strong>方波和三角波里面混了多个不同频率的正弦波，各自被系统按不同的倍数和延迟对待，拼回去当然走样——只有单个正弦分量能全身而退！
            </>
          )}
        </div>
      </div>
    </div>
  );
};
