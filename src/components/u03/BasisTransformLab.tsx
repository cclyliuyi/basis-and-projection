import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { eigenSymmetric2, matVec2, type Mat2 } from '../../math/u03';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const PRESETS: Record<string, { label: string; mat: Mat2; desc: string }> = {
  ellipse: {
    label: '斜向拉伸',
    mat: [
      [1.8, 0.85],
      [0.85, 1.2],
    ],
    desc: '两个正特征值，空间沿主轴被拉长不同倍数',
  },
  saddle: {
    label: '拉压鞍点',
    mat: [
      [1.2, 1.0],
      [1.0, -0.4],
    ],
    desc: '一正一负特征值：一个方向拉长，垂直方向翻折压缩',
  },
  iso: {
    label: '均匀放大',
    mat: [
      [1.6, 0],
      [0, 1.6],
    ],
    desc: '两个特征值相等，随便哪个方向都只拉长不变向',
  },
};

export const BasisTransformLab: React.FC = () => {
  const [presetKey, setPresetKey] = useState<string>('ellipse');
  const [morph, setMorph] = useState<number>(1.0);
  const animRef = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const A = PRESETS[presetKey].mat;
  const eig = useMemo(() => eigenSymmetric2(A), [A]);

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, []);

  // 插值矩阵 M(t) = (1-t)I + tA
  const M: Mat2 = useMemo(
    () => [
      [1 - morph + morph * A[0][0], morph * A[0][1]],
      [morph * A[1][0], 1 - morph + morph * A[1][1]],
    ],
    [A, morph],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 285;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const cx = width / 2;
    const cy = h / 2;
    const scale = Math.min(width * 0.1, h * 0.22);
    const toPx = (x: number, y: number) => ({ x: cx + x * scale, y: cy - y * scale });

    // 变形后的网格
    ctx.save();
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.16)';
    ctx.lineWidth = 1;
    for (let g = -3; g <= 3; g++) {
      const a1 = matVec2(M, [g, -3]);
      const a2 = matVec2(M, [g, 3]);
      const p1 = toPx(a1[0], a1[1]);
      const p2 = toPx(a2[0], a2[1]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const b1 = matVec2(M, [-3, g]);
      const b2 = matVec2(M, [3, g]);
      const q1 = toPx(b1[0], b1[1]);
      const q2 = toPx(b2[0], b2[1]);
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }

    const drawArrow = (v: readonly [number, number], color: string, lw = 2.6, label?: string) => {
      const o = toPx(0, 0);
      const e = toPx(v[0], v[1]);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      const ang = Math.atan2(e.y - o.y, e.x - o.x);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - 8 * Math.cos(ang - 0.35), e.y - 8 * Math.sin(ang - 0.35));
      ctx.lineTo(e.x - 8 * Math.cos(ang + 0.35), e.y - 8 * Math.sin(ang + 0.35));
      ctx.closePath();
      ctx.fill();
      if (label) {
        ctx.font = 'bold 12px "Inter", sans-serif';
        ctx.fillText(label, e.x + 7, e.y - 4);
      }
    };

    // 特征方向参考无限直线（永远纹丝不动）
    for (const q of [eig.q1, eig.q2]) {
      const s = toPx(-q[0] * 4, -q[1] * 4);
      const e = toPx(q[0] * 4, q[1] * 4);
      ctx.save();
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.35)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.restore();
    }

    // 普通测试向量（位于第四象限，远离特征方向标签）
    const ordinary = matVec2(M, [0.55, -0.78]);
    const mq1 = matVec2(M, eig.q1);
    const mq2 = matVec2(M, eig.q2);

    // 原始普通方向虚线
    const ordRef = toPx(0.55 * 2.1, -0.78 * 2.1);
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ordRef.x, ordRef.y);
    ctx.stroke();
    ctx.setLineDash([]);

    drawArrow(mq1, COLORS.proj, 2.8, `特征方向 1 (λ₁=${eig.lambda1.toFixed(2)})`);
    drawArrow(mq2, COLORS.proj, 2.8, `特征方向 2 (λ₂=${eig.lambda2.toFixed(2)})`);
    drawArrow(ordinary, COLORS.basis, 2.6, '普通向量（会偏转！）');

    ctx.fillStyle = COLORS.text;
    ctx.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(`变形进度 t = ${(morph * 100).toFixed(0)}%（绿虚线是特征方向轨道）`, 14, 20);
    ctx.restore();
  }, [M, eig, width, morph]);

  const playAnim = () => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    const t0 = performance.now();
    const dur = 1100;
    const step = (now: number) => {
      const raw = Math.min(1, (now - t0) / dur);
      const ease = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      setMorph(ease);
      if (raw < 1) animRef.current = requestAnimationFrame(step);
      else animRef.current = null;
    };
    animRef.current = requestAnimationFrame(step);
  };

  return (
    <div className="lab-card" id="u03-transform">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">空间变形动画：看谁被掰歪了，谁原地纹丝不动</h4>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="lab-btn" onClick={() => setMorph(0)}>
            <RotateCcw size={14} /> 复原单位阵
          </button>
          <button type="button" className="lab-btn primary" onClick={playAnim}>
            <Play size={14} /> 播放变形 0 → 1
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setPresetKey('ellipse'); setMorph(1.0); }}>
            斜向拉伸看特征轨
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setPresetKey('saddle'); setMorph(1.0); }}>
            拉压鞍点看翻折
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setPresetKey('ellipse'); setMorph(0.5); }}>
            半程 t=50% 对比偏转
          </button>
        </div>

        <div className="lab-controls">
          <div className="seg-group" role="tablist" aria-label="矩阵预设">
            {Object.keys(PRESETS).map((k) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${presetKey === k ? 'active' : ''}`}
                onClick={() => setPresetKey(k)}
              >
                {PRESETS[k].label}
              </button>
            ))}
          </div>

          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label">
              <span>变形进度 t</span>
              <span className="slider-value">{(morph * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={1}
              step={0.01}
              value={morph}
              onChange={(e) => setMorph(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="canvas-frame">
          <canvas ref={canvasRef} />
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">原基下的矩阵 <MathTex tex="\boldsymbol{A}" /></div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>
              <MathTex tex={`\\begin{bmatrix}${A[0][0]} & ${A[0][1]}\\\\${A[1][0]} & ${A[1][1]}\\end{bmatrix}`} />
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">特征基下的对角阵 <MathTex tex="\boldsymbol{\Lambda}" /></div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>
              <MathTex
                tex={`\\begin{bmatrix}${eig.lambda1.toFixed(2)} & 0\\\\0 & ${eig.lambda2.toFixed(2)}\\end{bmatrix}`}
              />
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">不变量核验（迹 / 行列式）</div>
            <div className="metric-val blue" style={{ fontSize: 14.5 }}>
              tr = {(A[0][0] + A[1][1]).toFixed(2)} · det = {(A[0][0] * A[1][1] - A[0][1] * A[1][0]).toFixed(2)}
            </div>
          </div>
        </div>

        {(() => {
          const orig: readonly [number, number] = [0.55, -0.78];
          const moved = matVec2(M, orig);
          const dot = orig[0] * moved[0] + orig[1] * moved[1];
          const n1 = Math.hypot(orig[0], orig[1]);
          const n2 = Math.hypot(moved[0], moved[1]);
          const deflectDeg = n1 * n2 > 1e-9 ? (Math.acos(Math.max(-1, Math.min(1, dot / (n1 * n2)))) * 180) / Math.PI : 0;
          return (
            <div className={`live-narrator-bar${deflectDeg > 10 ? ' warn' : ''}`}>
              <strong>实时解说（换基消耦合）：</strong>当前变形进度 <strong>{(morph * 100).toFixed(0)}%</strong>，
              橙色普通向量已经偏离原轨道 <strong>{deflectDeg.toFixed(1)}°</strong>，
              而两根绿色特征方向的偏转角永远是 <strong>0.0°</strong>！
              {presetKey === 'iso'
                ? ' 均匀放大矩阵中两个特征值相等，每个方向都是特征方向（偏转 0.0°）。'
                : ` 换到这两根特征基上，原本耦合的矩阵 A 立刻变成对角阵 diag(${eig.lambda1.toFixed(2)}, ${eig.lambda2.toFixed(2)})，迹与行列式始终守恒！`}
            </div>
          );
        })()}

        <p className="hint-text">
          {PRESETS[presetKey].desc}。点<strong>“播放变形”</strong>仔细盯住橙色普通箭头和绿色特征箭头：只有特征方向在变形全程都死守在绿色虚线轨道上，只伸缩、不偏转！
        </p>
      </div>
    </div>
  );
};
