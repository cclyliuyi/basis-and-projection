import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { aliasFrequency } from '../../math/u11';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const TRUE_RPS = 2.0; // 每秒 2 圈，4 根辐条 → 等效辐条频率 8 Hz

export const WagonWheelHook: React.FC = () => {
  const [strobeFps, setStrobeFps] = useState<number>(7.0);
  const [playing, setPlaying] = useState<boolean>(true);
  const [time, setTime] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const cContRef = useRef<HTMLCanvasElement>(null);
  const cStrobeRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + dt * 0.45);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // 辐条对称性 4 倍 → 有效频率 8 Hz
  const spokeFreq = TRUE_RPS * 4;
  const rem = ((spokeFreq % strobeFps) + strobeFps) % strobeFps;
  const signedAlias = rem <= strobeFps / 2 ? rem : rem - strobeFps;
  const aliasMag = aliasFrequency(spokeFreq, strobeFps);

  useEffect(() => {
    const drawWheel = (canvas: HTMLCanvasElement, angle: number, title: string, color: string) => {
      const w = canvas.parentElement?.clientWidth || 260;
      const h = 190;
      const ctx = setupHiDPICanvas(canvas, w, h);
      const cx = w / 2, cy = h / 2 + 12, R = Math.min(w, h) * 0.34;
      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, cx, 18);

      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const a = angle + (i * Math.PI) / 2;
        ctx.strokeStyle = i === 0 ? COLORS.accent : color;
        ctx.lineWidth = i === 0 ? 4.5 : 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); ctx.stroke();
      }
      ctx.fillStyle = COLORS.textDark;
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    };

    if (cContRef.current) {
      drawWheel(cContRef.current, time * TRUE_RPS * 2 * Math.PI, '真实车轮（顺时针 8 辐条/秒）', COLORS.signal);
    }
    if (cStrobeRef.current) {
      // 离散频闪采样角度
      const frameIdx = Math.floor(time * strobeFps);
      const strobeAngle = (frameIdx / strobeFps) * TRUE_RPS * 2 * Math.PI;
      const label =
        Math.abs(signedAlias) < 0.25
          ? '频闪画面：看着像完全静止！'
          : signedAlias < 0
            ? `频闪画面：看着像倒转！(${signedAlias.toFixed(1)} 格/秒)`
            : `频闪画面：慢速顺转 (${signedAlias.toFixed(1)} 格/秒)`;
      drawWheel(cStrobeRef.current, strobeAngle, label, signedAlias < -0.25 ? COLORS.error : COLORS.proj);
    }
  }, [time, strobeFps, signedAlias, width]);

  return (
    <div className="lab-card" id="u11-wheel">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁与直觉</span>
          <h4 className="lab-title">频闪车轮倒转：1 秒钟看懂什么叫“采样混叠”</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={() => setPlaying((p) => !p)}>
          {playing ? <><Pause size={13} /> 暂停</> : <><Play size={13} /> 播放转动</>}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="seg-group">
            <button type="button" className="seg-btn" onClick={() => setStrobeFps(7)}>7 FPS（倒转！）</button>
            <button type="button" className="seg-btn" onClick={() => setStrobeFps(8)}>8 FPS（冻住！）</button>
            <button type="button" className="seg-btn" onClick={() => setStrobeFps(20)}>20 FPS（正常 ≥ 2×8）</button>
          </div>
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label"><span>相机帧率 fₛ</span><span className="slider-value">{strobeFps.toFixed(1)} FPS</span></div>
            <input type="range" className="styled-range" min={5} max={24} step={0.5} value={strobeFps} onChange={(e) => setStrobeFps(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={cContRef} /></div>
          <div className="canvas-frame"><canvas ref={cStrobeRef} /></div>
        </div>
        <div className={`status-banner ${strobeFps >= 16 ? 'ok' : 'warn'}`}>
          表观混叠频率 = <strong>{aliasMag.toFixed(1)} Hz</strong>。当帧率低于辐条频率 2 倍（16 FPS）时，相机每拍一张，车轮已经转过半格以上——眼睛自然脑补它“倒着走”了！
        </div>
      </div>
    </div>
  );
};
