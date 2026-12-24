import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type Mat2x2, evdStatus2x2, svdStagePoints } from '../../math/contrastLabs';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

type PresetId = 'sym' | 'shear' | 'rotScale' | 'rank1';

const PRESETS: Record<PresetId, { label: string; A: Mat2x2; tip: string }> = {
  sym: {
    label: '对称拉伸 (EVD=SVD ✓)',
    A: [[1.6, 0.55], [0.55, 1.05]],
    tip: '对称矩阵两边都能正交对角化，EVD 特征轴与 SVD 奇异轴几乎重合。',
  },
  shear: {
    label: '纯剪切 (EVD 缺基, SVD 稳赢！)',
    A: [[1.0, 1.3], [0.0, 1.0]],
    tip: '纯剪切是亏格矩阵，EVD 只剩 1 条特征方向；SVD 依然稳稳给出两套垂直正交基！',
  },
  rotScale: {
    label: '旋转+缩放 (EVD 变复数, SVD 全实数！)',
    A: [[0.85, -1.05], [1.05, 0.85]],
    tip: '旋转矩阵在实数平面没有任何不变直线（EVD 变复数），但 SVD 用纯实数分解一步到位！',
  },
  rank1: {
    label: '降秩压扁 (σ₂=0 塌成直线)',
    A: [[1.2, 0.9], [0.8, 0.6]],
    tip: '矩阵秩为 1，第二奇异值 σ₂ = 0，整张圆盘被压扁成一条过原点的线段！',
  },
};

