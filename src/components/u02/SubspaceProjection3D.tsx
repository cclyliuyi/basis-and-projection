import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  linearLeastSquares1D,
  projectOntoPlane3D,
  type Point2D,
  type Vec3,
} from '../../math/u02';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const INIT_POINTS: Point2D[] = [
  { t: -2.0, y: -0.9 },
  { t: -1.0, y: 0.45 },
  { t: 0.0, y: 0.55 },
  { t: 1.0, y: 1.9 },
  { t: 2.0, y: 2.1 },
];

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function normVec(a: Vec3): Vec3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

export const SubspaceProjection3D: React.FC = () => {
  // 3D 观察视角 & 子空间法向量
  const [yaw, setYaw] = useState(0.68);
  const [pitch, setPitch] = useState(0.45);
  const [tilt, setTilt] = useState(0.32);
  const [vecX, setVecX] = useState<[number, number, number]>([1.6, 1.1, 2.0]);
  const orbitingRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number } | null>(null);

  // 2D 最小二乘可拖拽散点
  const [points, setPoints] = useState<Point2D[]>(INIT_POINTS);
  const dragPtIdxRef = useRef<number | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const c3dRef = useRef<HTMLCanvasElement>(null);
  const c2dRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const normal: Vec3 = useMemo(
    () => [Math.sin(tilt) * 0.75, Math.sin(tilt) * 0.45, Math.cos(tilt)],
    [tilt],
  );
  const proj3D = useMemo(() => projectOntoPlane3D(vecX, normal), [vecX, normal]);
  const lsFit = useMemo(() => linearLeastSquares1D(points), [points]);

  // 左图：3D 透视投影（纯 Canvas 2D，零 WebGL 兼容性风险）
  useEffect(() => {
    const canvas = c3dRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 400;
    const h = 290;
    const ctx = setupHiDPICanvas(canvas, w, h);

    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const camProject = (v: Vec3) => {
      // 绕 Z 轴 yaw，再绕水平轴 pitch
      const rx = cy * v[0] - sy * v[1];
      const ry = sy * v[0] + cy * v[1];
      const rz = v[2];
      const px = rx;
      const py = cp * rz - sp * ry;
      const depth = sp * rz + cp * ry + 7.5;
      const scale = (Math.min(w, h) * 0.85) / Math.max(2, depth);
      return { x: w * 0.5 + px * scale, y: h * 0.54 - py * scale, depth };
    };

    const drawArrow = (from: Vec3, to: Vec3, color: string, lineWidth = 2.4, dashed = false) => {
      const a = camProject(from);
      const b = camProject(to);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = lineWidth;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const head = 8;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - head * Math.cos(ang - 0.38), b.y - head * Math.sin(ang - 0.38));
      ctx.lineTo(b.x - head * Math.cos(ang + 0.38), b.y - head * Math.sin(ang + 0.38));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // 构建平面正交基 u1, u2
    const n = proj3D.normalUnit;
    const ref: Vec3 = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
    const u1 = normVec(cross(n, ref));
    const u2 = normVec(cross(n, u1));
    const R = 2.3;
    const corner = (s1: number, s2: number): Vec3 => [
      s1 * u1[0] + s2 * u2[0],
      s1 * u1[1] + s2 * u2[1],
      s1 * u1[2] + s2 * u2[2],
    ];

    // 半透明子空间平面 V
    const c0 = camProject(corner(-R, -R));
    const c1 = camProject(corner(R, -R));
    const c2 = camProject(corner(R, R));
    const c3 = camProject(corner(-R, R));
    ctx.save();
    ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(c0.x, c0.y);
    ctx.lineTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.lineTo(c3.x, c3.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 平面内轻网格
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.14)';
    for (const s of [-1.2, 0, 1.2]) {
      const pA = camProject(corner(s, -R));
      const pB = camProject(corner(s, R));
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
      const qA = camProject(corner(-R, s));
      const qB = camProject(corner(R, s));
      ctx.beginPath();
      ctx.moveTo(qA.x, qA.y);
      ctx.lineTo(qB.x, qB.y);
      ctx.stroke();
    }
    ctx.restore();

    // 坐标轴参考细线
    for (const axis of [
      { to: [2.2, 0, 0] as Vec3, label: 'x₁' },
      { to: [0, 2.2, 0] as Vec3, label: 'x₂' },
      { to: [0, 0, 2.2] as Vec3, label: 'x₃' },
    ]) {
      const o = camProject([0, 0, 0]);
      const e = camProject(axis.to);
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10.5px "JetBrains Mono", monospace';
      ctx.fillText(axis.label, e.x + 3, e.y - 2);
      ctx.restore();
    }

    // 主矢量：x (蓝), Px (绿), 误差 e = x - Px (红虚线)
    drawArrow([0, 0, 0], vecX, COLORS.signal, 2.6);
    drawArrow([0, 0, 0], proj3D.px, COLORS.proj, 2.6);
    drawArrow(proj3D.px, vecX, COLORS.error, 2.1, true);

    // 直角方框记号
    const pxLen = Math.hypot(proj3D.px[0], proj3D.px[1], proj3D.px[2]);
    const eLen = Math.hypot(proj3D.err[0], proj3D.err[1], proj3D.err[2]);
    if (pxLen > 0.2 && eLen > 0.2) {
      const s = 0.24;
      const dPx: Vec3 = [-proj3D.px[0] / pxLen * s, -proj3D.px[1] / pxLen * s, -proj3D.px[2] / pxLen * s];
      const dE: Vec3 = [proj3D.err[0] / eLen * s, proj3D.err[1] / eLen * s, proj3D.err[2] / eLen * s];
      const p1 = camProject([proj3D.px[0] + dPx[0], proj3D.px[1] + dPx[1], proj3D.px[2] + dPx[2]]);
      const p2 = camProject([
        proj3D.px[0] + dPx[0] + dE[0],
        proj3D.px[1] + dPx[1] + dE[1],
        proj3D.px[2] + dPx[2] + dE[2],
      ]);
      const p3 = camProject([proj3D.px[0] + dE[0], proj3D.px[1] + dE[1], proj3D.px[2] + dE[2]]);
      ctx.save();
      ctx.strokeStyle = COLORS.error;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.stroke();
      ctx.restore();
    }

    // 端点标注
    const drawTag = (v: Vec3, label: string, color: string) => {
      const p = camProject(v);
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = 'bold 12px "Inter", sans-serif';
      ctx.fillText(label, p.x + 6, p.y - 4);
      ctx.restore();
    };
    drawTag(vecX, 'x', COLORS.signal);
    drawTag(proj3D.px, 'Px', COLORS.proj);
    drawTag(
      [proj3D.px[0] + proj3D.err[0] * 0.5, proj3D.px[1] + proj3D.err[1] * 0.5, proj3D.px[2] + proj3D.err[2] * 0.5],
      'e = x−Px',
      COLORS.error,
    );

    ctx.save();
    ctx.fillStyle = COLORS.text;
    ctx.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx.fillText('按住拖拽旋转 3D 视角（平面 = 子空间 V）', 12, 18);
    ctx.restore();
  }, [yaw, pitch, vecX, proj3D, width]);

  // 右图：可拖拽散点最小二乘直线拟合
  useEffect(() => {
    const canvas = c2dRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 400;
    const h = 290;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const rect = makeRect(w, h, { l: 42, r: 16, t: 30, b: 28 });
    const mapX = linearScale([-2.5, 2.5], [rect.left, rect.right]);
    const mapY = linearScale([-2.2, 3.2], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: -2, label: '-2' },
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
      ],
      yTicks: [
        { value: -2, label: '-2' },
        { value: 0, label: '0' },
        { value: 2, label: '2' },
      ],
      yLabel: `上下拖动任意红点：最小二乘直线 y = ${lsFit.a.toFixed(2)} + ${lsFit.b.toFixed(2)}t`,
    });

    // 最优拟合直线
    ctx.save();
    ctx.strokeStyle = COLORS.proj;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mapX(-2.4), mapY(lsFit.a + lsFit.b * -2.4));
    ctx.lineTo(mapX(2.4), mapY(lsFit.a + lsFit.b * 2.4));
    ctx.stroke();

    // 竖直残差棒 + 数据点
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const yhat = lsFit.a + lsFit.b * p.t;
      const px = mapX(p.t);
      const py = mapY(p.y);
      const pyh = mapY(yhat);
      ctx.strokeStyle = COLORS.error;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, pyh);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.signal;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }, [points, lsFit, width]);

  const handlePointMove = useCallback((clientX: number, clientY: number) => {
    const idx = dragPtIdxRef.current;
    const canvas = c2dRef.current;
    if (idx === null || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const yNorm = 1 - (clientY - rect.top - 30) / Math.max(10, rect.height - 58);
    const yVal = Math.max(-2.0, Math.min(3.0, -2.2 + yNorm * 5.4));
    void clientX;
    setPoints((prev) => prev.map((pt, i) => (i === idx ? { ...pt, y: yVal } : pt)));
  }, []);

  useEffect(() => {
    const onUp = () => {
      orbitingRef.current = false;
      lastPtrRef.current = null;
      dragPtIdxRef.current = null;
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  return (
    <div className="lab-card" id="u02-proj3d">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">跨域深剖</span>
          <h4 className="lab-title">同一个几何真相：3D 影子垂直平面 ⟺ 拟合直线残差垂直于基</h4>
        </div>
        <button
          type="button"
          className="lab-btn"
          onClick={() => {
            setYaw(0.68);
            setPitch(0.45);
            setTilt(0.32);
            setVecX([1.6, 1.1, 2.0]);
            setPoints(INIT_POINTS);
          }}
        >
          <RotateCcw size={14} /> 重置
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label">
              <span>平面倾角 θ</span>
              <span className="slider-value">{((tilt * 180) / Math.PI).toFixed(0)}°</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-0.85}
              max={0.85}
              step={0.02}
              value={tilt}
              onChange={(e) => setTilt(parseFloat(e.target.value))}
            />
          </div>
          <div className="slider-control">
            <div className="slider-label">
              <span>观测高度 x₃</span>
              <span className="slider-value">{vecX[2].toFixed(1)}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-1.5}
              max={2.4}
              step={0.1}
              value={vecX[2]}
              onChange={(e) => setVecX((prev) => [prev[0], prev[1], parseFloat(e.target.value)])}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas
              ref={c3dRef}
              style={{ cursor: 'grab', touchAction: 'none' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                orbitingRef.current = true;
                lastPtrRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!orbitingRef.current || !lastPtrRef.current) return;
                const dx = e.clientX - lastPtrRef.current.x;
                const dy = e.clientY - lastPtrRef.current.y;
                lastPtrRef.current = { x: e.clientX, y: e.clientY };
                setYaw((v) => v + dx * 0.01);
                setPitch((v) => Math.max(-0.9, Math.min(1.1, v - dy * 0.01)));
              }}
            />
          </div>
          <div className="canvas-frame">
            <canvas
              ref={c2dRef}
              style={{ cursor: 'ns-resize' }}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const mapX = linearScale([-2.5, 2.5], [42, rect.width - 16]);
                const mx = e.clientX - rect.left;
                let bestIdx = 0;
                let bestD = Infinity;
                points.forEach((p, i) => {
                  const d = Math.abs(mapX(p.t) - mx);
                  if (d < bestD) {
                    bestD = d;
                    bestIdx = i;
                  }
                });
                dragPtIdxRef.current = bestIdx;
                handlePointMove(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (dragPtIdxRef.current !== null) handlePointMove(e.clientX, e.clientY);
              }}
            />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">3D 正交验证 ⟨e, Px⟩</div>
            <div className="metric-val green">{proj3D.dotErrPx.toExponential(1)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">幂等验证 ‖P²x − Px‖</div>
            <div className="metric-val blue">
              {Math.hypot(
                proj3D.p2x[0] - proj3D.px[0],
                proj3D.p2x[1] - proj3D.px[1],
                proj3D.p2x[2] - proj3D.px[2],
              ).toExponential(1)}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">拟合残差与基 1 正交 ∑rᵢ</div>
            <div className="metric-val green">{lsFit.dotOneResidual.toExponential(1)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">拟合残差与基 t 正交 ∑rᵢtᵢ</div>
            <div className="metric-val green">{lsFit.dotTResidual.toExponential(1)}</div>
          </div>
        </div>

        <div className="status-banner ok">
          不管你怎么倾斜平面或狂拖散点，右边 4 个内积永远牢牢钉在 <strong>0</strong>（机器精度 <MathTex tex="10^{-15}" /> 量级）！
          最小二乘拟合直线并不是什么独立算法，它就是把 5 个数据点看成一个 5 维向量，往“所有直线张成的平面”做了一次正交投影。
        </div>
      </div>
    </div>
  );
};
