import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, RotateCcw, Sparkles } from 'lucide-react';
import {
  BARKER13,
  analyzeCorrelation,
  slidingCorrelation,
  synthesizeReceivedSignal,
} from '../../math/u02';
import {
  COLORS,
  drawCurve,
  drawGridAndAxes,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const TOTAL_LEN = 150;
const TRUE_POS = 92;
const SNR_DB = -4;

export const NoiseHuntHook: React.FC = () => {
  const [guessIdx, setGuessIdx] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const sigRef = useRef<HTMLCanvasElement>(null);
  const corrRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const data = useMemo(() => {
    const { signal } = synthesizeReceivedSignal(BARKER13, TOTAL_LEN, TRUE_POS, SNR_DB, 2026, 0);
    const corr = slidingCorrelation(signal, BARKER13);
    const stats = analyzeCorrelation(corr, TRUE_POS);
    return { signal, corr, stats };
  }, []);

  useEffect(() => {
    const canvas = sigRef.current;
    if (!canvas) return;
    const h = 165;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 44, r: 14, t: 28, b: 26 });
    const ymax = Math.max(2.5, ...data.signal.map(Math.abs)) * 1.1;
    const mapX = linearScale([0, TOTAL_LEN - 1], [rect.left, rect.right]);
    const mapY = linearScale([-ymax, ymax], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 50, label: '50' },
        { value: 100, label: '100' },
        { value: 149, label: '149' },
      ],
      yTicks: [
        { value: -2, label: '-2' },
        { value: 0, label: '0' },
        { value: 2, label: '2' },
      ],
      yLabel: '点击画布猜暗号位置（SNR = −4 dB，信号被噪声彻底盖住）',
    });

    if (revealed) {
      const x0 = mapX(TRUE_POS);
      const x1 = mapX(TRUE_POS + BARKER13.length - 1);
      ctx.save();
      ctx.fillStyle = 'rgba(5, 150, 105, 0.16)';
      ctx.fillRect(x0, rect.top, x1 - x0, rect.height);
      ctx.restore();
    }

    if (guessIdx !== null) {
      const gx = mapX(guessIdx);
      ctx.save();
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(gx, rect.top);
      ctx.lineTo(gx, rect.bottom);
      ctx.stroke();
      ctx.restore();
    }

    const xs = data.signal.map((_, i) => i);
    drawCurve(ctx, xs, data.signal, mapX, mapY, COLORS.signal, { lineWidth: 1.5 });
  }, [data, width, guessIdx, revealed]);

  useEffect(() => {
    if (!revealed) return;
    const canvas = corrRef.current;
    if (!canvas) return;
    const h = 155;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 44, r: 14, t: 28, b: 26 });
    const maxAbs = Math.max(10, ...data.corr.map(Math.abs)) * 1.15;
    const mapX = linearScale([0, TOTAL_LEN - 1], [rect.left, rect.right]);
    const mapY = linearScale([-maxAbs * 0.65, maxAbs], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 50, label: '50' },
        { value: 92, label: '92' },
        { value: 149, label: '149' },
      ],
      yTicks: [
        { value: 0, label: '0' },
        { value: Math.round(data.stats.peakVal), label: `${Math.round(data.stats.peakVal)}` },
      ],
      yLabel: '滑动内积输出 y[n]（拿已知暗号模板一路乘过去求总和）',
    });

    const xs = data.corr.map((_, i) => i);
    drawCurve(ctx, xs, data.corr, mapX, mapY, COLORS.proj, { lineWidth: 2 });

    ctx.save();
    ctx.fillStyle = COLORS.proj;
    ctx.beginPath();
    ctx.arc(mapX(data.stats.peakIdx), mapY(data.stats.peakVal), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [data, width, revealed]);

  const handleGuessClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const t = (e.clientX - rect.left - 44) / Math.max(10, rect.width - 58);
    if (t >= 0 && t <= 1) setGuessIdx(Math.round(t * (TOTAL_LEN - 1)));
  };

  const diff = guessIdx !== null ? Math.abs(guessIdx - TRUE_POS) : null;

  return (
    <div className="lab-card" id="u02-hook">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">碰壁实验</span>
          <h4 className="lab-title">在满屏雪花噪声里，你能用肉眼找出藏起来的暗号吗？</h4>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="lab-btn"
            onClick={() => {
              setGuessIdx(null);
              setRevealed(false);
            }}
          >
            <RotateCcw size={14} /> 重来
          </button>
          <button
            type="button"
            className="lab-btn primary"
            onClick={() => setRevealed(true)}
          >
            <Sparkles size={14} /> 滑模板做内积，揪出暗号
          </button>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="canvas-frame" style={{ marginBottom: revealed ? 12 : 0 }}>
          <canvas
            ref={sigRef}
            style={{ cursor: 'crosshair' }}
            onClick={handleGuessClick}
            title="点击画面猜测暗号起点位置"
          />
        </div>

        {revealed && (
          <div className="canvas-frame">
            <canvas ref={corrRef} />
          </div>
        )}

        <div className="status-banner info" style={{ marginTop: 12 }}>
          {!revealed ? (
            <span>
              <Eye size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
              {guessIdx === null
                ? '这段 150 点的信号里悄悄埋了一串长度为 13 的巴克码暗号。先用鼠标点一下上图猜它的起点，再按右上角绿色按钮揭晓！'
                : `你猜的起点是 n = ${guessIdx}。现在点击“滑模板做内积，揪出暗号”，看看内积怎么秒杀肉眼！`}
            </span>
          ) : (
            <span>
              <strong>一剑封喉！</strong>肉眼几乎全靠蒙，但把暗号模板滑过去逐段做内积后，
              真位置 <strong>n = {data.stats.peakIdx}</strong>（真实起点 {TRUE_POS}）直接拔地而起一座尖峰（峰值{' '}
              <strong>{data.stats.peakVal.toFixed(1)}</strong>）。
              {diff !== null && (
                <span> 你刚才猜的位置偏离了 {diff} 个采样点。</span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
