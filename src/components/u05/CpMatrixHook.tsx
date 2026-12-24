import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildCirculantMatrix,
  buildToeplitzMatrix,
  dftSimilarityMag,
  offDiagonalLeakRatio,
} from '../../math/u05';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

const N = 12;

export const CpMatrixHook: React.FC = () => {
  const [useCp, setUseCp] = useState<boolean>(false);
  const [taps, setTaps] = useState<number[]>([0.85, 0.48, -0.26, 0.16]);
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number } | null>(null);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const draggingBar = useRef<boolean>(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const tapRef = useRef<HTMLCanvasElement>(null);
  const m1Ref = useRef<HTMLCanvasElement>(null);
  const m2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const sim = useMemo(() => {
    const H = useCp ? buildCirculantMatrix(taps, N) : buildToeplitzMatrix(taps, N);
    const freqMag = dftSimilarityMag(H, 0);
    const leak = offDiagonalLeakRatio(freqMag);
    return { H, freqMag, leak };
  }, [useCp, taps]);

  const updateTapFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = tapRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const xRel = (e.clientX - rect.left - 34) / Math.max(1, rect.width - 50);
    const idx = Math.max(0, Math.min(3, Math.floor(xRel * 4)));
    const yRel = 1 - (e.clientY - rect.top - 22) / Math.max(1, rect.height - 40);
    const val = Math.max(-0.9, Math.min(1.0, -0.9 + yRel * 1.9));
    setTaps((prev) => prev.map((v, i) => (i === idx ? Number(val.toFixed(2)) : v)));
  };

  useEffect(() => {
    // 1. 可拖拽多径抽头柱
    const ct = tapRef.current;
    if (ct) {
      const wt = ct.parentElement?.clientWidth || 720;
      const ht = 100;
      const ctx = setupHiDPICanvas(ct, wt, ht);
      const plotL = 34;
      const plotW = wt - 50;
      const plotT = 22;
      const plotH = ht - 40;
      const mapY = (v: number) => plotT + ((1.0 - v) / 1.9) * plotH;
      const zy = mapY(0);

      ctx.strokeStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(plotL, zy);
      ctx.lineTo(plotL + plotW, zy);
      ctx.stroke();

      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('上下拖动任意抽头 h[l]（直达径 + 3 条回声径）', plotL, 14);

      taps.forEach((v, i) => {
        const slotW = plotW / 4;
        const bx = plotL + i * slotW + slotW * 0.25;
        const bw = slotW * 0.5;
        const py = mapY(v);
        ctx.fillStyle = v >= 0 ? COLORS.signal : COLORS.error;
        ctx.fillRect(bx, Math.min(zy, py), bw, Math.max(2, Math.abs(py - zy)));
        ctx.fillStyle = COLORS.textDark;
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`h[${i}]=${v.toFixed(2)}`, bx + bw / 2, ht - 6);
      });
    }

    const drawMat = (canvas: HTMLCanvasElement, mat: readonly (readonly number[])[], title: string, colorRgb: string, highlightMode: 'H' | 'F') => {
      const w = canvas.parentElement?.clientWidth || 260;
      const h = 215;
      const ctx = setupHiDPICanvas(canvas, w, h);
      const padTop = 30;
      const size = Math.min(w - 28, h - padTop - 16);
      const ox = (w - size) / 2;
      const oy = padTop;
      const cell = size / N;
      let maxAbs = 1e-6;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) maxAbs = Math.max(maxAbs, Math.abs(mat[i][j]));

      ctx.save();
      if ((highlightMode === 'H' && activeToken === 'H') || (highlightMode === 'F' && (activeToken === 'F' || activeToken === 'diag'))) {
        ctx.fillStyle = 'rgba(124, 58, 237, 0.06)';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 18);

      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const v = Math.abs(mat[i][j]) / maxAbs;
          ctx.fillStyle = v < 0.01 ? '#f8f7f3' : `rgba(${colorRgb}, ${Math.min(1, v * 1.1).toFixed(3)})`;
          ctx.fillRect(ox + j * cell, oy + i * cell, cell - 0.5, cell - 0.5);
        }
      }
      if (highlightMode === 'F' && hoverCell) {
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(ox + hoverCell.c * cell, oy + hoverCell.r * cell, cell, cell);
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(ox, oy, size, size);
      ctx.restore();
    };

    if (m1Ref.current) {
      drawMat(
        m1Ref.current,
        sim.H,
        useCp ? '① 时域循环矩阵 Hc（右上角补齐！）' : '① 时域 Toeplitz 矩阵 Ht（缺了一角）',
        useCp ? '37, 99, 235' : '217, 119, 6',
        'H',
      );
    }
    if (m2Ref.current) {
      drawMat(
        m2Ref.current,
        sim.freqMag,
        useCp ? '② DFT 基：F Hc Fᴴ（悬停格子探数值）' : '② DFT 基：F Ht Fᴴ（到处漏水串台）',
        useCp ? '5, 150, 105' : '220, 38, 38',
        'F',
      );
    }
  }, [sim, useCp, taps, hoverCell, activeToken, width]);

  const probeMatrix = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = m2Ref.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const size = Math.min(rect.width - 28, rect.height - 46);
    const ox = (rect.width - size) / 2;
    const col = Math.floor(((e.clientX - rect.left - ox) / size) * N);
    const row = Math.floor(((e.clientY - rect.top - 30) / size) * N);
    if (row >= 0 && row < N && col >= 0 && col < N) setHoverCell({ r: row, c: col });
    else setHoverCell(null);
  };

  return (
    <div className="lab-card" id="u05-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁与魔法</span>
          <h4 className="lab-title">开关循环前缀 CP + 拖动回声抽头：亲眼看缺角阵变纯对角</h4>
        </div>
        <button
          type="button"
          className={`lab-btn ${useCp ? 'success-active' : 'primary'}`}
          onClick={() => setUseCp((v) => !v)}
        >
          {useCp ? '已加上 CP（循环对称 ✓）' : '点击加上循环前缀 CP'}
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="formula-bar">
          <LinkedToken id="F" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="\boldsymbol{F}" title="酉 DFT 基变换" />
          <LinkedToken id="H" activeId={activeToken} onActiveChange={setActiveToken} tone="signal" tex={useCp ? '\\boldsymbol{H}_{\\mathrm{c}}' : '\\boldsymbol{H}_{\\mathrm{t}}'} title="时域多径信道矩阵" />
          <LinkedToken id="F" activeId={activeToken} onActiveChange={setActiveToken} tone="accent" tex="\boldsymbol{F}^{\mathrm{H}}" title="逆变换回到子载波" />
          <span>=</span>
          <LinkedToken id="diag" activeId={activeToken} onActiveChange={setActiveToken} tone={useCp ? 'proj' : 'error'} tex={useCp ? '\\mathrm{diag}(\\boldsymbol{H})' : '\\text{非对角漏水}'} title="频域子载波耦合情况" />
        </div>

        <div className="canvas-frame" style={{ marginBottom: 12 }}>
          <canvas
            ref={tapRef}
            style={{ cursor: 'ns-resize', touchAction: 'none' }}
            onPointerDown={(e) => {
              draggingBar.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateTapFromPointer(e);
            }}
            onPointerMove={(e) => {
              if (draggingBar.current) updateTapFromPointer(e);
            }}
            onPointerUp={() => { draggingBar.current = false; }}
          />
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={m1Ref} /></div>
          <div className="canvas-frame">
            <canvas ref={m2Ref} style={{ cursor: 'crosshair' }} onMouseMove={probeMatrix} onMouseLeave={() => setHoverCell(null)} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">非对角串台能量占比</div>
            <div className={`metric-val ${sim.leak < 1e-6 ? 'green' : 'red'}`}>
              {(sim.leak * 100).toFixed(2)}%
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">矩阵格子探针</div>
            <div className="metric-val blue" style={{ fontSize: 15 }}>
              {hoverCell
                ? `(${hoverCell.r}, ${hoverCell.c}) = ${sim.freqMag[hoverCell.r][hoverCell.c].toFixed(4)}${hoverCell.r === hoverCell.c ? ' [对角]' : ' [泄漏]'}`
                : '悬停右图任意格子'}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">均衡复杂度（N=1024）</div>
            <div className="metric-val blue" style={{ fontSize: 15 }}>{useCp ? '1024 次复除法' : '需解 1024×1024 方程'}</div>
          </div>
        </div>

        <div className={`live-narrator-bar${sim.leak < 1e-6 ? '' : ' warn'}`}>
          {useCp ? (
            <>
              <strong>实时解说（魔法生效 ✓）：</strong>加上循环前缀 CP，把尾部回声折回开头，补齐了左上角与右上角，
              Toeplitz 缺角阵瞬间变成<strong>循环矩阵 Hc</strong>！DFT 正是循环移位的本征基，非对角串台精准归{' '}
              <strong>0.00%</strong>，每个子载波只乘一个复数增益——这就是 Wi-Fi / 4G / 5G 用 OFDM 抗多径的底层秘诀。
            </>
          ) : sim.leak < 1e-6 ? (
            <>
              <strong>实时解说：</strong>当前回声抽头几乎为 0，没有多径混响，所以即使不加 CP 也暂未串台；
              试着上下拖动 <code>h[1]</code>–<code>h[3]</code> 制造回声，马上看到右图非对角“漏水”亮红！
            </>
          ) : (
            <>
              <strong>实时解说（缺角引发串台 ⚠）：</strong>没加 CP 时，矩阵右上角是空的（非循环 Toeplitz 阵），
              DFT 基无法彻底对角化它——高达 <strong>{(sim.leak * 100).toFixed(2)}%</strong> 的能量漏到非对角格子里，
              各子载波互相串台！点右上角「<strong>点击加上循环前缀 CP</strong>」亲眼看右上角补齐、漏水瞬间归零。
            </>
          )}
        </div>
      </div>
    </div>
  );
};
