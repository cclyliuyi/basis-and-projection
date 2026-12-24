import React, { useEffect, useRef, useState } from 'react';
import { sincReconstruct } from '../../math/u11';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const AliasingFailureLab: React.FC = () => {
  const [antiAlias, setAntiAlias] = useState<boolean>(false);
  const [Ts, setTs] = useState<number>(0.5);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 190;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const mx = linearScale([-5, 5], [r.left, r.right]);
    const my = linearScale([-1.35, 1.35], [r.bottom, r.top]);
    const rawFn = (t: number) => (t >= 0 ? 0.9 : -0.9);
    // 抗混叠预滤波：用平滑 tanh 切掉无限高频陡峭沿
    const filtFn = (t: number) => 0.9 * Math.tanh(t / Math.max(0.45, Ts * 1.1));
    const sampledFn = antiAlias ? filtFn : rawFn;
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -4, label: '-4' }, { value: 0, label: '0' }, { value: 4, label: '4' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: antiAlias
        ? '已开启抗混叠低通预滤波：跳变变圆滑，重建振铃显著收敛！'
        : '失效测试：未滤波阶跃直接用 sinc 重建 → 永久性振铃混叠！',
    });
    const xs = Array.from({ length: 240 }, (_, i) => -5 + (10 * i) / 239);
    drawCurve(ctx, xs, xs.map(rawFn), mx, my, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctx, xs, xs.map((t) => sincReconstruct(sampledFn, t, Ts, -14, 14)), mx, my, antiAlias ? COLORS.proj : COLORS.error, { lineWidth: 2.3 });
  }, [antiAlias, Ts, width]);

  return (
    <div className="lab-card" id="u11-fail">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">非带限陡峭跳变：开启 vs 关闭“抗混叠低通预滤波”</h4>
        </div>
        <button type="button" className={`lab-btn ${antiAlias ? 'success-active' : 'danger-active'}`} onClick={() => setAntiAlias((v) => !v)}>
          {antiAlias ? '抗混叠预滤波：ON ✓' : '抗混叠预滤波：OFF（振铃！）'}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 230 }}>
            <div className="slider-label"><span>采样间隔 Tₛ</span><span className="slider-value">{Ts.toFixed(2)} s</span></div>
            <input type="range" className="styled-range" min={0.3} max={0.9} step={0.05} value={Ts} onChange={(e) => setTs(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
        <div className="status-banner warn">
          所有真实 ADC 芯片前面都必焊一颗模拟低通滤波器（抗混叠滤波）——先主动舍弃超出 <MathTexPlaceholder /> 的高频尾巴，总比让它折回来污染有用信号强得多！（想不丢信息又少采样？那就得靠 U19 的稀疏压缩感知！）
        </div>
      </div>
    </div>
  );
};

const MathTexPlaceholder: React.FC = () => <span>fₛ/2</span>;
