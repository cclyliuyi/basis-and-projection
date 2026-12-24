import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { computeDiffHeatImage, type RgbImage } from '../math/mediaLab';
import { COLORS, setupHiDPICanvas } from './canvas2d';
import { useContainerWidth } from './useContainerWidth';

/** 复用离屏 canvas 把 RgbImage 快速锐利绘制到目标区域（支持 pixelated 或平滑缩放） */
const offscreenPool = new WeakMap<RgbImage, HTMLCanvasElement>();

function getOffscreen(img: RgbImage): HTMLCanvasElement {
  let c = offscreenPool.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    if (ctx) {
      const id = ctx.createImageData(img.width, img.height);
      const px = img.width * img.height;
      for (let p = 0; p < px; p++) {
        const s = p * 3;
        const d = p * 4;
        id.data[d] = Math.round(Math.max(0, Math.min(1, img.data[s])) * 255);
        id.data[d + 1] = Math.round(Math.max(0, Math.min(1, img.data[s + 1])) * 255);
        id.data[d + 2] = Math.round(Math.max(0, Math.min(1, img.data[s + 2])) * 255);
        id.data[d + 3] = 255;
      }
      ctx.putImageData(id, 0, 0);
    }
    offscreenPool.set(img, c);
  }
  return c;
}

export function drawRgbImageToCanvas(
  ctx: CanvasRenderingContext2D,
  img: RgbImage,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  smooth = false,
): void {
  const src = getOffscreen(img);
  ctx.save();
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(src, dx, dy, dw, dh);
  ctx.restore();
}

export type CompareViewMode = 'curtain' | 'side' | 'diff';

export interface ImageCompareCurtainProps {
  before: RgbImage;
  after: RgbImage;
  beforeLabel: string;
  afterLabel: string;
  height?: number;
  gridOverlay8?: boolean;
  diffGain?: number;
  smooth?: boolean;
  caption?: string;
}

/**
 * 通用图像变换对比器：
 * - 卷帘对比（鼠标/触屏拖拽 + 滑块）
 * - 并排对照（左右双画幅）
 * - ×N 误差热力图（让细微差别无所遁形）
 */
