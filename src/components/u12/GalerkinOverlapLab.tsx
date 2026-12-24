import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type GalerkinBasis, galerkinExactSolution, galerkinReconstruct, galerkinSolve1D, getGalerkinBasisFn } from '../../math/u12';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const BASIS_META: Record<GalerkinBasis, { label: string; tag: string }> = {
  hat: { label: '局部帽函数 (FEM)', tag: '三对角稀疏阵' },
  sine: { label: '正弦本征基 (谱方法)', tag: '纯对角阵' },
  legendre: { label: '全局多项式 (似 MoM)', tag: '稠密满阵' },
};

export const GalerkinOverlapLab: React.FC = () => {
  const [basisType, setBasisType] = useState<GalerkinBasis>('hat');
  const [N, setN] = useState<number>(8);
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number }>({ r: 2, c: 3 });
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const matRef = useRef<HTMLCanvasElement>(null);
  const ovRef = useRef<HTMLCanvasElement>(null);
  const solRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const safeR = Math.min(hoverCell.r, N - 1);
  const safeC = Math.min(hoverCell.c, N - 1);
  const solved = useMemo(() => galerkinSolve1D(basisType, N, 1.0), [basisType, N]);

  const sparsityPct = useMemo(() => {
    let zeros = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (Math.abs(solved.A[i][j]) < 1e-6) zeros++;
    return (zeros / (N * N)) * 100;
  }, [solved, N]);

  useEffect(() => {
    const canvas = matRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 260;
    const h = 225;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const padTop = 30;
    const size = Math.min(w - 30, h - padTop - 16);
    const ox = (w - size) / 2, oy = padTop, cell = size / N;
    let maxAbs = 1e-6;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) maxAbs = Math.max(maxAbs, Math.abs(solved.A[i][j]));

    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`悬停看成因：${BASIS_META[basisType].tag}（零元 ${sparsityPct.toFixed(0)}%）`, w / 2, 18);
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = Math.abs(solved.A[r][c]) / maxAbs;
        ctx.fillStyle = v < 1e-6 ? '#f8f7f3' : `rgba(37, 99, 235, ${Math.min(1, 0.16 + v * 0.84).toFixed(3)})`;
        ctx.fillRect(ox + c * cell, oy + r * cell, cell - 0.5, cell - 0.5);
      }
    }
    ctx.strokeStyle = COLORS.accent; ctx.lineWidth = 2.4;
    ctx.strokeRect(ox + safeC * cell, oy + safeR * cell, cell, cell);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, size, size);
  }, [solved, N, basisType, safeR, safeC, sparsityPct, width]);

  useEffect(() => {
    const canvas = ovRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 360;
    const h = 225;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const r = makeRect(w, h, { l: 40, r: 12, t: 30, b: 26 });
    const f1 = getGalerkinBasisFn(basisType, safeR, N);
    const f2 = getGalerkinBasisFn(basisType, safeC, N);
    const xs = Array.from({ length: 180 }, (_, i) => i / 179);
    const y1 = xs.map(f1), y2 = xs.map(f2);
    const ymax = Math.max(0.25, ...y1.map(Math.abs), ...y2.map(Math.abs)) * 1.18;
    const mx = linearScale([0, 1], [r.left, r.right]);
    const my = linearScale([-ymax, ymax], [r.bottom, r.top]);
    const entryVal = solved.A[safeR][safeC];
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `φ_${safeR}(蓝) ∩ φ_${safeC}(橙) · A[${safeR},${safeC}] = ${entryVal.toFixed(3)}`,
    });
    for (let i = 0; i < xs.length - 1; i++) {
      if (Math.abs(y1[i] * y2[i]) > 1e-6) {
        ctx.fillStyle = Math.abs(entryVal) < 1e-6 ? 'rgba(5,150,105,0.12)' : 'rgba(220,38,38,0.16)';
        ctx.fillRect(mx(xs[i]), r.top, mx(xs[i + 1]) - mx(xs[i]) + 0.5, r.height);
      }
    }
    drawCurve(ctx, xs, y1, mx, my, COLORS.signal, { lineWidth: activeToken === 'phi' ? 3 : 2.2 });
    drawCurve(ctx, xs, y2, mx, my, COLORS.basis, { lineWidth: activeToken === 'w' ? 3 : 2.2 });
  }, [basisType, N, safeR, safeC, solved, activeToken, width]);

  useEffect(() => {
    const c1 = solRef.current;
    if (!c1) return;
    const w = c1.parentElement?.clientWidth || width;
    const h = 155;
    const xs = Array.from({ length: 120 }, (_, i) => i / 119);
    const exact = xs.map((x) => galerkinExactSolution(x, 1.0));
    const approx = galerkinReconstruct(basisType, N, solved.coeffs, xs);
    const ymax = Math.max(0.12, ...exact.map(Math.abs), ...approx.map(Math.abs)) * 1.2;
    const ctx1 = setupHiDPICanvas(c1, w, h);
    const r1 = makeRect(w, h, { l: 44, r: 16, t: 28, b: 26 });
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([-0.03, ymax], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `精确解(绿) vs ${BASIS_META[basisType].label}逼近(蓝虚)`,
    });
    drawCurve(ctx1, xs, exact, mx1, my1, COLORS.proj, { lineWidth: 2.2 });
    drawCurve(ctx1, xs, approx, mx1, my1, COLORS.signal, { lineWidth: 1.9, dashed: true });
  }, [basisType, N, solved, width]);

  const handleMatrixHover = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const padTop = 30;
    const size = Math.min(rect.width - 30, rect.height - padTop - 16);
    const ox = (rect.width - size) / 2;
    const c = Math.floor(((e.clientX - rect.left - ox) / size) * N);
    const r = Math.floor(((e.clientY - rect.top - padTop) / size) * N);
    if (r >= 0 && r < N && c >= 0 && c < N) setHoverCell({ r, c });
  };

  return (
    <div className="lab-card" id="u12-galerkin">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">把鼠标滑过矩阵格子：1 秒看懂 FEM 为什么稀疏、MoM 为什么稠密！</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="A" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="A_{ij}" title="左图刚度矩阵中悬停的那个格子" />
          <span>=</span>
          <span>⟨</span>
          <LinkedToken id="phi" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="\mathcal{L}\varphi_j" title="蓝色试探基函数作用算子" />
          <span>,</span>
          <LinkedToken id="w" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="w_i" title="橙色检验基函数（Galerkin 取 w=φ）" />
          <span>⟩</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setBasisType('hat'); setN(8); setHoverCell({ r: 1, c: 5 }); }}>
            FEM 局部帽不重叠 → 0 (稀疏)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setBasisType('hat'); setN(8); setHoverCell({ r: 2, c: 3 }); }}>
            FEM 紧邻帽重叠 → 非零
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setBasisType('sine'); setN(8); setHoverCell({ r: 1, c: 4 }); }}>
            谱方法正弦全局正交 (对角)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setBasisType('legendre'); setN(8); setHoverCell({ r: 1, c: 3 }); }}>
            多项式全局打架 (稠密满阵)
          </button>
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            {(Object.keys(BASIS_META) as GalerkinBasis[]).map((k) => (
              <button key={k} type="button" className={`seg-btn ${basisType === k ? 'active' : ''}`} onClick={() => setBasisType(k)}>
                {BASIS_META[k].label}
              </button>
            ))}
          </div>
          <div className="slider-control" style={{ minWidth: 160 }}>
            <div className="slider-label"><span>基函数个数 N</span><span className="slider-value">{N}</span></div>
            <input type="range" className="styled-range" min={4} max={14} step={1} value={N} onChange={(e) => setN(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div className="canvas-frame"><canvas ref={matRef} style={{ cursor: 'crosshair' }} onMouseMove={handleMatrixHover} onClick={handleMatrixHover} /></div>
          <div className="canvas-frame"><canvas ref={ovRef} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={solRef} /></div>

        <div className={`live-narrator-bar${basisType === 'legendre' ? ' warn' : ''}`}>
          <strong>实时解说（{BASIS_META[basisType].tag}）：</strong>当前探查格子{' '}
          <code>A[{safeR}, {safeC}] = {solved.A[safeR][safeC].toFixed(3)}</code>，整张刚度矩阵的零元素占比高达{' '}
          <strong>{sparsityPct.toFixed(0)}%</strong>！
          {Math.abs(solved.A[safeR][safeC]) < 1e-6
            ? ' 为什么这一格精准为 0？右图蓝、橙两个基函数要么压根没碰面（局部支撑），要么乘积正负相消（全局正交）！'
            : basisType === 'hat'
              ? ' 只有紧挨着的帽函数才会在右图里打架重叠（红阴影区），所以刚度矩阵只有主对角线附近 3 条非零——FEM 解百万网格全靠这份稀疏性！'
              : basisType === 'sine'
                ? ' 正弦基恰好是拉普拉斯算子的本征函数，只有自己跟自己对角格子非零，解方程直接变成一次除法！'
                : ' 全局多项式彼此铺满整个区间又不对算子正交，几乎格格都非零（稠密满阵），规模一大计算量就按 N³ 飙升。'}
        </div>
      </div>
    </div>
  );
};
