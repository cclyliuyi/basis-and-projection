import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type RadarWaveKey, computeAmbiguitySurface } from '../../math/u14';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const WAVE_LABELS: Record<RadarWaveKey, string> = {
  rect: '矩形脉冲（十字形）',
  lfm: '线性调频 LFM（斜脊）',
  barker: '巴克码（图钉形）',
};

export const UncertaintyAmbiguityLab: React.FC = () => {
  const [radarKind, setRadarKind] = useState<RadarWaveKey>('lfm');
  const [probe, setProbe] = useState<{ r: number; c: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const ambRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const amb = useMemo(() => computeAmbiguitySurface(radarKind), [radarKind]);

  const handleHover = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = ambRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const padL = 46, padT = 30, padB = 28, padR = 16;
    const pw = rect.width - padL - padR, ph = rect.height - padT - padB;
    const col = Math.floor(((e.clientX - rect.left - padL) / pw) * amb.taus.length);
    const row = amb.nus.length - 1 - Math.floor(((e.clientY - rect.top - padT) / ph) * amb.nus.length);
    if (row >= 0 && row < amb.nus.length && col >= 0 && col < amb.taus.length) setProbe({ r: row, c: col });
    else setProbe(null);
  };

  useEffect(() => {
    const c = ambRef.current;
    if (!c) return;
    const h = 225;
    const ctx = setupHiDPICanvas(c, width, h);
    const padL = 46, padT = 30, padB = 28, padR = 16;
    const pw = width - padL - padR, ph = h - padT - padB;
    const nNu = amb.grid.length, nTau = amb.grid[0].length;
    const cw = pw / nTau, ch = ph / nNu;

    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(`悬停读数：雷达模糊函数 |χ(τ,ν)|² · 总体积恒定 = ${amb.volumeRatio.toFixed(2)} E²（只能挪不能灭！）`, padL, 18);
    for (let r = 0; r < nNu; r++) {
      for (let col = 0; col < nTau; col++) {
        const v = Math.pow(Math.max(0, Math.min(1, amb.grid[r][col])), 0.45);
        const R = Math.round(248 - 170 * v + 120 * v * v);
        const G = Math.round(246 - 190 * v);
        const B = Math.round(242 - 110 * v + 30 * (1 - v));
        ctx.fillStyle = `rgb(${Math.min(255, Math.max(0, R))},${Math.min(255, Math.max(0, G))},${Math.min(255, Math.max(0, B))})`;
        ctx.fillRect(padL + col * cw, padT + (nNu - 1 - r) * ch, cw + 0.6, ch + 0.6);
      }
    }
    if (probe) {
      const px = padL + (probe.c + 0.5) * cw;
      const py = padT + (nNu - 1 - probe.r + 0.5) * ch;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, padT + ph); ctx.moveTo(padL, py); ctx.lineTo(padL + pw, py); ctx.stroke();
    }
    ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(padL, padT, pw, ph);
    ctx.fillStyle = COLORS.text; ctx.font = '10.5px "Inter", sans-serif';
    ctx.fillText('← 距离时延 τ →', padL + pw / 2 - 36, padT + ph + 18);
    ctx.save(); ctx.translate(16, padT + ph / 2 + 24); ctx.rotate(-Math.PI / 2); ctx.fillText('多普勒 ν →', 0, 0); ctx.restore();
  }, [amb, probe, width]);

  return (
    <div className="lab-card" id="u14-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">Woodward 模糊函数体积守恒：想把尖峰削尖，泥沙就会铺到别处！</h4>
        </div>
        <div className="seg-group">
          {(Object.keys(WAVE_LABELS) as RadarWaveKey[]).map((k) => (
            <button key={k} type="button" className={`seg-btn ${radarKind === k ? 'active' : ''}`} onClick={() => setRadarKind(k)}>
              {WAVE_LABELS[k]}
            </button>
          ))}
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setRadarKind('rect'); setProbe({ r: Math.floor(amb.nus.length * 0.5), c: Math.floor(amb.taus.length * 0.65) }); }}>
            矩形脉冲 (十字形)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setRadarKind('lfm'); setProbe({ r: Math.floor(amb.nus.length * 0.68), c: Math.floor(amb.taus.length * 0.68) }); }}>
            LFM 斜脊 (距速耦合)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setRadarKind('barker'); setProbe({ r: Math.floor(amb.nus.length * 0.5), c: Math.floor(amb.taus.length * 0.5) }); }}>
            巴克码图钉 (泥沙铺底)
          </button>
        </div>

        <div className="canvas-frame">
          <canvas ref={ambRef} style={{ cursor: 'crosshair' }} onMouseMove={handleHover} onMouseLeave={() => setProbe(null)} />
        </div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">守恒总体积</div><div className="metric-val green">{amb.volumeRatio.toFixed(2)} E²</div></div>
          <div className="metric-card"><div className="metric-label">十字准星时延 τ</div><div className="metric-val blue">{probe ? `${amb.taus[probe.c]}` : '悬停读取'}</div></div>
          <div className="metric-card"><div className="metric-label">多普勒 ν</div><div className="metric-val orange">{probe ? amb.nus[probe.r].toFixed(2) : '悬停读取'}</div></div>
          <div className="metric-card"><div className="metric-label">模糊能量 |χ|²</div><div className="metric-val">{probe ? amb.grid[probe.r][probe.c].toFixed(3) : '—'}</div></div>
        </div>

        <div className={`live-narrator-bar${radarKind === 'lfm' ? ' warn' : ''}`}>
          <strong>实时解说（体积守恒 = {amb.volumeRatio.toFixed(2)} E²）：</strong>
          {radarKind === 'rect'
            ? '矩形脉冲把模糊能量集中在十字两条线上——脉冲越窄测距越准，但测速立刻变糊；反之亦然！'
            : radarKind === 'lfm'
              ? '线性调频 LFM 把模糊山脉旋转成一条斜脊：中心主瓣又细又尖，但高速运动的多普勒频移会被误读成距离偏移（距速耦合）。'
              : '巴克码把中央做成极尖的“图钉峰”，但被削掉的总体积并没有凭空消失——它均匀摊成了一整片低矮底座“泥沙”！'}
          {probe
            ? ` 当前探针：τ = ${amb.taus[probe.c]}，ν = ${amb.nus[probe.r].toFixed(2)}，|χ|² = ${amb.grid[probe.r][probe.c].toFixed(3)}。`
            : ' 移动鼠标到热力图上读取任意时延-多普勒格子的模糊能量。'}
        </div>
      </div>
    </div>
  );
};