export const ImageCompareCurtain: React.FC<ImageCompareCurtainProps> = ({
  before,
  after,
  beforeLabel,
  afterLabel,
  height = 248,
  gridOverlay8 = false,
  diffGain = 4,
  smooth = false,
  caption,
}) => {
  const [mode, setMode] = useState<CompareViewMode>('curtain');
  const [split, setSplit] = useState<number>(0.5);
  const draggingRef = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 640);
  const diffImg = useMemo(() => computeDiffHeatImage(before, after, diffGain), [before, after, diffGain]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = height;
    const ctx = setupHiDPICanvas(canvas, width, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, h);

    const drawGrid8 = (ox: number, oy: number, size: number) => {
      if (!gridOverlay8) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 0.8;
      const step = size / (before.width / 8);
      for (let x = ox + step; x < ox + size - 1; x += step) {
        ctx.beginPath(); ctx.moveTo(x, oy); ctx.lineTo(x, oy + size); ctx.stroke();
      }
      for (let y = oy + step; y < oy + size - 1; y += step) {
        ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox + size, y); ctx.stroke();
      }
      ctx.restore();
    };

    const fitText = (text: string, maxW: number): string => {
      if (ctx.measureText(text).width <= maxW) return text;
      let t = text;
      while (t.length > 2 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
      return `${t}…`;
    };

    const drawPill = (
      text: string,
      x: number,
      y: number,
      align: 'left' | 'right' | 'center',
      bg = 'rgba(15,23,42,0.78)',
      maxTextW?: number,
    ) => {
      ctx.save();
      ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
      const label = maxTextW ? fitText(text, maxTextW) : text;
      const tw = ctx.measureText(label).width;
      const pw = tw + 14;
      const ph = 21;
      const px = align === 'left' ? x : align === 'right' ? x - pw : x - pw / 2;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(px, y, pw, ph, 5);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + pw / 2, y + ph / 2 + 0.5);
      ctx.restore();
    };

    if (mode === 'curtain') {
      const prelimSize = Math.min(width - 24, h - 24);
      const useSideWings = (width - prelimSize) / 2 >= 130;
      const topPad = useSideWings ? 12 : 30;
      const botPad = 12;
      const size = Math.max(80, Math.min(width - 24, h - topPad - botPad));
      const ox = (width - size) / 2;
      const oy = useSideWings ? (h - size) / 2 : topPad;
      const splitX = ox + split * size;

      // 左侧原图
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, Math.max(0, splitX - ox), size);
      ctx.clip();
      drawRgbImageToCanvas(ctx, before, ox, oy, size, size, smooth);
      ctx.restore();

      // 右侧变换后
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, oy, Math.max(0, ox + size - splitX), size);
      ctx.clip();
      drawRgbImageToCanvas(ctx, after, ox, oy, size, size, smooth);
      drawGrid8(ox, oy, size);
      ctx.restore();

      // 卷帘分割线与圆钮
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, size, size);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(splitX, oy);
      ctx.lineTo(splitX, oy + size);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(splitX, oy + size / 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0f766e';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('↔', splitX, oy + size / 2 + 0.5);

      if (useSideWings) {
        const wingMax = Math.max(70, ox - 28);
        drawPill(`← ${beforeLabel}`, ox - 12, oy + size / 2 - 11, 'right', 'rgba(30,41,59,0.9)', wingMax);
        drawPill(`${afterLabel} →`, ox + size + 12, oy + size / 2 - 11, 'left', 'rgba(15,118,110,0.92)', wingMax);
      } else {
        const barMax = Math.max(60, width / 2 - 28);
        drawPill(beforeLabel, 8, 5, 'left', 'rgba(30,41,59,0.9)', barMax);
        drawPill(afterLabel, width - 8, 5, 'right', 'rgba(15,118,110,0.92)', barMax);
      }
      return;
    }

    if (mode === 'side') {
      const gap = 16;
      const topPad = 28;
      const maxSizeW = (width - gap - 24) / 2;
      const size = Math.max(64, Math.min(maxSizeW, h - topPad - 10));
      const totalW = size * 2 + gap;
      const lx = (width - totalW) / 2;
      const rx = lx + size + gap;
      const oy = topPad;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(beforeLabel, lx + size / 2, 18);
      ctx.fillStyle = '#5eead4';
      ctx.fillText(afterLabel, rx + size / 2, 18);

      drawRgbImageToCanvas(ctx, before, lx, oy, size, size, smooth);
      drawRgbImageToCanvas(ctx, after, rx, oy, size, size, smooth);
      drawGrid8(rx, oy, size);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(lx, oy, size, size);
      ctx.strokeStyle = '#14b8a6';
      ctx.strokeRect(rx, oy, size, size);
      return;
    }

    // diff 模式：×N 误差放大热力图
    const padY = 28;
    const size = Math.min(width - 24, h - padY - 22);
    const ox = (width - size) / 2;
    const oy = 24;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(`×${diffGain} 误差热力图（深蓝=几乎无损 · 橙黄=改动最大区域）`, width / 2, 16);
    drawRgbImageToCanvas(ctx, diffImg, ox, oy, size, size, false);
    ctx.strokeStyle = '#facc15';
    ctx.strokeRect(ox, oy, size, size);

    // 底部简易色阶条
    const bw = Math.min(220, size);
    const bx = (width - bw) / 2;
    const by = oy + size + 8;
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    grad.addColorStop(0, '#0f1a47');
    grad.addColorStop(0.5, '#e85d22');
    grad.addColorStop(1, '#fff05c');
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw, 7);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('0 零误差', bx - 6, by + 7);
    ctx.textAlign = 'left';
    ctx.fillText('大差异', bx + bw + 6, by + 7);
  }, [before, after, diffImg, beforeLabel, afterLabel, mode, split, width, height, gridOverlay8, diffGain, smooth]);

  const updateSplitFromPointer = (clientX: number) => {
    if (mode !== 'curtain' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const prelimSize = Math.min(rect.width - 24, height - 24);
    const useSideWings = (rect.width - prelimSize) / 2 >= 130;
    const size = Math.max(80, Math.min(rect.width - 24, height - (useSideWings ? 24 : 42)));
    const ox = (rect.width - size) / 2;
    const next = Math.max(0.02, Math.min(0.98, (clientX - rect.left - ox) / Math.max(1, size)));
    setSplit(next);
  };

  return (
    <div className="media-compare-wrap" ref={wrapRef}>
      <div className="media-compare-toolbar">
        <div className="seg-group">
          <button type="button" className={`seg-btn ${mode === 'curtain' ? 'active' : ''}`} onClick={() => setMode('curtain')}>卷帘对比</button>
          <button type="button" className={`seg-btn ${mode === 'side' ? 'active' : ''}`} onClick={() => setMode('side')}>并排对照</button>
          <button type="button" className={`seg-btn ${mode === 'diff' ? 'active' : ''}`} onClick={() => setMode('diff')}>×{diffGain} 误差图</button>
        </div>
        {mode === 'curtain' && (
          <div className="curtain-slider-row">
            <span className="hint-text" style={{ margin: 0 }}>拖动分割线：</span>
            <input
              type="range"
              className="styled-range"
              style={{ width: 110 }}
              min={0.02}
              max={0.98}
              step={0.01}
              value={split}
              onChange={(e) => setSplit(parseFloat(e.target.value))}
              aria-label="卷帘对比位置"
            />
          </div>
        )}
      </div>
      <div className="canvas-frame" style={{ padding: 0, overflow: 'hidden', background: '#0f172a' }}>
        <canvas
          ref={canvasRef}
          style={{ cursor: mode === 'curtain' ? 'ew-resize' : 'default', touchAction: 'none', display: 'block' }}
          onPointerDown={(e) => {
            if (mode !== 'curtain') return;
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateSplitFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (draggingRef.current) updateSplitFromPointer(e.clientX);
          }}
          onPointerUp={() => { draggingRef.current = false; }}
          onPointerCancel={() => { draggingRef.current = false; }}
        />
      </div>
      {caption && <div className="hint-text" style={{ marginTop: 6, color: COLORS.text }}>{caption}</div>}
    </div>
  );
};

