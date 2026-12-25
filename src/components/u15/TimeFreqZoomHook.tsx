import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { stamp } from '../../math/limitDiscovery';

const bands = [
  { row: 0, cols: 8, y0: 0, h: .5, fill: '#cdebe2', stroke: COLORS.proj },
  { row: 1, cols: 4, y0: .5, h: .25, fill: '#fae5cd', stroke: COLORS.basis },
  { row: 2, cols: 2, y0: .75, h: .125, fill: '#e5dcfb', stroke: COLORS.accent },
  { row: 3, cols: 1, y0: .875, h: .0625, fill: '#d0ddfc', stroke: COLORS.signal },
  { row: 4, cols: 1, y0: .9375, h: .0625, fill: '#e3e8ef', stroke: COLORS.text },
];
const scaleNames = ['两点半差', '四点半差', '八点半差', '全段半差', '全段均值'];

interface TileSelection {
  kind: 'stft' | 'wavelet';
  row: number; // STFT 有四个频率档。Haar 按从细到粗的顺序，最后一行是均值。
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
      const band = bands.find(b => yf < b.y0 + b.h) ?? bands[4];
      const col = Math.max(0, Math.min(band.cols - 1, Math.floor((x - wx) * band.cols / bw)));
      setSel({ kind: 'wavelet', row: band.row, col });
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
    const index = sel.row === 4 ? 0 : bands[sel.row].cols + sel.col;
    const { shape } = stamp(index, 16);
    return {
      xs: shape.flatMap((_, i) => [i / 16, (i + 1) / 16]),
      ys: shape.flatMap(v => [v, v]),
      label: `Haar · ${scaleNames[sel.row]}`,
    };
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
    ctx1.fillText('STFT 固定窗', padL + bw / 2, 18);
    ctx1.fillText('Haar 多尺度', padL + bw + gap + bw / 2, 18);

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
    ctx1.fillText('时间 →     上细下粗 · 位置与尺度示意', wHalf / 2, h - 8);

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
          {scaleNames.map((v, row) => <button key={v} type="button" className="lab-btn"
            onClick={() => setSel({ kind: 'wavelet', row, col: row === 0 ? 5 : 0 })}>{v}</button>)}
          <button type="button" className="lab-btn" onClick={() => setSel({ kind: 'stft', row: 1, col: 2 })}>对比 STFT 固定窗</button>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={tileRef} style={{ cursor: 'pointer' }} onClick={handleTileClick} /></div>
          <div className="canvas-frame"><canvas ref={atomRef} /></div>
        </div>
        <div className="live-narrator-bar">
          {sel.kind === 'stft' ? (
            <>选中了第 {4 - sel.row} 个频率档。上下换一格，载波频率改变，高斯窗的宽度不变。左右换一格，窗的位置改变。</>
          ) : sel.row === 4 ? (
            <>全段均值只占一个数。它和 8 + 4 + 2 + 1 个不同尺度的半差，刚好对应 16 个独立的实数坐标。</>
          ) : (
            <><strong>{scaleNames[sel.row]}。</strong>这一行有 {bands[sel.row].cols} 把尺，每把覆盖 {16 / bands[sel.row].cols} 个位置。前半段加，后半段减，再除以所占格数。上下换一行，比较定位能细到几拍。</>
          )}{' '}
          图中每格用来表示一个坐标。格子的几何面积不等于 U14 中用能量标准差定义的时频乘积。
        </div>
      </div>
    </div>
  );
};
