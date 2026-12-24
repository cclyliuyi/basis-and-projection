import React, { useEffect, useMemo, useRef, useState } from 'react';
import { degeneracySplitLevels, rayleighErrorCurve } from '../../math/u07';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const RayleighConvLab: React.FC = () => {
  const [ka, setKa] = useState<number>(8);
  const [breakStrength, setBreakStrength] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const convRef = useRef<HTMLCanvasElement>(null);
  const splitRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const curve = useMemo(() => rayleighErrorCurve(ka, 0.6, 26), [ka]);
  const levels = useMemo(() => degeneracySplitLevels(3, 5, breakStrength), [breakStrength]);

  useEffect(() => {
    const c1 = convRef.current;
    const c2 = splitRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 195;

    // 左图：平面波展开误差随截断阶数 N
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const mx1 = linearScale([0, 26], [r1.left, r1.right]);
    const my1 = linearScale([0, 2.2], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 10, label: '10' },
        { value: 20, label: '20' },
        { value: 26, label: '26' },
      ],
      yTicks: [
        { value: 0, label: '0' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
      ],
      yLabel: `平面波展开误差 vs 阶数 N（虚线 N = ka = ${ka}）`,
    });
    drawCurve(ctx1, curve.map((p) => p.N), curve.map((p) => p.error), mx1, my1, COLORS.basis, { lineWidth: 2.2 });
    ctx1.save();
    ctx1.strokeStyle = COLORS.accent;
    ctx1.setLineDash([4, 3]);
    ctx1.beginPath();
    ctx1.moveTo(mx1(ka), r1.top);
    ctx1.lineTo(mx1(ka), r1.bottom);
    ctx1.stroke();
    ctx1.restore();

    // 右图：对称破缺导致 (2l+1)=7 重简并分裂
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 44, r: 12, t: 28, b: 26 });
    const mx2 = linearScale([-3.5, 3.5], [r2.left, r2.right]);
    const my2 = linearScale([3.5, 6.5], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [-3, -2, -1, 0, 1, 2, 3].map((v) => ({ value: v, label: `${v}` })),
      yTicks: [
        { value: 4, label: '4' },
        { value: 5, label: '5' },
        { value: 6, label: '6' },
      ],
      yLabel: `失效实验：l=3 的 7 个能级（对称破缺=${breakStrength.toFixed(1)}）`,
    });
    ctx2.save();
    for (const lv of levels) {
      const py = my2(lv.energy);
      ctx2.strokeStyle = breakStrength === 0 ? COLORS.proj : COLORS.error;
      ctx2.lineWidth = 3;
      ctx2.beginPath();
      ctx2.moveTo(mx2(lv.m - 0.35), py);
      ctx2.lineTo(mx2(lv.m + 0.35), py);
      ctx2.stroke();
    }
    ctx2.restore();
  }, [curve, levels, ka, breakStrength, width]);

  return (
    <div className="lab-card" id="u07-rayleigh">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            收敛门槛 &amp; 失效
          </span>
          <h4 className="lab-title">左：N ≳ ka 截断门槛（预告 U13 自由度）；右：打破球对称看简并分裂</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label">
              <span>电尺寸 ka（球半径×波数）</span>
              <span className="slider-value">{ka}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={2}
              max={18}
              step={1}
              value={ka}
              onChange={(e) => setKa(parseInt(e.target.value, 10))}
            />
          </div>
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label">
              <span>外场/形变对称破缺强度</span>
              <span className="slider-value">{breakStrength.toFixed(1)}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={1.2}
              step={0.1}
              value={breakStrength}
              onChange={(e) => setBreakStrength(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas ref={convRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={splitRef} />
          </div>
        </div>

        <div className="status-banner info">
          左图：阶数还没过虚线 <strong>N ≈ ka</strong> 时误差剧烈震荡，一过门槛就像跳崖一样归零——这正是球面辐射自由度约为 <strong>(ka)²</strong> 的来源！
          右图：一旦加了磁场或把球压扁，完美旋转对称被打破，原本叠在同一高度的 7 条能级立刻裂开。
        </div>
      </div>
    </div>
  );
};