export interface AudioABPlayerProps {
  sampleRate: number;
  before: Float32Array;
  after: Float32Array;
  beforeLabel?: string;
  afterLabel?: string;
  summary?: string;
}

/**
 * 安全的 Web Audio A/B 对比试听播放器（点击后才创建 AudioContext，带异常兜底与自动清理）
 */
export const AudioABPlayer: React.FC<AudioABPlayerProps> = ({
  sampleRate,
  before,
  after,
  beforeLabel = '听原声（变换前）',
  afterLabel = '听变换后效果',
  summary,
}) => {
  const [playing, setPlaying] = useState<'none' | 'before' | 'after'>('none');
  const [progress, setProgress] = useState<number>(0);
  const [fallbackMsg, setFallbackMsg] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopAudio = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (srcRef.current) {
      try { srcRef.current.stop(); } catch { /* 已停止忽略 */ }
      try { srcRef.current.disconnect(); } catch { /* 忽略 */ }
      srcRef.current = null;
    }
    setPlaying('none');
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      stopAudio();
      if (ctxRef.current) {
        try { ctxRef.current.close(); } catch { /* 忽略 */ }
        ctxRef.current = null;
      }
    };
  }, []);

  // 音频缓冲切换时停止旧播放，防止混淆
  useEffect(() => {
    stopAudio();
  }, [before, after]);

  const playChannel = (which: 'before' | 'after') => {
    stopAudio();
    setFallbackMsg(null);
    const data = which === 'before' ? before : after;
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) {
        setFallbackMsg('当前浏览器不支持 Web Audio 试听，请查看频谱与波形变化。');
        return;
      }
      if (!ctxRef.current) ctxRef.current = new AudioCtor();
      const actx = ctxRef.current;
      if (actx.state === 'suspended') {
        actx.resume().catch(() => { /* 静默兜底 */ });
      }
      const buf = actx.createBuffer(1, data.length, sampleRate);
      buf.copyToChannel(data.slice(), 0);
      const src = actx.createBufferSource();
      src.buffer = buf;
      src.connect(actx.destination);
      srcRef.current = src;
      setPlaying(which);

      const startAt = performance.now();
      const durMs = (data.length / sampleRate) * 1000;
      const tick = () => {
        const pct = Math.min(100, ((performance.now() - startAt) / Math.max(1, durMs)) * 100);
        setProgress(pct);
        if (pct < 100 && srcRef.current === src) {
          rafRef.current = requestAnimationFrame(tick);
        }
      };
      rafRef.current = requestAnimationFrame(tick);
      src.onended = () => {
        if (srcRef.current === src) stopAudio();
      };
      src.start();
    } catch {
      setFallbackMsg('音频设备暂不可用，请直接观察下方频谱与波形对比。');
      stopAudio();
    }
  };

  return (
    <div className="audio-ab-bar">
      <div className="audio-ab-buttons">
        <button type="button" className={`lab-btn ${playing === 'before' ? 'primary' : ''}`} onClick={() => playChannel('before')}>
          <Play size={13} /> {beforeLabel}
        </button>
        <button type="button" className={`lab-btn ${playing === 'after' ? 'success-active' : 'primary'}`} onClick={() => playChannel('after')}>
          <Play size={13} /> {afterLabel}
        </button>
        <button type="button" className="lab-btn" onClick={stopAudio} disabled={playing === 'none'}>
          <Square size={12} /> 停止
        </button>
      </div>
      <div className="audio-ab-progress-wrap">
        <div className="audio-ab-progress-track">
          <div className="audio-ab-progress-fill" style={{ width: `${progress}%`, background: playing === 'after' ? '#0f766e' : '#2563eb' }} />
        </div>
        <span className="hint-text" style={{ margin: 0 }}>
          {fallbackMsg ?? (playing === 'before' ? '正在播放：原声' : playing === 'after' ? '正在播放：变换后效果' : summary ?? '点击按钮直接听原声 vs 变换后差异（已做安全限幅）')}
        </span>
      </div>
    </div>
  );
};
