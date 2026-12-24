import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compareDftVsDct1D, evenOddDecompose } from '../../math/u06';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const N = 32;
const PRESETS = {
  ramp: Array.from({ length: N }, (_, i) => -0.2 + (1.2 * i) / (N - 1)),
  arch: Array.from({ length: N }, (_, i) => 0.1 + 0.85 * Math.sin((Math.PI * (i + 3)) / (N + 2))),
  step: Array.from({ length: N }, (_, i) => (i < 16 ? 0.1 : 0.95)),
};

export const ExtensionCompareHook: React.FC = () => {
  const [sig, setSig] = useState<number[]>(() => [...PRESETS.ramp]);
  const [keepK, setKeepK] = useState<number>(4);
  const [showEvenOdd, setShowEvenOdd] = useState<boolean>(false);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const drawing = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const extRef = useRef<HTMLCanvasElement>(null);
  const recRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const cmp = useMemo(() => compareDftVsDct1D(sig, keepK), [sig, keepK]);
  const eo = useMemo(() => evenOddDecompose(sig), [sig]);

  const paintSignal = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = recRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 42;
    const plotR = rect.width - 12;
    const plotT = 28;
    const plotB = rect.height - 26;
    const idx = Math.round(((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * (N - 1));
    if (idx < 0 || idx >= N) return;
    const normY = 1 - (e.clientY - rect.top - plotT) / Math.max(1, plotB - plotT);
    const val = Math.max(-0.4, Math.min(1.2, -0.4 + normY * 1.6));
    setSig((prev) => {
      const next = [...prev];
      next[idx] = val;
      if (idx > 0) next[idx - 1] = 0.65 * next[idx - 1] + 0.35 * val;
      if (idx < N - 1) next[idx + 1] = 0.65 * next[idx + 1] + 0.35 * val;
      return next;
    });
  };

  useEffect(() => {
    const c1 = extRef.current;
    const c2 = recRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 200;

    // 左图：延拓对比 或 奇偶分解
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    if (showEvenOdd) {
      const xs = sig.map((_, i) => i);
      const mx1 = linearScale([0, N - 1], [r1.left, r1.right]);
      const my1 = linearScale([-0.9, 1.3], [r1.bottom, r1.top]);
      drawGridAndAxes(ctx1, r1, mx1, my1, {
        xTicks: [{ value: 0, label: '0' }, { value: 15.5, label: '镜面' }, { value: 31, label: '31' }],
        yTicks: [{ value: -0.5, label: '-0.5' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: `奇偶分解：偶(绿) + 奇(橙)，内积=${eo.dotEvenOdd.toExponential(0)}`,
      });
      ctx1.strokeStyle = '#cbd5e1';
      ctx1.setLineDash([3, 3]);
      ctx1.beginPath();
      ctx1.moveTo(mx1(15.5), r1.top);
      ctx1.lineTo(mx1(15.5), r1.bottom);
      ctx1.stroke();
      ctx1.setLineDash([]);
      drawCurve(ctx1, xs, eo.even, mx1, my1, COLORS.proj, { lineWidth: activeToken === 'fe' ? 3 : 2.1 });
      drawCurve(ctx1, xs, eo.odd, mx1, my1, COLORS.basis, { lineWidth: activeToken === 'fo' ? 3 : 2.1 });
    } else {
      const periodic = [...sig, ...sig, ...sig];
      const mirrored = [...sig, ...[...sig].reverse(), ...sig];
      const xs = periodic.map((_, i) => i);
      const mx1 = linearScale([0, 95], [r1.left, r1.right]);
      const my1 = linearScale([-0.45, 1.3], [r1.bottom, r1.top]);
      drawGridAndAxes(ctx1, r1, mx1, my1, {
        xTicks: [{ value: 0, label: '0' }, { value: 32, label: '接缝1' }, { value: 64, label: '接缝2' }, { value: 95, label: '95' }],
        yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: '周期硬拼(红:断崖) vs 镜像折返(绿:丝滑)',
      });
      drawCurve(ctx1, xs, periodic, mx1, my1, COLORS.error, { lineWidth: 1.8 });
      drawCurve(ctx1, xs, mirrored, mx1, my1, COLORS.proj, { lineWidth: 2.2 });
    }

    // 右图：可手绘原信号 + 截断重建
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const x2 = sig.map((_, i) => i);
    const mx2 = linearScale([0, 31], [r2.left, r2.right]);
    const my2 = linearScale([-0.45, 1.3], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 16, label: '16' }, { value: 31, label: '31' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `按住涂画原曲线 · 留 ${keepK} 项：DCT(绿) vs DFT(红)`,
    });
    drawCurve(ctx2, x2, sig, mx2, my2, '#64748b', { lineWidth: activeToken === 'f' ? 2.6 : 1.5, dashed: true });
    drawCurve(ctx2, x2, cmp.dftRec, mx2, my2, COLORS.error, { lineWidth: 1.9 });
    drawCurve(ctx2, x2, cmp.dctRec, mx2, my2, COLORS.proj, { lineWidth: 2.3 });
  }, [sig, cmp, eo, keepK, showEvenOdd, activeToken, width]);

  return (
    <div className="lab-card" id="u06-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">手绘与顿悟</span>
          <h4 className="lab-title">亲手涂画任意曲线：为什么 JPEG 偏偏钟情镜像延拓的 DCT？</h4>
        </div>
        <button
          type="button"
          className={`lab-btn ${showEvenOdd ? 'active' : ''}`}
          onClick={() => setShowEvenOdd((v) => !v)}
        >
          {showEvenOdd ? '切回延拓接缝对比' : '查看 f = fₑ + fₒ 奇偶分解'}
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="f" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="f(x)" title="右图手绘原信号" />
          <span>=</span>
          <LinkedToken id="fe" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="f_{\mathrm{e}}(x)" title="偶函数分量（照镜子不变）" />
          <span>+</span>
          <LinkedToken id="fo" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="f_{\mathrm{o}}(x)" title="奇函数分量（照镜子反号）" />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>（内积 = 0，正交劈半！）</span>
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            <button type="button" className="seg-btn" onClick={() => setSig([...PRESETS.ramp])}>斜坡</button>
            <button type="button" className="seg-btn" onClick={() => setSig([...PRESETS.arch])}>弧线</button>
            <button type="button" className="seg-btn" onClick={() => setSig([...PRESETS.step])}>阶跃（振铃）</button>
          </div>
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label">
              <span>只保留能量最大的 K 个系数</span>
              <span className="slider-value">{keepK} / 32</span>
            </div>
            <input type="range" className="styled-range" min={2} max={12} step={1} value={keepK} onChange={(e) => setKeepK(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={extRef} /></div>
          <div className="canvas-frame">
            <canvas
              ref={recRef}
              style={{ cursor: 'crosshair', touchAction: 'none' }}
              onPointerDown={(e) => {
                drawing.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                paintSignal(e);
              }}
              onPointerMove={(e) => { if (drawing.current) paintSignal(e); }}
              onPointerUp={() => { drawing.current = false; }}
            />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">DFT 重建误差 (RMSE)</div>
            <div className="metric-val red">{cmp.dftRmse.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">DCT 重建误差 (RMSE)</div>
            <div className="metric-val green">{cmp.dctRmse.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">DCT 捕捉到的能量</div>
            <div className="metric-val blue">{(cmp.dctEnergyRatio * 100).toFixed(2)}%</div>
          </div>
        </div>

        {(() => {
          const edgeJump = Math.abs(sig[0] - sig[sig.length - 1]);
          const dctWins = cmp.dctRmse < cmp.dftRmse - 1e-5;
          const ratio = cmp.dftRmse / Math.max(1e-6, cmp.dctRmse);
          return (
            <div className={`live-narrator-bar${!showEvenOdd && !dctWins ? ' warn' : ''}`}>
              {showEvenOdd ? (
                <>
                  <strong>实时解说（正交劈半）：</strong>任意信号都能拆成偶分量（绿，照镜子不变）+ 奇分量（橙，照镜子反号），
                  两者内积 = <code>{eo.dotEvenOdd.toExponential(0)}</code> ≈ 0。DCT 只保留“镜像偶延拓”部分，天然消除了周期接缝跳变！
                </>
              ) : dctWins ? (
                <>
                  <strong>实时解说（镜像完胜）：</strong>原曲线首尾落差 <strong>Δ = {edgeJump.toFixed(2)}</strong>。
                  DFT 硬把头尾首尾相接造出“断崖”，只留 <strong>K = {keepK}</strong> 项时误差高达{' '}
                  <code>{cmp.dftRmse.toFixed(4)}</code>；DCT 靠镜像折返抚平接缝，误差仅{' '}
                  <code>{cmp.dctRmse.toFixed(4)}</code>（小了 <strong>{ratio.toFixed(1)}×</strong>）！
                </>
              ) : (
                <>
                  <strong>实时解说（特殊形状）：</strong>当前首尾落差 <strong>Δ = {edgeJump.toFixed(2)}</strong>{' '}
                  {edgeJump < 0.15
                    ? '本身已很接近，所以 DFT 与 DCT 接缝都较平缓；'
                    : '且内部跳变主导了误差，'}
                  此时留 <strong>K = {keepK}</strong> 项下 DCT RMSE = <code>{cmp.dctRmse.toFixed(4)}</code>、
                  DFT RMSE = <code>{cmp.dftRmse.toFixed(4)}</code>。试试点「<strong>斜坡</strong>」看镜像延拓的巨大差距！
                </>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};
