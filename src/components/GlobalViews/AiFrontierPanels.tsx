import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  simulateDiffusionSpectral2D,
  simulateHippoLegendreMemory,
  simulateQuantumVsClassicalMeasurement,
  type HippoSignalKind,
  type QuantumMeasureBasis,
} from '../../math/aiFrontiers';
import type { RgbImage, SceneName } from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { ImageCompareCurtain } from '../../viz/MediaCompare';
import { UserPhotoPicker } from '../../viz/UserMediaInputs';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

// ============================================================================
// 面板 A：HiPPO / S4 / Mamba 连续历史勒让德基在线记忆（信号与系统在 AI 时代的复活）
// ============================================================================

export const HippoMambaLabPanel: React.FC = () => {
  const [orderN, setOrderN] = useState<number>(10);
  const [nowRatio, setNowRatio] = useState<number>(0.92);
  const [sigKind, setSigKind] = useState<HippoSignalKind>('earlyCode');

  const wrapRef = useRef<HTMLDivElement>(null);
  const curveRef = useRef<HTMLCanvasElement>(null);
  const coeffRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const res = useMemo(
    () => simulateHippoLegendreMemory(orderN, nowRatio, sigKind),
    [orderN, nowRatio, sigKind],
  );

  useEffect(() => {
    const c1 = curveRef.current;
    const c2 = coeffRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 235;

    // 左图：全历史曲线 vs HiPPO N阶勒让德记忆重建 vs 普通指数遗忘 RNN
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 14, t: 30, b: 26 });
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([-1.3, 1.85], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: 't=0' }, { value: 0.16, label: '早期密钥' }, { value: res.nowTime, label: `当前 ${res.nowTime.toFixed(2)}` }, { value: 1, label: '1.0' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yLabel: `全历史记忆对比（HiPPO 保住早期脉冲 ${res.earlyPulseRetainedPct.toFixed(0)}%！）`,
    });

    // 高亮早期关键脉冲区
    if (sigKind === 'earlyCode') {
      ctx1.fillStyle = 'rgba(245, 158, 11, 0.13)';
      ctx1.fillRect(mx1(0.09), r1.top, mx1(0.23) - mx1(0.09), r1.height);
    }

    // 完整真实信号（含未来虚线）
    drawCurve(ctx1, res.ts, res.signal, mx1, my1, '#94a3b8', { lineWidth: 1.4, dashed: true });
    const pastTs = res.ts.slice(0, res.nowIdx + 1);
    drawCurve(ctx1, pastTs, res.signal.slice(0, res.nowIdx + 1), mx1, my1, COLORS.signal, { lineWidth: 1.7 });
    // 普通指数遗忘 RNN（红色：只记得眼前，早期脉冲归零）
    drawCurve(ctx1, pastTs, res.slidingWindowRecon, mx1, my1, COLORS.error, { lineWidth: 1.7, dashed: true });
    // HiPPO 勒让德正交基状态重建（绿色粗线：仅 N 个状态系数就记住了整段历史！）
    drawCurve(ctx1, pastTs, res.hippoRecon, mx1, my1, COLORS.proj, { lineWidth: 2.5 });

    // 当前时刻竖线
    ctx1.strokeStyle = '#4f46e5';
    ctx1.lineWidth = 1.6;
    ctx1.beginPath();
    ctx1.moveTo(mx1(res.nowTime), r1.top);
    ctx1.lineTo(mx1(res.nowTime), r1.bottom);
    ctx1.stroke();

    // 右图：N 个勒让德状态向量 c_0..c_{N-1} 与左半平面极点 -1..-N
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 30, b: 26 });
    const maxC = Math.max(0.45, ...res.coeffs.map(Math.abs)) * 1.18;
    const mx2 = linearScale([-0.6, orderN - 0.4], [r2.left, r2.right]);
    const my2 = linearScale([-maxC, maxC], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: Array.from({ length: Math.min(orderN, 6) }, (_, i) => {
        const idx = Math.round((i * (orderN - 1)) / Math.max(1, Math.min(orderN, 6) - 1));
        return { value: idx, label: `c_${idx}` };
      }),
      yTicks: [{ value: -maxC * 0.7, label: (-maxC * 0.7).toFixed(1) }, { value: 0, label: '0' }, { value: maxC * 0.7, label: (maxC * 0.7).toFixed(1) }],
      yLabel: `状态向量 c(t) ∈ ℝ^${orderN}（极点 λ = -1..-${orderN} 全在左半平面！）`,
    });
    const bw = Math.max(6, (r2.width / (orderN + 1)) * 0.58);
    const y0 = my2(0);
    res.coeffs.forEach((c, n) => {
      const yVal = my2(c);
      ctx2.fillStyle = c >= 0 ? COLORS.proj : COLORS.accent;
      ctx2.fillRect(mx2(n) - bw / 2, Math.min(y0, yVal), bw, Math.max(2, Math.abs(yVal - y0)));
    });
  }, [res, orderN, sigKind, width]);

  return (
    <div ref={wrapRef}>
      <div className="formula-bar" style={{ marginBottom: 12 }}>
        <MathTex tex="\frac{\mathrm{d}}{\mathrm{d}t}\boldsymbol{c}(t) = \frac{1}{t}\boldsymbol{A}\boldsymbol{c}(t) + \frac{1}{t}\boldsymbol{B}f(t), \qquad c_n(t) = \langle f_{[0,t]},\, \varphi_n^{(t)}\rangle_{\text{Legendre}}" />
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <span style={{ fontSize: 13 }}>
          <strong>电子信息同学狂喜：</strong>大二学的状态空间方程 + U01 勒让德多项式 = 当红大模型架构 <strong>HiPPO / S4 / Mamba</strong>！
        </span>
      </div>

      <div className="lab-controls">
        <div className="slider-control" style={{ minWidth: 210 }}>
          <div className="slider-label">
            <span>勒让德状态维数 N</span>
            <span className="slider-value">N = {orderN} 个浮点数</span>
          </div>
          <input type="range" className="styled-range" min={3} max={18} step={1} value={orderN} onChange={(e) => setOrderN(parseInt(e.target.value, 10))} />
        </div>
        <div className="slider-control" style={{ minWidth: 200 }}>
          <div className="slider-label">
            <span>流式推进时刻 t</span>
            <span className="slider-value">{res.nowTime.toFixed(2)}</span>
          </div>
          <input type="range" className="styled-range" min={0.3} max={1.0} step={0.02} value={nowRatio} onChange={(e) => setNowRatio(parseFloat(e.target.value))} />
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${sigKind === 'earlyCode' ? 'active' : ''}`} onClick={() => setSigKind('earlyCode')}>
            开头藏暗号脉冲
          </button>
          <button type="button" className={`seg-btn ${sigKind === 'multiscale' ? 'active' : ''}`} onClick={() => setSigKind('multiscale')}>
            多频+阶跃长波
          </button>
        </div>
      </div>

      <div className="grid-2">
        <div className="canvas-frame"><canvas ref={curveRef} style={{ display: 'block' }} /></div>
        <div className="canvas-frame"><canvas ref={coeffRef} style={{ display: 'block' }} /></div>
      </div>

      <div className="shock-callout" style={{ marginTop: 12 }}>
        <strong>一眼看懂为什么 Mamba 能以 O(L) 线性复杂度记住超长上下文：</strong>
        普通 RNN 像漏底水桶（红虚线，走到 <code>t={res.nowTime.toFixed(2)}</code> 时早已把开头 <code>t=0.16</code> 的黄色暗号忘得一干二净，误差 <strong>{res.naiveMse.toFixed(3)}</strong>）；
        而 HiPPO/Mamba 每一步用状态矩阵 <MathTex tex="\boldsymbol{A}" /> 实时更新整段历史在<strong>前 {orderN} 阶勒让德正交多项式基</strong>上的投影坐标（绿实线，误差仅 <strong>{res.hippoMse.toFixed(4)}</strong>），不必像 Transformer 那样背着整本 KV-Cache 也能抓牢早期关键信息！
      </div>
    </div>
  );
};

// ============================================================================
// 面板 B：Diffusion 扩散生成 = 2D 频谱信噪比淹没与由粗到细维纳重建（支持上传自有照片！）
// ============================================================================

export const DiffusionSpectralLabPanel: React.FC = () => {
  const [scene, setScene] = useState<SceneName>('citySunset');
  const [customPhoto, setCustomPhoto] = useState<RgbImage | null>(null);
  const [stepT, setStepT] = useState<number>(0.55);

  const wrapRef = useRef<HTMLDivElement>(null);
  const specCanvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const diff = useMemo(
    () => simulateDiffusionSpectral2D(customPhoto ?? scene, stepT, 202624),
    [customPhoto, scene, stepT],
  );

  useEffect(() => {
    const c = specCanvasRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 252;
    const ctx = setupHiDPICanvas(c, w, h);
    const r = makeRect(w, h, { l: 46, r: 14, t: 32, b: 30 });

    // 对数纵坐标绘制 16 个空间频率壳：信号功率 ᾱ_t S_0(k) vs 白噪声海平面 (1-ᾱ_t)σ²
    const logMin = -5.2;
    const logMax = 0.6;
    const mx = linearScale([0.4, 16.6], [r.left, r.right]);
    const my = linearScale([logMin, logMax], [r.bottom, r.top]);

    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [
        { value: 1, label: 'k=1(大轮廓)' },
        { value: 6, label: 'k=6(建筑边)' },
        { value: 11, label: 'k=11' },
        { value: 16, label: 'k=16(细窗格)' },
      ],
      yTicks: [
        { value: -4, label: '10⁻⁴' },
        { value: -2, label: '10⁻²' },
        { value: 0, label: '10⁰' },
      ],
      yLabel: `2D 频谱功率 vs 噪声海平面（已浮出水面 ${diff.unlockedShellCount}/16 个频带！）`,
    });

    const bw = Math.max(6, (r.width / 17) * 0.62);
    diff.shells.forEach((sh) => {
      const logSig = Math.max(logMin, Math.min(logMax, Math.log10(Math.max(1e-6, sh.signalPower))));
      const yTop = my(logSig);
      ctx.fillStyle = sh.unlocked ? COLORS.proj : 'rgba(148, 163, 184, 0.55)';
      ctx.fillRect(mx(sh.shell) - bw / 2, yTop, bw, Math.max(2, r.bottom - yTop));
    });

    // 红色水平虚线：当前时刻各频点白噪声功率海平面
    const noiseLog = Math.max(logMin, Math.min(logMax, Math.log10(Math.max(1e-6, diff.shells[0].noisePower))));
    const yNoise = my(noiseLog);
    ctx.save();
    ctx.strokeStyle = COLORS.error;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(r.left, yNoise);
    ctx.lineTo(r.right, yNoise);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.error;
    ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('白噪声淹没线 (SNR = 1 门槛)', r.right - 4, Math.max(r.top + 13, yNoise - 6));
    ctx.restore();
  }, [diff, width]);

  return (
    <div ref={wrapRef}>
      <div className="formula-bar" style={{ marginBottom: 12 }}>
        <MathTex tex="\boldsymbol{x}_t = \sqrt{\bar{\alpha}_t}\,\boldsymbol{x}_0 + \sqrt{1-\bar{\alpha}_t}\,\boldsymbol{\varepsilon}, \qquad \hat{X}_0(\boldsymbol{k}) = \frac{\mathrm{SNR}_t(\boldsymbol{k})}{1 + \mathrm{SNR}_t(\boldsymbol{k})}\cdot\frac{X_t(\boldsymbol{k})}{\sqrt{\bar{\alpha}_t}}" />
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <span style={{ fontSize: 13 }}>
          不用怕随机微分方程——<strong>扩散去噪在频域里就是由低频到高频逐级浮出水面的多尺度维纳滤波（U04+U13）！</strong>
        </span>
      </div>

      <div className="lab-controls">
        <div className="slider-control" style={{ minWidth: 250 }}>
          <div className="slider-label">
            <span>反向生成进度（从 t=0.95 纯雪花 ← 拖向 → t=0 高清成图）</span>
            <span className="slider-value">t = {stepT.toFixed(2)}</span>
          </div>
          <input type="range" className="styled-range" min={0} max={0.95} step={0.03} value={stepT} onChange={(e) => setStepT(parseFloat(e.target.value))} />
        </div>
        <div className="seg-group">
          <button type="button" className="seg-btn" onClick={() => setStepT(0.88)}>① t=0.88 初现轮廓</button>
          <button type="button" className="seg-btn" onClick={() => setStepT(0.52)}>② t=0.52 长出结构</button>
          <button type="button" className="seg-btn" onClick={() => setStepT(0.12)}>③ t=0.12 补齐纹理</button>
        </div>
      </div>

      <div className="lab-controls" style={{ marginTop: -4 }}>
        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${!customPhoto && scene === 'citySunset' ? 'active' : ''}`}
            onClick={() => { setCustomPhoto(null); setScene('citySunset'); }}
          >
            城市日落
          </button>
          <button
            type="button"
            className={`seg-btn ${!customPhoto && scene === 'stripeBoard' ? 'active' : ''}`}
            onClick={() => { setCustomPhoto(null); setScene('stripeBoard'); }}
          >
            高频条纹卡
          </button>
        </div>
        <UserPhotoPicker
          targetSize={64}
          hasCustom={customPhoto !== null}
          onSelectImage={(img) => setCustomPhoto(img)}
          onReset={() => setCustomPhoto(null)}
        />
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <ImageCompareCurtain
            before={diff.noisyXt}
            after={diff.denoisedX0Hat}
            beforeLabel={`带噪图 x_t (${diff.noisyPsnr.toFixed(1)} dB)`}
            afterLabel={`频域去噪预测 (${diff.denoisedPsnr.toFixed(1)} dB)`}
            height={252}
            diffGain={3.5}
          />
        </div>
        <div className="canvas-frame">
          <canvas ref={specCanvasRef} style={{ display: 'block' }} />
        </div>
      </div>

      <div className="shock-callout" style={{ marginTop: 12 }}>
        <strong>彻底看穿 Sora / Stable Diffusion 为什么总是“先画大色块轮廓、最后才描胡须和窗格”：</strong>
        自然图像能量谱天生左高右低（<MathTex tex="1/f^\alpha" /> 幂律），而高斯白噪声红线全场一样平！
        在去噪早期（点「① t=0.88」），只有最左边两三根低频绿柱高过红色噪声线（<MathTex tex="\mathrm{SNR}\ge 1" />），高频全淹在水下；随着噪声退潮（往左拖滑块），中频边缘与高频细节依次浮出水面——跟 <strong>U13 MIMO 注水</strong> 和 <strong>U17 神经网络谱偏差</strong> 分毫不差！
      </div>
    </div>
  );
};

