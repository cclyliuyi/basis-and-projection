import React, { useEffect, useMemo, useRef, useState } from 'react';
import { degeneracySplitLevels } from '../../math/u07';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const SymmetryBreakingLab: React.FC = () => {
  const [l, setL] = useState<number>(3);
  const [eps, setEps] = useState<number>(0.45);
  const wrapRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const levels = useMemo(() => degeneracySplitLevels(l, l * (l + 1), eps * 2.2), [l, eps]);

  useEffect(() => {
    const c1 = shapeRef.current;
    const c2 = levelRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 320;
    const h = 195;

    // 左：球 → 椭球破缺截面
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const cx = wHalf / 2;
    const cy = h / 2 + 8;
    const r0 = Math.min(wHalf, h) * 0.3;
    ctx1.fillStyle = COLORS.textDark;
    ctx1.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx1.textAlign = 'center';
    ctx1.fillText(eps < 0.02 ? '完美球体（SO(3) 对称完整）' : `椭球形变 / 外场扰动 ε = ${eps.toFixed(2)}`, cx, 18);

    ctx1.save();
    ctx1.strokeStyle = '#cbd5e1';
    ctx1.setLineDash([4, 3]);
    ctx1.beginPath();
    ctx1.arc(cx, cy, r0, 0, Math.PI * 2);
    ctx1.stroke();
    ctx1.setLineDash([]);

    ctx1.fillStyle = eps < 0.02 ? 'rgba(5,150,105,0.16)' : 'rgba(220,38,38,0.15)';
    ctx1.strokeStyle = eps < 0.02 ? COLORS.proj : COLORS.error;
    ctx1.lineWidth = 2.4;
    ctx1.beginPath();
    ctx1.ellipse(cx, cy, r0 * (1 + eps * 0.42), r0 * (1 - eps * 0.32), 0, 0, Math.PI * 2);
    ctx1.fill();
    ctx1.stroke();
    ctx1.restore();

    // 右：能级分裂谱线
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 48, r: 16, t: 28, b: 26 });
    const base = l * (l + 1);
    const span = Math.max(1.8, eps * 2.2 * (l * 0.3 + 0.5));
    const mx2 = linearScale([0, 2], [r2.left, r2.right]);
    const my2 = linearScale([base - span, base + span], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0.45, label: '球对称' }, { value: 1.5, label: '破缺后' }],
      yTicks: [{ value: base, label: `${base}` }],
      yLabel: `l=${l} 的 ${2 * l + 1} 重简并能级分裂（Zeeman / 形变）`,
      zeroLine: false,
    });

    // 左侧简并基准线
    ctx2.strokeStyle = COLORS.proj;
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(mx2(0.18), my2(base));
    ctx2.lineTo(mx2(0.72), my2(base));
    ctx2.stroke();

    // 分裂连线与右侧能级（避免简并或近邻标签重叠）
    const sortedLevels = [...levels].sort((a, b) => a.energy - b.energy);
    let lastLabelY = Infinity;
    sortedLevels.forEach((lv) => {
      const yL = my2(base);
      const yR = my2(lv.energy);
      ctx2.strokeStyle = 'rgba(220, 38, 38, 0.35)';
      ctx2.setLineDash([3, 3]);
      ctx2.lineWidth = 1.2;
      ctx2.beginPath();
      ctx2.moveTo(mx2(0.72), yL);
      ctx2.lineTo(mx2(1.22), yR);
      ctx2.stroke();
      ctx2.setLineDash([]);

      ctx2.strokeStyle = COLORS.error;
      ctx2.lineWidth = 2.2;
      ctx2.beginPath();
      ctx2.moveTo(mx2(1.22), yR);
      ctx2.lineTo(mx2(1.72), yR);
      ctx2.stroke();

      if (eps >= 0.08) {
        const labelY = Math.min(lastLabelY - 12, yR + 3);
        lastLabelY = labelY;
        ctx2.fillStyle = COLORS.textDark;
        ctx2.font = '10px "JetBrains Mono", monospace';
        ctx2.textAlign = 'left';
        ctx2.fillText(`m=${lv.m}`, mx2(1.75), labelY);
      }
    });
    if (eps < 0.08) {
      ctx2.fillStyle = COLORS.proj;
      ctx2.font = 'bold 10.5px "Inter", sans-serif';
      ctx2.textAlign = 'left';
      ctx2.fillText(`m=−${l}..+${l} 重合`, mx2(1.22), my2(base) - 8);
    }
  }, [l, eps, levels, width]);

  return (
    <div className="lab-card" id="u07-break">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">失效实验室</span>
          <h4 className="lab-title">把球压扁或加外磁场：亲眼看 (2l+1) 重简并当场分裂</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="seg-group">
            {[1, 2, 3].map((v) => (
              <button key={v} type="button" className={`seg-btn ${l === v ? 'active' : ''}`} onClick={() => setL(v)}>
                l = {v}（{2 * v + 1} 重）
              </button>
            ))}
          </div>
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label"><span>对称破缺强度 ε</span><span className="slider-value">{eps.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0} max={1} step={0.02} value={eps} onChange={(e) => setEps(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={shapeRef} /></div>
          <div className="canvas-frame"><canvas ref={levelRef} /></div>
        </div>
        <div className="status-banner warn">
          <strong>红灯提醒：</strong>只有完美球对称时，Schur 引理才保证 {2 * l + 1} 个花瓣能量一模一样；一旦形变或加磁场打破对称，能级立刻裂开成 {2 * l + 1} 条——这就是光谱学里著名的 <strong>Zeeman 分裂</strong>，也是天线被压扁后多模谐振频率岔开的根源！
        </div>
      </div>
    </div>
  );
};
