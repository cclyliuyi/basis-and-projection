import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_DOMAIN,
  TARGET_FUNCTIONS,
  measureGibbsOvershoot,
  squareHarmonicCount,
  projectOntoBasis,
  squareFourierPartialSum,
} from '../../math/u01';
import {
  COLORS,
  PI_TICKS,
  drawCurve,
  drawGridAndAxes,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const BoundaryFailureLab: React.FC = () => {
  const [mode, setMode] = useState<'gibbs' | 'nonortho'>('gibbs');
  const [gibbsN, setGibbsN] = useState<number>(25);
  const [hatN, setHatN] = useState<number>(9);
  const [showOptimalHat, setShowOptimalHat] = useState<boolean>(true);
  const [showNaiveHat, setShowNaiveHat] = useState<boolean>(true);

  const wrapRef = useRef<HTMLDivElement>(null);
  const fFullRef = useRef<HTMLCanvasElement>(null);
  const fZoomRef = useRef<HTMLCanvasElement>(null);
  const hatWaveRef = useRef<HTMLCanvasElement>(null);
  const gramRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 880);

  const gibbsStats = useMemo(() => measureGibbsOvershoot(gibbsN), [gibbsN]);
  const haarProj = useMemo(() => projectOntoBasis(TARGET_FUNCTIONS.square, 'haar', Math.min(gibbsN, 32)), [gibbsN]);
  const hatProj = useMemo(() => projectOntoBasis(TARGET_FUNCTIONS.smoothMix, 'hat', hatN), [hatN]);

  // 实验 A：Gibbs 显微镜
  useEffect(() => {
    if (mode !== 'gibbs') return;
    const c1 = fFullRef.current;
    const c2 = fZoomRef.current;
    if (!c1 || !c2) return;

    const halfW = c1.parentElement?.clientWidth || Math.floor((width - 16) / 2);
    const h = 230;

    // 左图：全区间对比（傅里叶 vs 哈尔）
    const ctx1 = setupHiDPICanvas(c1, halfW, h);
    const r1 = makeRect(halfW, h, { l: 42, r: 12, t: 22, b: 28 });
    const mapX1 = linearScale(DEFAULT_DOMAIN, [r1.left, r1.right]);
    const mapY1 = linearScale([-1.45, 1.45], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mapX1, mapY1, {
      xTicks: PI_TICKS,
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: `傅里叶 N=${gibbsN}（红）与哈尔 N=${Math.min(gibbsN, 32)}（绿）`,
    });

    const Npts = 360;
    const xs: number[] = [];
    const sq: number[] = [];
    const fy: number[] = [];
    const hy: number[] = [];
    for (let i = 0; i <= Npts; i++) {
      const x = -Math.PI + (2 * Math.PI * i) / Npts;
      xs.push(x);
      sq.push(TARGET_FUNCTIONS.square(x));
      fy.push(squareFourierPartialSum(x, gibbsN));
      hy.push(haarProj.partialSum(x));
    }
    drawCurve(ctx1, xs, sq, mapX1, mapY1, '#94a3b8', { lineWidth: 1.4, dashed: true });
    drawCurve(ctx1, xs, hy, mapX1, mapY1, COLORS.proj, { lineWidth: 2.2 });
    drawCurve(ctx1, xs, fy, mapX1, mapY1, COLORS.error, { lineWidth: 1.7 });

    // 高亮放大区域框 [-0.4, 0.4]
    ctx1.save();
    ctx1.fillStyle = 'rgba(124, 58, 237, 0.08)';
    ctx1.strokeStyle = 'rgba(124, 58, 237, 0.45)';
    ctx1.setLineDash([3, 3]);
    const zx0 = mapX1(-0.4);
    const zx1 = mapX1(0.4);
    ctx1.fillRect(zx0, r1.top, zx1 - zx0, r1.height);
    ctx1.strokeRect(zx0, r1.top, zx1 - zx0, r1.height);
    ctx1.restore();

    // 右图：跳变点 x ∈ [-0.4, 0.4] 放大镜
    const ctx2 = setupHiDPICanvas(c2, halfW, h);
    const r2 = makeRect(halfW, h, { l: 42, r: 12, t: 22, b: 28 });
    const mapX2 = linearScale([-0.4, 0.4], [r2.left, r2.right]);
    const mapY2 = linearScale([-1.35, 1.35], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mapX2, mapY2, {
      xTicks: [
        { value: -0.4, label: '-0.4' },
        { value: 0, label: '0' },
        { value: 0.4, label: '0.4' },
      ],
      yTicks: [
        { value: -1, label: '-1' },
        { value: 1, label: '1' },
        { value: 1.18, label: '+9%' },
      ],
      yLabel: '跳变点放大镜 x ∈ [-0.4, 0.4]',
    });

    // +1.179 Gibbs 理论天花板虚线
    const gy = mapY2(1 + 2 * 0.08949);
    ctx2.save();
    ctx2.strokeStyle = 'rgba(220, 38, 38, 0.45)';
    ctx2.setLineDash([4, 3]);
    ctx2.beginPath();
    ctx2.moveTo(r2.left, gy);
    ctx2.lineTo(r2.right, gy);
    ctx2.stroke();
    ctx2.restore();

    const zxs: number[] = [];
    const zsq: number[] = [];
    const zfy: number[] = [];
    const zhy: number[] = [];
    for (let i = 0; i <= 360; i++) {
      const x = -0.4 + (0.8 * i) / 360;
      zxs.push(x);
      zsq.push(TARGET_FUNCTIONS.square(x));
      zfy.push(squareFourierPartialSum(x, gibbsN));
      zhy.push(haarProj.partialSum(x));
    }
    drawCurve(ctx2, zxs, zsq, mapX2, mapY2, '#94a3b8', { lineWidth: 1.4, dashed: true });
    drawCurve(ctx2, zxs, zhy, mapX2, mapY2, COLORS.proj, { lineWidth: 2.3 });
    drawCurve(ctx2, zxs, zfy, mapX2, mapY2, COLORS.error, { lineWidth: 2 });

    // 标出过冲最高峰
    if (gibbsStats.peakX <= 0.4) {
      ctx2.save();
      ctx2.fillStyle = COLORS.error;
      ctx2.beginPath();
      ctx2.arc(mapX2(gibbsStats.peakX), mapY2(gibbsStats.maxVal), 4.5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.restore();
    }
  }, [mode, gibbsN, haarProj, gibbsStats, width]);

  // 实验 B：非正交帽函数基陷阱
  useEffect(() => {
    if (mode !== 'nonortho') return;
    const wc = hatWaveRef.current;
    const gc = gramRef.current;
    if (!wc || !gc || !hatProj.gramMatrix) return;

    const wWave = wc.parentElement?.clientWidth || Math.floor(width * 0.62);
    const wGram = gc.parentElement?.clientWidth || Math.floor(width * 0.35);
    const h = 250;

    // 左图：重建对比
    const ctx1 = setupHiDPICanvas(wc, wWave, h);
    const r1 = makeRect(wWave, h, { l: 42, r: 12, t: 22, b: 28 });
    const xs: number[] = [];
    const target: number[] = [];
    const naive: number[] = [];
    const opt: number[] = [];
    for (let i = 0; i <= 260; i++) {
      const x = -Math.PI + (2 * Math.PI * i) / 260;
      xs.push(x);
      target.push(TARGET_FUNCTIONS.smoothMix(x));
      naive.push(hatProj.partialSum(x));
      opt.push(hatProj.optimalPartialSum(x));
    }
    const ymax = Math.max(
      1.2,
      ...target.map(Math.abs),
      ...(showNaiveHat ? naive.map(Math.abs) : [0]),
      ...(showOptimalHat ? opt.map(Math.abs) : [0]),
    ) * 1.15;
    const mapX = linearScale(DEFAULT_DOMAIN, [r1.left, r1.right]);
    const mapY = linearScale([-ymax, ymax], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mapX, mapY, {
      xTicks: PI_TICKS,
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: `非正交帽函数基重建 (N=${hatN})`,
    });
    drawCurve(ctx1, xs, target, mapX, mapY, COLORS.signal, { lineWidth: 2.5, alpha: 0.75 });
    if (showNaiveHat) drawCurve(ctx1, xs, naive, mapX, mapY, COLORS.error, { lineWidth: 2.1, dashed: true });
    if (showOptimalHat) drawCurve(ctx1, xs, opt, mapX, mapY, COLORS.proj, { lineWidth: 2.1 });

    // 右图：Gram 矩阵热图
    const ctx2 = setupHiDPICanvas(gc, wGram, h);
    const pad = 28;
    const size = Math.min(wGram - pad * 2, h - 54);
    const ox = (wGram - size) / 2;
    const oy = 32;
    const G = hatProj.gramMatrix;
    const n = G.length;
    const cell = size / n;

    ctx2.save();
    ctx2.fillStyle = COLORS.textDark;
    ctx2.font = 'bold 11.5px "Inter", sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillText('Gram 矩阵 Gᵢⱼ = ⟨φᵢ, φⱼ⟩', wGram / 2, 16);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const val = G[i][j];
        const alpha = Math.min(1, Math.max(0, val));
        ctx2.fillStyle = i === j ? `rgba(37, 99, 235, ${alpha.toFixed(3)})` : `rgba(220, 38, 38, ${(alpha * 1.4).toFixed(3)})`;
        ctx2.fillRect(ox + j * cell, oy + i * cell, cell - 0.5, cell - 0.5);
        if (n <= 9 && val > 0.01) {
          ctx2.fillStyle = alpha > 0.55 ? '#fff' : '#1a1d24';
          ctx2.font = '9.5px "JetBrains Mono", monospace';
          ctx2.textAlign = 'center';
          ctx2.textBaseline = 'middle';
          ctx2.fillText(val.toFixed(2), ox + (j + 0.5) * cell, oy + (i + 0.5) * cell);
        }
      }
    }
    ctx2.strokeStyle = '#cbd5e1';
    ctx2.strokeRect(ox, oy, size, size);

    ctx2.fillStyle = COLORS.text;
    ctx2.font = '10.5px "Inter", sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillText('红格非零 = 相邻帽函数交叠不正交', wGram / 2, oy + size + 16);
    ctx2.restore();
  }, [mode, hatN, hatProj, showNaiveHat, showOptimalHat, width]);

  return (
    <div className="lab-card" id="u01-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            失效实验室
          </span>
          <h4 className="lab-title">把两个默认假设弄坏：看看会发生什么</h4>
        </div>
        <div className="seg-group">
          <button
            type="button"
            className={`seg-btn ${mode === 'gibbs' ? 'active' : ''}`}
            onClick={() => setMode('gibbs')}
          >
            实验 A · Gibbs 过冲显微镜
          </button>
          <button
            type="button"
            className={`seg-btn ${mode === 'nonortho' ? 'active' : ''}`}
            onClick={() => setMode('nonortho')}
          >
            实验 B · 非正交基陷阱
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        {mode === 'gibbs' ? (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 'min(100%, 285px)' }}>
                <div className="slider-label">
                  <span>展开项数 N（含 {squareHarmonicCount(gibbsN)} 个非零正弦）</span>
                  <span className="slider-value">{gibbsN}</span>
                </div>
                <input
                  type="range"
                  className="styled-range"
                  min={3}
                  max={61}
                  step={2}
                  value={gibbsN}
                  onChange={(e) => setGibbsN(parseInt(e.target.value, 10))}
                />
              </div>
              <div className="legend-row" style={{ marginBottom: 0 }}>
                <span className="legend-item">
                  <i className="legend-dot" style={{ background: COLORS.error }} /> 傅里叶部分和
                </span>
                <span className="legend-item">
                  <i className="legend-dot" style={{ background: COLORS.proj }} /> 哈尔小波重建
                </span>
              </div>
            </div>

            <div className="grid-2">
              <div className="canvas-frame">
                <canvas ref={fFullRef} />
              </div>
              <div className="canvas-frame">
                <canvas ref={fZoomRef} />
              </div>
            </div>

            <div className="metrics-row">
              <div className="metric-card">
                <div className="metric-label">傅里叶过冲百分比（相对跳变 2.0）</div>
                <div className="metric-val red">{gibbsStats.overshootPct.toFixed(2)}%</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">理论极限 Gibbs 常数</div>
                <div className="metric-val orange">≈ 8.95%</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">哈尔小波过冲百分比</div>
                <div className="metric-val green">0.00%</div>
              </div>
            </div>

            <div className="status-banner warn">
              <strong>比较峰值和宽度。</strong>这里的过冲比例用超出 1 的高度除以跳变高度 2。继续增加项数，它趋近 <strong>8.95%</strong>。
              尖角越来越窄，整体误差 <MathTex tex="\|f-S_N\|_2" /> 趋近 0。这次跳变恰好与哈尔基的分界对齐，哈尔重建没有过冲。
            </div>
          </>
        ) : (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 210 }}>
                <div className="slider-label">
                  <span>帽函数数量 N</span>
                  <span className="slider-value">{hatN}</span>
                </div>
                <input
                  type="range"
                  className="styled-range"
                  min={5}
                  max={17}
                  step={1}
                  value={hatN}
                  onChange={(e) => setHatN(parseInt(e.target.value, 10))}
                />
              </div>
              <button
                type="button"
                className={`lab-btn ${showNaiveHat ? 'danger-active' : ''}`}
                onClick={() => setShowNaiveHat((v) => !v)}
              >
                红虚线：硬套 ⟨f, φₙ⟩
              </button>
              <button
                type="button"
                className={`lab-btn ${showOptimalHat ? 'success-active' : ''}`}
                onClick={() => setShowOptimalHat((v) => !v)}
              >
                绿实线：解 Gram 方程 Gc*=b
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: width > 680 ? 'minmax(0, 1.65fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
                gap: 14,
              }}
            >
              <div className="canvas-frame">
                <canvas ref={hatWaveRef} />
              </div>
              <div className="canvas-frame">
                <canvas ref={gramRef} />
              </div>
            </div>

            <div className="metrics-row">
              <div className="metric-card">
                <div className="metric-label">硬套内积 ⟨f, φₙ⟩ 的残差范数</div>
                <div className="metric-val red">{hatProj.naiveResidualNorm.toFixed(4)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">解 Gram 方程的最优残差范数</div>
                <div className="metric-val green">{hatProj.residualNorm.toFixed(4)}</div>
              </div>
              <div className="metric-card">
                <div className="metric-label">误差缩减倍数</div>
                <div className="metric-val blue">
                  {(hatProj.naiveResidualNorm / Math.max(1e-6, hatProj.residualNorm)).toFixed(1)}×
                </div>
              </div>
            </div>

            <div className="status-banner warn">
              <strong>非正交陷阱：</strong>帽函数基的 Gram 矩阵非对角元不为零（右侧红格），证明相邻基函数存在交叠能量。
              如果此时照背 <MathTex tex="c_n=\langle f,\varphi_n\rangle" />，重叠区域会被重复计入，重建曲线严重膨胀变形；
              必须求解线性方程组 <MathTex tex="\boldsymbol{G}\boldsymbol{c}^*=\boldsymbol{b}" />（这正是 U12 有限元法组装刚度矩阵的起点）。
            </div>
          </>
        )}
      </div>
    </div>
  );
};
