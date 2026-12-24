import React, { useEffect, useMemo, useRef, useState } from 'react';
import { idct2D } from '../../math/u06';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

function dctBasisPatch(u: number, v: number): number[][] {
  const spec = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
  spec[u][v] = 1;
  return idct2D(spec);
}

const BASIS_BANK = Array.from({ length: 8 }, (_, u) =>
  Array.from({ length: 8 }, (_, v) => dctBasisPatch(u, v)),
);

export const DctTilePaintLab: React.FC = () => {
  const [weights, setWeights] = useState<number[][]>(() => {
    const w = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
    w[0][0] = 3.8;
    w[0][1] = 1.4;
    w[1][0] = -1.1;
    w[2][2] = 0.7;
    return w;
  });
  const [hoverUV, setHoverUV] = useState<{ u: number; v: number } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLCanvasElement>(null);
  const outRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const synth = useMemo(() => idct2D(weights), [weights]);
  const activeCount = useMemo(
    () => weights.flat().filter((v) => Math.abs(v) > 0.01).length,
    [weights],
  );

  const handleTileClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = gridRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const u = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
    const v = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    if (u < 0 || u >= 8 || v < 0 || v >= 8) return;
    setWeights((prev) =>
      prev.map((row, r) =>
        row.map((val, col) => {
          if (r !== u || col !== v) return val;
          if (val === 0) return u === 0 && v === 0 ? 3.8 : 1.5;
          if (val > 0) return -1.5;
          return 0;
        }),
      ),
    );
  };

  const handleHover = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = gridRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const u = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
    const v = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    if (u >= 0 && u < 8 && v >= 0 && v < 8) setHoverUV({ u, v });
    else setHoverUV(null);
  };

  useEffect(() => {
    const c1 = gridRef.current;
    const c2 = outRef.current;
    if (!c1 || !c2) return;

    const size1 = Math.min(340, c1.parentElement?.clientWidth || 300);
    const ctx1 = setupHiDPICanvas(c1, size1, size1);
    const tile = size1 / 8;
    for (let u = 0; u < 8; u++) {
      for (let v = 0; v < 8; v++) {
        const patch = BASIS_BANK[u][v];
        const cell = (tile - 2) / 8;
        const ox = v * tile + 1;
        const oy = u * tile + 1;
        for (let r = 0; r < 8; r++) {
          for (let col = 0; col < 8; col++) {
            const val = Math.max(0, Math.min(1, 0.5 + patch[r][col] * 2.0));
            const g = Math.round(val * 255);
            ctx1.fillStyle = `rgb(${g},${g},${g})`;
            ctx1.fillRect(ox + col * cell, oy + r * cell, cell + 0.3, cell + 0.3);
          }
        }
        const wt = weights[u][v];
        if (Math.abs(wt) > 0.01) {
          ctx1.strokeStyle = wt > 0 ? COLORS.proj : COLORS.error;
          ctx1.lineWidth = 2.4;
          ctx1.strokeRect(ox, oy, tile - 2, tile - 2);
        } else if (hoverUV && hoverUV.u === u && hoverUV.v === v) {
          ctx1.strokeStyle = COLORS.accent;
          ctx1.lineWidth = 2;
          ctx1.strokeRect(ox, oy, tile - 2, tile - 2);
        }
      }
    }

    const size2 = Math.min(280, c2.parentElement?.clientWidth || 260);
    const ctx2 = setupHiDPICanvas(c2, size2, size2);
    const padT = 26;
    const drawS = size2 - padT - 10;
    const ox2 = (size2 - drawS) / 2;
    const cell2 = drawS / 8;
    ctx2.fillStyle = COLORS.textDark;
    ctx2.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillText(`实时拼出的 8×8 图像（用了 ${activeCount} 块瓷砖）`, size2 / 2, 17);
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const g = Math.round(Math.max(0, Math.min(1, synth[r][col])) * 255);
        ctx2.fillStyle = `rgb(${g},${g},${g})`;
        ctx2.fillRect(ox2 + col * cell2, padT + r * cell2, cell2 + 0.4, cell2 + 0.4);
      }
    }
    ctx2.strokeStyle = '#cbd5e1';
    ctx2.strokeRect(ox2, padT, drawS, drawS);
  }, [weights, synth, hoverUV, activeCount, width]);

  return (
    <div className="lab-card" id="u06-tiles">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">点选拼图</span>
          <h4 className="lab-title">64 块 JPEG 积木墙：亲手点击瓷砖拼出一张 8×8 图片</h4>
        </div>
        <div className="seg-group">
          <button
            type="button"
            className="seg-btn"
            onClick={() => {
              const w = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
              w[0][0] = 3.8; w[0][1] = 1.6; w[1][0] = 1.6;
              setWeights(w);
            }}
          >
            斜向渐变
          </button>
          <button
            type="button"
            className="seg-btn"
            onClick={() => {
              const w = Array.from({ length: 8 }, () => new Array<number>(8).fill(0));
              w[0][0] = 3.8; w[0][4] = 1.4; w[4][0] = 1.4; w[4][4] = 1.2;
              setWeights(w);
            }}
          >
            棋盘花纹
          </button>
          <button
            type="button"
            className="seg-btn"
            onClick={() => setWeights(Array.from({ length: 8 }, () => new Array<number>(8).fill(0)))}
          >
            全部清空
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <p className="hint-text" style={{ marginTop: 0, marginBottom: 10 }}>
          左墙是 JPEG 标准里那 <strong>64 块余弦积木</strong>（越往右下角波纹越碎）。<strong>点击任意瓷砖</strong>循环切换：<code>+1.5 绿框</code> → <code>−1.5 红框</code> → <code>关闭</code>，右边实时把选中的瓷砖叠成一张图！
        </p>

        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="canvas-frame" style={{ display: 'flex', justifyContent: 'center', padding: 8 }}>
            <canvas
              ref={gridRef}
              style={{ maxWidth: 340, cursor: 'pointer' }}
              onClick={handleTileClick}
              onMouseMove={handleHover}
              onMouseLeave={() => setHoverUV(null)}
            />
          </div>
          <div className="canvas-frame" style={{ display: 'flex', justifyContent: 'center', padding: 8 }}>
            <canvas ref={outRef} style={{ maxWidth: 280 }} />
          </div>
        </div>

        <div className="status-banner info">
          {hoverUV
            ? <>正在悬停基瓷砖 <strong>(u={hoverUV.u}, v={hoverUV.v})</strong>，当前权重 = <strong>{weights[hoverUV.u][hoverUV.v].toFixed(1)}</strong>（左上角是整块平均亮度，右下角是极细噪声）。</>
            : <>悬停任意瓷砖查看它的二维频率坐标 <code>(u, v)</code> 与权重！JPEG 压缩其实就是把右下角肉眼不敏感的细瓷砖系数全清零。</>}
        </div>
      </div>
    </div>
  );
};
