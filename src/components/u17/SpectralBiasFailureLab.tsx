import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeMse, evalMlpBatch, evalTargetWave, initMlp, trainMlpSteps } from '../../math/u17';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const XS = Array.from({ length: 48 }, (_, i) => -1 + (2 * i) / 47);
const YS = XS.map((x) => evalTargetWave(x, 'twoTone'));
const NEW_X = XS.slice(1).map((x, i) => (x + XS[i]) / 2);
const NEW_Y = NEW_X.map(x => evalTargetWave(x, 'twoTone'));

export const SpectralBiasFailureLab: React.FC = () => {
  const [steps, setSteps] = useState<number>(60);
  const [matched, setMatched] = useState(true);
  const [seed, setSeed] = useState(17);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const race = useMemo(() => {
    const raw = trainMlpSteps(initMlp(10, 'raw', seed), XS, YS, { steps, lr: matched ? .045 : .06, momentum: 0.85, trainHidden: true });
    const fft = trainMlpSteps(initMlp(10, 'fourier', seed), XS, YS, { steps, lr: .045, momentum: 0.85, trainHidden: true });
    const pRaw = evalMlpBatch(raw, XS);
    const pFft = evalMlpBatch(fft, XS);
    return { pRaw, pFft, mseRaw: computeMse(YS, pRaw), mseFft: computeMse(YS, pFft),
      newRaw: computeMse(NEW_Y, evalMlpBatch(raw, NEW_X)), newFft: computeMse(NEW_Y, evalMlpBatch(fft, NEW_X)) };
  }, [steps, seed, matched]);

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
      yLabel: `第 ${steps} 步 · 原坐标（红），加入正余弦（绿）`,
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
          <h4 className="lab-title">同一目标，两种输入 · 检查训练点之间的误差</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 240 }}>
            <div className="slider-label"><span>共同训练步数</span><span className="slider-value">{steps} 步</span></div>
            <input type="range" className="styled-range" min={10} max={240} step={10} value={steps} onChange={(e) => setSteps(parseInt(e.target.value, 10))} />
          </div>
          <button className="lab-btn" type="button" onClick={() => setSeed(s => s + 1)}>换一组初值 · {seed}</button>
          <button className="lab-btn" type="button" onClick={() => setMatched(s => !s)}>{matched ? '改用原实验的两档学习率' : '统一学习率'}</button>
        </div>
        <p className="hint-text">两台网络各有 10 个 tanh 单元，用同样 48 个点训练，另取 47 个相邻中点检验。学习率{matched ? '都为 0.045' : '分别为 0.06、0.045'}。输入维数不同，参数量与初始化尺度也不同。请尝试多个起点。</p>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
        <div className="comparison-table-wrap"><table className="comparison-table" aria-label="两种表示的均方误差">
          <thead><tr><th>输入</th><th>训练点 MSE</th><th>新中点 MSE</th></tr></thead>
          <tbody><tr><td>原坐标</td><td>{race.mseRaw.toFixed(5)}</td><td>{race.newRaw.toFixed(5)}</td></tr>
            <tr><td>加入正余弦</td><td>{race.mseFft.toFixed(5)}</td><td>{race.newFft.toFixed(5)}</td></tr></tbody>
        </table></div>
        <p className="hint-text">如果根据这些中点选输入，它们就参与了选模。正式报告仍要另留样本。</p>
      </div>
    </div>
  );
};
