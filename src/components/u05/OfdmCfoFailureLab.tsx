import React, { useEffect, useMemo, useRef, useState } from 'react';
import { prefixMatrix, dftSimilarityMag, offDiagonalLeakRatio, simulateOfdmLink } from '../../math/u05';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const CHANNEL_H = [0.85, 0.36, -0.22, 0.12];
const CARRIER_COUNT = 16;

export const OfdmCfoFailureLab: React.FC = () => {
  const [cpLen, setCpLen] = useState<number>(3);
  const [cfoBins, setCfoBins] = useState<number>(0);

  const wrapRef = useRef<HTMLDivElement>(null);
  const constelRef = useRef<HTMLCanvasElement>(null);
  const matRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const sim = useMemo(() => simulateOfdmLink(CHANNEL_H, CARRIER_COUNT, cpLen, cfoBins), [cpLen, cfoBins]);
  const leakMat = useMemo(() => {
    const H = prefixMatrix(CHANNEL_H, CARRIER_COUNT, cpLen);
    return dftSimilarityMag(H, cfoBins);
  }, [cpLen, cfoBins]);
  const leakRatio = useMemo(() => offDiagonalLeakRatio(leakMat), [leakMat]);

  useEffect(() => {
    const c1 = constelRef.current;
    const c2 = matRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 235;

    // 左图：均衡后的 QPSK 星座图
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const size = Math.min(wHalf - 40, h - 46);
    const cx = wHalf / 2;
    const cy = 30 + size / 2 + 6;
    const scale = size / 2.8;
    const toPx = (re: number, im: number) => ({ x: cx + re * scale, y: cy - im * scale });

    ctx1.save();
    ctx1.fillStyle = COLORS.textDark;
    ctx1.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx1.textAlign = 'center';
    ctx1.fillText('OFDM 单抽头均衡后的 QPSK 星座图', wHalf / 2, 18);

    ctx1.strokeStyle = COLORS.grid;
    ctx1.beginPath();
    ctx1.moveTo(cx - size / 2, cy);
    ctx1.lineTo(cx + size / 2, cy);
    ctx1.moveTo(cx, cy - size / 2);
    ctx1.lineTo(cx, cy + size / 2);
    ctx1.stroke();

    // 理想 4 点
    for (const r of [-Math.SQRT1_2, Math.SQRT1_2]) {
      for (const m of [-Math.SQRT1_2, Math.SQRT1_2]) {
        const p = toPx(r, m);
        ctx1.strokeStyle = COLORS.proj;
        ctx1.lineWidth = 1.6;
        ctx1.beginPath();
        ctx1.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx1.stroke();
      }
    }

    // 接收点
    for (const z of sim.rxEq) {
      const p = toPx(z.re, z.im);
      ctx1.fillStyle = sim.berEvm < 0.05 ? COLORS.signal : COLORS.error;
      ctx1.beginPath();
      ctx1.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx1.fill();
    }
    ctx1.restore();

    // 右图：频域矩阵漏水图
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const padTop = 32;
    const ms = Math.min(wHalf - 34, h - padTop - 16);
    const ox = (wHalf - ms) / 2;
    const oy = padTop;
    const n = leakMat.length;
    const cell = ms / n;
    let maxV = 1e-6;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) maxV = Math.max(maxV, leakMat[i][j]);

    ctx2.save();
    ctx2.fillStyle = COLORS.textDark;
    ctx2.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillText(`本块 16 路频域响应（频偏 ${cfoBins.toFixed(2)}）`, wHalf / 2, 18);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = leakMat[i][j] / maxV;
        ctx2.fillStyle =
          i === j
            ? `rgba(5, 150, 105, ${Math.min(1, 0.2 + v * 0.8).toFixed(3)})`
            : v < 0.015
              ? '#f8f7f3'
              : `rgba(220, 38, 38, ${Math.min(1, v * 1.4).toFixed(3)})`;
        ctx2.fillRect(ox + j * cell, oy + i * cell, cell - 0.5, cell - 0.5);
      }
    }
    ctx2.strokeStyle = '#cbd5e1';
    ctx2.strokeRect(ox, oy, ms, ms);
    ctx2.restore();
  }, [sim, leakMat, cfoBins, width]);

  return (
    <div className="lab-card" id="u05-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            失效实验室
          </span>
          <h4 className="lab-title">改变前缀长度和频偏，分辨块间干扰与载波间串扰</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label">
              <span>循环前缀长度 CP（信道拖尾=3）</span>
              <span className="slider-value">{cpLen}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              aria-label="进阶循环前缀长度"
              min={0}
              max={4}
              step={1}
              value={cpLen}
              onChange={(e) => setCpLen(parseInt(e.target.value, 10))}
            />
          </div>
          <div className="slider-control" style={{ minWidth: 230 }}>
            <div className="slider-label">
              <span>载波频偏 CFO（多普勒偏移）</span>
              <span className="slider-value">{cfoBins.toFixed(2)} 子载波</span>
            </div>
            <input
              type="range"
              className="styled-range"
              aria-label="进阶载波频偏"
              min={0}
              max={0.5}
              step={0.02}
              value={cfoBins}
              onChange={(e) => setCfoBins(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas ref={constelRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={matRef} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">星座误差向量幅度 (EVM)</div>
            <div className={`metric-val ${sim.berEvm < 0.05 ? 'green' : 'red'}`}>
              {(sim.berEvm * 100).toFixed(1)}%
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">载波间干扰泄漏 (ICI)</div>
            <div className={`metric-val ${leakRatio < 0.01 ? 'green' : 'red'}`}>
              {(leakRatio * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <div className={`status-banner ${cpLen < 3 || cfoBins ? 'warn' : 'ok'}`}>
          {cpLen < 3 ? '前缀不足三格，上一块仍影响开头。本块也没有完全接成环。' : '前缀已覆盖三格延迟，上一块不再干扰本块。'}
          {cfoBins ? '收发频率没有对准，继续加长前缀也消不掉频偏。' : '当前无频偏。'}
          矩阵只计算本块 16 路之间的串扰，星座误差还包括上一块的影响。
        </div>
      </div>
    </div>
  );
};
