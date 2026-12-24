import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { simulateCoupledSystem } from '../../math/u03';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const MODES = {
  left: { label: '只拨左边（看能量来回倒）', x1: 1.0, x2: 0.0 },
  inPhase: { label: '同相一起拉（纯低频简正模）', x1: 0.9, x2: 0.9 },
  antiPhase: { label: '反相往外拉（纯高频简正模）', x1: 0.9, x2: -0.9 },
} as const;

type ModeKey = keyof typeof MODES;

export const CoupledOscillatorLab: React.FC = () => {
  const [modeKey, setModeKey] = useState<ModeKey>('left');
  const [playing, setPlaying] = useState<boolean>(true);
  const [simT, setSimT] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const physRef = useRef<HTMLCanvasElement>(null);
  const origRef = useRef<HTMLCanvasElement>(null);
  const normRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const K = 4.0;
  const KC = 1.6;
  const T_MAX = 14;
  const init = MODES[modeKey];

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setSimT((prev) => (prev + dt * 1.4) % T_MAX);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  const series = useMemo(() => {
    const N = 260;
    const ts: number[] = [];
    const x1s: number[] = [];
    const x2s: number[] = [];
    const u1s: number[] = [];
    const u2s: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = (T_MAX * i) / N;
      const st = simulateCoupledSystem(init.x1, init.x2, K, KC, t);
      ts.push(t);
      x1s.push(st.x1);
      x2s.push(st.x2);
      u1s.push(st.u1);
      u2s.push(st.u2);
    }
    return { ts, x1s, x2s, u1s, u2s };
  }, [init]);

  const curr = useMemo(() => simulateCoupledSystem(init.x1, init.x2, K, KC, simT), [init, simT]);

  // 顶部物理动画：两块小车 + 三根弹簧
  useEffect(() => {
    const canvas = physRef.current;
    if (!canvas) return;
    const h = 98;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const leftWall = 36;
    const rightWall = width - 36;
    const span = rightWall - leftWall;
    const ampPx = Math.min(48, span * 0.085);
    const b1 = leftWall + span * 0.34 + curr.x1 * ampPx;
    const b2 = leftWall + span * 0.66 + curr.x2 * ampPx;
    const midY = h * 0.56;
    const boxW = 46;
    const boxH = 38;

    const drawSpring = (x0: number, x1: number, color: string) => {
      const coils = 8;
      const dx = (x1 - x0) / coils;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, midY);
      for (let i = 1; i < coils; i++) {
        ctx.lineTo(x0 + i * dx, midY + (i % 2 === 0 ? -9 : 9));
      }
      ctx.lineTo(x1, midY);
      ctx.stroke();
      ctx.restore();
    };

    ctx.save();
    // 左右墙壁
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftWall, midY - 26);
    ctx.lineTo(leftWall, midY + 26);
    ctx.moveTo(rightWall, midY - 26);
    ctx.lineTo(rightWall, midY + 26);
    ctx.stroke();

    // 弹簧
    drawSpring(leftWall, b1 - boxW / 2, '#94a3b8');
    drawSpring(b1 + boxW / 2, b2 - boxW / 2, COLORS.basis);
    drawSpring(b2 + boxW / 2, rightWall, '#94a3b8');

    // 两辆小车
    const drawBlock = (cx: number, label: string, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(cx - boxW / 2, midY - boxH / 2, boxW, boxH, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, midY);
    };
    drawBlock(b1, 'x₁', COLORS.signal);
    drawBlock(b2, 'x₂', COLORS.error);

    ctx.fillStyle = COLORS.text;
    ctx.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('中间橙色耦合弹簧（等价于两个 LC 回路之间的互感）', width / 2, 16);
    ctx.restore();
  }, [curr, width]);

  // 底部双栏波形
  useEffect(() => {
    const c1 = origRef.current;
    const c2 = normRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 16) / 2);
    const h = 175;

    const r1 = makeRect(wHalf, h, { l: 40, r: 12, t: 28, b: 26 });
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const mx = linearScale([0, T_MAX], [r1.left, r1.right]);
    const my = linearScale([-1.4, 1.4], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx, my, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 7, label: '7' },
        { value: 14, label: '14' },
      ],
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: '原坐标 x₁(蓝) 与 x₂(红)：互相串台来回倒能量',
    });
    drawCurve(ctx1, series.ts, series.x1s, mx, my, COLORS.signal, { lineWidth: 2 });
    drawCurve(ctx1, series.ts, series.x2s, mx, my, COLORS.error, { lineWidth: 1.8 });
    ctx1.save();
    ctx1.strokeStyle = 'rgba(124,58,237,0.5)';
    ctx1.beginPath();
    ctx1.moveTo(mx(simT), r1.top);
    ctx1.lineTo(mx(simT), r1.bottom);
    ctx1.stroke();
    ctx1.restore();

    const r2 = makeRect(wHalf, h, { l: 40, r: 12, t: 28, b: 26 });
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const mx2 = linearScale([0, T_MAX], [r2.left, r2.right]);
    const my2 = linearScale([-1.4, 1.4], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 7, label: '7' },
        { value: 14, label: '14' },
      ],
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: '简正模坐标 u₁(绿) 与 u₂(紫)：两条纯正弦各走各的！',
    });
    drawCurve(ctx2, series.ts, series.u1s, mx2, my2, COLORS.proj, { lineWidth: 2 });
    drawCurve(ctx2, series.ts, series.u2s, mx2, my2, COLORS.accent, { lineWidth: 2 });
    ctx2.save();
    ctx2.strokeStyle = 'rgba(124,58,237,0.5)';
    ctx2.beginPath();
    ctx2.moveTo(mx2(simT), r2.top);
    ctx2.lineTo(mx2(simT), r2.bottom);
    ctx2.stroke();
    ctx2.restore();
  }, [series, simT, width]);

  return (
    <div className="lab-card" id="u03-coupled">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">跨域深剖</span>
          <h4 className="lab-title">耦合双振子（互感 LC 回路）：换套坐标，串台瞬间消失</h4>
        </div>
        <button type="button" className={`lab-btn ${playing ? 'active' : ''}`} onClick={() => setPlaying((p) => !p)}>
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? '暂停' : '继续播放'}
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="seg-group" role="tablist" aria-label="初始拨动方式">
            {(Object.keys(MODES) as ModeKey[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${modeKey === k ? 'active' : ''}`}
                onClick={() => {
                  setModeKey(k);
                  setSimT(0);
                }}
              >
                {MODES[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="canvas-frame" style={{ marginBottom: 12 }}>
          <canvas ref={physRef} />
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas ref={origRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={normRef} />
          </div>
        </div>

        <div className="status-banner ok">
          只要把左边那套纠缠坐标 <MathTex tex="(x_1, x_2)" /> 旋转 45° 换成{' '}
          <MathTex tex="u_1 = (x_1+x_2)/\sqrt{2}" />（同相和）与{' '}
          <MathTex tex="u_2 = (x_1-x_2)/\sqrt{2}" />（反相差），右边立刻只剩两条干干净净、各吹各调的纯余弦波（频率{' '}
          <MathTex tex={`\\omega_1=${curr.w1.toFixed(2)},\\;\\omega_2=${curr.w2.toFixed(2)}`} />）！
        </div>
      </div>
    </div>
  );
};
