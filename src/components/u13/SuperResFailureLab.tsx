import React, { useEffect, useMemo, useRef, useState } from 'react';
import { svdReal } from '../../math/common';
import { gaussianBlurMatrix, matVec, truncatedSvdDeconvolve } from '../../math/u13';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const N = 28;
const H_BLUR = gaussianBlurMatrix(N, 1.7);
const SVD_H = svdReal(H_BLUR);
const X_TRUE = Array.from({ length: N }, (_, i) => (i >= 10 && i <= 17 ? 1 : 0));
const Y_CLEAN = matVec(H_BLUR, X_TRUE);

export const SuperResFailureLab: React.FC = () => {
  const [method, setMethod] = useState<'tsvd' | 'tikhonov'>('tsvd');
  const [truncK, setTruncK] = useState<number>(11);
  const [lambda, setLambda] = useState<number>(0.08);
  const [noiseAmp, setNoiseAmp] = useState<number>(0.014);

  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const rec = useMemo(() => {
    const yNoisy = Y_CLEAN.map((v, i) => v + noiseAmp * Math.sin(i * 1.9 + 0.4));
    let xhat: number[];
    if (method === 'tsvd') {
      xhat = truncatedSvdDeconvolve(H_BLUR, yNoisy, truncK, SVD_H).xhat;
    } else {
      xhat = new Array<number>(N).fill(0);
      for (let k = 0; k < N; k++) {
        const s = SVD_H.S[k];
        let uty = 0;
        for (let i = 0; i < N; i++) uty += SVD_H.U[i][k] * yNoisy[i];
        const filter = s / (s * s + lambda * lambda);
        for (let j = 0; j < N; j++) xhat[j] += filter * uty * SVD_H.V[j][k];
      }
    }
    const rms = Math.sqrt(xhat.reduce((s, v, i) => s + (v - X_TRUE[i]) ** 2, 0) / N);
    return { xhat, rms };
  }, [method, truncK, lambda, noiseAmp]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 195;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 46, r: 16, t: 28, b: 26 });
    const ymax = Math.min(4.5, Math.max(1.3, ...rec.xhat.map(Math.abs)) * 1.15);
    const mx = linearScale([0, N - 1], [r.left, r.right]);
    const my = linearScale([-ymax * 0.65, ymax], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 14, label: '14' }, { value: 27, label: '27' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `${method === 'tsvd' ? `截断 SVD (K=${truncK})` : `Tikhonov 正则 (α=${lambda.toFixed(3)})`} · RMS 误差 = ${rec.rms.toFixed(3)}`,
    });
    const xs = X_TRUE.map((_, i) => i);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.left, r.top, r.width, r.height);
    ctx.clip();
    drawCurve(ctx, xs, X_TRUE, mx, my, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx, xs, rec.xhat, mx, my, rec.rms < 0.35 ? COLORS.proj : COLORS.error, { lineWidth: 2.2 });
    ctx.restore();
  }, [rec, method, truncK, lambda, width]);

  return (
    <div className="lab-card" id="u13-superres-fail">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效实验室</span>
          <h4 className="lab-title">盲目超分辨爆炸：硬截断 TSVD vs 柔阻尼 Tikhonov 正则</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${method === 'tsvd' ? 'active' : ''}`} onClick={() => setMethod('tsvd')}>截断 SVD (硬切)</button>
          <button type="button" className={`seg-btn ${method === 'tikhonov' ? 'active' : ''}`} onClick={() => setMethod('tikhonov')}>Tikhonov (软阻尼)</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setMethod('tsvd'); setTruncK(26); setNoiseAmp(0.014); }}
          >
            直接求逆噪声核爆 💥
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setMethod('tikhonov'); setLambda(0.08); setNoiseAmp(0.014); }}
          >
            试一档中等阻尼
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => { setMethod('tikhonov'); setLambda(0.32); setNoiseAmp(0.014); }}
          >
            过度阻尼发糊
          </button>
        </div>
        <div className="lab-controls">
          {method === 'tsvd' ? (
            <div className="slider-control" style={{ minWidth: 210 }}>
              <div className="slider-label"><span>截断秩 K（拉到 24 看炸屏！）</span><span className="slider-value">{truncK} / {N}</span></div>
              <input type="range" className="styled-range" aria-label="截断秩 K" min={2} max={N} step={1} value={truncK} onChange={(e) => setTruncK(parseInt(e.target.value, 10))} />
            </div>
          ) : (
            <div className="slider-control" style={{ minWidth: 210 }}>
              <div className="slider-label"><span>阻尼 α（惩罚系数为 α²）</span><span className="slider-value">{lambda.toFixed(3)}</span></div>
              <input type="range" className="styled-range" aria-label="阻尼 α" min={0.002} max={0.35} step={0.002} value={lambda} onChange={(e) => setLambda(parseFloat(e.target.value))} />
            </div>
          )}
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label"><span>测量噪声幅值</span><span className="slider-value">{noiseAmp.toFixed(3)}</span></div>
            <input type="range" className="styled-range" aria-label="测量噪声幅值" min={0.0} max={0.04} step={0.002} value={noiseAmp} onChange={(e) => setNoiseAmp(parseFloat(e.target.value))} />
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>

        {(() => {
          const minSigma = SVD_H.S[Math.max(0, truncK - 1)];
          const amp = 1 / Math.max(1e-9, minSigma);
          return (
            <div className={`live-narrator-bar${rec.rms >= 0.35 ? ' warn' : ''}`}>
              {method === 'tsvd' ? (
                <>
                  <strong>硬截断保留 {truncK} 个方向。</strong>最后一个奇异值为 <code>{minSigma.toExponential(2)}</code>，
                  对应方向的读数误差经求逆放大约 <strong>{amp >= 1000 ? amp.toExponential(1) : amp.toFixed(1)} 倍</strong>。
                  当前均方根误差为 {rec.rms.toFixed(3)}。固定噪声，试试少留一项或多留一项。
                </>
              ) : (
                <>
                  <strong>平滑阻尼。</strong>各方向的复原倍率为 σ/(σ²+α²)。当前 α = {lambda.toFixed(3)}，
                  对应惩罚系数 λ = {Number((lambda * lambda).toPrecision(3))}，均方根误差为 <strong>{rec.rms.toFixed(3)}</strong>。
                  {noiseAmp === 0 ? '这里没有额外噪声，注意阻尼本身会压低反差。' : '试着同时观察边缘钝化和背景波动。哪种误差对你的任务影响更大？'}
                </>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};
