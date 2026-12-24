import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

interface TileSelection {
  kind: 'stft' | 'wavelet';
  row: number; // STFT: 0..3 freq; Wavelet: 0=high(8), 1=mid(4), 2=low(2)
  col: number;
}

export const TimeFreqZoomHook: React.FC = () => {
  const [sel, setSel] = useState<TileSelection>({ kind: 'wavelet', row: 0, col: 5 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<HTMLCanvasElement>(null);
  const atomRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const handleTileClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = tileRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const padT = 28, padL = 16, gap = 20;
    const bw = (rect.width - padL * 2 - gap) / 2;
    const bh = rect.height - padT - 26;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (y < padT || y > padT + bh) return;
    if (x >= padL && x <= padL + bw) {
      const col = Math.min(3, Math.max(0, Math.floor(((x - padL) / bw) * 4)));
      const row = Math.min(3, Math.max(0, Math.floor(((y - padT) / bh) * 4)));
      setSel({ kind: 'stft', row, col });
    } else if (x >= padL + bw + gap && x <= padL + bw * 2 + gap) {
      const wx = padL + bw + gap;
      const yf = (y - padT) / bh;
      if (yf < 0.5) setSel({ kind: 'wavelet', row: 0, col: Math.min(7, Math.floor(((x - wx) / bw) * 8)) });
      else if (yf < 0.75) setSel({ kind: 'wavelet', row: 1, col: Math.min(3, Math.floor(((x - wx) / bw) * 4)) });
      else setSel({ kind: 'wavelet', row: 2, col: Math.min(1, Math.floor(((x - wx) / bw) * 2)) });
    }
  };

  const atomWave = useMemo(() => {
    const xs = Array.from({ length: 160 }, (_, i) => i / 159);
    if (sel.kind === 'stft') {
      const center = (sel.col + 0.5) / 4;
      const freq = 6 + (3 - sel.row) * 7;
      const ys = xs.map((t) => Math.exp(-(((t - center) / 0.10) ** 2)) * Math.cos(2 * Math.PI * freq * (t - center)));
      return { xs, ys, label: `STFT Gabor（档 ${4 - sel.row}, t=${center.toFixed(2)}）` };
    }
    const cols = sel.row === 0 ? 8 : sel.row === 1 ? 4 : 2;
    const t0 = sel.col / cols;
    const w = 1 / cols;
    const ys = xs.map((t) => {
      if (t < t0 || t > t0 + w) return 0;
      return t < t0 + w / 2 ? 1 : -1;
    });
    const scaleName = sel.row === 0 ? '细尺度高频（窄而尖！）' : sel.row === 1 ? '中尺度中频' : '粗尺度低频（宽而稳！）';
    return { xs, ys, label: `Haar 小波原子：${scaleName}` };
  }, [sel]);

  useEffect(() => {
    const c1 = tileRef.current, c2 = atomRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300;
    const h = 195;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const padT = 28, padL = 16, gap = 20;
    const bw = (wHalf - padL * 2 - gap) / 2;
    const bh = h - padT - 26;
    ctx1.fillStyle = COLORS.textDark;
    ctx1.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx1.textAlign = 'center';
    ctx1.fillText('STFT 固定砖（点击任一块）', padL + bw / 2, 18);
    ctx1.fillText('小波变焦砖（点击任一块）', padL + bw + gap + bw / 2, 18);

    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const hi = sel.kind === 'stft' && sel.row === r && sel.col === col;
        ctx1.fillStyle = hi ? 'rgba(124,58,237,0.48)' : 'rgba(37,99,235,0.12)';
        ctx1.strokeStyle = hi ? COLORS.accent : COLORS.signal;
        ctx1.lineWidth = hi ? 2.2 : 1;
        ctx1.fillRect(padL + (col * bw) / 4, padT + (r * bh) / 4, bw / 4, bh / 4);
        ctx1.strokeRect(padL + (col * bw) / 4, padT + (r * bh) / 4, bw / 4, bh / 4);
      }
    }
    const wx = padL + bw + gap;
    const bands = [
      { row: 0, cols: 8, y0: 0, h: 0.5, fill: 'rgba(5,150,105,0.18)', stroke: COLORS.proj },
      { row: 1, cols: 4, y0: 0.5, h: 0.25, fill: 'rgba(217,119,6,0.16)', stroke: COLORS.basis },
      { row: 2, cols: 2, y0: 0.75, h: 0.25, fill: 'rgba(124,58,237,0.16)', stroke: COLORS.accent },
    ];
    bands.forEach((b) => {
      for (let col = 0; col < b.cols; col++) {
        const hi = sel.kind === 'wavelet' && sel.row === b.row && sel.col === col;
        ctx1.fillStyle = hi ? 'rgba(124,58,237,0.5)' : b.fill;
        ctx1.strokeStyle = hi ? COLORS.textDark : b.stroke;
        ctx1.lineWidth = hi ? 2.2 : 1;
        ctx1.fillRect(wx + (col * bw) / b.cols, padT + bh * b.y0, bw / b.cols, bh * b.h);
        ctx1.strokeRect(wx + (col * bw) / b.cols, padT + bh * b.y0, bw / b.cols, bh * b.h);
      }
    });
    ctx1.fillStyle = COLORS.text;
    ctx1.font = '10px "Inter", sans-serif';
    ctx1.fillText('时间 →（每块面积都守恒 ≥ 1/2！）', wHalf / 2, h - 8);

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 1], [r2.left, r2.right]);
    const my2 = linearScale([-1.25, 1.25], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: atomWave.label,
    });
    drawCurve(ctx2, atomWave.xs, atomWave.ys, mx2, my2, sel.kind === 'stft' ? COLORS.signal : COLORS.proj, { lineWidth: 2.3 });
  }, [sel, atomWave, width]);

  return (
    <div className="lab-card" id="u15-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">点击显微镜</span>
          <h4 className="lab-title">STFT 固定放大镜 vs 小波变焦镜：点击任意砖块查看对应的基函数原子</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setSel({ kind: 'wavelet', row: 0, col: 5 })}
          >
            窄窗抓尖峰糊频率
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setSel({ kind: 'wavelet', row: 2, col: 0 })}
          >
            宽窗分频率糊时间
          </button>
          <button
            type="button"
            className="lab-btn"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => setSel({ kind: 'stft', row: 1, col: 2 })}
          >
            对比 STFT 固定砖
          </button>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={tileRef} style={{ cursor: 'pointer' }} onClick={handleTileClick} /></div>
          <div className="canvas-frame"><canvas ref={atomRef} /></div>
        </div>
        <div className="live-narrator-bar">
          {sel.kind === 'stft' ? (
            <>
              <strong>实时解说（STFT 固定砖）：</strong>你选中了第 <strong>{4 - sel.row}</strong> 频档的固定格子（宽 1/4 × 高 1/4）。
              无论高频还是低频，窗长死板不变——遇到尖锐瞬态会抹宽时间，遇到相邻低音又分不开频率！
            </>
          ) : sel.row === 0 ? (
            <>
              <strong>实时解说（高频竖瘦砖）：</strong>小波把时间窗压窄到 <strong>1/8</strong>、频带放宽到 <strong>1/2</strong>，
              右边原子又窄又尖，专门用来精准捕获突变、裂缝或心电 R 波尖峰，代价是频率定位更粗。
            </>
          ) : sel.row === 1 ? (
            <>
              <strong>实时解说（中频折中砖）：</strong>宽 <strong>1/4</strong> × 高 <strong>1/4</strong>，
              与 STFT 格子面积相同，兼顾时间定位与频带分辨率。
            </>
          ) : (
            <>
              <strong>实时解说（低频横扁砖）：</strong>小波把时间窗拉宽到 <strong>1/2</strong>、频带压细到 <strong>1/4</strong>，
              右边原子宽而稳，适合精准分辨贴得很近的缓慢基线与低音，代价是时间定位变模糊。
            </>
          )}{' '}
          无论怎么切分，每块砖的面积都守恒（海森堡测不准极限）。
        </div>
      </div>
    </div>
  );
};
