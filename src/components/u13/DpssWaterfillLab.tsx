import React, { useEffect, useMemo, useRef, useState } from 'react';
import { dpssEigenvalues, gaussianBlurMatrix, matVec, truncatedSvdDeconvolve, waterfilling } from '../../math/u13';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const N_DECONV = 28;
const GAINS = [4.0, 2.4, 1.3, 0.55, 0.12];

export const DpssWaterfillLab: React.FC = () => {
  const [W, setW] = useState<number>(0.15);
  const [truncK, setTruncK] = useState<number>(10);
  const [power, setPower] = useState<number>(4.0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const dpssRef = useRef<HTMLCanvasElement>(null);
  const wfRef = useRef<HTMLCanvasElement>(null);
  const decRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const eigs = useMemo(() => dpssEigenvalues(32, W), [W]);
  const wf = useMemo(() => waterfilling(GAINS, power), [power]);

  const deconv = useMemo(() => {
    const H = gaussianBlurMatrix(N_DECONV, 1.7);
    const xTrue = Array.from({ length: N_DECONV }, (_, i) => (i >= 10 && i <= 17 ? 1 : 0));
    const yClean = matVec(H, xTrue);
    const yNoisy = yClean.map((v, i) => v + 0.012 * Math.sin(i * 1.9 + 0.4));
    const res = truncatedSvdDeconvolve(H, yNoisy, truncK);
    const rms = Math.sqrt(res.xhat.reduce((s, v, i) => s + (v - xTrue[i]) ** 2, 0) / N_DECONV);
    return { xTrue, xhat: res.xhat, rms };
  }, [truncK]);

  useEffect(() => {
    const c1 = dpssRef.current;
    const c2 = wfRef.current;
    const c3 = decRef.current;
    if (!c1 || !c2 || !c3) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 190;

    // 左：DPSS 台阶
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const mx1 = linearScale([0, 31], [r1.left, r1.right]);
    const my1 = linearScale([-0.05, 1.12], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 16, label: '16' }, { value: 31, label: '31' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `DPSS 本征值台阶（2NW ≈ ${(2 * 32 * W).toFixed(1)}）`,
    });
    drawCurve(ctx1, eigs.map((_, i) => i), eigs, mx1, my1, COLORS.accent, { lineWidth: 2.3 });
    const stepX = mx1(Math.min(31, 2 * 32 * W));
    ctx1.save();
    ctx1.strokeStyle = COLORS.proj;
    ctx1.setLineDash([4, 3]);
    ctx1.beginPath();
    ctx1.moveTo(stepX, r1.top);
    ctx1.lineTo(stepX, r1.bottom);
    ctx1.stroke();
    ctx1.restore();

    // 右：注水杯子
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const maxInv = Math.max(wf.waterLevel, 1 / GAINS[GAINS.length - 1]) * 1.08;
    const my2 = linearScale([0, maxInv], [r2.bottom, r2.top]);
    const slotW = r2.width / GAINS.length;
    ctx2.save();
    ctx2.fillStyle = COLORS.textDark;
    ctx2.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx2.fillText(`MIMO 注水功率分配（容量 ${wf.capacity.toFixed(2)} bit/s/Hz）`, r2.left, r2.top - 8);
    for (let i = 0; i < GAINS.length; i++) {
      const floor = 1 / GAINS[i];
      const bx = r2.left + i * slotW + 8;
      const bw = Math.max(12, slotW - 16);
      // 噪声底 1/g_i
      ctx2.fillStyle = '#cbd5e1';
      ctx2.fillRect(bx, my2(floor), bw, r2.bottom - my2(floor));
      // 灌入功率水层
      if (wf.powers[i] > 0) {
        ctx2.fillStyle = 'rgba(37, 99, 235, 0.55)';
        ctx2.fillRect(bx, my2(floor + wf.powers[i]), bw, my2(floor) - my2(floor + wf.powers[i]));
      }
      ctx2.fillStyle = COLORS.text;
      ctx2.font = '10px "JetBrains Mono", monospace';
      ctx2.textAlign = 'center';
      ctx2.fillText(`模式${i + 1}`, bx + bw / 2, r2.bottom + 14);
    }
    // 水位虚线
    const wy = my2(wf.waterLevel);
    ctx2.strokeStyle = COLORS.signal;
    ctx2.setLineDash([4, 3]);
    ctx2.beginPath();
    ctx2.moveTo(r2.left, wy);
    ctx2.lineTo(r2.right, wy);
    ctx2.stroke();
    ctx2.restore();

    // 下：截断 SVD 反卷积（失效实验）
    const h3 = 165;
    const ctx3 = setupHiDPICanvas(c3, width, h3);
    const r3 = makeRect(width, h3, { l: 44, r: 14, t: 28, b: 26 });
    const ymax3 = Math.min(4.5, Math.max(1.3, ...deconv.xhat.map(Math.abs)) * 1.15);
    const mx3 = linearScale([0, N_DECONV - 1], [r3.left, r3.right]);
    const my3 = linearScale([-ymax3 * 0.65, ymax3], [r3.bottom, r3.top]);
    drawGridAndAxes(ctx3, r3, mx3, my3, {
      xTicks: [{ value: 0, label: '0' }, { value: 14, label: '14' }, { value: 27, label: '27' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `失效实验：截断 SVD 反卷积 K=${truncK}（RMS 误差=${deconv.rms.toFixed(3)}，跨过台阶后噪声炸屏！）`,
    });
    const xs = deconv.xTrue.map((_, i) => i);
    drawCurve(ctx3, xs, deconv.xTrue, mx3, my3, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx3, xs, deconv.xhat, mx3, my3, deconv.rms < 0.35 ? COLORS.proj : COLORS.error, { lineWidth: 2.1 });
  }, [eigs, W, wf, deconv, truncK, width]);

  return (
    <div className="lab-card" id="u13-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">自由度 &amp; 失效</span>
          <h4 className="lab-title">自由度台阶（DPSS）· MIMO 注水 · 超分辨反卷积炸屏</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label"><span>半带宽 W</span><span className="slider-value">{W.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.06} max={0.38} step={0.01} value={W} onChange={(e) => setW(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control">
            <div className="slider-label"><span>总发射功率 P</span><span className="slider-value">{power.toFixed(1)}</span></div>
            <input type="range" className="styled-range" min={0.5} max={15} step={0.5} value={power} onChange={(e) => setPower(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control">
            <div className="slider-label"><span>反卷积截断秩 K</span><span className="slider-value">{truncK} / {N_DECONV}</span></div>
            <input type="range" className="styled-range" min={2} max={N_DECONV} step={1} value={truncK} onChange={(e) => setTruncK(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 12 }}>
          <div className="canvas-frame"><canvas ref={dpssRef} /></div>
          <div className="canvas-frame"><canvas ref={wfRef} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={decRef} /></div>

        <div className={`status-banner ${deconv.rms < 0.35 ? 'ok' : 'warn'}`}>
          看清底图！把 <strong>K</strong> 从 3 拉到 11，方块越来越清楚；继续强行往后拉到 20+（去强行恢复谱台阶外几乎为 0 的微弱高频），测量噪声被 <MathTex tex="1/\sigma_k" /> 狂放大几百倍，曲线直接炸屏！
        </div>
      </div>
    </div>
  );
};
