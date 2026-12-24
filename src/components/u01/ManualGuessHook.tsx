import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  DEFAULT_DOMAIN,
  MANUAL_HARMONICS,
  OPTIMAL_SQUARE_COEFFS,
  TARGET_FUNCTIONS,
  evalManualSquareApprox,
  manualSquareL2Error,
} from '../../math/u01';
import {
  COLORS,
  PI_TICKS,
  drawCurve,
  drawGridAndAxes,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const INITIAL_COEFFS = [0.7, 0.05, 0.55, -0.2];

export const ManualGuessHook: React.FC = () => {
  const [coeffs, setCoeffs] = useState<number[]>([...INITIAL_COEFFS]);
  const [solvedOnce, setSolvedOnce] = useState(false);
  const animRef = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const l2Err = useMemo(() => manualSquareL2Error(coeffs), [coeffs]);
  const optErr = useMemo(() => manualSquareL2Error(OPTIMAL_SQUARE_COEFFS), []);

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 230;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 44, r: 16, t: 18, b: 30 });
    const mapX = linearScale(DEFAULT_DOMAIN, [rect.left, rect.right]);
    const mapY = linearScale([-1.55, 1.55], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: PI_TICKS,
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: '幅值',
    });

    const N = 360;
    const xs: number[] = [];
    const ysTarget: number[] = [];
    const ysApprox: number[] = [];
    const ysDiff: number[] = [];
    for (let i = 0; i <= N; i++) {
      const x = -Math.PI + (2 * Math.PI * i) / N;
      const t = TARGET_FUNCTIONS.square(x);
      const a = evalManualSquareApprox(coeffs, x);
      xs.push(x);
      ysTarget.push(t);
      ysApprox.push(a);
      ysDiff.push(t - a);
    }

    // 淡红色填充当前误差区间
    ctx.save();
    ctx.fillStyle = 'rgba(220, 38, 38, 0.10)';
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const px = mapX(xs[i]);
      const py = mapY(ysTarget[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = N; i >= 0; i--) {
      ctx.lineTo(mapX(xs[i]), mapY(ysApprox[i]));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawCurve(ctx, xs, ysTarget, mapX, mapY, COLORS.signal, { lineWidth: 2.2 });
    drawCurve(ctx, xs, ysApprox, mapX, mapY, COLORS.basis, { lineWidth: 2.4 });
  }, [coeffs, width]);

  const animateToOptimal = () => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    const startCoeffs = [...coeffs];
    const startTime = performance.now();
    const duration = 680;
    setSolvedOnce(true);

    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / duration);
      // easeOutCubic
      const ease = 1 - Math.pow(1 - raw, 3);
      setCoeffs(startCoeffs.map((s, idx) => s + (OPTIMAL_SQUARE_COEFFS[idx] - s) * ease));
      if (raw < 1) {
        animRef.current = requestAnimationFrame(step);
      } else {
        animRef.current = null;
      }
    };
    animRef.current = requestAnimationFrame(step);
  };

  const reset = () => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    setCoeffs([...INITIAL_COEFFS]);
    setSolvedOnce(false);
  };

  const isCloseToOpt = Math.abs(l2Err - optErr) < 0.015;

  return (
    <div className="lab-card" id="u01-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁实验</span>
          <h4 className="lab-title">不看公式：先凭直觉用 4 个正弦波去“凑”方波</h4>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="lab-btn" onClick={reset}>
            <RotateCcw size={14} /> 重置
          </button>
          <button type="button" className="lab-btn primary" onClick={animateToOptimal}>
            <Sparkles size={14} /> 用正交投影一步求解
          </button>
        </div>
      </div>

      <div className="lab-body">
        <div className="legend-row">
          <span className="legend-item">
            <i className="legend-dot" style={{ background: COLORS.signal }} /> 目标方波 f(x)
          </span>
          <span className="legend-item">
            <i className="legend-dot" style={{ background: COLORS.basis }} /> 你的合成波形
          </span>
          <span className="legend-item">
            <i className="legend-dot" style={{ background: 'rgba(220,38,38,0.35)' }} /> 阴影 = 当前误差
          </span>
        </div>

        <div className="canvas-frame" ref={wrapRef}>
          <canvas ref={canvasRef} />
        </div>

        <div className="metrics-row" style={{ marginBottom: 14 }}>
          <div className="metric-card">
            <div className="metric-label">当前 <MathTex tex="\mathrm{L}^2" /> 误差 ‖f − 合成‖</div>
            <div className={`metric-val ${isCloseToOpt ? 'green' : 'red'}`}>{l2Err.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">前 4 项理论最小误差下限</div>
            <div className="metric-val green">{optErr.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">当前合成公式</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>
              <MathTex
                tex={MANUAL_HARMONICS.map((k, idx) => `${coeffs[idx].toFixed(2)}\\sin(${k === 1 ? '' : k}x)`).join(' + ')}
              />
            </div>
          </div>
        </div>

        <div className="grid-2">
          {MANUAL_HARMONICS.map((k, idx) => (
            <div className="slider-control" key={k}>
              <div className="slider-label">
                <span>
                  b<sub>{k}</sub> · sin({k === 1 ? '' : k}x)
                </span>
                <span className="slider-value">
                  {coeffs[idx].toFixed(3)}
                  {solvedOnce && (
                    <span style={{ color: COLORS.proj, marginLeft: 6, fontSize: 11 }}>
                      (最优 4/{k}π≈{OPTIMAL_SQUARE_COEFFS[idx].toFixed(3)})
                    </span>
                  )}
                </span>
              </div>
              <input
                type="range"
                className="styled-range"
                min={-0.6}
                max={1.8}
                step={0.01}
                value={coeffs[idx]}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCoeffs((prev) => prev.map((c, i) => (i === idx ? val : c)));
                }}
              />
            </div>
          ))}
        </div>

        {solvedOnce && (
          <div className="status-banner ok">
            <strong>奇妙的事实：</strong>这 4 个最优系数并不需要联合调参或搜索——只要分别把方波和每个{' '}
            <MathTex tex="\sin(kx)" /> 单独相乘再积分，互相之间完全零干扰，一步就锁死理论下限{' '}
            <strong>{optErr.toFixed(4)}</strong>。下面我们推导为什么。
          </div>
        )}
      </div>
    </div>
  );
};
