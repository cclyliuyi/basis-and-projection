import React, { useEffect, useMemo, useRef, useState } from 'react';
import { makeImpulseResponse, sineEigenCheck, windowedSpectrum } from '../../math/u04';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

export const SymmetryBreakLab: React.FC = () => {
  const [tab, setTab] = useState<'break' | 'leak'>('break');
  const [mode, setMode] = useState<'timeVarying' | 'nonlinear'>('timeVarying');
  const [freqBins, setFreqBins] = useState<number>(10.5);
  const [winType, setWinType] = useState<'rect' | 'hann'>('rect');

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const breakSim = useMemo(() => {
    const h = makeImpulseResponse('expDecay', 40);
    return sineEigenCheck(h, 0.35, mode, 180);
  }, [mode]);

  const leakSim = useMemo(
    () => windowedSpectrum(freqBins, winType, 128),
    [freqBins, winType],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 215;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 46, r: 16, t: 30, b: 28 });

    if (tab === 'break') {
      const ymax = Math.max(1.3, ...breakSim.output.map(Math.abs)) * 1.15;
      const mx = linearScale([40, 179], [rect.left, rect.right]);
      const my = linearScale([-ymax, ymax], [rect.bottom, rect.top]);
      drawGridAndAxes(ctx, rect, mx, my, {
        xTicks: [
          { value: 40, label: '40' },
          { value: 110, label: '110' },
          { value: 179, label: '179' },
        ],
        yTicks: [
          { value: -1, label: '-1' },
          { value: 0, label: '0' },
          { value: 1, label: '1' },
        ],
        yLabel:
          mode === 'timeVarying'
            ? '时变系统（破坏平移对称）：纯正弦(蓝虚) → 调幅波(红实)'
            : '非线性系统（破坏线性叠加）：纯正弦(蓝虚) → 歪曲谐波(红实)',
      });
      const xs = Array.from({ length: 140 }, (_, i) => i + 40);
      drawCurve(ctx, xs, breakSim.predicted.slice(40), mx, my, COLORS.signal, { lineWidth: 1.7, dashed: true });
      drawCurve(ctx, xs, breakSim.output.slice(40), mx, my, COLORS.error, { lineWidth: 2.2 });
    } else {
      const mx = linearScale([0, 63], [rect.left, rect.right]);
      const my = linearScale([-65, 2], [rect.bottom, rect.top]);
      drawGridAndAxes(ctx, rect, mx, my, {
        xTicks: [
          { value: 0, label: '0' },
          { value: 10, label: '10' },
          { value: 32, label: '32' },
          { value: 63, label: '63' },
        ],
        yTicks: [
          { value: -60, label: '-60 dB' },
          { value: -30, label: '-30' },
          { value: 0, label: '0 dB' },
        ],
        yLabel: `${winType === 'rect' ? '矩形截断窗' : '汉宁平滑窗'}频谱（单频信号被截断后洒满全场）`,
      });
      drawCurve(ctx, leakSim.freqs, leakSim.magsDb, mx, my, winType === 'rect' ? COLORS.error : COLORS.proj, {
        lineWidth: 2.1,
      });
    }
  }, [tab, mode, breakSim, leakSim, winType, width]);

  return (
    <div className="lab-card" id="u04-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            失效实验室
          </span>
          <h4 className="lab-title">当“时不变”“线性”或“无穷长观测”破产时</h4>
        </div>
        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${tab === 'break' ? 'active' : ''}`}
            onClick={() => setTab('break')}
          >
            实验 A · 对称/线性破缺
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'leak' ? 'active' : ''}`}
            onClick={() => setTab('leak')}
          >
            实验 B · 有限窗频谱泄漏
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        {tab === 'break' ? (
          <>
            <div className="lab-controls">
              <button
                type="button"
                className={`lab-btn ${mode === 'timeVarying' ? 'danger-active' : ''}`}
                onClick={() => setMode('timeVarying')}
              >
                多普勒时变系统
              </button>
              <button
                type="button"
                className={`lab-btn ${mode === 'nonlinear' ? 'danger-active' : ''}`}
                onClick={() => setMode('nonlinear')}
              >
                平方非线性失真
              </button>
            </div>
            <div className="canvas-frame">
              <canvas ref={canvasRef} />
            </div>
            <div className="status-banner warn">
              {mode === 'timeVarying'
                ? '一旦系统随时间自己变脸（例如高铁/卫星产生多普勒），昨天的系统≠今天的系统，复指数就不再是本征函数，单频正弦会被“揉出”边带新频率！'
                : '线性叠加一旦被破坏（如功放饱和、二极管整流），输入纯正弦会立刻炸出二倍频、三倍频谐波，直流偏置也会跟着抬高。'}
            </div>
          </>
        ) : (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 230 }}>
                <div className="slider-label">
                  <span>信号频率（周期数，10=整周期）</span>
                  <span className="slider-value">{freqBins.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  className="styled-range"
                  min={8}
                  max={14}
                  step={0.1}
                  value={freqBins}
                  onChange={(e) => setFreqBins(parseFloat(e.target.value))}
                />
              </div>
              <button
                type="button"
                className={`lab-btn ${winType === 'rect' ? 'danger-active' : ''}`}
                onClick={() => setWinType('rect')}
              >
                矩形硬截断
              </button>
              <button
                type="button"
                className={`lab-btn ${winType === 'hann' ? 'success-active' : ''}`}
                onClick={() => setWinType('hann')}
              >
                汉宁窗平滑截断
              </button>
            </div>
            <div className="canvas-frame">
              <canvas ref={canvasRef} />
            </div>
            <div className="status-banner warn">
              现实里谁也没法测无限长的时间，截断本身就在破坏平移对称！把频率拨到 <strong>10.5</strong>（半个周期被硬切一刀），一根干净的谱线立刻“漏水”洒满整张频谱——换汉宁窗把两头轻轻压平滑，远端泄漏骤降 20 dB 以上。
            </div>
          </>
        )}
      </div>
    </div>
  );
};
