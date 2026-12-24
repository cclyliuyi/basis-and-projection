import React, { useEffect, useMemo, useRef, useState } from 'react';
import { waterfilling } from '../../math/u13';
import { COLORS, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

export const WaterfillingMimoLab: React.FC = () => {
  const [gains, setGains] = useState<number[]>([4.0, 2.4, 1.3, 0.55, 0.14]);
  const [power, setPower] = useState<number>(4.0);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const wfRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const wf = useMemo(() => waterfilling(gains, power), [gains, power]);

  useEffect(() => {
    const c = wfRef.current;
    if (!c) return;
    const h = 215;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 50, r: 22, t: 30, b: 30 });
    const maxInv = Math.max(wf.waterLevel, ...gains.map((g) => 1 / Math.max(0.05, g))) * 1.1;
    const my = linearScale([0, maxInv], [r.bottom, r.top]);
    const slotW = r.width / gains.length;

    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(`MIMO 信道注水：容量 = ${wf.capacity.toFixed(2)} bit/s/Hz · 水位 μ = ${wf.waterLevel.toFixed(2)}`, r.left, r.top - 10);

    gains.forEach((g, i) => {
      const floor = 1 / Math.max(0.05, g);
      const bx = r.left + i * slotW + 14;
      const bw = Math.max(20, slotW - 28);
      // 噪声底 1/g_i
      ctx.fillStyle = activeToken === 'g' ? 'rgba(217,119,6,0.38)' : '#cbd5e1';
      ctx.fillRect(bx, my(floor), bw, r.bottom - my(floor));
      // 功率水层 p_i
      if (wf.powers[i] > 0) {
        ctx.fillStyle = activeToken === 'p' ? 'rgba(37,99,235,0.75)' : 'rgba(37,99,235,0.52)';
        ctx.fillRect(bx, my(floor + wf.powers[i]), bw, my(floor) - my(floor + wf.powers[i]));
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${wf.powers[i].toFixed(2)}W`, bx + bw / 2, Math.min(my(floor) - 6, (my(floor) + my(floor + wf.powers[i])) / 2 + 4));
      } else {
        ctx.fillStyle = COLORS.error;
        ctx.font = 'bold 10.5px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('放弃 0W', bx + bw / 2, my(floor) - 6);
      }
      ctx.fillStyle = COLORS.textDark;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`模${i + 1} g=${g.toFixed(1)}`, bx + bw / 2, r.bottom + 16);
    });

    const wy = my(wf.waterLevel);
    ctx.strokeStyle = activeToken === 'mu' ? COLORS.accent : COLORS.signal;
    ctx.lineWidth = activeToken === 'mu' ? 3 : 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath(); ctx.moveTo(r.left, wy); ctx.lineTo(r.right, wy); ctx.stroke();
    ctx.setLineDash([]);
  }, [gains, wf, activeToken, width]);

  return (
    <div className="lab-card" id="u13-waterfill">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">往凹凸杯底倒水：调节每个子信道好坏，看最差通道如何自动断电</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="p" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="p_i^*" title="蓝色水层：分配给第 i 个模式的功率" />
          <span>=</span>
          <span>max( 0,</span>
          <LinkedToken id="mu" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="\mu" title="虚线水位线" />
          <span>−</span>
          <LinkedToken id="g" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="1/g_i" title="灰色台阶：噪声底高度（信道越差台阶越高）" />
          <span>)</span>
        </div>

        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 190 }}>
            <div className="slider-label"><span>总发射功率 P</span><span className="slider-value">{power.toFixed(1)} W</span></div>
            <input type="range" className="styled-range" min={0.5} max={18} step={0.5} value={power} onChange={(e) => setPower(parseFloat(e.target.value))} />
          </div>
          {gains.map((g, i) => (
            <div className="slider-control" key={i} style={{ minWidth: 105 }}>
              <div className="slider-label"><span>模{i + 1} 增益</span><span className="slider-value">{g.toFixed(2)}</span></div>
              <input
                type="range"
                className="styled-range"
                min={0.1}
                max={5.0}
                step={0.1}
                value={g}
                onChange={(e) => setGains((prev) => prev.map((v, idx) => (idx === i ? parseFloat(e.target.value) : v)))}
              />
            </div>
          ))}
        </div>
        <div className="canvas-frame"><canvas ref={wfRef} /></div>
      </div>
    </div>
  );
};
