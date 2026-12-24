import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import { cAbs, cDiv, dft, type Complex } from '../../math/common';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const N = 8;
const CP = 3;
const CHANNEL = [0.85, 0.42, -0.22, 0.14];
const STEP_LABELS = [
  '① 频域摆好 8 路 QPSK 子载波（点击切换正负）',
  '② IDFT 合成 8 点时域波形',
  '③ 把末尾 3 点“复制粘贴”到开头当 CP 前缀',
  '④ 穿过多径信道 + 丢掉 CP + DFT + 单抽头除回来！',
];

export const OfdmStepAnimatorLab: React.FC = () => {
  const [bits, setBits] = useState<number[]>([1, -1, 1, 1, -1, 1, -1, -1]);
  const [step, setStep] = useState<number>(2);
  const [playing, setPlaying] = useState<boolean>(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setStep((s) => (s + 1) % 4), 1600);
    return () => window.clearInterval(t);
  }, [playing]);

  const pipe = useMemo(() => {
    const txFreq: Complex[] = bits.map((b) => ({ re: b, im: b > 0 ? 0.4 : -0.4 }));
    const timeSym = dft(txFreq, true);
    const timeCp = [...timeSym.slice(N - CP), ...timeSym];
    // 过信道（线性卷积）
    const rxRaw: Complex[] = timeCp.map((_, n) => {
      let re = 0;
      let im = 0;
      for (let k = 0; k < CHANNEL.length; k++) {
        if (n - k >= 0) {
          re += CHANNEL[k] * timeCp[n - k].re;
          im += CHANNEL[k] * timeCp[n - k].im;
        }
      }
      return { re, im };
    });
    const rxNoCp = rxRaw.slice(CP, CP + N);
    const rxFreq = dft(rxNoCp);
    const H = dft(Array.from({ length: N }, (_, i) => (i < CHANNEL.length ? CHANNEL[i] : 0)));
    const eq = rxFreq.map((y, k) => cDiv(y, H[k]));
    const err = Math.sqrt(
      eq.reduce((s, z, k) => s + (z.re - txFreq[k].re) ** 2 + (z.im - txFreq[k].im) ** 2, 0) / N,
    );
    return { txFreq, timeSym, timeCp, rxNoCp, eq, err };
  }, [bits]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || width;
    const h = 195;
    const ctx = setupHiDPICanvas(c, w, h);
    const r = makeRect(w, h, { l: 44, r: 18, t: 30, b: 28 });

    if (step === 0 || step === 3) {
      const mx = linearScale([-0.5, N - 0.5], [r.left, r.right]);
      const my = linearScale([-1.6, 1.6], [r.bottom, r.top]);
      drawGridAndAxes(ctx, r, mx, my, {
        xTicks: Array.from({ length: N }, (_, i) => ({ value: i, label: `k=${i}` })),
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
        yLabel: step === 0 ? '发射端频域子载波实部 Re(X[k])' : `均衡后 Re(X̂[k])（误差 ${pipe.err.toExponential(1)}，分毫不差！）`,
      });
      const bw = (r.width / N) * 0.45;
      for (let k = 0; k < N; k++) {
        const val = step === 0 ? pipe.txFreq[k].re : pipe.eq[k].re;
        const cx = mx(k);
        ctx.fillStyle = step === 0 ? COLORS.signal : COLORS.proj;
        ctx.fillRect(cx - bw / 2, Math.min(my(0), my(val)), bw, Math.abs(my(val) - my(0)));
        if (step === 3) {
          ctx.strokeStyle = COLORS.signal;
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - bw / 2 - 2, my(pipe.txFreq[k].re) - 2, bw + 4, 4);
        }
      }
    } else if (step === 1) {
      const ys = pipe.timeSym.map((z) => z.re);
      const xs = ys.map((_, i) => i);
      const mx = linearScale([0, N - 1], [r.left, r.right]);
      const my = linearScale([-1.4, 1.4], [r.bottom, r.top]);
      drawGridAndAxes(ctx, r, mx, my, {
        xTicks: xs.map((i) => ({ value: i, label: `n=${i}` })),
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: 'IDFT 合成的时域波形实部（最后 3 点将复制成 CP）',
      });
      ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
      ctx.fillRect(mx(N - CP - 0.3), r.top, r.right - mx(N - CP - 0.3), r.height);
      drawCurve(ctx, xs, ys, mx, my, COLORS.basis, { lineWidth: 2.5 });
      ys.forEach((y, i) => {
        ctx.fillStyle = i >= N - CP ? COLORS.basis : COLORS.signal;
        ctx.beginPath();
        ctx.arc(mx(i), my(y), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      const ys = pipe.timeCp.map((z) => z.re);
      const xs = ys.map((_, i) => i);
      const mx = linearScale([0, N + CP - 1], [r.left, r.right]);
      const my = linearScale([-1.4, 1.4], [r.bottom, r.top]);
      drawGridAndAxes(ctx, r, mx, my, {
        xTicks: xs.map((i) => ({ value: i, label: i < CP ? `CP${i}` : `${i - CP}` })),
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: '橙色 CP = 末尾 3 点的克隆（专门挡回声！）',
      });
      ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.fillRect(r.left, r.top, mx(CP - 0.5) - r.left, r.height);
      ctx.fillRect(mx(N - 0.5), r.top, r.right - mx(N - 0.5), r.height);
      drawCurve(ctx, xs, ys, mx, my, COLORS.signal, { lineWidth: 2.4 });
      ys.forEach((y, i) => {
        ctx.fillStyle = i < CP || i >= N ? COLORS.basis : COLORS.signal;
        ctx.beginPath();
        ctx.arc(mx(i), my(y), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, [step, pipe, width]);

  return (
    <div className="lab-card" id="u05-pipeline">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">流水线动画</span>
          <h4 className="lab-title">亲手走一遍 OFDM 四步接力：加 CP 真的能零误差还原吗？</h4>
        </div>
        <button type="button" className="lab-btn primary" onClick={() => setPlaying((p) => !p)}>
          {playing ? <><Pause size={14} /> 暂停</> : <><Play size={14} /> 自动播放</>}
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="seg-group">
            {[0, 1, 2, 3].map((i) => (
              <button key={i} type="button" className={`seg-btn ${step === i ? 'active' : ''}`} onClick={() => { setPlaying(false); setStep(i); }}>
                步骤 {i + 1}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {bits.map((b, i) => (
              <button
                key={i}
                type="button"
                className={`lab-btn ${b > 0 ? 'active' : ''}`}
                style={{ padding: '4px 8px', fontSize: 11.5 }}
                onClick={() => setBits((prev) => prev.map((v, idx) => (idx === i ? -v : v)))}
              >
                S{i}:{b > 0 ? '+1' : '-1'}
              </button>
            ))}
          </div>
        </div>

        <div className="hint-text" style={{ marginTop: 0, marginBottom: 8 }}>{STEP_LABELS[step]}</div>
        <div className="canvas-frame"><canvas ref={canvasRef} /></div>

        <div className="status-banner ok">
          <strong>实测闭环：</strong>你随便翻转上面的任意子载波比特，走到第 4 步均衡后的误差永远是 <strong>{pipe.err.toExponential(1)}</strong>（仅浮点舍入噪声），8 路信号像各自走独立玻璃管道一样零串扰！平均幅度 = {(pipe.eq.reduce((s, z) => s + cAbs(z), 0) / N).toFixed(2)}。
        </div>
      </div>
    </div>
  );
};
