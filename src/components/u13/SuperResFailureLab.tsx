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
      xhat = truncatedSvdDeconvolve(H_BLUR, yNoisy, truncK).xhat;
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
      yLabel: `${method === 'tsvd' ? `截断 SVD (K=${truncK})` : `Tikhonov 正则 (λ=${lambda.toFixed(3)})`} · RMS 误差 = ${rec.rms.toFixed(3)}`,
    });
    const xs = X_TRUE.map((_, i) => i);
    drawCurve(ctx, xs, X_TRUE, mx, my, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx, xs, rec.xhat, mx, my, rec.rms < 0.35 ? COLORS.proj : COLORS.error, { lineWidth: 2.2 });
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
            onClick={() => { setMethod('tikhonov'); setLambda(0.078); setNoiseAmp(0.014); }}
          >
            最佳阻尼清晰复原 ✓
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
              <input type="range" className="styled-range" min={2} max={N} step={1} value={truncK} onChange={(e) => setTruncK(parseInt(e.target.value, 10))} />
            </div>
          ) : (
            <div className="slider-control" style={{ minWidth: 210 }}>
              <div className="slider-label"><span>正则系数 λ</span><span className="slider-value">{lambda.toFixed(3)}</span></div>
              <input type="range" className="styled-range" min={0.002} max={0.35} step={0.004} value={lambda} onChange={(e) => setLambda(parseFloat(e.target.value))} />
            </div>
          )}
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label"><span>测量噪声幅值</span><span className="slider-value">{noiseAmp.toFixed(3)}</span></div>
            <input type="range" className="styled-range" min={0.0} max={0.04} step={0.002} value={noiseAmp} onChange={(e) => setNoiseAmp(parseFloat(e.target.value))} />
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
                  <strong>实时解说（TSVD 硬截断）：</strong>保留前 <strong>K = {truncK}</strong> 个奇异方向，
                  最末奇异值仅 <code>σ_{truncK} = {minSigma.toExponential(2)}</code>，直接求逆会把噪声放大{' '}
                  <strong>{amp >= 1000 ? amp.toExponential(1) : amp.toFixed(1)}×</strong>！
                  {rec.rms >= 0.35
                    ? ` 当前 RMS 误差飙到 ${rec.rms.toFixed(3)}——这就是“盲目超分辨爆炸”，快点上方「最佳阻尼清晰复原」救场！`
                    : ` 当前噪声控制良好，RMS 误差 = ${rec.rms.toFixed(3)}（把 K 拉到 24 以上即可亲眼看炸屏）。`}
                </>
              ) : lambda > 0.22 ? (
                <>
                  <strong>实时解说（过度阻尼发糊）：</strong><code>λ = {lambda.toFixed(3)}</code> 把噪声压得很死，
                  但连有用的高频边缘分量也一起压扁了（偏差变大），方脉冲被抹成矮馒头，RMS ={' '}
                  <code>{rec.rms.toFixed(3)}</code>。
                </>
              ) : lambda < 0.025 && noiseAmp > 0 ? (
                <>
                  <strong>实时解说（阻尼不足 ⚠）：</strong><code>λ = {lambda.toFixed(3)}</code> 太小，
                  挡不住小奇异值对测量噪声（<code>{noiseAmp.toFixed(3)}</code>）的放大，RMS 误差升至{' '}
                  <code>{rec.rms.toFixed(3)}</code>。
                </>
              ) : (
                <>
                  <strong>实时解说（阻尼甜蜜点 ✓）：</strong>Tikhonov 用软滤波因子 σ/(σ²+λ²) 平滑压住噪声，
                  既不炸屏也不发糊，当前 RMS 误差仅 <strong>{rec.rms.toFixed(3)}</strong>——反问题的核心就是在“清晰度”与“稳健性”之间折中！
                </>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};
