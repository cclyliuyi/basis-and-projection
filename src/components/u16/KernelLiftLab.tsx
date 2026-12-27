import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  evaluateBoundaryGrid,
  fitKernelRidge,
  generateConcentricData,
  paraboloidLift,
  type RingPoint,
} from '../../math/u16';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const INIT_DATA = generateConcentricData(20, 202616);

export const KernelLiftLab: React.FC = () => {
  const [pts, setPts] = useState<RingPoint[]>(() => INIT_DATA);
  const [addLabel, setAddLabel] = useState<1 | -1>(1);
  const [lift, setLift] = useState<number>(1);
  const [zCut, setZCut] = useState<number>(0.72);
  const [gamma, setGamma] = useState<number>(1.8);
  const [yaw, setYaw] = useState<number>(0.55);
  const [pitch, setPitch] = useState<number>(0.42);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const dragging = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const liftCanvasRef = useRef<HTMLCanvasElement>(null);
  const boundCanvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const lifted = useMemo(() => pts.map(paraboloidLift), [pts]);
  const model = useMemo(() => fitKernelRidge(pts, gamma, 0.06), [pts, gamma]);
  const grid = useMemo(() => evaluateBoundaryGrid(model, 42, 1.65), [model]);
  const accuracy = useMemo(() => (pts.filter((p) => (model.predict(p.x, p.y) >= 0 ? 1 : -1) === p.label).length / pts.length) * 100, [pts, model]);

  // 蓝点必须严格低于切面，红点允许恰好落在切面上。加点后两类高度可能交错。
  const blueMax = Math.max(...lifted.filter(p => p.label === 1).map(p => p.z));
  const redMin = Math.min(...lifted.filter(p => p.label === -1).map(p => p.z));
  const linearSepOk = lift * blueMax < zCut && zCut <= lift * redMin;

  const addSamplePoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = boundCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 38, plotR = rect.width - 14, plotT = 26, plotB = rect.height - 26;
    const x = -1.65 + ((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * 3.3;
    const y = 1.65 - ((e.clientY - rect.top - plotT) / Math.max(1, plotB - plotT)) * 3.3;
    if (Math.abs(x) <= 1.6 && Math.abs(y) <= 1.6) {
      setPts((prev) => [...prev, { x, y, label: addLabel }]);
    }
  };

  useEffect(() => {
    const c1 = liftCanvasRef.current, c2 = boundCanvasRef.current;
    if (!c1 || !c2) return;

    // 1. 2D → 3D 抛物面抬升（可拖拽旋转）
    const w1 = c1.parentElement?.clientWidth || 340, h1 = 270;
    const ctx1 = setupHiDPICanvas(c1, w1, h1);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const scale = Math.min(w1, h1) * 0.30;
    const proj = (x: number, y: number, z: number): [number, number, number] => {
      const zc = z - 0.85 * lift;
      const x1 = x * cy - y * sy, y1 = x * sy + y * cy;
      const y2 = y1 * cp - zc * sp, z2 = y1 * sp + zc * cp;
      const persp = 4.5 / (4.5 - z2 * 0.55);
      return [w1 / 2 + x1 * scale * persp, h1 / 2 - y2 * scale * persp, z2];
    };
    if (lift > 0.05) {
      ctx1.strokeStyle = 'rgba(124, 58, 237, 0.14)'; ctx1.lineWidth = 1;
      for (const r of [0.5, 0.9, 1.3]) {
        ctx1.beginPath();
        for (let k = 0; k <= 32; k++) {
          const a = (2 * Math.PI * k) / 32;
          const x = r * Math.cos(a), y = r * Math.sin(a);
          const [px, py] = proj(x, y, lift * (x * x + y * y));
          if (k === 0) ctx1.moveTo(px, py); else ctx1.lineTo(px, py);
        }
        ctx1.stroke();
      }
    }
    if (lift > 0) {
      const s = 1.45;
      const corners = [proj(-s, -s, zCut), proj(s, -s, zCut), proj(s, s, zCut), proj(-s, s, zCut)];
      ctx1.fillStyle = activeToken === 'plane' ? 'rgba(5,150,105,0.28)' : 'rgba(5,150,105,0.15)';
      ctx1.strokeStyle = 'rgba(5,150,105,0.75)'; ctx1.lineWidth = 1.5;
      ctx1.beginPath(); corners.forEach(([px, py], i) => (i === 0 ? ctx1.moveTo(px, py) : ctx1.lineTo(px, py))); ctx1.closePath(); ctx1.fill(); ctx1.stroke();
    }
    const drawn = lifted.map((p) => { const [px, py, depth] = proj(p.x, p.y, lift * p.z); return { px, py, depth, label: p.label }; }).sort((a, b) => a.depth - b.depth);
    for (const pt of drawn) {
      ctx1.beginPath(); ctx1.arc(pt.px, pt.py, 4.5, 0, Math.PI * 2);
      ctx1.fillStyle = pt.label === 1 ? COLORS.signal : COLORS.error; ctx1.fill();
      ctx1.strokeStyle = '#fff'; ctx1.lineWidth = 1.2; ctx1.stroke();
    }
    ctx1.fillStyle = COLORS.text; ctx1.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx1.fillText(lift === 0 ? '平面投影 · 拖拽旋转' : '拖拽旋转 · 绿色平面是当前门槛', 10, 18);

    // 2. 点击可加点的 RBF 核边界热力图
    const w2 = c2.parentElement?.clientWidth || 340, h2 = 270;
    const ctx2 = setupHiDPICanvas(c2, w2, h2);
    const r2 = makeRect(w2, h2, { l: 38, r: 14, t: 26, b: 26 });
    const N = grid.length, cw = r2.width / N, ch = r2.height / N;
    for (let iy = 0; iy < N; iy++) {
      for (let ix = 0; ix < N; ix++) {
        const v = Math.max(-1, Math.min(1, grid[iy][ix]));
        ctx2.fillStyle = v >= 0 ? `rgba(37,99,235,${0.08 + 0.36 * v})` : `rgba(220,38,38,${0.08 + 0.36 * -v})`;
        ctx2.fillRect(r2.left + ix * cw, r2.top + iy * ch, cw + 0.6, ch + 0.6);
      }
    }
    const mx2 = linearScale([-1.65, 1.65], [r2.left, r2.right]), my2 = linearScale([-1.65, 1.65], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `点击空白加点！（γ=${gamma.toFixed(1)}，准确率 ${accuracy.toFixed(0)}%）`,
      grid: false, zeroLine: false,
    });
    for (const p of pts) {
      ctx2.beginPath(); ctx2.arc(mx2(p.x), my2(p.y), 4.2, 0, Math.PI * 2);
      ctx2.fillStyle = p.label === 1 ? COLORS.signal : COLORS.error; ctx2.fill();
      ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 1.2; ctx2.stroke();
    }
  }, [lift, zCut, gamma, yaw, pitch, lifted, grid, accuracy, pts, activeToken, width]);

  return (
    <div className="lab-card" id="u16-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">3D 抛物面抬升 + 点击热力图动态种样本，看 RBF 核边界实时拐弯！</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`lab-btn ${lift > 0.5 ? 'primary' : ''}`} onClick={() => setLift((v) => (v > 0.5 ? 0 : 1))}>
            {lift > 0.5 ? '拍扁回 2D' : '一键抬升到 3D'}
          </button>
          <button type="button" className="lab-btn" onClick={() => setPts(INIT_DATA)}>重置样本</button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setLift(0); setZCut(0.72); setGamma(1.8); }}>
            回到 2D
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setLift(1); setZCut(0.72); setGamma(1.8); }}>
            在 3D 抛物面上试切
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setLift(1); setZCut(0.72); setGamma(5.5); }}>
            较窄的核 γ=5.5
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setLift(1); setZCut(0.72); setGamma(0.3); }}>
            较宽的核 γ=0.3
          </button>
        </div>

        <div className="formula-bar">
          <LinkedToken id="plane" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="z = s(x_1^2 + x_2^2)" title="s 是当前抬升比例，绿色平面的高度为 z₀" />
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <LinkedToken id="ker" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="k(\boldsymbol{x}_i,\boldsymbol{x})=\mathrm{e}^{-\gamma\|\boldsymbol{x}_i-\boldsymbol{x}\|^2}" title="右图 RBF 核岭回归决策场" />
        </div>

        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 155 }}>
            <div className="slider-label"><span>抬升比例</span><span className="slider-value">{Math.round(lift * 100)}%</span></div>
            <input type="range" className="styled-range" min={0} max={1} step={0.02} value={lift} onChange={(e) => setLift(Number(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 150 }}>
            <div className="slider-label"><span>切刀高度 z₀</span><span className="slider-value">{zCut.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.2} max={1.4} step={0.02} value={zCut} onChange={(e) => setZCut(Number(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 155 }}>
            <div className="slider-label"><span>核参数 γ（越大越窄）</span><span className="slider-value">{gamma.toFixed(1)}</span></div>
            <input type="range" className="styled-range" min={0.2} max={6.0} step={0.1} value={gamma} onChange={(e) => setGamma(Number(e.target.value))} />
          </div>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${addLabel === 1 ? 'active' : ''}`} onClick={() => setAddLabel(1)}>点右图加蓝(+1)</button>
            <button type="button" className={`seg-btn ${addLabel === -1 ? 'active' : ''}`} onClick={() => setAddLabel(-1)}>点右图加红(−1)</button>
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas
              ref={liftCanvasRef}
              style={{ cursor: 'grab', touchAction: 'none' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragging.current = { x: e.clientX, y: e.clientY, yaw, pitch };
              }}
              onPointerMove={(e) => {
                if (!dragging.current) return;
                setYaw(dragging.current.yaw - (e.clientX - dragging.current.x) * 0.01);
                setPitch(Math.max(-0.2, Math.min(1.3, dragging.current.pitch + (e.clientY - dragging.current.y) * 0.01)));
              }}
              onPointerUp={() => { dragging.current = null; }}
              onPointerCancel={() => { dragging.current = null; }}
            />
          </div>
          <div className="canvas-frame">
            <canvas ref={boundCanvasRef} style={{ cursor: 'crosshair' }} onClick={addSamplePoint} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">当前高度与切面</div><div className={`metric-val ${linearSepOk ? 'green' : 'red'}`}>{linearSepOk ? '训练点全对' : '仍有错分'}</div></div>
          <div className="metric-card"><div className="metric-label">RBF 训练准确率</div><div className="metric-val blue">{accuracy.toFixed(0)}%</div></div>
          <div className="metric-card"><div className="metric-label">当前样本总数</div><div className="metric-val">{pts.length} 点</div></div>
        </div>

        <div className={`live-narrator-bar${!linearSepOk || gamma >= 4.5 || gamma <= 0.45 ? ' warn' : ''}`}>
          <strong>比较两种判断。</strong>
          {lift === 0
            ? '所有点都在同一高度。试试增加抬升比例 s，用到圆心的距离给它们排序。'
            : blueMax >= redMin
              ? '至少有一个蓝点到圆心的距离不小于最近的红点。即使再抬高，单靠低处判蓝、高处判红也分不开。'
              : linearSepOk
                ? `最上面的蓝点低于 ${zCut.toFixed(2)}，最下面的红点不低于它。当前切面分对了所有训练点。`
                : '试着让切面高过最高的蓝点，同时不超过最低的红点。若切面调不到那里，再改抬升比例。'}{' '}
          右图 <code>γ = {gamma.toFixed(1)}</code>，训练准确率 <strong>{accuracy.toFixed(0)}%</strong>。
          {gamma >= 4.5
            ? '单个样本的影响范围变小，看看边界在样本之间如何变化。空白处能否判对还需要新样本检验。'
            : gamma <= 0.45
              ? '每个样本影响更远的地方，检查内圈和外圈之间是否还有分界。'
              : '先猜一个空白处会被判成哪一类，记下它的底色。随后点击加点会重新训练模型。'}
        </div>
      </div>
    </div>
  );
};
