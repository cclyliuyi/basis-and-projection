import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, Pause, Play } from 'lucide-react';
import {
  BasisType,
  DEFAULT_DOMAIN,
  TARGET_FUNCTIONS,
  TARGET_META,
  TargetKey,
  getBasisFunction,
  getBasisSymbol,
  makeFreehandFunction,
  projectOntoBasis,
  squareHarmonicCount,
  measureGibbsOvershoot,
} from '../../math/u01';
import {
  COLORS,
  PI_TICKS,
  drawCurve,
  drawGridAndAxes,
  drawSignedArea,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken, MathTex } from '../MathTex';

type OrthoBasis = Exclude<BasisType, 'hat'>;
type LabTarget = TargetKey | 'freehand';

const FREEHAND_SAMPLES = 241;
const BASIS_OPTIONS: { id: OrthoBasis; label: string }[] = [
  { id: 'fourier', label: '傅里叶基' },
  { id: 'legendre', label: '勒让德多项式' },
  { id: 'haar', label: '哈尔小波基' },
];

export const ProjectionLab: React.FC = () => {
  const [targetKey, setTargetKey] = useState<LabTarget>('square');
  const [basisType, setBasisType] = useState<OrthoBasis>('fourier');
  const [N, setN] = useState<number>(13);
  const [n, setNIdx] = useState<number>(2);
  const [playing, setPlaying] = useState(false);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [freehand, setFreehand] = useState<number[]>(() =>
    Array.from({ length: FREEHAND_SAMPLES }, (_, i) => {
      const x = -Math.PI + (2 * Math.PI * i) / (FREEHAND_SAMPLES - 1);
      return x < -1 ? -0.6 : x < 1 ? 0.9 * Math.sin(x * 1.6) : 0.45;
    }),
  );

  const paintingRef = useRef(false);
  const lastIdxRef = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLCanvasElement>(null);
  const midRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLCanvasElement>(null);
  const reconRef = useRef<HTMLCanvasElement>(null);
  const residRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 880);

  const safeN = Math.min(Math.max(n, 0), N - 1);

  useEffect(() => {
    if (n >= N) setNIdx(N - 1);
  }, [N, n]);

  // 自动逐项播放
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setNIdx((prev) => (prev + 1) % N);
    }, 650);
    return () => window.clearInterval(timer);
  }, [playing, N]);

  const targetFn = useMemo(() => {
    if (targetKey === 'freehand') return makeFreehandFunction(freehand, DEFAULT_DOMAIN);
    return TARGET_FUNCTIONS[targetKey];
  }, [targetKey, freehand]);

  const proj = useMemo(
    () => projectOntoBasis(targetFn, basisType, N, DEFAULT_DOMAIN),
    [targetFn, basisType, N],
  );

  const activePhi = useMemo(() => getBasisFunction(basisType, safeN, N), [basisType, safeN, N]);

  // 采样曲线（复用给各画布）
  const sampled = useMemo(() => {
    const count = 320;
    const xs: number[] = [];
    const fs: number[] = [];
    const ps: number[] = [];
    const prods: number[] = [];
    const recons: number[] = [];
    for (let i = 0; i <= count; i++) {
      const x = -Math.PI + (2 * Math.PI * i) / count;
      const fv = targetFn(x);
      const pv = activePhi(x);
      xs.push(x);
      fs.push(fv);
      ps.push(pv);
      prods.push(fv * pv);
      recons.push(proj.partialSum(x));
    }
    return { xs, fs, ps, prods, recons };
  }, [targetFn, activePhi, proj]);

  // 画布 1：f 与 φ_n 叠加（且支持手绘）
  useEffect(() => {
    const canvas = topRef.current;
    if (!canvas) return;
    const h = 165;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 48, r: 16, t: 16, b: 24 });
    const ymax = Math.max(1.2, ...sampled.fs.map(Math.abs), ...sampled.ps.map(Math.abs)) * 1.15;
    const mapX = linearScale(DEFAULT_DOMAIN, [rect.left, rect.right]);
    const mapY = linearScale([-ymax, ymax], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: PI_TICKS,
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: targetKey === 'freehand' ? '按住鼠标直接绘制 f(x)' : '① 目标函数 f(x) 与基函数 φₙ(x)',
    });

    const fAlpha = activeToken === 'phi' || activeToken === 'prod' ? 0.35 : 1;
    const pAlpha = activeToken === 'f' ? 0.3 : 1;
    drawCurve(ctx, sampled.xs, sampled.fs, mapX, mapY, COLORS.signal, {
      lineWidth: activeToken === 'f' ? 3.2 : 2.2,
      alpha: fAlpha,
    });
    drawCurve(ctx, sampled.xs, sampled.ps, mapX, mapY, COLORS.basis, {
      lineWidth: activeToken === 'phi' ? 3.2 : 1.9,
      alpha: pAlpha,
    });

    if (hoverX !== null && targetKey !== 'freehand') {
      const px = mapX(hoverX);
      ctx.save();
      ctx.strokeStyle = 'rgba(124,58,237,0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, rect.top);
      ctx.lineTo(px, rect.bottom);
      ctx.stroke();
      ctx.restore();
    }
  }, [sampled, width, activeToken, hoverX, targetKey]);

  // 画布 2：乘积 f·φ_n 带符号阴影面积
  useEffect(() => {
    const canvas = midRef.current;
    if (!canvas) return;
    const h = 152;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 48, r: 16, t: 28, b: 24 });
    const ymax = Math.max(0.5, ...sampled.prods.map(Math.abs)) * 1.2;
    const mapX = linearScale(DEFAULT_DOMAIN, [rect.left, rect.right]);
    const mapY = linearScale([-ymax, ymax], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: PI_TICKS,
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `② 乘积 f(x)·φ_${safeN}(x)（绿正红负，净面积 = ${proj.coeffs[safeN].toFixed(4)}）`,
    });

    const emph = activeToken === 'prod' || activeToken === 'coeff';
    drawSignedArea(
      ctx,
      sampled.xs,
      sampled.prods,
      mapX,
      mapY,
      emph ? 'rgba(5, 150, 105, 0.48)' : COLORS.projFill,
      emph ? 'rgba(220, 38, 38, 0.48)' : COLORS.errorFill,
    );
    drawCurve(ctx, sampled.xs, sampled.prods, mapX, mapY, '#334155', {
      lineWidth: emph ? 1.9 : 1.2,
    });
  }, [sampled, width, activeToken, safeN, proj]);

  // 画布 3：可点击系数条形图
  useEffect(() => {
    const canvas = barRef.current;
    if (!canvas) return;
    const h = 128;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 48, r: 16, t: 22, b: 22 });
    const maxAbs = Math.max(0.2, ...proj.coeffs.map(Math.abs)) * 1.15;
    const mapY = linearScale([-maxAbs, maxAbs], [rect.bottom, rect.top]);
    const zy = mapY(0);
    const slotW = rect.width / N;

    ctx.save();
    ctx.strokeStyle = COLORS.grid;
    ctx.beginPath();
    ctx.moveTo(rect.left, rect.top);
    ctx.lineTo(rect.right, rect.top);
    ctx.stroke();

    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath();
    ctx.moveTo(rect.left, zy);
    ctx.lineTo(rect.right, zy);
    ctx.stroke();

    for (let i = 0; i < N; i++) {
      const c = proj.coeffs[i];
      const bx = rect.left + i * slotW + 1.5;
      const bw = Math.max(2, slotW - 3);
      const yVal = mapY(c);
      const topY = Math.min(zy, yVal);
      const barH = Math.max(1.5, Math.abs(zy - yVal));
      const isCurr = i === safeN;
      ctx.fillStyle = isCurr
        ? activeToken === 'coeff'
          ? '#6d28d9'
          : COLORS.accent
        : c >= 0
          ? 'rgba(5,150,105,0.68)'
          : 'rgba(220,38,38,0.58)';
      ctx.fillRect(bx, topY, bw, barH);

      if (isCurr) {
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx - 1, topY - 1, bw + 2, barH + 2);
      }
      if (N <= 21 || i % 2 === 0 || isCurr) {
        ctx.fillStyle = isCurr ? COLORS.accent : COLORS.text;
        ctx.font = isCurr ? 'bold 10px "JetBrains Mono", monospace' : '10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(i), rect.left + (i + 0.5) * slotW, rect.bottom + 5);
      }
    }

    ctx.fillStyle = COLORS.text;
    ctx.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('③ 系数谱 cₙ（点击任意柱子切换到该基函数，紫色 = 当前项）', rect.left, 4);
    ctx.restore();
  }, [proj, N, safeN, width, activeToken]);

  // 画布 4：部分和重建 vs 原函数
  useEffect(() => {
    const canvas = reconRef.current;
    if (!canvas) return;
    const w = reconRef.current.parentElement?.clientWidth || Math.floor(width / 2);
    const h = 214;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const rect = makeRect(w, h, { l: 42, r: 12, t: 36, b: 28 });
    const ymax = Math.max(1.32, ...sampled.fs.map(Math.abs), ...sampled.recons.map(Math.abs)) * 1.18;
    const mapX = linearScale(DEFAULT_DOMAIN, [rect.left, rect.right]);
    const mapY = linearScale([-ymax, ymax], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: PI_TICKS,
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: `部分和 S_${N}(x) vs 原函数 f(x)`,
    });
    drawCurve(ctx, sampled.xs, sampled.fs, mapX, mapY, COLORS.signal, { lineWidth: 2, alpha: 0.78 });
    drawCurve(ctx, sampled.xs, sampled.recons, mapX, mapY, COLORS.error, { lineWidth: 1.9 });

    if (hoverX !== null) {
      const px = mapX(hoverX);
      ctx.save();
      ctx.strokeStyle = 'rgba(124,58,237,0.5)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, rect.top);
      ctx.lineTo(px, rect.bottom);
      ctx.stroke();
      ctx.restore();
    }
  }, [sampled, N, width, hoverX]);

  // 画布 5：残差衰减曲线
  useEffect(() => {
    const canvas = residRef.current;
    if (!canvas) return;
    const w = residRef.current.parentElement?.clientWidth || Math.floor(width / 2);
    const h = 190;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const rect = makeRect(w, h, { l: 46, r: 12, t: 22, b: 28 });
    const maxR = Math.max(0.2, ...proj.residualCurve.map((p) => p.residual)) * 1.12;
    const mapX = linearScale([1, Math.max(2, N)], [rect.left, rect.right]);
    const mapY = linearScale([0, maxR], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: 1, label: '1' },
        { value: Math.ceil(N / 2), label: String(Math.ceil(N / 2)) },
        { value: N, label: String(N) },
      ],
      yTicks: [
        { value: 0, label: '0' },
        { value: maxR / 2, label: (maxR / 2).toFixed(1) },
      ],
      yLabel: '残差范数 ‖f − Sₖ‖ 随项数单调下降',
    });

    const xs = proj.residualCurve.map((p) => p.N);
    const ys = proj.residualCurve.map((p) => p.residual);
    drawCurve(ctx, xs, ys, mapX, mapY, COLORS.proj, { lineWidth: 2.3 });
    ctx.save();
    for (let i = 0; i < xs.length; i++) {
      ctx.fillStyle = i === safeN ? COLORS.accent : COLORS.proj;
      ctx.beginPath();
      ctx.arc(mapX(xs[i]), mapY(ys[i]), i === safeN ? 4.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }, [proj, N, safeN, width]);

  const paintFreehand = useCallback((clientX: number, clientY: number) => {
    const canvas = topRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const plotL = 48;
    const plotR = rect.width - 16;
    const plotT = 16;
    const plotB = rect.height - 24;
    const xNorm = (clientX - rect.left - plotL) / Math.max(1, plotR - plotL);
    const yNorm = 1 - (clientY - rect.top - plotT) / Math.max(1, plotB - plotT);
    const idx = Math.max(0, Math.min(FREEHAND_SAMPLES - 1, Math.round(xNorm * (FREEHAND_SAMPLES - 1))));
    const val = Math.max(-1.25, Math.min(1.25, (yNorm - 0.5) * 2.6));

    setFreehand((prev) => {
      const next = prev.slice();
      const prevIdx = lastIdxRef.current;
      if (prevIdx === null) {
        next[idx] = val;
      } else {
        const lo = Math.min(prevIdx, idx);
        const hi = Math.max(prevIdx, idx);
        const vLo = prevIdx <= idx ? prev[prevIdx] : val;
        const vHi = prevIdx <= idx ? val : prev[prevIdx];
        for (let k = lo; k <= hi; k++) {
          const frac = hi === lo ? 1 : (k - lo) / (hi - lo);
          next[k] = vLo * (1 - frac) + vHi * frac;
        }
      }
      lastIdxRef.current = idx;
      return next;
    });
  }, []);

  useEffect(() => {
    const onUp = () => {
      paintingRef.current = false;
      lastIdxRef.current = null;
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  const handleBarClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const plotL = 48;
    const plotW = Math.max(10, rect.width - 48 - 16);
    const idx = Math.floor(((x - plotL) / plotW) * N);
    if (idx >= 0 && idx < N) setNIdx(idx);
  };

  const handleHoverX = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const plotL = 48;
    const plotW = Math.max(10, rect.width - 48 - 16);
    const t = (e.clientX - rect.left - plotL) / plotW;
    if (t < 0 || t > 1) setHoverX(null);
    else setHoverX(-Math.PI + t * 2 * Math.PI);
  };

  const hoverReadout =
    hoverX !== null
      ? {
          x: hoverX,
          f: targetFn(hoverX),
          s: proj.partialSum(hoverX),
        }
      : null;

  return (
    <div className="lab-card" id="u01-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">函数投影三联实验台：乘起来、求面积、变柱子</h4>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`lab-btn ${playing ? 'active' : ''}`}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? '暂停步进' : '自动逐项步进'}
          </button>
          {targetKey === 'freehand' && (
            <button
              type="button"
              className="lab-btn"
              onClick={() => setFreehand(new Array(FREEHAND_SAMPLES).fill(0))}
            >
              <Eraser size={14} /> 清空画板
            </button>
          )}
        </div>
      </div>

      <div className="lab-body">
        <div className="lab-controls">
          <div className="seg-group" role="tablist" aria-label="目标函数">
            {(Object.keys(TARGET_META) as TargetKey[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${targetKey === k ? 'active' : ''}`}
                onClick={() => setTargetKey(k)}
              >
                {TARGET_META[k].label}
              </button>
            ))}
            <button
              type="button"
              className={`seg-btn ${targetKey === 'freehand' ? 'active' : ''}`}
              onClick={() => setTargetKey('freehand')}
            >
              手绘 f(x)
            </button>
          </div>

          <div className="seg-group" role="tablist" aria-label="基函数">
            {BASIS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`seg-btn ${basisType === opt.id ? 'active' : ''}`}
                onClick={() => setBasisType(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>展开项数 N{targetKey === 'square' && basisType === 'fourier' && `（含 ${squareHarmonicCount(N)} 个非零正弦）`}</span>
              <span className="slider-value">{N}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={1}
              max={41}
              step={1}
              value={N}
              onChange={(e) => setN(parseInt(e.target.value, 10))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setTargetKey('square'); setBasisType('fourier'); setN(3); setNIdx(2); setPlaying(false); }}
          >
            低阶轮廓 N=3
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setTargetKey('square'); setBasisType('fourier'); setN(25); setNIdx(2); setPlaying(false); }}
          >
            高阶 Gibbs 尖角 N=25
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setTargetKey('square'); setBasisType('haar'); setN(2); setNIdx(1); setPlaying(false); }}
          >
            换哈尔小波消尖角
          </button>
        </div>

        {/* 悬停/点击符号联动公式条 */}
        <div className="formula-bar">
          <LinkedToken
            id="coeff"
            activeId={activeToken}
            onActiveChange={setActiveToken}
            tone="accent"
            tex={`c_{${safeN}} = ${proj.coeffs[safeN].toFixed(4)}`}
            title="悬停高亮对应系数柱与阴影面积"
          />
          <MathTex tex="=" />
          <MathTex tex="\int_{-\pi}^{\pi}" />
          <LinkedToken
            id="f"
            activeId={activeToken}
            onActiveChange={setActiveToken}
            tone="signal"
            tex="f(x)"
            title="悬停高亮目标函数曲线"
          />
          <MathTex tex="\cdot" />
          <LinkedToken
            id="phi"
            activeId={activeToken}
            onActiveChange={setActiveToken}
            tone="basis"
            tex={`\\varphi_{${safeN}}(x)`}
            title="悬停高亮当前基函数曲线"
          />
          <MathTex tex="\,\mathrm{d}x" />
          <span style={{ color: '#9ca3af', margin: '0 6px' }}>|</span>
          <LinkedToken
            id="prod"
            activeId={activeToken}
            onActiveChange={setActiveToken}
            tone="proj"
            tex={
              basisType === 'fourier'
                ? safeN === 0
                  ? '\\varphi_0 = 1/\\sqrt{2\\pi}'
                  : `\\varphi_{${safeN}} = ${safeN % 2 === 1 ? '\\cos' : '\\sin'}(${Math.ceil(safeN / 2)}x)/\\sqrt{\\pi}`
                : basisType === 'legendre'
                  ? `\\varphi_{${safeN}} = \\hat{P}_{${safeN}}(x/\\pi)`
                  : `\\varphi_{${safeN}} = ${getBasisSymbol(basisType, safeN).replace('ϕ₀(x)', '\\phi_0(x)').replace('ψ_', '\\psi_')}`
            }
            title="悬停强调乘积面积"
          />
        </div>

        <div ref={wrapRef} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="canvas-frame">
            <canvas
              ref={topRef}
              style={{ cursor: targetKey === 'freehand' ? 'crosshair' : 'default' }}
              onPointerDown={(e) => {
                if (targetKey !== 'freehand') return;
                paintingRef.current = true;
                lastIdxRef.current = null;
                paintFreehand(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (targetKey === 'freehand' && paintingRef.current) {
                  paintFreehand(e.clientX, e.clientY);
                } else if (targetKey !== 'freehand') {
                  handleHoverX(e);
                }
              }}
              onPointerLeave={() => setHoverX(null)}
            />
          </div>

          <div className="canvas-frame">
            <canvas ref={midRef} />
          </div>

          <div className="canvas-frame">
            <canvas
              ref={barRef}
              style={{ cursor: 'pointer' }}
              onClick={handleBarClick}
              title="点击任意柱子切换高亮基函数"
            />
          </div>

          <div className="grid-2" style={{ marginTop: 4 }}>
            <div className="canvas-frame">
              <canvas
                ref={reconRef}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const t = (e.clientX - rect.left - 42) / Math.max(10, rect.width - 54);
                  setHoverX(t >= 0 && t <= 1 ? -Math.PI + t * 2 * Math.PI : null);
                }}
                onMouseLeave={() => setHoverX(null)}
              />
            </div>
            <div className="canvas-frame">
              <canvas ref={residRef} />
            </div>
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">Parseval 能量捕捉率 ∑cₙ² / ‖f‖²</div>
            <div className="metric-val green">{(proj.energyRatio * 100).toFixed(2)}%</div>
            <div className="energy-bar-track">
              <div className="energy-bar-fill" style={{ width: `${proj.energyRatio * 100}%` }} />
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">
              残差范数 ‖f − S<sub>{N}</sub>‖
            </div>
            <div className="metric-val red">{proj.residualNorm.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">
              {hoverReadout ? `光标读数 x = ${hoverReadout.x.toFixed(2)}` : '光标读数（移入画布查看）'}
            </div>
            <div className="metric-val blue" style={{ fontSize: 15 }}>
              {hoverReadout
                ? `f=${hoverReadout.f.toFixed(3)} · S=${hoverReadout.s.toFixed(3)}`
                : `‖f‖² = ${proj.fNormSq.toFixed(3)}`}
            </div>
          </div>
        </div>

        <div
          className={`live-narrator-bar${targetKey === 'square' && basisType === 'fourier' && N >= 3 ? ' warn' : ''}`}
        >
          {targetKey === 'square' && basisType === 'fourier' && N >= 3 ? (
            <>
              <strong>方波的傅里叶投影</strong>　N = {N}，重建能量占 <strong>{(proj.energyRatio * 100).toFixed(2)}%</strong>，
              残差范数 <code>{proj.residualNorm.toFixed(4)}</code>。按解析部分和计算，过冲量占跳变高度的
              <strong> {measureGibbsOvershoot(N).overshootPct.toFixed(2)}%</strong>。换一档比较这两个指标。
              {safeN === 2 && <> 这里第 2 号是单位正弦，乘回原刻度的 sin x 时，系数要除以 √π，约为 {(proj.coeffs[2] / Math.sqrt(Math.PI)).toFixed(4)}。</>}
            </>
          ) : targetKey === 'square' && basisType === 'haar' && proj.residualNorm < 0.05 ? (
            <>
              <strong>实时解说（选对基的威力）：</strong>只用 <strong>N = {N}</strong> 项哈尔小波就抓住了{' '}
              <strong>{(proj.energyRatio * 100).toFixed(2)}%</strong> 能量，残差仅{' '}
              <code>{proj.residualNorm.toFixed(4)}</code>！基函数的“方台阶长相”天生契合方波跳变，零振铃、零尖角。
            </>
          ) : Math.abs(proj.coeffs[safeN]) < 1e-3 ? (
            <>
              <strong>实时解说（正交抵消）：</strong>看画布 ②，绿正面积与红负面积几乎相等，净面积{' '}
              <code>c_{safeN} = {proj.coeffs[safeN].toFixed(4)}</code> ≈ 0——说明目标函数里根本不含第{' '}
              {safeN} 号基的成分！当前总能量捕捉率 <strong>{(proj.energyRatio * 100).toFixed(2)}%</strong>。
            </>
          ) : (
            <>
              <strong>实时解说：</strong>当前选用{' '}
              <strong>{BASIS_OPTIONS.find((b) => b.id === basisType)?.label}</strong>（N = {N}），
              第 {safeN} 项投影系数 <code>c_{safeN} = {proj.coeffs[safeN].toFixed(4)}</code>，
              共捕获 <strong>{(proj.energyRatio * 100).toFixed(2)}%</strong> 能量、残差{' '}
              <code>{proj.residualNorm.toFixed(4)}</code>。试着点「高阶 Gibbs 尖角」与「换哈尔小波消尖角」做横向对比。
            </>
          )}
        </div>

        <p className="hint-text">
          试一试：先选<strong>方波 + 傅里叶基</strong>看偶次项为何全为 0；再切到<strong>哈尔小波基</strong>，只需前 2 项就能让残差归零；
          最后切到<strong>手绘 f(x)</strong>，亲自画一条带跳变的尖峰曲线，看哪种基用更少系数捕捉更多能量。
        </p>
      </div>
    </div>
  );
};