export const EigVsSvdLab: React.FC = () => {
  const [preset, setPreset] = useState<PresetId>('shear');
  const [stageProgress, setStageProgress] = useState<number>(3);

  const wrapRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const A = PRESETS[preset].A;
  const geom = useMemo(() => svdStagePoints(A, stageProgress, 64), [A, stageProgress]);
  const evd = useMemo(() => evdStatus2x2(A), [A]);

  useEffect(() => {
    const c1 = leftRef.current;
    const c2 = rightRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 250;

    const drawArrow = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      ex: number,
      ey: number,
      color: string,
      lw: number,
      label?: string,
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      const ang = Math.atan2(ey - cy, ex - cx);
      if (Math.hypot(ex - cx, ey - cy) > 8) {
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 7 * Math.cos(ang - 0.35), ey - 7 * Math.sin(ang - 0.35));
        ctx.lineTo(ex - 7 * Math.cos(ang + 0.35), ey - 7 * Math.sin(ang + 0.35));
        ctx.closePath();
        ctx.fill();
      }
      if (label) {
        ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, ex + 5, ey - 5);
      }
      ctx.restore();
    };

    const drawAxes = (ctx: CanvasRenderingContext2D, w: number, title: string) => {
      const cx = w / 2;
      const cy = h / 2 + 8;
      const scale = Math.min(w, h) * 0.23;
      ctx.save();
      ctx.strokeStyle = '#ece9e2';
      ctx.lineWidth = 1;
      for (let g = -2; g <= 2; g++) {
        ctx.beginPath();
        ctx.moveTo(cx + g * scale, 28);
        ctx.lineTo(cx + g * scale, h - 10);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12, cy - g * scale);
        ctx.lineTo(w - 12, cy - g * scale);
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(12, cy);
      ctx.lineTo(w - 12, cy);
      ctx.moveTo(cx, 28);
      ctx.lineTo(cx, h - 10);
      ctx.stroke();

      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, 12, 8);
      ctx.restore();
      return { cx, cy, scale };
    };

    // 左图：SVD 连续三步分解 U Σ V^T
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const p1 = drawAxes(ctx1, wHalf, `① SVD：${geom.stageLabel}`);
    // 淡淡的原单位圆参考
    ctx1.save();
    ctx1.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx1.setLineDash([4, 3]);
    ctx1.beginPath();
    ctx1.arc(p1.cx, p1.cy, p1.scale, 0, Math.PI * 2);
    ctx1.stroke();
    ctx1.restore();

    // 变形后的椭圆轮廓
    ctx1.save();
    ctx1.fillStyle = 'rgba(5, 150, 105, 0.12)';
    ctx1.strokeStyle = COLORS.proj;
    ctx1.lineWidth = 2.2;
    ctx1.beginPath();
    geom.circle.forEach(([x, y], idx) => {
      const px = p1.cx + x * p1.scale;
      const py = p1.cy - y * p1.scale;
      if (idx === 0) ctx1.moveTo(px, py);
      else ctx1.lineTo(px, py);
    });
    ctx1.closePath();
    ctx1.fill();
    ctx1.stroke();
    ctx1.restore();

    // 右角符号（两根奇异轴在所有整数阶段严格保持 90°！）
    drawArrow(
      ctx1,
      p1.cx,
      p1.cy,
      p1.cx + geom.basis1[0] * p1.scale,
      p1.cy - geom.basis1[1] * p1.scale,
      COLORS.signal,
      2.6,
      stageProgress >= 2 ? 'σ₁u₁' : 'v₁',
    );
    drawArrow(
      ctx1,
      p1.cx,
      p1.cy,
      p1.cx + geom.basis2[0] * p1.scale,
      p1.cy - geom.basis2[1] * p1.scale,
      COLORS.basis,
      2.6,
      stageProgress >= 2 ? 'σ₂u₂' : 'v₂',
    );

    // 右图：EVD 实特征方向体检
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const p2 = drawAxes(ctx2, wHalf, `② EVD 特征基体检：${evd.label}`);
    if (evd.kind === 'complex') {
      ctx2.save();
      ctx2.strokeStyle = 'rgba(220,38,38,0.45)';
      ctx2.lineWidth = 2;
      ctx2.setLineDash([4, 3]);
      ctx2.beginPath();
      for (let i = 0; i <= 90; i++) {
        const ang = (i / 90) * Math.PI * 2.2;
        const rr = p2.scale * (0.28 + (i / 90) * 0.95);
        const sx = p2.cx + Math.cos(ang) * rr;
        const sy = p2.cy - Math.sin(ang) * rr;
        if (i === 0) ctx2.moveTo(sx, sy);
        else ctx2.lineTo(sx, sy);
      }
      ctx2.stroke();
      ctx2.fillStyle = COLORS.error;
      ctx2.font = 'bold 12px "Inter", "PingFang SC", sans-serif';
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText('没有不变的实直线（特征值是复数！）', p2.cx, p2.cy);
      ctx2.restore();
    } else if (evd.eigVecs) {
      evd.eigVecs.forEach((ev, idx) => {
        ctx2.save();
        ctx2.strokeStyle = idx === 0 ? 'rgba(5,150,105,0.45)' : 'rgba(217,119,6,0.45)';
        ctx2.setLineDash([5, 4]);
        ctx2.lineWidth = 1.6;
        ctx2.beginPath();
        ctx2.moveTo(p2.cx - ev[0] * p2.scale * 1.9, p2.cy + ev[1] * p2.scale * 1.9);
        ctx2.lineTo(p2.cx + ev[0] * p2.scale * 1.9, p2.cy - ev[1] * p2.scale * 1.9);
        ctx2.stroke();
        ctx2.restore();

        const lam = evd.eigVals ? evd.eigVals[idx] : 1;
        drawArrow(
          ctx2,
          p2.cx,
          p2.cy,
          p2.cx + ev[0] * Math.max(0.25, Math.abs(lam)) * p2.scale * (lam < 0 ? -1 : 1),
          p2.cy - ev[1] * Math.max(0.25, Math.abs(lam)) * p2.scale * (lam < 0 ? -1 : 1),
          idx === 0 ? COLORS.proj : COLORS.basis,
          2.6,
          `e${idx + 1} (λ=${lam.toFixed(2)})`,
        );
      });
      if (evd.kind === 'defective') {
        ctx2.save();
        ctx2.fillStyle = COLORS.error;
        ctx2.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
        ctx2.textAlign = 'center';
        ctx2.textBaseline = 'bottom';
        ctx2.fillText('⚠ 缺了第二根独立实特征向量，无法对角化！', p2.cx, h - 12);
        ctx2.restore();
      }
    }
  }, [geom, evd, stageProgress, width]);

  const cond = geom.svd.s2 > 1e-6 ? (geom.svd.s1 / geom.svd.s2).toFixed(2) : '∞（降秩）';
  const warnEvd = evd.kind === 'defective' || evd.kind === 'complex';

  return (
    <div className="lab-card" id="u10-eig-svd">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.accent }}>新增对比实验</span>
          <h4 className="lab-title">EVD 特征分解 vs SVD 三步几何分解（旋转 Vᵀ → 拉伸 Σ → 旋转 U）</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          {(Object.keys(PRESETS) as PresetId[]).map((id) => (
            <button
              key={id}
              type="button"
              className={`lab-btn ${preset === id ? 'active' : ''}`}
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => setPreset(id)}
            >
              {PRESETS[id].label}
            </button>
          ))}
        </div>

        <div className="formula-bar">
          <MathTex tex={`\\boldsymbol{A} = \\begin{bmatrix}${A[0][0]} & ${A[0][1]}\\\\${A[1][0]} & ${A[1][1]}\\end{bmatrix} = \\boldsymbol{U}\\boldsymbol{\\Sigma}\\boldsymbol{V}^{\\mathrm{T}}`} />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>|</span>
          <span style={{ fontSize: 12.5 }}>不管什么矩阵，两头各自选正交基就永远垂直！</span>
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            {[
              [0, '0 原单位圆'],
              [1, '1 乘 Vᵀ 旋转'],
              [2, '2 乘 Σ 拉伸'],
              [3, '3 乘 U 到位'],
            ].map(([val, lbl]) => (
              <button key={val} type="button" className={`seg-btn ${Math.abs(stageProgress - Number(val)) < 0.05 ? 'active' : ''}`} onClick={() => setStageProgress(Number(val))}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="slider-control" style={{ minWidth: 190 }}>
            <div className="slider-label"><span>连续播放进度</span><span className="slider-value">{stageProgress.toFixed(2)} / 3.00</span></div>
            <input type="range" className="styled-range" min={0} max={3} step={0.05} value={stageProgress} onChange={(e) => setStageProgress(parseFloat(e.target.value))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={leftRef} /></div>
          <div className="canvas-frame"><canvas ref={rightRef} /></div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">奇异值 σ₁, σ₂</div>
            <div className="metric-val blue">{geom.svd.s1.toFixed(2)} , {geom.svd.s2.toFixed(2)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">条件数 σ₁ / σ₂</div>
            <div className={`metric-val ${geom.svd.s2 <= 1e-6 ? 'red' : 'green'}`}>{cond}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">EVD 实特征基状态</div>
            <div className={`metric-val ${warnEvd ? 'red' : 'green'}`} style={{ fontSize: 13.5 }}>
              {evd.kind === 'symmetric'
                ? '正交完备 ✓'
                : evd.kind === 'realNonOrtho'
                  ? `斜交 ${evd.eigAngleDeg?.toFixed(0)}°`
                  : evd.kind === 'defective'
                    ? '亏格缺基 ⚠'
                    : '复共轭无实轴 ⚠'}
            </div>
          </div>
        </div>

        <div className={`live-narrator-bar${warnEvd || geom.svd.s2 <= 1e-6 ? ' warn' : ''}`}>
          <strong>实时解说（{geom.stageLabel}）：</strong>
          {PRESETS[preset].tip} 左图中的蓝、橙两根奇异轴在起点与终点始终严格保持 <strong>90° 正交</strong>；
          拖动「连续播放进度」可慢镜头拆解任何非对称矩阵的“先对齐旋转 → 沿轴缩放 → 再旋到位”三部曲！
        </div>
      </div>
    </div>
  );
};
