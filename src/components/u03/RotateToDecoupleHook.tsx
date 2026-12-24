import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import {
  eigenSymmetric2,
  matVec2,
  orthogonalTransform2,
  rotationMatrix2,
  type Mat2,
} from '../../math/u03';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const DEMO_MAT: Mat2 = [
  [2.0, 0.95],
  [0.95, 1.3],
];

export const RotateToDecoupleHook: React.FC = () => {
  const [thetaDeg, setThetaDeg] = useState<number>(8);
  const animRef = useRef<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 460);

  const eig = useMemo(() => eigenSymmetric2(DEMO_MAT), []);
  const theta = (thetaDeg * Math.PI) / 180;
  const Ap = useMemo(() => orthogonalTransform2(DEMO_MAT, theta), [theta]);
  const isDecoupled = Math.abs(Ap[0][1]) < 0.04;

  useEffect(() => {
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || Math.min(width, 460);
    const h = 250;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) * 0.145;
    const toPx = (x: number, y: number) => ({ x: cx + x * scale, y: cy - y * scale });

    // 背景网格
    ctx.save();
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (let v = -4; v <= 4; v++) {
      const p1 = toPx(v, -3.5);
      const p2 = toPx(v, 3.5);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      const q1 = toPx(-4.5, v);
      const q2 = toPx(4.5, v);
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }

    // 原始单位圆（虚线）
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 被 A 拉伸后的椭圆
    ctx.strokeStyle = COLORS.signal;
    ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const ang = (i / 120) * Math.PI * 2;
      const out = matVec2(DEMO_MAT, [Math.cos(ang), Math.sin(ang)]);
      const pt = toPx(out[0], out[1]);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 当前旋转坐标基 q1, q2 与它们被 A 作用后的位置
    const Q = rotationMatrix2(theta);
    const drawVec = (v: readonly [number, number], color: string, lw = 2.5, dashed = false, label?: string) => {
      const o = toPx(0, 0);
      const e = toPx(v[0], v[1]);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(e.y - o.y, e.x - o.x);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - 8 * Math.cos(ang - 0.35), e.y - 8 * Math.sin(ang - 0.35));
      ctx.lineTo(e.x - 8 * Math.cos(ang + 0.35), e.y - 8 * Math.sin(ang + 0.35));
      ctx.closePath();
      ctx.fill();
      if (label) {
        ctx.font = 'bold 11.5px "Inter", sans-serif';
        ctx.fillText(label, e.x + 6, e.y - 4);
      }
      ctx.restore();
    };

    const q1 = [Q[0][0], Q[1][0]] as const;
    const q2 = [Q[0][1], Q[1][1]] as const;
    const Aq1 = matVec2(DEMO_MAT, q1);
    const Aq2 = matVec2(DEMO_MAT, q2);

    // 淡线画旋转后的新坐标轴延伸
    ctx.strokeStyle = isDecoupled ? 'rgba(5, 150, 105, 0.45)' : 'rgba(217, 119, 6, 0.35)';
    ctx.lineWidth = 1.2;
    for (const q of [q1, q2]) {
      const a = toPx(-q[0] * 3.5, -q[1] * 3.5);
      const b = toPx(q[0] * 3.5, q[1] * 3.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    drawVec(q1, isDecoupled ? COLORS.proj : COLORS.basis, 2.2, false, 'q₁');
    drawVec(q2, isDecoupled ? COLORS.proj : COLORS.basis, 2.2, false, 'q₂');
    drawVec(Aq1, COLORS.signal, 2.2, true, 'Aq₁');
    drawVec(Aq2, COLORS.signal, 2.2, true, 'Aq₂');
    ctx.restore();
  }, [theta, isDecoupled, width]);

  const alignToEigen = () => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    const start = thetaDeg;
    const target = (eig.thetaOpt * 180) / Math.PI;
    const t0 = performance.now();
    const dur = 620;
    const tick = (now: number) => {
      const raw = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - raw, 3);
      setThetaDeg(start + (target - start) * ease);
      if (raw < 1) animRef.current = requestAnimationFrame(tick);
      else animRef.current = null;
    };
    animRef.current = requestAnimationFrame(tick);
  };

  return (
    <div className="lab-card" id="u03-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁实验</span>
          <h4 className="lab-title">转正你的歪地图：把坐标轴旋转到椭圆主轴上</h4>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="lab-btn" onClick={() => setThetaDeg(8)}>
            <RotateCcw size={14} /> 重置歪角
          </button>
          <button type="button" className="lab-btn primary" onClick={alignToEigen}>
            <Sparkles size={14} /> 自动对齐主轴
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 260 }}>
            <div className="slider-label">
              <span>坐标轴旋转角 θ</span>
              <span className="slider-value">{thetaDeg.toFixed(1)}°</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-90}
              max={90}
              step={0.5}
              value={thetaDeg}
              onChange={(e) => setThetaDeg(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="canvas-frame">
            <canvas ref={canvasRef} />
          </div>

          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div className="metric-label">新坐标系下的矩阵表示</div>
            <div style={{ fontSize: 16 }}>
              <MathTex tex="\boldsymbol{A}' = \boldsymbol{Q}^{\mathrm{T}}\boldsymbol{A}\boldsymbol{Q} =" />
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                maxWidth: 220,
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                fontSize: 18,
                textAlign: 'center',
              }}
            >
              <div style={{ padding: '10px 6px', borderRadius: 8, background: '#fff', border: '1px solid var(--border)', color: COLORS.signal }}>
                {Ap[0][0].toFixed(3)}
              </div>
              <div
                style={{
                  padding: '10px 6px',
                  borderRadius: 8,
                  background: isDecoupled ? 'rgba(5,150,105,0.14)' : 'rgba(220,38,38,0.12)',
                  border: `1px solid ${isDecoupled ? COLORS.proj : COLORS.error}`,
                  color: isDecoupled ? COLORS.proj : COLORS.error,
                }}
              >
                {Ap[0][1].toFixed(3)}
              </div>
              <div
                style={{
                  padding: '10px 6px',
                  borderRadius: 8,
                  background: isDecoupled ? 'rgba(5,150,105,0.14)' : 'rgba(220,38,38,0.12)',
                  border: `1px solid ${isDecoupled ? COLORS.proj : COLORS.error}`,
                  color: isDecoupled ? COLORS.proj : COLORS.error,
                }}
              >
                {Ap[1][0].toFixed(3)}
              </div>
              <div style={{ padding: '10px 6px', borderRadius: 8, background: '#fff', border: '1px solid var(--border)', color: COLORS.signal }}>
                {Ap[1][1].toFixed(3)}
              </div>
            </div>
            <div className={`status-banner ${isDecoupled ? 'ok' : 'warn'}`} style={{ marginTop: 2 }}>
              {isDecoupled ? (
                <>
                  <strong>解耦成功！</strong>此时 <MathTex tex="\boldsymbol{A}\boldsymbol{q}_i" /> 和 <MathTex tex="\boldsymbol{q}_i" /> 完全重合，两个方向彻底互不打扰，矩阵右上与左下归零。
                </>
              ) : (
                <>
                  右上和左下（红格）不为 0，说明 <MathTex tex="x_1" /> 和 <MathTex tex="x_2" /> 还在互相“串台”。试着拖动 θ 或点“自动对齐主轴”！
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
