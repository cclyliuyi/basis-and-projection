import React, { useEffect, useMemo, useRef, useState } from 'react';
import { nonNormalTransientCurve, simulateFdtd1D } from '../../math/u09';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const FdtdNonnormalLab: React.FC = () => {
  const [tab, setTab] = useState<'fdtd' | 'nonnormal'>('fdtd');
  const [S, setS] = useState<number>(0.9);
  const [coupling, setCoupling] = useState<number>(6);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const fdtd = useMemo(() => simulateFdtd1D(S, 80, 140), [S]);
  const nn = useMemo(() => nonNormalTransientCurve(-0.2, coupling, 22, 220), [coupling]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 210;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 46, r: 16, t: 30, b: 28 });

    if (tab === 'fdtd') {
      const mx = linearScale([0, 79], [rect.left, rect.right]);
      const my = linearScale([-1.8, 1.8], [rect.bottom, rect.top]);
      drawGridAndAxes(ctx, rect, mx, my, {
        xTicks: [
          { value: 0, label: '0' },
          { value: 40, label: '40' },
          { value: 79, label: '79' },
        ],
        yTicks: [
          { value: -1, label: '-1' },
          { value: 0, label: '0' },
          { value: 1, label: '1' },
        ],
        yLabel: fdtd.diverged
          ? `FDTD 波包炸了！S = ${S.toFixed(2)} > 1（推进矩阵谱半径越出单位圆）`
          : `FDTD 波包稳定运行中（S = ${S.toFixed(2)} ≤ 1）`,
      });
      drawCurve(ctx, fdtd.finalField.map((_, i) => i), fdtd.finalField, mx, my, fdtd.diverged ? COLORS.error : COLORS.proj, {
        lineWidth: 2.1,
      });
    } else {
      const ymax = Math.max(2, nn.peakNorm) * 1.12;
      const mx = linearScale([0, 22], [rect.left, rect.right]);
      const my = linearScale([0, ymax], [rect.bottom, rect.top]);
      drawGridAndAxes(ctx, rect, mx, my, {
        xTicks: [
          { value: 0, label: '0' },
          { value: 11, label: '11 s' },
          { value: 22, label: '22 s' },
        ],
        yTicks: [
          { value: 0, label: '0' },
          { value: 1, label: '1' },
          { value: Math.round(ymax), label: `${Math.round(ymax)}` },
        ],
        yLabel: `非正规矩阵能量 ‖x(t)‖（特征值全是稳定的 −0.2，却先飙到 ${nn.peakNorm.toFixed(1)}×！）`,
      });
      drawCurve(ctx, nn.ts, nn.norms, mx, my, COLORS.error, { lineWidth: 2.2 });
    }
  }, [tab, S, fdtd, nn, width]);

  return (
    <div className="lab-card" id="u09-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            跨域 &amp; 失效
          </span>
          <h4 className="lab-title">离散时间版（FDTD CFL 与 RNN 爆炸）&amp; 非正规矩阵陷阱</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${tab === 'fdtd' ? 'active' : ''}`} onClick={() => setTab('fdtd')}>
            实验 A · FDTD 稳定性
          </button>
          <button type="button" className={`seg-btn ${tab === 'nonnormal' ? 'active' : ''}`} onClick={() => setTab('nonnormal')}>
            实验 B · 非正规矩阵陷阱
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        {tab === 'fdtd' ? (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 260 }}>
                <div className="slider-label">
                  <span>Courant 数 S = cΔt / Δx（临界线 1.00）</span>
                  <span className="slider-value">{S.toFixed(2)}</span>
                </div>
                <input type="range" className="styled-range" min={0.4} max={1.15} step={0.01} value={S} onChange={(e) => setS(parseFloat(e.target.value))} />
              </div>
            </div>
            <div className="canvas-frame">
              <canvas ref={canvasRef} />
            </div>
            <div className={`status-banner ${fdtd.diverged ? 'warn' : 'ok'}`}>
              离散时间系统看的是<strong>单位圆</strong>：<MathTex tex="|\lambda| \le 1" /> 稳定，<MathTex tex="|\lambda| > 1" /> 爆炸！
              只要 <MathTex tex="S" /> 越过 1.00，哪怕只到 1.02，高频数值特征值立刻飞出单位圆，波包瞬间爆屏（RNN 梯度爆炸也是同一个道理）。
            </div>
          </>
        ) : (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 240 }}>
                <div className="slider-label">
                  <span>右上非正规耦合强度 b</span>
                  <span className="slider-value">{coupling.toFixed(1)}</span>
                </div>
                <input type="range" className="styled-range" min={0} max={10} step={0.5} value={coupling} onChange={(e) => setCoupling(parseFloat(e.target.value))} />
              </div>
            </div>
            <div className="canvas-frame">
              <canvas ref={canvasRef} />
            </div>
            <div className="status-banner warn">
              <strong>失效红灯：</strong>矩阵 <MathTex tex="\boldsymbol{A}=\begin{bmatrix}-0.2&b\\0&-0.2\end{bmatrix}" /> 的两个特征值全是稳稳的 <MathTex tex="-0.2" />（都在左半平面！），但因为特征向量严重倾斜亏损（U03 的剪切矩阵老熟人），能量在长期衰减之前会先<strong>猛飙十几倍</strong>——现实里足以先触发过压保护或非线性爆炸！
            </div>
          </>
        )}
      </div>
    </div>
  );
};
