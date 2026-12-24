import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeMse, evalMlpBatch, evalTargetWave, initMlp, trainMlpSteps } from '../../math/u17';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const XS = Array.from({ length: 48 }, (_, i) => -1 + (2 * i) / 47);
const YS = XS.map((x) => evalTargetWave(x, 'twoTone'));

export const SpectralBiasFailureLab: React.FC = () => {
  const [steps, setSteps] = useState<number>(60);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const race = useMemo(() => {
    const raw = trainMlpSteps(initMlp(10, 'raw', 17), XS, YS, { steps, lr: 0.06, momentum: 0.85, trainHidden: true });
    const fft = trainMlpSteps(initMlp(10, 'fourier', 17), XS, YS, { steps, lr: 0.045, momentum: 0.85, trainHidden: true });
    const pRaw = evalMlpBatch(raw, XS);
    const pFft = evalMlpBatch(fft, XS);
    return { pRaw, pFft, mseRaw: computeMse(YS, pRaw), mseFft: computeMse(YS, pFft) };
  }, [steps]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 195;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const mx = linearScale([-1, 1], [r.left, r.right]);
    const my = linearScale([-1.35, 1.35], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `同步训练 ${steps} 步对比：原始 x(红，高频慢热) vs 傅里叶预嵌入(绿，秒抓高频！)`,
    });
    drawCurve(ctx, XS, YS, mx, my, COLORS.signal, { lineWidth: 1.8, dashed: true });
    drawCurve(ctx, XS, race.pRaw, mx, my, COLORS.error, { lineWidth: 2.1 });
    drawCurve(ctx, XS, race.pFft, mx, my, COLORS.proj, { lineWidth: 2.4 });
  }, [race, steps, width]);

  return (
    <div className="lab-card" id="u17-race">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>失效与破局</span>
          <h4 className="lab-title">同起跑线竞速：原始输入的高频“谱偏差” vs NeRF 傅里叶特征</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 240 }}>
            <div className="slider-label"><span>共同训练步数</span><span className="slider-value">{steps} 步</span></div>
            <input type="range" className="styled-range" min={10} max={240} step={10} value={steps} onChange={(e) => setSteps(parseInt(e.target.value, 10))} />
          </div>
          <div className="metric-card" style={{ padding: '6px 12px' }}><span className="metric-label">原始 x MSE：</span><strong style={{ color: COLORS.error }}>{race.mseRaw.toFixed(4)}</strong></div>
          <div className="metric-card" style={{ padding: '6px 12px' }}><span className="metric-label">傅里叶特征 MSE：</span><strong style={{ color: COLORS.proj }}>{race.mseFft.toFixed(4)}</strong></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};
