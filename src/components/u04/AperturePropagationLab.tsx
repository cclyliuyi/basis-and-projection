import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { aperturePropagate } from '../../math/u04';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken, MathTex } from '../MathTex';

export const AperturePropagationLab: React.FC = () => {
  const [apertureD, setApertureD] = useState<number>(6);
  const [steerDeg, setSteerDeg] = useState<number>(0);
  const [zLambda, setZLambda] = useState<number>(1.2);
  const [playing, setPlaying] = useState<boolean>(false);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const farRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setZLambda((prev) => {
        const next = prev + dt * 5.2;
        return next > 28 ? 0.1 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const sim = useMemo(
    () => aperturePropagate(apertureD, steerDeg, zLambda, 160),
    [apertureD, steerDeg, zLambda],
  );

  useEffect(() => {
    const c1 = fieldRef.current;
    const c2 = farRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 195;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx1 = linearScale([-12, 12], [r1.left, r1.right]);
    const my1 = linearScale([0, 1.15], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -10, label: '-10λ' }, { value: 0, label: '0' }, { value: 10, label: '10λ' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `距离 z = ${zLambda.toFixed(1)}λ 处场强包络（近→远）`,
    });
    ctx1.save();
    ctx1.fillStyle = activeToken === 'ap' ? 'rgba(217, 119, 6, 0.25)' : 'rgba(217, 119, 6, 0.10)';
    ctx1.fillRect(mx1(-apertureD / 2), r1.top, mx1(apertureD / 2) - mx1(-apertureD / 2), r1.height);
    ctx1.restore();
    drawCurve(ctx1, sim.xs, sim.fieldAmp, mx1, my1, COLORS.signal, { lineWidth: activeToken === 'z' ? 2.8 : 2.1 });

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx2 = linearScale([-80, 80], [r2.left, r2.right]);
    const my2 = linearScale([0, 1.15], [r2.bottom, r2.top]);
    if (activeToken === 'theta') {
      ctx2.fillStyle = 'rgba(124, 58, 237, 0.08)';
      ctx2.fillRect(r2.left, r2.top, r2.width, r2.height);
    }
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -60, label: '-60°' }, { value: 0, label: '0°' }, { value: 60, label: '60°' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `远场方向图 |F(θ)|（指向 ${steerDeg}°）`,
    });
    drawCurve(ctx2, sim.angleDegs, sim.farPatternAmp, mx2, my2, COLORS.basis, { lineWidth: activeToken === 'theta' ? 3 : 2.2 });
    ctx2.save();
    ctx2.strokeStyle = COLORS.accent;
    ctx2.setLineDash([4, 3]);
    ctx2.beginPath();
    ctx2.moveTo(mx2(steerDeg), r2.top);
    ctx2.lineTo(mx2(steerDeg), r2.bottom);
    ctx2.stroke();
    ctx2.restore();
  }, [sim, apertureD, steerDeg, zLambda, activeToken, width]);

  return (
    <div className="lab-card" id="u04-aperture">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">跨域深剖</span>
          <h4 className="lab-title">空间版平移对称：天线口径场 ↔ 远场角谱（可播放传播动画）</h4>
        </div>
        <button
          type="button"
          className={`lab-btn ${playing ? 'active' : 'primary'}`}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? <><Pause size={14} /> 暂停传播</> : <><Play size={14} /> 播放近→远场动画</>}
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="ap" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="\mathrm{rect}(x/D)" title="天线口径宽度（淡橙区）" />
          <span>·</span>
          <LinkedToken id="theta" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="\mathrm{e}^{-\mathrm{j}k_0 x\sin\theta_0}" title="口径线性相位斜坡决定远场波束指向" />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>经距离</span>
          <LinkedToken id="z" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex="z" title="传播距离：倏逝波衰减，只剩远场轮廓" />
          <span style={{ margin: '0 6px', color: 'var(--text-muted)' }}>→ 远场角谱</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setPlaying(false); setApertureD(2); setSteerDeg(0); setZLambda(12); }}
          >
            窄口径 2λ (波束散开)
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setPlaying(false); setApertureD(12); setSteerDeg(0); setZLambda(12); }}
          >
            宽口径 12λ (针状锐波束)
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setPlaying(false); setApertureD(8); setSteerDeg(35); setZLambda(12); }}
          >
            斜扫 +35° (相位搬家)
          </button>
        </div>

        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label"><span>口径宽度 D</span><span className="slider-value">{apertureD.toFixed(1)} λ</span></div>
            <input type="range" className="styled-range" min={2} max={12} step={0.5} value={apertureD} onChange={(e) => setApertureD(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control">
            <div className="slider-label"><span>波束指向角 θ₀</span><span className="slider-value">{steerDeg}°</span></div>
            <input type="range" className="styled-range" min={-45} max={45} step={1} value={steerDeg} onChange={(e) => setSteerDeg(parseInt(e.target.value, 10))} />
          </div>
          <div className="slider-control">
            <div className="slider-label"><span>传播距离 z</span><span className="slider-value">{zLambda.toFixed(1)} λ</span></div>
            <input type="range" className="styled-range" min={0.1} max={28} step={0.3} value={zLambda} onChange={(e) => { setPlaying(false); setZLambda(parseFloat(e.target.value)); }} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={fieldRef} /></div>
          <div className="canvas-frame"><canvas ref={farRef} /></div>
        </div>

        <div className={`live-narrator-bar${apertureD <= 2.5 ? ' warn' : ''}`}>
          <strong>实时解说（空域测不准）：</strong>口径宽 <strong>D = {apertureD.toFixed(1)}λ</strong>{' '}
          对应的第一零点波束半宽约{' '}
          <strong>{((Math.asin(Math.min(1, 1 / apertureD)) * 180) / Math.PI).toFixed(1)}°</strong>——
          {apertureD <= 3
            ? '口径太窄，空间能量散成大胖扇叶，分不清紧挨的两个目标！'
            : apertureD >= 10
              ? '口径够宽，主瓣收成锋利“光针”，这就是大型雷达/望远镜的分辨率来源！'
              : '口径与波束宽度呈反比：D 翻倍，主瓣就收窄一半。'}{' '}
          当前相位斜坡 <MathTex tex="\mathrm{e}^{-\mathrm{j}k_0 x\sin\theta_0}" /> 把主瓣精准搬到{' '}
          <strong>{steerDeg}°</strong>；传播到 <strong>z = {zLambda.toFixed(1)}λ</strong>{' '}
          {zLambda < 3
            ? '（仍在近场区，矩形口径边角尚未完全平滑展开）'
            : '（已渐入远场区，倏逝波 |kₓ| > k₀ 基本衰减殆尽，只剩平滑角谱轮廓）'}。
        </div>
      </div>
    </div>
  );
};
