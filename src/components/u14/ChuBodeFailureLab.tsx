import React, { useEffect, useRef, useState } from 'react';
import { chuQMin } from '../../math/u14';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const ChuBodeFailureLab: React.FC = () => {
  const [ka, setKa] = useState<number>(0.8);
  const [activeCheat, setActiveCheat] = useState<boolean>(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const qLimit = chuQMin(ka);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 190;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 48, r: 28, t: 28, b: 28 });
    const kas = Array.from({ length: 80 }, (_, i) => 0.35 + (2.15 * i) / 79);
    const qLog = kas.map((x) => Math.log10(chuQMin(x)));
    const mx = linearScale([0.35, 2.5], [r.left, r.right]);
    const my = linearScale([-0.2, Math.max(...qLog) + 0.15], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0.5, label: '0.5' }, { value: 1.5, label: '1.5' }, { value: 2.5, label: 'ka=2.5' }],
      yTicks: [{ value: 0, label: 'Q=1' }, { value: 1, label: '10' }, { value: 2, label: '100' }],
      yLabel: activeCheat ? '加了有源负电容（非 Foster）→ 突破无源 Chu 墙（需供电+防自激！）' : `无源小天线 Chu 铁壁：ka=${ka.toFixed(2)} ⇒ 最小 Q ≈ ${qLimit.toFixed(1)}`,
    });
    drawCurve(ctx, kas, qLog, mx, my, COLORS.error, { lineWidth: 2.4 });
    if (activeCheat) {
      drawCurve(ctx, kas, qLog.map((v) => Math.max(0.1, v * 0.45)), mx, my, COLORS.proj, { lineWidth: 2.2, dashed: true });
    }
    ctx.fillStyle = activeCheat ? COLORS.proj : COLORS.signal;
    ctx.beginPath(); ctx.arc(mx(ka), my(Math.log10(qLimit) * (activeCheat ? 0.45 : 1)), 5.8, 0, Math.PI * 2); ctx.fill();
  }, [ka, qLimit, activeCheat, width]);

  return (
    <div className="lab-card" id="u14-chu">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效与破局</span>
          <h4 className="lab-title">Chu 小天线极限：为什么手机天线不能做得又像芝麻又超宽带？</h4>
        </div>
        <button type="button" className={`lab-btn ${activeCheat ? 'success-active' : ''}`} onClick={() => setActiveCheat((v) => !v)}>
          {activeCheat ? '关闭有源非 Foster 作弊' : '开启有源非 Foster 破局'}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 250 }}>
            <div className="slider-label"><span>电尺寸 ka（天线越小 ka 越小）</span><span className="slider-value">{ka.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.4} max={2.4} step={0.05} value={ka} onChange={(e) => setKa(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
        <div className="status-banner warn">
          听到有人吹“突破了 Bode–Fano 或 Chu 极限”别急着鼓掌！它一定是偷偷换掉了<strong>“无源、线性、时不变、因果”</strong>里的某一个前提——比如接上电源造出负电感/负电容（有源非 Foster 电路），代价就是功耗、噪声和随时可能自激爆炸！
        </div>
      </div>
    </div>
  );
};
