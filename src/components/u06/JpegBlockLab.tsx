import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compressPatch2D, makePatch8x8, type PatchKey } from '../../math/u06';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const PATCH_META: Record<PatchKey, string> = {
  gradient: '平滑渐变（天空）',
  blob: '柔和高斯光斑',
  edge: '陡峭斜边（失效测试）',
};

function drawPatch(canvas: HTMLCanvasElement, data: readonly (readonly number[])[], title: string) {
  const w = canvas.parentElement?.clientWidth || 180;
  const h = 190;
  const ctx = setupHiDPICanvas(canvas, w, h);
  const padTop = 28;
  const size = Math.min(w - 24, h - padTop - 14);
  const ox = (w - size) / 2;
  const oy = padTop;
  const N = data.length;
  const cell = size / N;

  ctx.save();
  ctx.fillStyle = COLORS.textDark;
  ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, 17);

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const v = Math.max(0, Math.min(1, data[r][c]));
      const g = Math.round(v * 255);
      ctx.fillStyle = `rgb(${g}, ${g}, ${g})`;
      ctx.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(ox, oy, size, size);
  ctx.restore();
}

export const JpegBlockLab: React.FC = () => {
  const [patchKey, setPatchKey] = useState<PatchKey>('gradient');
  const [keepK, setKeepK] = useState<number>(6);
  const wrapRef = useRef<HTMLDivElement>(null);
  const origRef = useRef<HTMLCanvasElement>(null);
  const dctRef = useRef<HTMLCanvasElement>(null);
  const dftRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const patch = useMemo(() => makePatch8x8(patchKey), [patchKey]);
  const res = useMemo(() => compressPatch2D(patch, keepK), [patch, keepK]);

  useEffect(() => {
    if (origRef.current) drawPatch(origRef.current, patch, '原图 8×8 小块（64 系数）');
    if (dctRef.current) drawPatch(dctRef.current, res.dctRec, `DCT 压缩（留 ${keepK} 个）`);
    if (dftRef.current) drawPatch(dftRef.current, res.dftRec, `DFT 压缩（留 ${keepK} 个）`);
  }, [patch, res, keepK, width]);

  return (
    <div className="lab-card" id="u06-jpeg">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">跨域深剖 &amp; 失效</span>
          <h4 className="lab-title">亲手体验 JPEG 压缩：8×8 图像块 DCT vs DFT</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="seg-group" role="tablist" aria-label="图像块预设">
            {(Object.keys(PATCH_META) as PatchKey[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${patchKey === k ? 'active' : ''}`}
                onClick={() => setPatchKey(k)}
              >
                {PATCH_META[k]}
              </button>
            ))}
          </div>

          <div className="slider-control" style={{ minWidth: 210 }}>
            <div className="slider-label">
              <span>保留系数数 K / 64</span>
              <span className="slider-value">{keepK}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={2}
              max={24}
              step={1}
              value={keepK}
              onChange={(e) => setKeepK(parseInt(e.target.value, 10))}
            />
          </div>
        </div>

        <div className="grid-3">
          <div className="canvas-frame">
            <canvas ref={origRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={dctRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={dftRef} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">压缩比</div>
            <div className="metric-val blue">{(64 / keepK).toFixed(1)}×</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">DCT 误差 (RMSE)</div>
            <div className="metric-val green">{res.dctRmse.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">DFT 误差 (RMSE)</div>
            <div className="metric-val red">{res.dftRmse.toFixed(4)}</div>
          </div>
        </div>

        <div className={`status-banner ${patchKey === 'edge' ? 'warn' : 'ok'}`}>
          {patchKey === 'edge'
            ? '失效提示：碰到陡峭的非对称斜边（文字、黑边白底）时，连 DCT 也开始在边缘旁边长出波纹振铃！这就是为什么早期 JPEG 压文字发糊，后来人们发明了小波 JPEG2000（U15）。'
            : '平滑块上只留不到 10% 的系数，DCT 就几乎看不出差别，而 DFT 已经出现了明显的暗边和条纹伪影！'}
        </div>
      </div>
    </div>
  );
};
