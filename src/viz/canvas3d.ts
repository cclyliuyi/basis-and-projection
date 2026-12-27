/**
 * 零依赖轻量级软件 3D 渲染引擎（基于 HTML5 Canvas 2D，兼容所有浏览器与离线单文件包）
 * 约定右手坐标系：X/Y 构成水平面，Z 竖直向上；支持双光源 Blinn-Phong 高光、地板网格与深度投影杆。
 */
export type Vec3 = [number, number, number];

export interface Projected3D {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

export interface Camera3D {
  project: (v: Vec3) => Projected3D;
  depthOf: (v: Vec3) => number;
  viewDir: Vec3;
}

export interface Quad3D {
  verts: readonly Vec3[];
  fill: string;
  stroke?: string;
  lineWidth?: number;
}

export interface Point3D {
  pos: Vec3;
  color: string;
  radius?: number;
  stroke?: string;
  label?: string;
}

export const vAdd = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vSub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vScale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const vDot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vCross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const vNorm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const vUnit = (a: Vec3): Vec3 => {
  const len = vNorm(a);
  return len > 1e-12 ? [a[0] / len, a[1] / len, a[2] / len] : [0, 0, 1];
};

export function createCamera3D(
  w: number,
  h: number,
  yaw: number,
  pitch: number,
  opts?: { dist?: number; zoom?: number; zoomScale?: number; cyRatio?: number },
): Camera3D {
  const safePitch = Math.max(-1.45, Math.min(1.45, pitch));
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(safePitch);
  const sp = Math.sin(safePitch);
  const dist = opts?.dist ?? 5.8;
  const zoom = (opts?.zoom ?? Math.min(w, h) * 1.48) * (opts?.zoomScale ?? 1);
  const cx = w * 0.5;
  const cyScreen = h * (opts?.cyRatio ?? 0.52);

  // 相机在世界坐标系中的单位朝向（从原点指向观察者，用于 Blinn-Phong 镜面高光）
  const viewDir = vUnit([sy * cp, cy * cp, sp]);

  const project = (v: Vec3): Projected3D => {
    const rx = cy * v[0] - sy * v[1];
    const ry = sy * v[0] + cy * v[1];
    const rz = v[2];
    const py = cp * rz - sp * ry;
    const pz = sp * rz + cp * ry;
    const depth = dist - pz;
    const scale = zoom / Math.max(1.2, depth);
    return { x: cx + rx * scale, y: cyScreen - py * scale, depth, scale };
  };

  return {
    project,
    depthOf: (v: Vec3) => project(v).depth,
    viewDir,
  };
}

/** 双面 Lambertian 着色（兼容旧调用） */
export function shadeColor(
  baseRgb: readonly [number, number, number],
  normal: Vec3,
  lightDir: Vec3 = [0.45, -0.55, 0.72],
  ambient = 0.36,
): string {
  const n = vUnit(normal);
  const l = vUnit(lightDir);
  const diff = Math.abs(vDot(n, l));
  const k = Math.min(1.12, ambient + (1 - ambient) * diff);
  const r = Math.min(255, Math.max(0, Math.round(baseRgb[0] * k)));
  const g = Math.min(255, Math.max(0, Math.round(baseRgb[1] * k)));
  const b = Math.min(255, Math.max(0, Math.round(baseRgb[2] * k)));
  return `rgb(${r},${g},${b})`;
}

/** 双光源 + Blinn-Phong 高光着色（支持透明度，旋转任意角度均保持雕塑立体感） */
export function shadeSurfaceColor(
  baseRgb: readonly [number, number, number],
  normal: Vec3,
  viewDir: Vec3,
  opts?: { ambient?: number; specular?: number; shininess?: number; alpha?: number },
): string {
  const rawN = vUnit(normal);
  const n = vDot(rawN, viewDir) < 0 ? vScale(rawN, -1) : rawN;
  const keyDir = vUnit([0.46, -0.52, 0.72]);
  const fillDir = vUnit([-0.62, 0.48, 0.34]);
  const ambient = opts?.ambient ?? 0.30;
  const specStrength = opts?.specular ?? 0.34;
  const shininess = opts?.shininess ?? 26;

  const keyDiff = Math.max(0, vDot(n, keyDir));
  const fillDiff = Math.max(0, vDot(n, fillDir)) * 0.42;
  const halfVec = vUnit(vAdd(keyDir, viewDir));
  const spec = Math.pow(Math.max(0, vDot(n, halfVec)), shininess) * specStrength;

  // 冷暖轻微补光提升金属与陶瓷质感
  const r = Math.min(255, Math.max(0, Math.round(baseRgb[0] * (ambient + 0.74 * keyDiff + fillDiff * 0.85) + 255 * spec)));
  const g = Math.min(255, Math.max(0, Math.round(baseRgb[1] * (ambient + 0.72 * keyDiff + fillDiff * 0.96) + 255 * spec)));
  const b = Math.min(255, Math.max(0, Math.round(baseRgb[2] * (ambient + 0.68 * keyDiff + fillDiff * 1.15) + 255 * spec)));

  const alpha = opts?.alpha ?? 1;
  return alpha < 1 ? `rgba(${r},${g},${b},${alpha.toFixed(3)})` : `rgb(${r},${g},${b})`;
}

export function drawPolyline3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pts: readonly Vec3[],
  color: string,
  opts?: { lineWidth?: number; dashed?: boolean; close?: boolean },
): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = opts?.lineWidth ?? 1.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (opts?.dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const q = cam.project(p);
    if (idx === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  });
  if (opts?.close) ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function drawArrow3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  from: Vec3,
  to: Vec3,
  color: string,
  opts?: { lineWidth?: number; dashed?: boolean; head?: number; label?: string; labelOffset?: [number, number] },
): void {
  const a = cam.project(from);
  const b = cam.project(to);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = opts?.lineWidth ?? 2.4;
  ctx.lineCap = 'round';
  if (opts?.dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2d = Math.hypot(dx, dy);
  if (len2d > 4) {
    const head = Math.min(opts?.head ?? 9, len2d * 0.45);
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - head * Math.cos(ang - 0.36), b.y - head * Math.sin(ang - 0.36));
    ctx.lineTo(b.x - head * Math.cos(ang + 0.36), b.y - head * Math.sin(ang + 0.36));
    ctx.closePath();
    ctx.fill();
  }
  if (opts?.label) {
    ctx.font = 'bold 12px "Inter", "PingFang SC", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(opts.label, b.x + (opts.labelOffset?.[0] ?? 7), b.y + (opts.labelOffset?.[1] ?? -5));
  }
  ctx.restore();
}

