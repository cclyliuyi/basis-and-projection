import React, { useEffect, useMemo, useRef, useState } from 'react';
import { haarDwt1D, haarIdwt1D, simulateCdma } from '../../math/u15';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

// 慢变化低频背景 + 单个突然冒出的瞬态尖峰
const TRANSIENT_SIG = Array.from({ length: 64 }, (_, i) => {
  const slow = 0.55 * Math.sin((2 * Math.PI * i) / 64);
  const spike = i >= 44 && i <= 47 ? 1.5 : 0;
  return slow + spike;
});

export const WaveletCdmaLab: React.FC = () => {
  const [keepK, setKeepK] = useState<number>(8);
  const [delay, setDelay] = useState<number>(0);
  const [bits, setBits] = useState<number[]>([1, -1, 1, -1]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<HTMLCanvasElement>(null);
  const sigRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const wavelet = useMemo(() => {
    const coeffs = haarDwt1D(TRANSIENT_SIG);
    const idxSorted = coeffs.map((v, i) => ({ i, m: Math.abs(v) })).sort((a, b) => b.m - a.m);
    const kept = new Set(idxSorted.slice(0, keepK).map((x) => x.i));
    const trunc = coeffs.map((v, i) => (kept.has(i) ? v : 0));
    const rec = haarIdwt1D(trunc);
    const rmse = Math.sqrt(rec.reduce((s, v, i) => s + (v - TRANSIENT_SIG[i]) ** 2, 0) / 64);
    return { coeffs, rec, rmse };
  }, [keepK]);

  const cdma = useMemo(() => simulateCdma(bits, delay), [bits, delay]);

  useEffect(() => {
    const c1 = tileRef.current;
    const c2 = sigRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 190;

    // 左：时频相平面砖块切分（STFT 均砖 vs 小波变焦砖）
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const padT = 28;
    const padL = 16;
    const gap = 18;
    const bw = (wHalf - padL * 2 - gap) / 2;
    const bh = h - padT - 26;

    ctx1.save();
    ctx1.fillStyle = COLORS.textDark;
    ctx1.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx1.textAlign = 'center';
    ctx1.fillText('STFT 固定砖', padL + bw / 2, 18);
    ctx1.fillText('小波变焦砖', padL + bw + gap + bw / 2, 18);

    // STFT 4×4 均砖
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx1.fillStyle = 'rgba(37,99,235,0.12)';
        ctx1.strokeStyle = COLORS.signal;
        ctx1.lineWidth = 1;
        ctx1.fillRect(padL + (c * bw) / 4, padT + (r * bh) / 4, bw / 4, bh / 4);
        ctx1.strokeRect(padL + (c * bw) / 4, padT + (r * bh) / 4, bw / 4, bh / 4);
      }
    }

    // 小波变焦砖（八度细分）
    const wx = padL + bw + gap;
    // 高频层（顶部 1/2 高度，8 细列）
    for (let c = 0; c < 8; c++) {
      ctx1.fillStyle = 'rgba(5,150,105,0.18)';
      ctx1.strokeStyle = COLORS.proj;
      ctx1.fillRect(wx + (c * bw) / 8, padT, bw / 8, bh * 0.5);
      ctx1.strokeRect(wx + (c * bw) / 8, padT, bw / 8, bh * 0.5);
    }
    // 中频层（4 列）
    for (let c = 0; c < 4; c++) {
      ctx1.fillStyle = 'rgba(217,119,6,0.16)';
      ctx1.strokeStyle = COLORS.basis;
      ctx1.fillRect(wx + (c * bw) / 4, padT + bh * 0.5, bw / 4, bh * 0.25);
      ctx1.strokeRect(wx + (c * bw) / 4, padT + bh * 0.5, bw / 4, bh * 0.25);
    }
    // 低频层（2 宽列）
    for (let c = 0; c < 2; c++) {
      ctx1.fillStyle = 'rgba(124,58,237,0.16)';
      ctx1.strokeStyle = COLORS.accent;
      ctx1.fillRect(wx + (c * bw) / 2, padT + bh * 0.75, bw / 2, bh * 0.25);
      ctx1.strokeRect(wx + (c * bw) / 2, padT + bh * 0.75, bw / 2, bh * 0.25);
    }
    ctx1.fillStyle = COLORS.text;
    ctx1.font = '10px "Inter", sans-serif';
    ctx1.fillText('时间 →（每块砖面积仍守恒 ≥ 1/2！）', wHalf / 2, h - 8);
    ctx1.restore();

    // 右：小波稀疏重建（慢波 + 尖峰）
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const mx2 = linearScale([0, 63], [r2.left, r2.right]);
    const my2 = linearScale([-0.9, 2.3], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 32, label: '32' }, { value: 63, label: '63' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1.5, label: '1.5' }],
      yLabel: `小波仅留 ${keepK}/64 系数（误差=${wavelet.rmse.toFixed(3)}，尖峰分毫不糊！）`,
    });
    const xs = TRANSIENT_SIG.map((_, i) => i);
    drawCurve(ctx2, xs, TRANSIENT_SIG, mx2, my2, COLORS.signal, { lineWidth: 1.8, dashed: true });
    drawCurve(ctx2, xs, wavelet.rec, mx2, my2, COLORS.proj, { lineWidth: 2.2 });
  }, [wavelet, keepK, width]);

  return (
    <div className="lab-card" id="u15-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心 &amp; 跨域</span>
          <h4 className="lab-title">变焦小波压缩 &amp; CDMA 有限群 Walsh–Hadamard 正交码</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label"><span>小波保留系数 K / 64</span><span className="slider-value">{keepK}</span></div>
            <input type="range" className="styled-range" min={2} max={32} step={1} value={keepK} onChange={(e) => setKeepK(parseInt(e.target.value, 10))} />
          </div>
          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label"><span>CDMA 用户 1 多径延迟（失效测试）</span><span className="slider-value">{delay} 码片</span></div>
            <input type="range" className="styled-range" min={0} max={2} step={1} value={delay} onChange={(e) => setDelay(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="canvas-frame"><canvas ref={tileRef} /></div>
          <div className="canvas-frame"><canvas ref={sigRef} /></div>
        </div>

        <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <strong style={{ fontSize: 13.5 }}>4 用户同时抢同一条信道（点击切换发射比特 ±1）：</strong>
            <div style={{ display: 'flex', gap: 6 }}>
              {bits.map((b, u) => (
                <button
                  key={u}
                  type="button"
                  className={`lab-btn ${b > 0 ? 'success-active' : 'danger-active'}`}
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => setBits((prev) => prev.map((v, i) => (i === u ? -v : v)))}
                >
                  用户{u}: {b > 0 ? '+1' : '−1'}
                </button>
              ))}
            </div>
          </div>

          <div className="metrics-row" style={{ marginTop: 6 }}>
            {cdma.recovered.map((r, u) => {
              const ok = Math.abs(r - bits[u]) < 0.05;
              return (
                <div className="metric-card" key={u}>
                  <div className="metric-label">用户 {u} 解扩读出（真值 {bits[u]}）</div>
                  <div className={`metric-val ${ok ? 'green' : 'red'}`}>{r.toFixed(2)} {ok ? '✓' : '串扰!'}</div>
                </div>
              );
            })}
          </div>
          {delay > 0 && (
            <div className="status-banner warn" style={{ marginTop: 10 }}>
              <strong>失效红灯：</strong>只要用户 1 的信号晚到了 {delay} 个码片，Walsh 正交码立刻失去垂直性，所有人的读数都被串歪了！
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
