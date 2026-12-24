import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeMse,
  computeResidualSpectrum,
  evalMlpBatch,
  evalTargetWave,
  fitOutputLayerRidge,
  forwardMlp,
  initMlp,
  trainMlpSteps,
  type InputMode,
  type MlpModel,
  type TargetWaveKind,
} from '../../math/u17';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const TRAIN_XS = Array.from({ length: 48 }, (_, i) => -1 + (2 * i) / 47);
const PLOT_XS = Array.from({ length: 120 }, (_, i) => -1.42 + (2.84 * i) / 119);
const NEURON_COLORS = ['#d97706', '#7c3aed', '#0284c7', '#dc2626', '#0f766e'];

export const NnBasisLab: React.FC = () => {
  const [waveKind, setWaveKind] = useState<TargetWaveKind>('twoTone');
  const [customYs, setCustomYs] = useState<number[] | null>(null);
  const [inputMode, setInputMode] = useState<InputMode>('raw');
  const [trainHidden, setTrainHidden] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [spotNeuron, setSpotNeuron] = useState<number | null>(null);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const [model, setModel] = useState<MlpModel>(() => initMlp(10, 'raw', 202617));
  const drawing = useRef(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const curveRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const trainYs = useMemo(() => customYs ?? TRAIN_XS.map((x) => evalTargetWave(x, waveKind)), [customYs, waveKind]);
  const plotTrueYs = useMemo(() => PLOT_XS.map((x) => {
    if (!customYs) return evalTargetWave(x, waveKind);
    const idx = Math.max(0, Math.min(47, Math.round(((x + 1) / 2) * 47)));
    return customYs[idx];
  }), [customYs, waveKind]);

  const initSpec = useMemo(() => {
    const m0 = initMlp(10, inputMode, 202617);
    return computeResidualSpectrum(trainYs, evalMlpBatch(m0, TRAIN_XS), 12);
  }, [trainYs, inputMode]);

  const resetModel = (nextMode = inputMode) => { setRunning(false); setModel(initMlp(10, nextMode, 202617)); };

  useEffect(() => {
    if (!running) return;
    const id = window.requestAnimationFrame(() => {
      setModel((prev) =>
        trainMlpSteps(prev, TRAIN_XS, trainYs, {
          steps: 4,
          lr: inputMode === 'fourier' ? 0.045 : 0.06,
          momentum: 0.85,
          trainHidden,
        }),
      );
    });
    return () => window.cancelAnimationFrame(id);
  }, [running, model.step, trainYs, trainHidden, inputMode]);

  const stats = useMemo(() => {
    const trainPreds = evalMlpBatch(model, TRAIN_XS);
    const plotForwards = PLOT_XS.map((x) => forwardMlp(model, x));
    const plotPreds = plotForwards.map((r) => r.pred);
    const mseIn = computeMse(trainYs, trainPreds);
    const currSpec = computeResidualSpectrum(trainYs, trainPreds, 12);
    return { plotForwards, plotPreds, mseIn, currSpec };
  }, [model, trainYs]);

  const paintTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = curveRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const plotL = 42, plotR = rect.width - 14, plotT = 28, plotB = rect.height - 28;
    const x = -1.42 + ((e.clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * 2.84;
    const idx = Math.round(((x + 1) / 2) * 47);
    if (idx < 0 || idx >= 48) return;
    const val = Math.max(-1.3, Math.min(1.3, -1.55 + (1 - (e.clientY - rect.top - plotT) / Math.max(1, plotB - plotT)) * 3.1));
    setCustomYs((prev) => {
      const base = prev ? [...prev] : TRAIN_XS.map((tx) => evalTargetWave(tx, waveKind));
      base[idx] = val;
      if (idx > 0) base[idx - 1] = 0.65 * base[idx - 1] + 0.35 * val;
      if (idx < 47) base[idx + 1] = 0.65 * base[idx + 1] + 0.35 * val;
      return base;
    });
  };

  useEffect(() => {
    const c1 = curveRef.current, c2 = specRef.current;
    if (!c1 || !c2) return;
    const w1 = c1.parentElement?.clientWidth || 440, h1 = 265;
    const ctx1 = setupHiDPICanvas(c1, w1, h1);
    const r1 = makeRect(w1, h1, { l: 42, r: 14, t: 28, b: 28 });
    const mx1 = linearScale([-1.42, 1.42], [r1.left, r1.right]);
    const my1 = linearScale([-1.55, 1.55], [r1.bottom, r1.top]);
    ctx1.fillStyle = 'rgba(220,38,38,0.06)';
    ctx1.fillRect(r1.left, r1.top, mx1(-1) - r1.left, r1.height);
    ctx1.fillRect(mx1(1), r1.top, r1.right - mx1(1), r1.height);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `步数 ${model.step} · 可直接涂画 [-1,1] 目标曲线！`,
    });
    for (let i = 0; i < model.hiddenCount; i++) {
      const dim = spotNeuron !== null && spotNeuron !== i;
      drawCurve(ctx1, PLOT_XS, stats.plotForwards.map((f) => f.contributions[i]), mx1, my1, NEURON_COLORS[i % NEURON_COLORS.length], {
        lineWidth: spotNeuron === i ? 3.2 : 1.2,
        alpha: dim ? 0.14 : spotNeuron === i ? 1 : 0.55,
      });
    }
    drawCurve(ctx1, PLOT_XS, plotTrueYs, mx1, my1, COLORS.signal, { lineWidth: 2.0, dashed: true });
    drawCurve(ctx1, PLOT_XS, stats.plotPreds, mx1, my1, COLORS.proj, { lineWidth: activeToken === 'sum' ? 3.2 : 2.5 });

    const w2 = c2.parentElement?.clientWidth || 320, h2 = 265;
    const ctx2 = setupHiDPICanvas(c2, w2, h2);
    const r2 = makeRect(w2, h2, { l: 44, r: 14, t: 28, b: 30 });
    const bins = stats.currSpec.length;
    const maxMag = Math.max(0.18, ...initSpec, ...stats.currSpec) * 1.15;
    const mx2 = linearScale([-0.5, bins - 0.5], [r2.left, r2.right]);
    const my2 = linearScale([0, maxMag], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: Array.from({ length: bins }, (_, i) => i).filter((k) => k % 2 === 0).map((k) => ({ value: k, label: `k=${k}` })),
      yTicks: [{ value: 0, label: '0' }, { value: maxMag * 0.5, label: (maxMag * 0.5).toFixed(2) }, { value: maxMag, label: maxMag.toFixed(2) }],
      yLabel: '残差频谱（灰=初始，红=当前）',
    });
    const bw = Math.max(6, (r2.width / bins) * 0.36);
    for (let k = 0; k < bins; k++) {
      const cx = mx2(k);
      ctx2.fillStyle = 'rgba(148,163,184,0.45)'; ctx2.fillRect(cx - bw, my2(initSpec[k] ?? 0), bw, r2.bottom - my2(initSpec[k] ?? 0));
      ctx2.fillStyle = COLORS.error; ctx2.fillRect(cx, my2(stats.currSpec[k] ?? 0), bw, r2.bottom - my2(stats.currSpec[k] ?? 0));
    }
  }, [model, stats, plotTrueYs, initSpec, spotNeuron, activeToken, width]);

  return (
    <div className="lab-card" id="u17-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">手绘目标 + 点选聚焦单个神经元：亲眼看基函数自己挪动拟合！</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => {
              setRunning(false); setInputMode('raw'); setTrainHidden(true);
              const base = initMlp(10, 'raw', 202617);
              setModel(trainMlpSteps(base, TRAIN_XS, trainYs, { steps: 60, lr: 0.06, momentum: 0.85, trainHidden: true }));
            }}
          >
            普通 MLP 训 60 步 (看高频滞后)
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => {
              setRunning(false); setInputMode('fourier'); setTrainHidden(true);
              const base = initMlp(10, 'fourier', 202617);
              setModel(trainMlpSteps(base, TRAIN_XS, trainYs, { steps: 60, lr: 0.045, momentum: 0.85, trainHidden: true }));
            }}
          >
            开傅里叶预嵌入训 60 步 (破频谱偏置 ✓)
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => {
              setRunning(false); setInputMode('raw'); setTrainHidden(false);
              const base = initMlp(10, 'raw', 202617);
              setModel(trainMlpSteps(base, TRAIN_XS, trainYs, { steps: 60, lr: 0.06, momentum: 0.85, trainHidden: false }));
            }}
          >
            锁死隐层对比 (固定随机基)
          </button>
        </div>

        <div className="formula-bar">
          <LinkedToken id="sum" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="\hat{f}(x)" title="绿色合成总输出" />
          <span>= c + Σ</span>
          <LinkedToken id="neuron" activeId={activeToken} onActiveChange={setActiveToken} tone="basis" tex="a_i\,\tanh(w_i x + b_i)" title="点击下方神经元胶囊单独照亮它！" />
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            {([['twoTone', '双频正弦'], ['bumpStep', '阶跃+鼓包'], ['chirp', '变频 Chirp']] as const).map(([k, label]) => (
              <button key={k} type="button" className={`seg-btn ${!customYs && waveKind === k ? 'active' : ''}`} onClick={() => { setCustomYs(null); setWaveKind(k); resetModel(inputMode); }}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" className={`lab-btn ${inputMode === 'fourier' ? 'success-active' : ''}`} onClick={() => { const next: InputMode = inputMode === 'raw' ? 'fourier' : 'raw'; setInputMode(next); resetModel(next); }}>
            {inputMode === 'fourier' ? '已开：傅里叶特征预嵌入' : '开启：傅里叶特征预嵌入'}
          </button>
          <button type="button" className={`lab-btn ${trainHidden ? 'active' : ''}`} onClick={() => setTrainHidden((v) => !v)}>
            {trainHidden ? '联合训练隐层 (NN)' : '锁死隐层 (固定随机基)'}
          </button>
        </div>

        <div className="lab-controls">
          <button type="button" className="lab-btn primary" onClick={() => setRunning((r) => !r)}>{running ? '暂停训练' : '连续训练'}</button>
          <button type="button" className="lab-btn" onClick={() => setModel((prev) => trainMlpSteps(prev, TRAIN_XS, trainYs, { steps: 30, lr: inputMode === 'fourier' ? 0.045 : 0.06, momentum: 0.85, trainHidden }))}>快进 +30 步</button>
          <button type="button" className="lab-btn" onClick={() => { setRunning(false); setModel((prev) => fitOutputLayerRidge(prev, TRAIN_XS, trainYs, 1e-3)); }}>一步岭回归解输出层</button>
          <button type="button" className="lab-btn" onClick={() => resetModel(inputMode)}>重置权重</button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10, alignItems: 'center' }}>
          <span className="hint-text" style={{ marginTop: 0 }}>聚焦单个神经元：</span>
          {Array.from({ length: model.hiddenCount }, (_, i) => (
            <button key={i} type="button" className={`lab-btn ${spotNeuron === i ? 'active' : ''}`} style={{ padding: '2px 8px', fontSize: 11.5 }} onClick={() => setSpotNeuron((s) => (s === i ? null : i))}>
              #{i + 1}
            </button>
          ))}
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas
              ref={curveRef}
              style={{ cursor: 'crosshair', touchAction: 'none' }}
              onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); paintTarget(e); }}
              onPointerMove={(e) => { if (drawing.current) paintTarget(e); }}
              onPointerUp={() => { drawing.current = false; }}
            />
          </div>
          <div className="canvas-frame"><canvas ref={specRef} /></div>
        </div>

        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">训练步数</div><div className="metric-val blue">{model.step}</div></div>
          <div className="metric-card"><div className="metric-label">训练区 MSE</div><div className={`metric-val ${stats.mseIn < 0.03 ? 'green' : 'orange'}`}>{stats.mseIn.toFixed(4)}</div></div>
          <div className="metric-card"><div className="metric-label">高频残差 (k=4..8)</div><div className="metric-val red">{stats.currSpec.slice(4, 9).reduce((a, b) => a + b, 0).toFixed(3)}</div></div>
        </div>

        {(() => {
          const hiRes = stats.currSpec.slice(4, 9).reduce((a, b) => a + b, 0);
          return (
            <div className={`live-narrator-bar${stats.mseIn >= 0.04 || hiRes > 0.35 ? ' warn' : ''}`}>
              <strong>实时解说（学出来的自适应基）：</strong>
              当前 <code>{inputMode === 'fourier' ? '已开傅里叶预嵌入' : '原始坐标 x 输入'}</code> ·{' '}
              <code>{trainHidden ? '联合训练隐层' : '锁死隐层（固定随机基）'}</code> · 第 <strong>{model.step}</strong> 步，
              训练 MSE = <strong>{stats.mseIn.toFixed(4)}</strong>，高频残差 = <strong>{hiRes.toFixed(3)}</strong>。
              {inputMode === 'fourier' && stats.mseIn < 0.03
                ? ' 傅里叶预嵌入直接给网络喂了高频“砖块”，频谱偏置被一举击破，高频细节快速压平！'
                : !trainHidden
                  ? ' 锁死隐层后基函数不会自己挪位置，只能靠调整输出层权重硬凑，拟合能力明显受限！'
                  : ' 试着分别点「普通 MLP 训 60 步」和「开傅里叶预嵌入训 60 步」，一眼对比右图红柱（高频残差）谁先掉下去！'}
            </div>
          );
        })()}
      </div>
    </div>
  );
};