export function drawAxes3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  len: number,
  labels: [string, string, string] = ['x', 'y', 'z'],
  color = 'rgba(148, 163, 184, 0.5)',
): void {
  const axes: [Vec3, Vec3, string][] = [
    [[-len, 0, 0], [len, 0, 0], labels[0]],
    [[0, -len, 0], [0, len, 0], labels[1]],
    [[0, 0, -len], [0, 0, len], labels[2]],
  ];
  for (const [start, end, label] of axes) {
    drawArrow3D(ctx, cam, start, end, color, { lineWidth: 1.15, head: 6.5 });
    const p = cam.project(end);
    ctx.save();
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(label, p.x + 6, p.y + 4);
    ctx.restore();
  }
}

/** 绘制水平空间参考地板网格，显著增强 3D 纵深感 */
export function drawFloorGrid3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  zLevel: number,
  halfSize: number,
  divisions = 6,
  color = 'rgba(148, 163, 184, 0.14)',
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.85;
  for (let i = 0; i <= divisions; i++) {
    const u = -halfSize + (2 * halfSize * i) / divisions;
    const p1 = cam.project([u, -halfSize, zLevel]);
    const p2 = cam.project([u, halfSize, zLevel]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    const q1 = cam.project([-halfSize, u, zLevel]);
    const q2 = cam.project([halfSize, u, zLevel]);
    ctx.beginPath();
    ctx.moveTo(q1.x, q1.y);
    ctx.lineTo(q2.x, q2.y);
    ctx.stroke();
  }
  ctx.restore();
}

/** 绘制从 3D 点落到参考地板的垂线与影子圆点 */
export function drawDropStem3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pos: Vec3,
  zFloor: number,
  color: string,
): void {
  const top = cam.project(pos);
  const bot = cam.project([pos[0], pos[1], zFloor]);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.05;
  ctx.setLineDash([2.5, 2.5]);
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(bot.x, bot.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(bot.x, bot.y, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlane3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  corners: readonly [Vec3, Vec3, Vec3, Vec3],
  fill: string,
  stroke: string,
  gridSteps = 0,
): void {
  const proj = corners.map((c) => cam.project(c));
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  proj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (gridSteps > 1) {
    ctx.strokeStyle = stroke.replace(/[\d.]+\)$/, '0.22)');
    ctx.lineWidth = 0.8;
    const lerpV = (a: Vec3, b: Vec3, t: number): Vec3 => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
    for (let k = 1; k < gridSteps; k++) {
      const t = k / gridSteps;
      const p1 = cam.project(lerpV(corners[0], corners[1], t));
      const p2 = cam.project(lerpV(corners[3], corners[2], t));
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      const q1 = cam.project(lerpV(corners[0], corners[3], t));
      const q2 = cam.project(lerpV(corners[1], corners[2], t));
      ctx.beginPath();
      ctx.moveTo(q1.x, q1.y);
      ctx.lineTo(q2.x, q2.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderQuads3D(ctx: CanvasRenderingContext2D, cam: Camera3D, quads: readonly Quad3D[]): void {
  const projected = quads.map((q) => {
    const pts = q.verts.map((v) => cam.project(v));
    const depth = pts.reduce((s, p) => s + p.depth, 0) / pts.length;
    return { pts, depth, fill: q.fill, stroke: q.stroke, lineWidth: q.lineWidth ?? 0.55 };
  });
  projected.sort((a, b) => b.depth - a.depth);
  ctx.save();
  for (const item of projected) {
    ctx.fillStyle = item.fill;
    ctx.beginPath();
    item.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    if (item.stroke) {
      ctx.strokeStyle = item.stroke;
      ctx.lineWidth = item.lineWidth;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawPoints3D(ctx: CanvasRenderingContext2D, cam: Camera3D, points: readonly Point3D[]): void {
  const sorted = points
    .map((pt) => ({ ...pt, proj: cam.project(pt.pos) }))
    .sort((a, b) => b.proj.depth - a.proj.depth);
  ctx.save();
  for (const pt of sorted) {
    const r = pt.radius ?? 4.5;
    ctx.beginPath();
    ctx.arc(pt.proj.x, pt.proj.y, r, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
    ctx.strokeStyle = pt.stroke ?? '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (pt.label) {
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.fillStyle = pt.color;
      ctx.fillText(pt.label, pt.proj.x + r + 5, pt.proj.y + 4);
    }
  }
  ctx.restore();
}
