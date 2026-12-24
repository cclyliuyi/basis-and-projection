import React, { useEffect, useMemo, useRef, useState } from 'react';
import { globalAveragePool, ropeDotProduct } from '../../math/u18';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const RopeAndGapFailureLab: React.FC = () => {
  const [posM, setPosM] = useState<number>(2);
  const [posN, setPosN] = useState<number>(6);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ropeRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const rope = useMemo(() => ropeDotProduct([1.1, -0.55], [0.45, 1.2], posM, posN, 0.42), [posM, posN]);
  const gapA = globalAveragePool([1, 0, 0, 0]);
  const gapB = globalAveragePool([0, 0, 0, 1]);

  useEffect(() => {
    const c = ropeRef.current;
    if (!c) return;
    const h = 225;
    const ctx = setupHiDPICanvas(c, width, h);
    const rx = width * 0.5, ry = h * 0.56, rad = Math.min(width, h) * 0.34;
    ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(rx, ry, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx - rad - 12, ry); ctx.lineTo(rx + rad + 12, ry); ctx.moveTo(rx, ry - rad - 12); ctx.lineTo(rx, ry + rad + 12); ctx.stroke();

    const drawArrow = (vec: [number, number], color: string, label: string) => {
      const tx = rx + vec[0] * rad * 0.72, ty = ry - vec[1] * rad * 0.72;
      ctx.strokeStyle = color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 11.5px "Inter", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(label, tx, ty - 11);
    };
    drawArrow(rope.qRot, COLORS.signal, `R(mω)q  m=${posM}`);
    drawArrow(rope.kRot, COLORS.basis, `R(nω)k  n=${posN}`);
    ctx.fillStyle = COLORS.textDark; ctx.font = 'bold 12px "Inter", "PingFang SC", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`RoPE 旋转盘：位移差 m−n = ${posM - posN}`, 14, 20);
    ctx.fillStyle = COLORS.proj; ctx.font = 'bold 12.5px "JetBrains Mono", monospace';
    ctx.fillText(`内积 ⟨Rₘq, Rₙk⟩ = ${rope.dot.toFixed(4)}`, 14, 38);
  }, [rope, posM, posN, width]);

  return (
    <div className="lab-card" id="u18-rope-gap">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>旋转群 &amp; 失效</span>
          <h4 className="lab-title">RoPE 相对位置旋转盘 &amp; 过度不变性（GAP 位置盲）红灯</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={() => { setPosM((v) => (v + 2) % 11); setPosN((v) => (v + 2) % 11); }}>
          同步平移 m, n (+2)
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>查询位置 m</span><span className="slider-value">{posM}</span></div><input type="range" className="styled-range" min={0} max={12} step={1} value={posM} onChange={(e) => setPosM(parseInt(e.target.value, 10))} /></div>
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>键位置 n</span><span className="slider-value">{posN}</span></div><input type="range" className="styled-range" min={0} max={12} step={1} value={posN} onChange={(e) => setPosN(parseInt(e.target.value, 10))} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={ropeRef} /></div>
        <div className="status-banner warn">
          <strong>红灯提醒（对称性过度硬焊）：</strong>全局平均池化对 <code>[1,0,0,0]</code> 算出 <strong>{gapA.toFixed(2)}</strong>，对 <code>[0,0,0,1]</code> 也算出 <strong>{gapB.toFixed(2)}</strong>（完全分不清前后顺序！）；同样，识别数字 <code>6</code> 与 <code>9</code> 时若硬焊 180° 旋转不变性就会直接翻车！
        </div>
      </div>
    </div>
  );
};
