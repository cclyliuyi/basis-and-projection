import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeGramSchmidt2D } from '../../math/contrastLabs';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const GramSchmidtLab: React.FC = () => {
  const [thetaDeg, setThetaDeg] = useState<number>(25);
  const [targetDeg, setTargetDeg] = useState<number>(55);

  const wrapRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const gs = useMemo(() => computeGramSchmidt2D(thetaDeg, targetDeg), [thetaDeg, targetDeg]);

  useEffect(() => {
    const c1 = leftRef.current;
    const c2 = rightRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 250;

    const drawArrow = (
      ctx: CanvasRenderingContext2D,
      ox: number,
      oy: number,
      ex: number,
      ey: number,
      color: string,
      lw: number,
      label?: string,
      dashed = false,
      labelOffset?: [number, number],
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lw;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(ey - oy, ex - ox);
      if (Math.hypot(ex - ox, ey - oy) > 8) {
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 8 * Math.cos(ang - 0.35), ey - 8 * Math.sin(ang - 0.35));
        ctx.lineTo(ex - 8 * Math.cos(ang + 0.35), ey - 8 * Math.sin(ang + 0.35));
        ctx.closePath();
        ctx.fill();
      }
      if (label) {
        ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const dx = labelOffset ? labelOffset[0] : 6;
        const dy = labelOffset ? labelOffset[1] : -6;
        ctx.fillText(label, ex + dx, ey + dy);
      }
      ctx.restore();
    };

    const drawPlaneBase = (ctx: CanvasRenderingContext2D, w: number, title: string) => {
      const cx = w * 0.36;
      const cy = h * 0.72;
      const scale = Math.min(w * 0.33, h * 0.44);
      const px = (x: number) => cx + x * scale;
      const py = (y: number) => cy - y * scale;

      ctx.save();
      ctx.strokeStyle = '#ece9e2';
      ctx.lineWidth = 1;
      for (let g = -1; g <= 2; g += 0.5) {
        ctx.beginPath();
        ctx.moveTo(px(g), 28);
        ctx.lineTo(px(g), h - 14);
        ctx.stroke();
      }
      for (let g = -0.5; g <= 1.5; g += 0.5) {
        ctx.beginPath();
        ctx.moveTo(14, py(g));
        ctx.lineTo(w - 14, py(g));
        ctx.stroke();
      }
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(14, cy);
      ctx.lineTo(w - 14, cy);
      ctx.moveTo(cx, 28);
      ctx.lineTo(cx, h - 14);
      ctx.stroke();

      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, 12, 8);
      ctx.restore();
      return { cx, cy, px, py, scale };
    };

    // 左图：斜基直接做内积（重复记账误差！）
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const p1 = drawPlaneBase(ctx1, wHalf, `① 斜基直接套内积（误差 = ${gs.errNaive.toFixed(3)}）`);
    drawArrow(ctx1, p1.cx, p1.cy, p1.px(gs.v1[0]), p1.py(gs.v1[1]), '#64748b', 2, 'v₁', false, [4, 12]);
    drawArrow(ctx1, p1.cx, p1.cy, p1.px(gs.v2[0]), p1.py(gs.v2[1]), COLORS.basis, 2.2, 'v₂', false, [4, -9]);
    drawArrow(ctx1, p1.cx, p1.cy, p1.px(gs.f[0]), p1.py(gs.f[1]), COLORS.signal, 2.6, '目标 f', false, [-10, -14]);
    drawArrow(
      ctx1,
      p1.cx,
      p1.cy,
      p1.px(gs.fNaive[0]),
      p1.py(gs.fNaive[1]),
      COLORS.error,
      2.6,
      '硬凑和',
      false,
      [6, -4],
    );
    if (gs.errNaive > 0.02) {
      ctx1.save();
      ctx1.strokeStyle = COLORS.error;
      ctx1.setLineDash([4, 3]);
      ctx1.lineWidth = 1.8;
      ctx1.beginPath();
      ctx1.moveTo(p1.px(gs.f[0]), p1.py(gs.f[1]));
      ctx1.lineTo(p1.px(gs.fNaive[0]), p1.py(gs.fNaive[1]));
      ctx1.stroke();
      ctx1.restore();
    }

    // 右图：Gram-Schmidt 减去重叠影子，立刻垂直归零误差！
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const p2 = drawPlaneBase(ctx2, wHalf, `② Gram-Schmidt 减影正交（误差 = ${gs.errOrtho.toFixed(4)}）`);
    // 影子分量 proj(v2 on e1) 与垂线 u2Raw
    ctx2.save();
    ctx2.strokeStyle = 'rgba(217, 119, 6, 0.55)';
    ctx2.setLineDash([4, 3]);
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.moveTo(p2.px(gs.v2[0]), p2.py(gs.v2[1]));
    ctx2.lineTo(p2.px(gs.projOfV2OnE1[0]), p2.py(gs.projOfV2OnE1[1]));
    ctx2.stroke();
    ctx2.restore();
    // 直角记号
    const sq = 9;
    ctx2.save();
    ctx2.strokeStyle = COLORS.proj;
    ctx2.lineWidth = 1.5;
    ctx2.strokeRect(p2.cx, p2.cy - sq, sq, sq);
    ctx2.restore();

    drawArrow(ctx2, p2.cx, p2.cy, p2.px(gs.v2[0]), p2.py(gs.v2[1]), 'rgba(217,119,6,0.45)', 1.8, '原 v₂', true, [6, -6]);
    drawArrow(ctx2, p2.cx, p2.cy, p2.px(gs.e1[0]), p2.py(gs.e1[1]), COLORS.proj, 2.5, 'e₁ = v₁', false, [4, 13]);
    drawArrow(ctx2, p2.cx, p2.cy, p2.px(gs.e2[0]), p2.py(gs.e2[1]), COLORS.proj, 2.5, 'e₂ ⊥ e₁', false, [-54, -4]);
    drawArrow(ctx2, p2.cx, p2.cy, p2.px(gs.f[0]), p2.py(gs.f[1]), COLORS.signal, 3.0, '目标 f', false, [6, -8]);
    drawArrow(ctx2, p2.cx, p2.cy, p2.px(gs.fOrtho[0]), p2.py(gs.fOrtho[1]), COLORS.accent, 1.8, undefined, true);
  }, [gs, width]);

  const badAngle = gs.errNaive > 0.25;
  const illCond = gs.condG > 20;

  return (
    <div className="lab-card" id="u02-gs-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.accent }}>新增对比实验</span>
          <h4 className="lab-title">斜基直接内积 vs Gram-Schmidt 正交化：为什么“减掉影子”就能治好重复记账？</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setThetaDeg(90); setTargetDeg(35); }}>
            夹角 90° 天然正交 ✓
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setThetaDeg(25); setTargetDeg(55); }}>
            夹角 25° 斜基重复记账 ⚠
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setThetaDeg(14); setTargetDeg(55); }}>
            夹角 14° 近平行病态 💥
          </button>
        </div>

        <div className="formula-bar">
          <MathTex tex="\boldsymbol{u}_2 = \boldsymbol{v}_2 - \langle \boldsymbol{v}_2, \boldsymbol{e}_1 \rangle \boldsymbol{e}_1,\quad \boldsymbol{e}_2 = \dfrac{\boldsymbol{u}_2}{\|\boldsymbol{u}_2\|}" />
          <span style={{ color: 'var(--text-muted)', margin: '0 6px' }}>⇒</span>
          <MathTex tex="\langle \boldsymbol{e}_1, \boldsymbol{e}_2 \rangle = 0" />
        </div>

        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>基向量夹角 θ</span><span className="slider-value">{thetaDeg}°</span></div>
            <input type="range" className="styled-range" min={10} max={120} step={1} value={thetaDeg} onChange={(e) => setThetaDeg(parseInt(e.target.value, 10))} />
          </div>
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>目标向量方向 α</span><span className="slider-value">{targetDeg}°</span></div>
            <input type="range" className="styled-range" min={5} max={165} step={1} value={targetDeg} onChange={(e) => setTargetDeg(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={leftRef} /></div>
          <div className="canvas-frame"><canvas ref={rightRef} /></div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">斜基直接内积误差 ‖f − f̂_naive‖</div>
            <div className={`metric-val ${badAngle ? 'red' : 'green'}`}>{gs.errNaive.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Gram-Schmidt 正交误差</div>
            <div className="metric-val green">{gs.errOrtho.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Gram 矩阵条件数 κ(G)</div>
            <div className={`metric-val ${illCond ? 'red' : 'blue'}`}>{gs.condG.toFixed(1)}</div>
          </div>
        </div>

        <div className={`live-narrator-bar${badAngle || illCond ? ' warn' : ''}`}>
          {illCond ? (
            <>
              <strong>实时解说（近平行病态 ⚠）：</strong>两根基向量夹角只剩 <strong>{thetaDeg}°</strong>，
              它们几乎指向同一方向！硬套内积把重叠分量算了两遍，误差高达 <strong>{gs.errNaive.toFixed(3)}</strong>；
              更棘手的是条件数飙到 <strong>κ(G) = {gs.condG.toFixed(1)}</strong>，哪怕微小舍入误差也会被大幅放大——好基的第一铁律是“尽量互相垂直”。
            </>
          ) : badAngle ? (
            <>
              <strong>实时解说（斜基重复记账 ⚠）：</strong>因为 <code>v₁</code> 与 <code>v₂</code> 夹角为 <strong>{thetaDeg}°</strong>（不垂直），
              左图直接做两次内积并相加把共享分量算重了，红箭头明显冲过头（误差 <strong>{gs.errNaive.toFixed(3)}</strong>）。
              右图先把 <code>v₂</code> 在 <code>e₁</code> 上的影子减掉，得到垂直新轴 <code>e₂</code>，投影立刻精准重合（误差 <strong>0.0000</strong>）！
            </>
          ) : (
            <>
              <strong>实时解说（天然正交 ✓）：</strong>当前夹角 <strong>{thetaDeg}°</strong> 接近直角，
              斜基直接内积误差仅 <code>{gs.errNaive.toFixed(4)}</code>、条件数 <code>κ(G) = {gs.condG.toFixed(1)}</code>——
              只有正交时，“各个方向单独算内积”才不会互相干扰、重复记账！
            </>
          )}
        </div>
      </div>
    </div>
  );
};
