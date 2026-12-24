export const COLORS = {
  signal: '#2563eb',
  signalSoft: 'rgba(37, 99, 235, 0.14)',
  basis: '#d97706',
  basisSoft: 'rgba(217, 119, 6, 0.16)',
  proj: '#059669',
  projFill: 'rgba(5, 150, 105, 0.30)',
  error: '#dc2626',
  errorFill: 'rgba(220, 38, 38, 0.30)',
  accent: '#7c3aed',
  accentSoft: 'rgba(124, 58, 237, 0.18)',
  grid: '#eeebe4',
  axis: '#9ca3af',
  text: '#525866',
  textDark: '#1a1d24',
};

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export function makeRect(w: number, h: number, pad = { l: 48, r: 18, t: 18, b: 30 }): Rect {
  return {
    left: pad.l,
    right: w - pad.r,
    top: pad.t,
    bottom: h - pad.b,
    width: Math.max(10, w - pad.l - pad.r),
    height: Math.max(10, h - pad.t - pad.b),
  };
}

export function setupHiDPICanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
): CanvasRenderingContext2D {
  const dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
  const targetW = Math.round(cssWidth * dpr);
  const targetH = Math.round(cssHeight * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  canvas.style.width = '100%';
  canvas.style.height = `${cssHeight}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssWidth, cssHeight);
  return ctx;
}

export function linearScale(domain: readonly [number, number], range: readonly [number, number]) {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const s = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v: number) => r0 + (v - d0) * s;
}

export interface AxisOptions {
  xTicks?: { value: number; label: string }[];
  yTicks?: { value: number; label: string }[];
  xLabel?: string;
  yLabel?: string;
  zeroLine?: boolean;
  grid?: boolean;
}

export function drawGridAndAxes(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  mapX: (v: number) => number,
  mapY: (v: number) => number,
  opts: AxisOptions = {},
) {
  ctx.save();
  const font = '11px "JetBrains Mono", "Inter", sans-serif';
  ctx.font = font;

  // 柔和网格
  if (opts.grid !== false) {
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    if (opts.xTicks) {
      for (const tk of opts.xTicks) {
        const px = mapX(tk.value);
        if (px < rect.left - 1 || px > rect.right + 1) continue;
        ctx.beginPath();
        ctx.moveTo(px, rect.top);
        ctx.lineTo(px, rect.bottom);
        ctx.stroke();
      }
    }
    if (opts.yTicks) {
      for (const tk of opts.yTicks) {
        const py = mapY(tk.value);
        if (py < rect.top - 1 || py > rect.bottom + 1) continue;
        ctx.beginPath();
        ctx.moveTo(rect.left, py);
        ctx.lineTo(rect.right, py);
        ctx.stroke();
      }
    }
  }

  // y=0 基准线
  if (opts.zeroLine !== false) {
    const zy = mapY(0);
    if (zy >= rect.top && zy <= rect.bottom) {
      ctx.strokeStyle = '#c8c4bc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rect.left, zy);
      ctx.lineTo(rect.right, zy);
      ctx.stroke();
    }
  }

  // 外框 L 轴
  ctx.strokeStyle = COLORS.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(rect.left, rect.top);
  ctx.lineTo(rect.left, rect.bottom);
  ctx.lineTo(rect.right, rect.bottom);
  ctx.stroke();

  // X 刻度
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (opts.xTicks) {
    for (const tk of opts.xTicks) {
      const px = mapX(tk.value);
      if (px < rect.left - 2 || px > rect.right + 2) continue;
      ctx.beginPath();
      ctx.moveTo(px, rect.bottom);
      ctx.lineTo(px, rect.bottom + 4);
      ctx.stroke();
      ctx.fillText(tk.label, px, rect.bottom + 6);
    }
  }

  // Y 刻度
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  if (opts.yTicks) {
    for (const tk of opts.yTicks) {
      const py = mapY(tk.value);
      if (py < rect.top - 2 || py > rect.bottom + 2) continue;
      ctx.beginPath();
      ctx.moveTo(rect.left - 4, py);
      ctx.lineTo(rect.left, py);
      ctx.stroke();
      ctx.fillText(tk.label, rect.left - 7, py);
    }
  }

  if (opts.xLabel) {
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(opts.xLabel, rect.right, rect.bottom - 5);
  }
  if (opts.yLabel) {
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = 'left';
    if (rect.top >= 22) {
      ctx.textBaseline = 'bottom';
      ctx.font = '11px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(opts.yLabel, rect.left, rect.top - 6);
    } else {
      ctx.textBaseline = 'top';
      ctx.font = '11px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(opts.yLabel, rect.left + 6, rect.top + 4);
    }
  }
  ctx.restore();
}

export const PI_TICKS = [
  { value: -Math.PI, label: '-π' },
  { value: -Math.PI / 2, label: '-π/2' },
  { value: 0, label: '0' },
  { value: Math.PI / 2, label: 'π/2' },
  { value: Math.PI, label: 'π' },
];

export function drawCurve(
  ctx: CanvasRenderingContext2D,
  xs: readonly number[],
  ys: readonly number[],
  mapX: (v: number) => number,
  mapY: (v: number) => number,
  color: string,
  opts: { lineWidth?: number; dashed?: boolean; alpha?: number } = {},
) {
  if (xs.length === 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = opts.lineWidth ?? 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < xs.length; i++) {
    const y = ys[i];
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    const px = mapX(xs[i]);
    const py = mapY(y);
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function drawSignedArea(
  ctx: CanvasRenderingContext2D,
  xs: readonly number[],
  ys: readonly number[],
  mapX: (v: number) => number,
  mapY: (v: number) => number,
  posColor = COLORS.projFill,
  negColor = COLORS.errorFill,
) {
  const zy = mapY(0);
  ctx.save();
  for (let i = 0; i < xs.length - 1; i++) {
    const y0 = ys[i];
    const y1 = ys[i + 1];
    const x0 = mapX(xs[i]);
    const x1 = mapX(xs[i + 1]);
    const py0 = mapY(y0);
    const py1 = mapY(y1);
    ctx.fillStyle = y0 + y1 >= 0 ? posColor : negColor;
    ctx.beginPath();
    ctx.moveTo(x0, zy);
    ctx.lineTo(x0, py0);
    ctx.lineTo(x1, py1);
    ctx.lineTo(x1, zy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
