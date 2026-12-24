import React, { useEffect, useMemo, useRef, useState } from 'react';
import { fitBiasVarianceExperiment } from '../../math/contrastLabs';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const BiasVarianceBasisLab: React.FC = () => {
  const [modelKind, setModelKind] = useState<'poly' | 'rbf'>('poly');
  const [degree, setDegree] = useState<number>(10);
  const [logLam, setLogLam] = useState<number>(-1.1);
  const [noiseStd, setNoiseStd] = useState<number>(0.14);
  const [seed, setSeed] = useState<number>(42);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const lambda = Math.pow(10, logLam);
  const res = useMemo(
    () => fitBiasVarianceExperiment({ modelKind, degree, lambda, noiseStd, seed, trials: 5 }),
    [modelKind, degree, lambda, noiseStd, seed],
  );

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const h = 240;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 46, r: 16, t: 30, b: 26 });
    const mx = linearScale([-1.02, 1.02], [r.left, r.right]);
    const my = linearScale([-1.55, 1.55], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel:
        modelKind === 'poly'
          ? `多项式基 d=${degree} · 5 条淡红线 = 5 次换噪声重拟合（看抖动幅度！）`
          : `RBF 核岭回归 λ=${lambda.toFixed(4)} · 蓝虚=真值 绿=5 次平均`,
    });

    // 5 条独立噪声重抽拟合线（直观暴露“方差”！）
    for (const pred of res.trialPreds) {
      const clamped = pred.map((y) => Math.max(-1.8, Math.min(1.8, y)));
      drawCurve(ctx, res.testXs, clamped, mx, my, COLORS.error, { lineWidth: 1.25, alpha: 0.34 });
    }
    // 真实曲线与 5 次均值拟合
    drawCurve(ctx, res.testXs, res.trueYs, mx, my, COLORS.signal, { lineWidth: 2.2, dashed: true });
    drawCurve(
      ctx,
      res.testXs,
      res.meanPred.map((y) => Math.max(-1.8, Math.min(1.8, y))),
      mx,
      my,
      COLORS.proj,
      { lineWidth: 2.5 },
    );

    // 第 1 组训练样本点
    ctx.save();
    for (let i = 0; i < res.trainXs.length; i++) {
      ctx.fillStyle = COLORS.basis;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx(res.trainXs[i]), my(res.trainYs[i]), 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }, [res, modelKind, degree, lambda, width]);

  const isUnder = res.biasSqMean > 0.08;
  const isOver = res.varianceMean > 0.04;

  return (
    <div className="lab-card" id="u16-bias-var">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.accent }}>新增对比实验</span>
          <h4 className="lab-title">偏差–方差权衡：为什么“训练误差最低”的基函数反而最容易在测试集翻车？</h4>
        </div>
        <button type="button" className="lab-btn" onClick={() => setSeed((s) => s + 17)}>
          重抽 5 组噪声
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setModelKind('poly'); setDegree(1); setNoiseStd(0.14); }}>
            欠拟合 d=1 (高偏差 ⚠)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setModelKind('rbf'); setLogLam(-1.1); setNoiseStd(0.14); }}>
            黄金平衡 RBF 适度正则 ✓
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setModelKind('poly'); setDegree(10); setNoiseStd(0.14); }}>
            多项式 d=10 龙格过拟合 (高方差 💥)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setModelKind('rbf'); setLogLam(-4.0); setNoiseStd(0.14); }}>
            零正则 RBF 过拟合 ⚠
          </button>
        </div>

        <div className="formula-bar">
          <MathTex tex="\mathrm{E}\bigl[(f-\hat{f})^2\bigr] = \underbrace{\bigl(f-\mathrm{E}[\hat{f}]\bigr)^2}_{\text{偏差}^2\text{（拟合太僵硬）}} + \underbrace{\mathrm{Var}(\hat{f})}_{\text{方差（太敏感跟着噪声抖）}}" />
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            <button type="button" className={`seg-btn ${modelKind === 'poly' ? 'active' : ''}`} onClick={() => setModelKind('poly')}>多项式基</button>
            <button type="button" className={`seg-btn ${modelKind === 'rbf' ? 'active' : ''}`} onClick={() => setModelKind('rbf')}>RBF 核岭回归</button>
          </div>
          {modelKind === 'poly' ? (
            <div className="slider-control" style={{ minWidth: 185 }}>
              <div className="slider-label"><span>多项式阶数 d</span><span className="slider-value">{degree}</span></div>
              <input type="range" className="styled-range" min={1} max={11} step={1} value={degree} onChange={(e) => setDegree(parseInt(e.target.value, 10))} />
            </div>
          ) : (
            <div className="slider-control" style={{ minWidth: 195 }}>
              <div className="slider-label"><span>正则系数 log₁₀(λ)</span><span className="slider-value">{logLam.toFixed(1)} (λ={lambda.toFixed(4)})</span></div>
              <input type="range" className="styled-range" min={-4} max={0.5} step={0.1} value={logLam} onChange={(e) => setLogLam(parseFloat(e.target.value))} />
            </div>
          )}
          <div className="slider-control" style={{ minWidth: 175 }}>
            <div className="slider-label"><span>噪声强度 σ</span><span className="slider-value">{noiseStd.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.02} max={0.30} step={0.02} value={noiseStd} onChange={(e) => setNoiseStd(parseFloat(e.target.value))} />
          </div>
        </div>

        <div className="canvas-frame"><canvas ref={canvasRef} /></div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">训练 RMSE（只看样本点）</div>
            <div className="metric-val blue">{res.trainRmse.toFixed(3)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">测试 RMSE（真本事）</div>
            <div className={`metric-val ${res.testRmse < 0.22 ? 'green' : 'red'}`}>{res.testRmse.toFixed(3)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">5 次重抽方差 Var（红线抖动度）</div>
            <div className={`metric-val ${isOver ? 'red' : 'green'}`}>{res.varianceMean.toFixed(4)}</div>
          </div>
        </div>

        <div className={`live-narrator-bar${isUnder || isOver ? ' warn' : ''}`}>
          {isOver ? (
            <>
              <strong>实时解说（高方差过拟合 ⚠）：</strong>模型把每个训练样本都几乎穿过去了（训练误差仅{' '}
              <code>{res.trainRmse.toFixed(3)}</code>），但只要换一批微弱噪声，5 条淡红曲线就在两端剧烈飞舞
              （方差 <strong>{res.varianceMean.toFixed(4)}</strong>，测试 RMSE 飙到 <strong>{res.testRmse.toFixed(3)}</strong>）！
              基函数自由度过剩却没有正则刹车，记住的是噪声而不是规律。
            </>
          ) : isUnder ? (
            <>
              <strong>实时解说（高偏差欠拟合 ⚠）：</strong>5 条红线几乎稳如泰山（方差仅 <code>{res.varianceMean.toFixed(4)}</code>），
              可惜基函数太僵硬，压根弯不出正弦曲线的形状（偏差² 高达 <strong>{res.biasSqMean.toFixed(3)}</strong>，测试 RMSE ={' '}
              <strong>{res.testRmse.toFixed(3)}</strong>）。
            </>
          ) : (
            <>
              <strong>实时解说（偏差–方差甜蜜点 ✓）：</strong>适度正则压住了曲线抖动（方差 <code>{res.varianceMean.toFixed(4)}</code>），
              同时保留了足够弯曲自由度跟上真曲线（偏差² <code>{res.biasSqMean.toFixed(4)}</code>），
              测试 RMSE 降到仅 <strong>{res.testRmse.toFixed(3)}</strong>！
            </>
          )}
        </div>
      </div>
    </div>
  );
};
