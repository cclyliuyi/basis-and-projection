import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BARKER13,
  analyzeCorrelation,
  freqMismatchTemplate,
  whitenedCorrelation,
  slidingCorrelation,
  synthesizeReceivedSignal,
} from '../../math/u02';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const TOTAL_LEN = 160;
const TRUE_POS = 70;

export const ColoredNoiseFailureLab: React.FC = () => {
  const [mode, setMode] = useState<'colored' | 'mismatch'>('colored');
  const [rho, setRho] = useState<number>(0.92);
  const [useWhiten, setUseWhiten] = useState<boolean>(false);
  const [freqOff, setFreqOff] = useState<number>(0.08);

  const wrapRef = useRef<HTMLDivElement>(null);
  const sigRef = useRef<HTMLCanvasElement>(null);
  const outRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const coloredSim = useMemo(() => {
    const { signal } = synthesizeReceivedSignal(BARKER13, TOTAL_LEN, TRUE_POS, -4, 77, rho);
    const plainCorr = slidingCorrelation(signal, BARKER13);
    const whiteCorr = whitenedCorrelation(signal, BARKER13, rho);
    const plainStats = analyzeCorrelation(plainCorr, TRUE_POS);
    const whiteStats = analyzeCorrelation(whiteCorr, TRUE_POS);
    return { signal, plainCorr, whiteCorr, plainStats, whiteStats };
  }, [rho]);

  const mismatchSim = useMemo(() => {
    const { signal } = synthesizeReceivedSignal(BARKER13, TOTAL_LEN, TRUE_POS, 0, 42, 0);
    const goodCorr = slidingCorrelation(signal, BARKER13);
    const badTpl = freqMismatchTemplate(BARKER13, freqOff);
    const badCorr = slidingCorrelation(signal, badTpl);
    return {
      signal,
      goodCorr,
      badCorr,
      goodStats: analyzeCorrelation(goodCorr, TRUE_POS),
      badStats: analyzeCorrelation(badCorr, TRUE_POS),
    };
  }, [freqOff]);

  useEffect(() => {
    const c1 = sigRef.current;
    const c2 = outRef.current;
    if (!c1 || !c2) return;

    const h1 = 148;
    const ctx1 = setupHiDPICanvas(c1, width, h1);
    const r1 = makeRect(width, h1, { l: 44, r: 14, t: 28, b: 24 });

    const h2 = 166;
    const ctx2 = setupHiDPICanvas(c2, width, h2);
    const r2 = makeRect(width, h2, { l: 44, r: 14, t: 28, b: 26 });

    if (mode === 'colored') {
      const ymax1 = Math.max(2.2, ...coloredSim.signal.map(Math.abs)) * 1.1;
      const mx1 = linearScale([0, TOTAL_LEN - 1], [r1.left, r1.right]);
      const my1 = linearScale([-ymax1, ymax1], [r1.bottom, r1.top]);
      drawGridAndAxes(ctx1, r1, mx1, my1, {
        xTicks: [
          { value: 0, label: '0' },
          { value: TRUE_POS, label: `真实=${TRUE_POS}` },
          { value: TOTAL_LEN - 1, label: `${TOTAL_LEN - 1}` },
        ],
        yTicks: [{ value: 0, label: '0' }],
        yLabel: `含噪波形 · ρ = ${rho.toFixed(2)}${rho === 0 ? '（白噪声）' : ''}`,
      });
      drawCurve(ctx1, coloredSim.signal.map((_, i) => i), coloredSim.signal, mx1, my1, COLORS.signal, { lineWidth: 1.7 });

      const activeCorr = useWhiten ? coloredSim.whiteCorr : coloredSim.plainCorr;
      const activeStats = useWhiten ? coloredSim.whiteStats : coloredSim.plainStats;
      const ymax2 = Math.max(5, ...activeCorr.map(Math.abs)) * 1.15;
      const mx2 = linearScale([0, activeCorr.length - 1], [r2.left, r2.right]);
      const my2 = linearScale([-ymax2 * 0.75, ymax2], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [
          { value: 0, label: '0' },
          { value: TRUE_POS, label: `真实=${TRUE_POS}` },
          { value: activeCorr.length - 1, label: `${activeCorr.length - 1}` },
        ],
        yTicks: [{ value: 0, label: '0' }],
        yLabel: `${useWhiten ? '预白化' : '普通'}相关 · 最高分在 n = ${activeStats.peakIdx}`,
      });
      drawCurve(
        ctx2,
        activeCorr.map((_, i) => i),
        activeCorr,
        mx2,
        my2,
        useWhiten ? COLORS.proj : COLORS.error,
        { lineWidth: 2 },
      );
      ctx2.save();
      ctx2.fillStyle = activeStats.hit ? COLORS.proj : COLORS.error;
      ctx2.beginPath();
      ctx2.arc(mx2(activeStats.peakIdx), my2(activeStats.peakVal), 5.5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.restore();
    } else {
      const mx1 = linearScale([0, BARKER13.length - 1], [r1.left, r1.right]);
      const my1 = linearScale([-1.35, 1.35], [r1.bottom, r1.top]);
      const badTpl = freqMismatchTemplate(BARKER13, freqOff);
      drawGridAndAxes(ctx1, r1, mx1, my1, {
        xTicks: [
          { value: 0, label: '0' },
          { value: 6, label: '6' },
          { value: 12, label: '12' },
        ],
        yTicks: [
          { value: -1, label: '-1' },
          { value: 0, label: '0' },
          { value: 1, label: '1' },
        ],
        yLabel: '真实发射码(蓝) vs 发生频偏的本地模板(红虚线)',
      });
      drawCurve(ctx1, BARKER13.map((_, i) => i), [...BARKER13], mx1, my1, COLORS.signal, { lineWidth: 2.1 });
      drawCurve(ctx1, badTpl.map((_, i) => i), badTpl, mx1, my1, COLORS.error, { lineWidth: 2, dashed: true });

      const ymax2 = Math.max(12, ...mismatchSim.goodCorr.map(Math.abs)) * 1.12;
      const mx2 = linearScale([0, mismatchSim.goodCorr.length - 1], [r2.left, r2.right]);
      const my2 = linearScale([-ymax2 * 0.65, ymax2], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [
          { value: 0, label: '0' },
          { value: TRUE_POS, label: `真实=${TRUE_POS}` },
          { value: mismatchSim.goodCorr.length - 1, label: `${mismatchSim.goodCorr.length - 1}` },
        ],
        yTicks: [
          { value: 0, label: '0' },
          { value: 13, label: '13' },
        ],
        yLabel: '完美匹配(绿) vs 频偏失配(红) 相关输出对比',
      });
      drawCurve(ctx2, mismatchSim.goodCorr.map((_, i) => i), mismatchSim.goodCorr, mx2, my2, COLORS.proj, {
        lineWidth: 1.8,
        alpha: 0.72,
      });
      drawCurve(ctx2, mismatchSim.badCorr.map((_, i) => i), mismatchSim.badCorr, mx2, my2, COLORS.error, {
        lineWidth: 2.1,
      });
    }
  }, [mode, rho, useWhiten, freqOff, coloredSim, mismatchSim, width]);

  return (
    <div className="lab-card" id="u02-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            失效实验室
          </span>
          <h4 className="lab-title">打破“白噪声”和“模板完全一致”两个前提</h4>
        </div>
        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${mode === 'colored' ? 'active' : ''}`}
            onClick={() => setMode('colored')}
          >
            实验 A · 有色噪声陷阱
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'mismatch' ? 'active' : ''}`}
            onClick={() => setMode('mismatch')}
          >
              实验 B · 改变模板频率
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        {mode === 'colored' ? (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 210 }}>
                <div className="slider-label">
                  <span>噪声相关性 ρ（0=白，0.94=强漂移）</span>
                  <span className="slider-value">{rho.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  className="styled-range"
                  min={0}
                  max={0.94}
                  step={0.02}
                  value={rho}
                  onChange={(e) => setRho(parseFloat(e.target.value))}
                />
              </div>
              <button
                type="button"
                className={`lab-btn ${useWhiten ? 'success-active' : 'danger-active'}`}
                onClick={() => setUseWhiten((v) => !v)}
              >
                {useWhiten ? '已开启预白化（换回公平内积）✓' : '点击开启：先白化，再匹配'}
              </button>
            </div>

            <div className="canvas-frame" style={{ marginBottom: 12 }}>
              <canvas ref={sigRef} />
            </div>
            <div className="canvas-frame">
              <canvas ref={outRef} />
            </div>

            <div className="metrics-row">
              <div className="metric-card">
                <div className="metric-label">普通相关 · 真位置得分 (z)</div>
                <div className={`metric-val ${coloredSim.plainStats.hit ? 'orange' : 'red'}`}>
                  {coloredSim.plainStats.zScore.toFixed(2)} {coloredSim.plainStats.hit ? '(命中)' : '(跑偏)'}
                </div>
              </div>
              <div className="metric-card">
                <div className="metric-label">白化相关 · 真位置得分 (z)</div>
                <div className={`metric-val ${coloredSim.whiteStats.hit ? 'green' : 'red'}`}>
                  {coloredSim.whiteStats.zScore.toFixed(2)} {coloredSim.whiteStats.hit ? '(命中)' : '(跑偏)'}
                </div>
              </div>
            </div>

            <div className="status-banner warn">
              <strong>{rho ? '相关噪声让某些方向更吵。' : 'ρ 等于零，两个读数应当相同。'}</strong>
              数据窗口和模板都做同一变换。首项乘 <MathTex tex="\sqrt{1-\rho^2}" />，其余按
              <MathTex tex="w[n]=r[n]-\rho r[n-1]" /> 计算，再做内积。z 表示真实起点的得分比背景均值高出几个标准差。最高分离真实位置不超过 1 格，记作命中。一次命中不能代替长期统计。
            </div>
          </>
        ) : (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 260 }}>
                <div className="slider-label">
                  <span>载波频偏失配（周期 / 采样点）</span>
                  <span className="slider-value">{freqOff.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  className="styled-range"
                  min={0}
                  max={0.2}
                  step={0.005}
                  value={freqOff}
                  onChange={(e) => setFreqOff(parseFloat(e.target.value))}
                />
              </div>
            </div>

            <div className="canvas-frame" style={{ marginBottom: 12 }}>
              <canvas ref={sigRef} />
            </div>
            <div className="canvas-frame">
              <canvas ref={outRef} />
            </div>

            <div className="metrics-row">
              <div className="metric-card">
                <div className="metric-label">完美匹配主峰</div>
                <div className="metric-val green">{mismatchSim.goodStats.peakVal.toFixed(2)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">当前失配主峰</div>
                <div className="metric-val red">{mismatchSim.badStats.peakVal.toFixed(2)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">失配后主旁瓣比 (PSR)</div>
                <div className="metric-val orange">{mismatchSim.badStats.psrDb.toFixed(1)} dB</div>
              </div>
            </div>

            <div className="status-banner warn">
              先把频偏调到 0，观察两条曲线是否重合。再逐步增加频偏，检查真实位置的读数和最高分的位置。两者都可能受影响。
            </div>
          </>
        )}
      </div>
    </div>
  );
};
