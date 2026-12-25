import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { wheelReading } from '../../math/u11';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const TRUE_RPS = 2.0; // 每秒 2 圈，4 根辐条 → 等效辐条频率 8 Hz

export const WagonWheelHook: React.FC = () => {
  const [strobeFps, setStrobeFps] = useState<number>(8);
  const [marked, setMarked] = useState(false);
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

  const { rate, ambiguous, apparent, safe } = wheelReading(TRUE_RPS, strobeFps, marked);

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
        ctx.strokeStyle = marked && i === 0 ? COLORS.accent : color;
        ctx.lineWidth = marked && i === 0 ? 5 : 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); ctx.stroke();
      }
      ctx.fillStyle = COLORS.textDark;
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    };

    if (cContRef.current) {
      drawWheel(cContRef.current, time * TRUE_RPS * 2 * Math.PI, '真实车轮 · 顺时针每秒 2 圈', COLORS.signal);
    }
    if (cStrobeRef.current) {
      // 离散频闪采样角度
      const frameIdx = Math.floor(time * strobeFps);
      const strobeAngle = (frameIdx / strobeFps) * TRUE_RPS * 2 * Math.PI;
      const label = ambiguous ? '每拍半格 · 顺逆方向都符合' : !apparent ? '图案静止'
        : `表观${apparent < 0 ? '逆转' : '顺转'} · ${Math.abs(apparent).toFixed(1)} ${marked ? '圈' : '格'}/秒`;
      drawWheel(cStrobeRef.current, strobeAngle, label, apparent < 0 ? COLORS.error : COLORS.proj);
    }
  }, [time, strobeFps, marked, ambiguous, apparent, width]);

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
            {[7, 8, 9, 16, 20].map(f => <button type="button" key={f} className={`seg-btn ${strobeFps === f ? 'active' : ''}`} onClick={() => setStrobeFps(f)}>{f} FPS</button>)}
            <button type="button" className={`seg-btn ${marked ? 'active' : ''}`} aria-pressed={marked} onClick={() => setMarked(!marked)}>
              {marked ? '去掉辐条标记' : '只标记一根辐条'}
            </button>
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
        <div className={`status-banner ${safe ? 'ok' : 'warn'}`}>
          图案每秒重复 <strong>{rate} 次</strong>。{marked ? '固定标记要转一整圈才会回来。比较同样的 8 FPS，看标记如何解开原来的歧义。' :
            '四根辐条完全相同，转过四分之一圈算一格。'}
          {ambiguous ? '相邻帧恰差半格，顺逆方向无法判定。'
            : safe ? '在已知转速范围内，每帧移动不到半个重复间隔，方向可辨。'
            : apparent === 0 ? '每帧正好走完整格，图案看起来静止。试着标记一根辐条。'
            : `若按最短距离看，像是每秒${apparent > 0 ? '顺转' : '逆转'} ${Math.abs(apparent).toFixed(1)} 格。试试 7 和 9 FPS。`}
        </div>
      </div>
    </div>
  );
};