// ============================================================================
// 面板 C：经典波正交投影 vs 量子态测量坍缩（90% 共基同构 + 10% 唯一分水岭）
// ============================================================================

export const QuantumCollapseDividerLab: React.FC = () => {
  const [alphaDeg, setAlphaDeg] = useState<number>(45);
  const [phaseDeg, setPhaseDeg] = useState<number>(0);
  const [basis, setBasis] = useState<QuantumMeasureBasis>('Z');
  const [shots, setShots] = useState<number>(50);
  const [seed, setSeed] = useState<number>(202608);

  const wrapRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const qRes = useMemo(
    () => simulateQuantumVsClassicalMeasurement(alphaDeg, phaseDeg, basis, shots, seed),
    [alphaDeg, phaseDeg, basis, shots, seed],
  );

  useEffect(() => {
    const cL = leftRef.current;
    const cR = rightRef.current;
    if (!cL || !cR) return;
    const w = cL.parentElement?.clientWidth || 300;
    const h = 215;

    // 左：经典通信 I/Q 投影接收机 —— 一次测量同时确定性读出两路基系数，信号毫发无损
    const ctxL = setupHiDPICanvas(cL, w, h);
    const rL = makeRect(w, h, { l: 42, r: 16, t: 30, b: 28 });
    const mxL = linearScale([-0.5, 1.5], [rL.left, rL.right]);
    const myL = linearScale([0, 1.15], [rL.bottom, rL.top]);
    drawGridAndAxes(ctxL, rL, mxL, myL, {
      xTicks: [{ value: 0, label: '基 0 分量 |c₀|' }, { value: 1, label: '基 1 分量 |c₁|' }],
      yTicks: [{ value: 0, label: '0' }, { value: 0.71, label: '0.71' }, { value: 1, label: '1.0' }],
      yLabel: '经典波：1 次内积同时精确读出全部坐标（无坍缩）',
    });
    const bw = Math.min(54, rL.width * 0.24);
    [0, 1].forEach((idx) => {
      const val = qRes.classicalReadout[idx];
      ctxL.fillStyle = idx === 0 ? COLORS.signal : COLORS.proj;
      ctxL.fillRect(mxL(idx) - bw / 2, myL(val), bw, Math.max(2, rL.bottom - myL(val)));
      ctxL.fillStyle = COLORS.textDark;
      ctxL.font = 'bold 11.5px sans-serif';
      ctxL.textAlign = 'center';
      ctxL.fillText(val.toFixed(2), mxL(idx), myL(val) - 6);
    });

    // 右：量子投影测量 —— 单次坍缩为 0 或 1，N 次统计直方图逼近玻恩概率 |⟨b_k|ψ⟩|²
    const ctxR = setupHiDPICanvas(cR, w, h);
    const rR = makeRect(w, h, { l: 42, r: 16, t: 30, b: 28 });
    const mxR = linearScale([-0.5, 1.5], [rR.left, rR.right]);
    const myR = linearScale([0, 1.15], [rR.bottom, rR.top]);
    drawGridAndAxes(ctxR, rR, mxR, myR, {
      xTicks: [{ value: 0, label: qRes.basisLabels[0].split(' ')[0] }, { value: 1, label: qRes.basisLabels[1].split(' ')[0] }],
      yTicks: [{ value: 0, label: '0%' }, { value: 0.5, label: '50%' }, { value: 1, label: '100%' }],
      yLabel: `量子测量：单次必坍缩（本发命中 ${qRes.basisLabels[qRes.singleShotOutcome].split(' ')[0]}），${shots} 次统计逼近 |c|²`,
    });

    const probs = [qRes.prob0, qRes.prob1];
    const freqs = [qRes.freq0, qRes.freq1];
    [0, 1].forEach((idx) => {
      // 实测频率实心柱
      const fv = freqs[idx];
      ctxR.fillStyle = idx === 0 ? 'rgba(124, 58, 237, 0.78)' : 'rgba(15, 118, 110, 0.82)';
      ctxR.fillRect(mxR(idx) - bw / 2, myR(fv), bw, Math.max(2, rR.bottom - myR(fv)));

      // 理论玻恩概率 |⟨b_k|ψ⟩|² 虚线框
      const pv = probs[idx];
      ctxR.strokeStyle = '#dc2626';
      ctxR.lineWidth = 2;
      ctxR.setLineDash([4, 3]);
      ctxR.strokeRect(mxR(idx) - bw / 2 - 2, myR(pv), bw + 4, Math.max(2, rR.bottom - myR(pv)));
      ctxR.setLineDash([]);

      ctxR.fillStyle = COLORS.textDark;
      ctxR.font = 'bold 11px sans-serif';
      ctxR.textAlign = 'center';
      ctxR.fillText(`实测 ${(fv * 100).toFixed(0)}% (理论 ${(pv * 100).toFixed(0)}%)`, mxR(idx), Math.min(myR(fv), myR(pv)) - 6);
    });
  }, [qRes, shots, width]);

  return (
    <div ref={wrapRef}>
      <div className="formula-bar">
        <MathTex tex="|\psi\rangle = \cos\alpha\,|0\rangle + \mathrm{e}^{\mathrm{j}\phi}\sin\alpha\,|1\rangle, \qquad P(b_k) = |\langle b_k|\psi\rangle|^2" />
        <span style={{ color: 'var(--text-muted)' }}>·</span>
        <span style={{ fontSize: 13 }}>
          电子信息同学学量子最痛快的一句话：<strong>前 90% 的态展开与换基完全同构，唯独“测量”从同时读数变成了随机投影坍缩！</strong>
        </span>
      </div>

      <div className="lab-controls">
        <div className="slider-control" style={{ minWidth: 185 }}>
          <div className="slider-label"><span>叠加角 α</span><span className="slider-value">{alphaDeg}°</span></div>
          <input type="range" className="styled-range" min={0} max={90} step={5} value={alphaDeg} onChange={(e) => setAlphaDeg(parseInt(e.target.value, 10))} />
        </div>
        <div className="slider-control" style={{ minWidth: 185 }}>
          <div className="slider-label"><span>相对相位 φ</span><span className="slider-value">{phaseDeg}°</span></div>
          <input type="range" className="styled-range" min={0} max={180} step={15} value={phaseDeg} onChange={(e) => setPhaseDeg(parseInt(e.target.value, 10))} />
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${basis === 'Z' ? 'active' : ''}`} onClick={() => setBasis('Z')}>
            直接测 Z 基 {'{|0⟩,|1⟩}'}
          </button>
          <button type="button" className={`seg-btn ${basis === 'X' ? 'active' : ''}`} onClick={() => setBasis('X')}>
            过 Hadamard 门测 X 基 {'{|+⟩,|−⟩}'}
          </button>
        </div>
      </div>

      <div className="lab-controls" style={{ marginTop: -4 }}>
        <div className="seg-group">
          {[1, 10, 50, 500].map((n) => (
            <button key={n} type="button" className={`seg-btn ${shots === n ? 'active' : ''}`} onClick={() => setShots(n)}>
              重复制备测量 {n} 次
            </button>
          ))}
        </div>
        <button type="button" className="lab-btn" onClick={() => setSeed((s) => s + 97)}>
          <RefreshCw size={13} /> 重新掷量子骰子
        </button>
      </div>

      <div className="grid-2">
        <div className="twin-world-card">
          <span className="twin-badge">经典信号 · 一次内积全读出</span>
          <div className="canvas-frame"><canvas ref={leftRef} style={{ display: 'block' }} /></div>
        </div>
        <div className="twin-world-card">
          <span className="twin-badge teal">量子世界 · 单次坍缩与玻恩统计（红虚框=理论 |c|²）</span>
          <div className="canvas-frame"><canvas ref={rightRef} style={{ display: 'block' }} /></div>
        </div>
      </div>

      <div className="shock-callout">
        <strong>必做神级小实验（一眼看懂量子计算 Hadamard 门干嘛用的！）：</strong>
        先把叠加角停在 <code>α = 45°</code>，在「直接测 Z 基」下来回拉「相对相位 φ（0° → 180°）」——你会发现右边概率死死停在 <strong>50% / 50%</strong> 根本看不出相位变化！
        现在点一下切换到<strong>「过 Hadamard 门测 X 基（U15）」</strong>再拉相位 φ：<code>φ = 0°</code> 时相长干涉 <strong>100% 坍缩到 |+⟩</strong>，<code>φ = 180°</code> 时相消干涉 <strong>100% 坍缩到 |−⟩</strong>！所谓量子算法，本质就是<strong>通过酉矩阵换基让好答案相长干涉、坏答案相消抵消</strong>！
      </div>
    </div>
  );
};
