import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  computeOrbitalFrame,
  ORBITAL_METAS,
  type OrbitalPresetId,
} from '../../math/crossDomainLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { drawRgbImageToCanvas } from '../../viz/MediaCompare';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const PRESET_ORDER: OrbitalPresetId[] = ['1s', '2p', '3d', '4f', 'superpose', 'classical'];

/**
 * U07 核心量子震撼实验：
 * 原子最外层电子轨道（1s / 2p / 3d / 4f 真实球谐云）与「为何绕核运动却不辐射能量」
 */
export const AtomicOrbitalRadiationLab: React.FC = () => {
  const [preset, setPreset] = useState<OrbitalPresetId>('2p');
  const [viewMode, setViewMode] = useState<'density' | 'wave'>('density');
  const [playing, setPlaying] = useState<boolean>(true);
  const [phase, setPhase] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (now - last >= 42) {
        const dt = (now - last) / 1000;
        last = now;
        setPhase((p) => (p + dt * 2.1) % (Math.PI * 2));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  const meta = ORBITAL_METAS[preset];
  const frame = useMemo(
    () => computeOrbitalFrame(preset, phase, preset === 'classical' ? 'density' : viewMode, 64),
    [preset, phase, viewMode],
  );

  useEffect(() => {
    const cL = leftRef.current;
    const cR = rightRef.current;
    if (!cL || !cR) return;
    const wHalf = cL.parentElement?.clientWidth || 320;
    const h = 258;

    // 左侧：轨道截面 / 叠加态跃迁波纹 / 经典卢瑟福螺旋坠毁
    const ctxL = setupHiDPICanvas(cL, wHalf, h);
    ctxL.fillStyle = '#090f1d';
    ctxL.fillRect(0, 0, wHalf, h);
    const padT = 30;
    const size = Math.max(120, Math.min(wHalf - 28, h - padT - 14));
    const ox = (wHalf - size) / 2;
    const oy = padT;

    if (preset === 'classical') {
      // 经典电子向外撒出红色电磁波纹并螺旋坠入原子核
      const cx = ox + size / 2;
      const cy = oy + size / 2;
      const rScale = size * 0.45;
      // 轨迹螺旋
      ctxL.strokeStyle = 'rgba(248,113,113,0.45)';
      ctxL.lineWidth = 1.4;
      ctxL.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = i / 120;
        const ru = Math.max(0.08, 0.86 * Math.pow(1 - u, 0.72));
        const ang = u * Math.PI * 10;
        const px = cx + ru * Math.cos(ang) * rScale;
        const py = cy - ru * Math.sin(ang) * rScale;
        if (i === 0) ctxL.moveTo(px, py); else ctxL.lineTo(px, py);
      }
      ctxL.stroke();

      // 辐射电磁波圆环
      for (let k = 0; k < 4; k++) {
        const rr = ((phase / (Math.PI * 2) + k * 0.25) % 1) * size * 0.56;
        ctxL.strokeStyle = `rgba(248,113,113,${(1 - rr / (size * 0.56)) * 0.75})`;
        ctxL.lineWidth = 1.8;
        ctxL.beginPath(); ctxL.arc(cx, cy, rr, 0, Math.PI * 2); ctxL.stroke();
      }
      // 原子核 + 电子
      ctxL.fillStyle = '#facc15';
      ctxL.beginPath(); ctxL.arc(cx, cy, 5.5, 0, Math.PI * 2); ctxL.fill();
      if (frame.electronPos) {
        const ex = cx + frame.electronPos.x * rScale;
        const ez = cy - frame.electronPos.z * rScale;
        ctxL.fillStyle = '#ef4444';
        ctxL.beginPath(); ctxL.arc(ex, ez, 5.2, 0, Math.PI * 2); ctxL.fill();
        ctxL.strokeStyle = '#ffffff'; ctxL.lineWidth = 1.4; ctxL.stroke();
      }
      ctxL.fillStyle = '#fca5a5';
      ctxL.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctxL.textAlign = 'center';
      ctxL.fillText('经典模型：加速即辐射，约 10⁻¹¹ s 坠毁！', wHalf / 2, 18);
    } else {
      drawRgbImageToCanvas(ctxL, frame.img, ox, oy, size, size, true);
      const cx = ox + size / 2;
      const cy = oy + size / 2;

      // 叠加态画出向外扩散的金色光子波纹
      if (preset === 'superpose') {
        for (let k = 0; k < 4; k++) {
          const prog = (phase / (Math.PI * 2) + k * 0.25) % 1;
          const rr = prog * size * 0.56;
          ctxL.strokeStyle = `rgba(253,224,71,${(1 - prog) * 0.78})`;
          ctxL.lineWidth = 1.8;
          ctxL.beginPath(); ctxL.arc(cx, cy, rr, 0, Math.PI * 2); ctxL.stroke();
        }
      }

      // 原子核微点
      ctxL.fillStyle = '#facc15';
      ctxL.beginPath(); ctxL.arc(cx, cy, 3.2, 0, Math.PI * 2); ctxL.fill();
      ctxL.strokeStyle = '#334155';
      ctxL.strokeRect(ox, oy, size, size);

      ctxL.fillStyle = meta.radiates ? '#fde047' : viewMode === 'density' ? '#5eead4' : '#93c5fd';
      ctxL.font = 'bold 11.2px "Inter", "PingFang SC", sans-serif';
      ctxL.textAlign = 'center';
      const title =
        preset === 'superpose'
          ? '1s+2p_z 拍频：电子云上下晃动 → 辐射光子！'
          : viewMode === 'density'
            ? `${meta.atomExample}：|Ψ|² 纹丝不动 → 零辐射！`
            : `${meta.atomExample}：复相位在转，但 |Ψ|² 静止！`;
      ctxL.fillText(title, wHalf / 2, 18);
    }

    // 右侧：实时电偶极矩 d_z(t) 与电磁辐射功率 P(t) 示波器
    const ctxR = setupHiDPICanvas(cR, wHalf, h);
    const r = makeRect(wHalf, h, { l: 44, r: 16, t: 32, b: 28 });
    const xs = frame.dipoleTrace.map((_, i) => i);
    const mx = linearScale([0, xs.length - 1], [r.left, r.right]);
    const my = linearScale([-1.05, 1.95], [r.bottom, r.top]);
    drawGridAndAxes(ctxR, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 60, label: '时间 t' }, { value: 119, label: 'T' }],
      yTicks: [{ value: -0.8, label: '-0.8' }, { value: 0, label: '0' }, { value: 1.0, label: '+1.0' }],
      yLabel: '蓝/红=电偶极矩 d_z(t) · 橙=辐射功率 P(t)',
    });

    // 橙色辐射功率面积
    ctxR.save();
    ctxR.beginPath();
    ctxR.moveTo(mx(0), my(0));
    frame.powerTrace.forEach((pv, i) => ctxR.lineTo(mx(i), my(Math.min(1.85, pv))));
    ctxR.lineTo(mx(xs.length - 1), my(0));
    ctxR.closePath();
    ctxR.fillStyle = meta.radiates ? 'rgba(245,158,11,0.28)' : 'rgba(16,185,129,0.12)';
    ctxR.fill();
    ctxR.restore();

    drawCurve(ctxR, xs, frame.dipoleTrace, mx, my, meta.radiates ? COLORS.error : COLORS.proj, { lineWidth: 2.3 });
    if (meta.radiates) {
      drawCurve(ctxR, xs, frame.powerTrace.map((p) => Math.min(1.85, p)), mx, my, '#d97706', { lineWidth: 1.9 });
    }

    // 示波器醒目状态印章
    ctxR.save();
    const stampText = meta.radiates
      ? preset === 'classical'
        ? `辐射失控！P = ${frame.currentPower.toFixed(2)}（持续掉能）`
        : `正在发光！d_z = ${frame.currentDipole >= 0 ? '+' : ''}${frame.currentDipole.toFixed(2)} a₀ · P > 0`
      : 'P ≡ 0 W · 稳恒定态绝不辐射 ✓';
    ctxR.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    const tw = ctxR.measureText(stampText).width;
    const bx = r.left + r.width / 2 - (tw + 18) / 2;
    const by = r.top + 8;
    ctxR.fillStyle = meta.radiates ? 'rgba(220,38,38,0.9)' : 'rgba(5,150,105,0.92)';
    ctxR.beginPath();
    ctxR.roundRect(bx, by, tw + 18, 24, 6);
    ctxR.fill();
    ctxR.fillStyle = '#ffffff';
    ctxR.textAlign = 'center';
    ctxR.textBaseline = 'middle';
    ctxR.fillText(stampText, bx + (tw + 18) / 2, by + 12.5);
    ctxR.restore();
  }, [frame, preset, viewMode, phase, width, meta]);

  return (
    <div className="lab-card capstone-card" id="u07-atom-radiation">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">量子直觉 · 跨学科解惑</span>
          <h4 className="lab-title">原子最外层电子轨道：为什么电子“绕核运动”却不辐射能量？</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={() => setPlaying((v) => !v)}>
          {playing ? <><Pause size={13} /> 暂停演化</> : <><Play size={13} /> 继续演化</>}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls" style={{ marginBottom: 10 }}>
          <div className="seg-group" style={{ flexWrap: 'wrap' }}>
            {PRESET_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className={`seg-btn ${preset === id ? 'active' : ''}`}
                onClick={() => setPreset(id)}
              >
                {ORBITAL_METAS[id].label}
              </button>
            ))}
          </div>
          {preset !== 'classical' && (
            <div className="seg-group">
              <button type="button" className={`seg-btn ${viewMode === 'density' ? 'active' : ''}`} onClick={() => setViewMode('density')}>
                真实电荷云 |Ψ|²
              </button>
              <button type="button" className={`seg-btn ${viewMode === 'wave' ? 'active' : ''}`} onClick={() => setViewMode('wave')}>
                复波函数 Re[Ψ]
              </button>
            </div>
          )}
        </div>

        <div className="formula-bar" style={{ marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>当前态：</span>
          <MathTex tex={meta.tex} />
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span style={{ fontSize: 13, color: meta.radiates ? 'var(--math-error)' : 'var(--math-proj)', fontWeight: 600 }}>
            {meta.radiates ? '偶极矩随时间晃动 ⇒ 向外发射电磁波！' : `${meta.atomExample}：电荷分布时间导数为 0 ⇒ 不辐射！`}
          </span>
        </div>

        <div className="grid-2">
          <div className="canvas-frame" style={{ padding: 0, overflow: 'hidden', background: '#090f1d' }}>
            <canvas ref={leftRef} style={{ display: 'block' }} />
          </div>
          <div className="canvas-frame">
            <canvas ref={rightRef} style={{ display: 'block' }} />
          </div>
        </div>

        <div className="shock-callout" style={{ marginTop: 12 }}>
          <strong>一句话彻底解惑（把量子力学和无线电天线打通！）：</strong>
          <div style={{ marginTop: 4, fontSize: 13.8, lineHeight: 1.65 }}>
            ① 电磁波只由<strong>晃动的电荷（交变电偶极矩 <MathTex tex="\ddot{\boldsymbol{d}}\neq\boldsymbol{0}" />）</strong>发出。
            ② 电子处于任一<strong>单一本征基态</strong>（<MathTex tex="1\mathrm{s},\,2\mathrm{p}_z,\,3\mathrm{d},\,4\mathrm{f}" />）时，时间因子只是转动的相位 <MathTex tex="\mathrm{e}^{-\mathrm{j}E_n t/\hbar}" />，取模平方后恒等于 1——切换「复波函数」你能看到相位在转，但切回「真实电荷云 <MathTex tex="|\Psi|^2" />」它<strong>彻底静止</strong>，就像一根直流电线，绝不辐射！
            ③ 只有点击 <strong>「⚡ 叠加态 <MathTex tex="1\mathrm{s}+2\mathrm{p}_z" />」</strong> 时，两个本征频率的交叉干涉项才会让电子云像<strong>纳米偶极天线</strong>一样上下晃动，按频率 <MathTex tex="\nu = (E_2-E_1)/h" /> 吐出一个光子！
          </div>
        </div>
      </div>
    </div>
  );
};
