import React, { useEffect, useMemo, useRef, useState } from 'react';
import { realSphericalHarmonic } from '../../math/u07';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

interface QuadFace {
  pts: [number, number][];
  depth: number;
  fill: string;
}

export const SphericalHarmonic3D: React.FC = () => {
  const [l, setL] = useState<number>(2);
  const [m, setM] = useState<number>(1);
  const [deform, setDeform] = useState<boolean>(true);
  const [yaw, setYaw] = useState<number>(0.65);
  const [pitch, setPitch] = useState<number>(0.42);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const safeM = Math.max(-l, Math.min(l, m));

  // 预采样球面网格顶点值
  const mesh = useMemo(() => {
    const nTh = 24;
    const nPh = 40;
    const verts: { ux: number; uy: number; uz: number; val: number }[][] = [];
    let maxAbs = 1e-6;
    for (let i = 0; i <= nTh; i++) {
      const th = (Math.PI * i) / nTh;
      const row: { ux: number; uy: number; uz: number; val: number }[] = [];
      for (let j = 0; j <= nPh; j++) {
        const ph = (2 * Math.PI * j) / nPh;
        const val = realSphericalHarmonic(l, safeM, th, ph);
        maxAbs = Math.max(maxAbs, Math.abs(val));
        row.push({
          ux: Math.sin(th) * Math.cos(ph),
          uy: Math.sin(th) * Math.sin(ph),
          uz: Math.cos(th),
          val,
        });
      }
      verts.push(row);
    }
    return { verts, nTh, nPh, maxAbs };
  }, [l, safeM]);

  useEffect(() => {
    const onUp = () => {
      dragRef.current.active = false;
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 320;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const cx = width / 2;
    const cy = h / 2 + 4;
    const scale = Math.min(width, h) * 0.34;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    const project = (x: number, y: number, z: number) => {
      const rx = cyaw * x - syaw * y;
      const ry = syaw * x + cyaw * y;
      const py = cp * z - sp * ry;
      const pz = sp * z + cp * ry;
      const persp = 3.6 / (3.6 - pz);
      return { x: cx + rx * scale * persp, y: cy - py * scale * persp, z: pz };
    };

    const faces: QuadFace[] = [];
    for (let i = 0; i < mesh.nTh; i++) {
      for (let j = 0; j < mesh.nPh; j++) {
        const v00 = mesh.verts[i][j];
        const v10 = mesh.verts[i + 1][j];
        const v11 = mesh.verts[i + 1][j + 1];
        const v01 = mesh.verts[i][j + 1];

        const rad = (v: typeof v00) => (deform ? 0.25 + 0.92 * (Math.abs(v.val) / mesh.maxAbs) : 0.95);
        const p00 = project(v00.ux * rad(v00), v00.uy * rad(v00), v00.uz * rad(v00));
        const p10 = project(v10.ux * rad(v10), v10.uy * rad(v10), v10.uz * rad(v10));
        const p11 = project(v11.ux * rad(v11), v11.uy * rad(v11), v11.uz * rad(v11));
        const p01 = project(v01.ux * rad(v01), v01.uy * rad(v01), v01.uz * rad(v01));

        const avgVal = (v00.val + v10.val + v11.val + v01.val) / (4 * mesh.maxAbs);
        const avgZ = (p00.z + p10.z + p11.z + p01.z) / 4;
        const shade = Math.max(0.42, Math.min(1, 0.7 + avgZ * 0.28));
        const mag = Math.min(1, Math.abs(avgVal) * 1.1);
        let r: number;
        let g: number;
        let b: number;
        if (avgVal >= 0) {
          r = Math.round((245 * (1 - mag) + 37 * mag) * shade);
          g = Math.round((247 * (1 - mag) + 99 * mag) * shade);
          b = Math.round((250 * (1 - mag) + 235 * mag) * shade);
        } else {
          r = Math.round((250 * (1 - mag) + 220 * mag) * shade);
          g = Math.round((245 * (1 - mag) + 38 * mag) * shade);
          b = Math.round((245 * (1 - mag) + 38 * mag) * shade);
        }
        faces.push({
          pts: [
            [p00.x, p00.y],
            [p10.x, p10.y],
            [p11.x, p11.y],
            [p01.x, p01.y],
          ],
          depth: avgZ,
          fill: `rgb(${r},${g},${b})`,
        });
      }
    }

    faces.sort((a, b) => a.depth - b.depth);
    ctx.save();
    for (const f of faces) {
      ctx.fillStyle = f.fill;
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(f.pts[0][0], f.pts[0][1]);
      ctx.lineTo(f.pts[1][0], f.pts[1][1]);
      ctx.lineTo(f.pts[2][0], f.pts[2][1]);
      ctx.lineTo(f.pts[3][0], f.pts[3][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = COLORS.text;
    ctx.font = '11.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(`拖拽旋转 3D 球谐花瓣（蓝正红负）· 阶数 l=${l}, 次数 m=${safeM}`, 14, 20);
    ctx.restore();
  }, [mesh, deform, yaw, pitch, width, l, safeM]);

  return (
    <div className="lab-card" id="u07-sh3d">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">3D 球谐函数浏览器（天线远场 &amp; 氢原子电子云同款花瓣）</h4>
        </div>
        <button
          type="button"
          className={`lab-btn ${deform ? 'active' : ''}`}
          onClick={() => setDeform((d) => !d)}
        >
          {deform ? '模式：半径形变 |Y|' : '模式：纯球面染色'}
        </button>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setL(0); setM(0); }}>
            s 轨道 l=0,m=0
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setL(1); setM(0); }}>
            p 轨道 l=1,m=0
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setL(2); setM(1); }}>
            d 轨道 l=2,m=1
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setL(3); setM(2); }}>
            f 轨道 l=3,m=2
          </button>
        </div>

        <div className="formula-bar">
          <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>球谐花瓣</span>
          <MathTex tex={`Y_{${l}}^{${safeM}}(\\theta,\\phi)`} />
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span style={{ fontSize: 13, color: 'var(--math-signal)' }}>l={l} 定总节点层数（简并度 {2 * l + 1}）</span>
          <span style={{ color: 'var(--text-muted)' }}>·</span>
          <span style={{ fontSize: 13, color: 'var(--math-basis)' }}>m={safeM} 定赤道绕圈瓣数</span>
        </div>
        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label">
              <span>阶数 l（越高花瓣越碎）</span>
              <span className="slider-value">{l}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={5}
              step={1}
              value={l}
              onChange={(e) => setL(parseInt(e.target.value, 10))}
            />
          </div>
          <div className="slider-control">
            <div className="slider-label">
              <span>次数 m（−l .. +l）</span>
              <span className="slider-value">{safeM}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-l}
              max={l}
              step={1}
              value={safeM}
              onChange={(e) => setM(parseInt(e.target.value, 10))}
            />
          </div>
        </div>

        <div className="canvas-frame">
          <canvas
            ref={canvasRef}
            style={{ cursor: 'grab', touchAction: 'none' }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = { active: true, x: e.clientX, y: e.clientY };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.x;
              const dy = e.clientY - dragRef.current.y;
              dragRef.current.x = e.clientX;
              dragRef.current.y = e.clientY;
              setYaw((v) => v - dx * 0.012);
              setPitch((v) => Math.max(-1.2, Math.min(1.2, v + dy * 0.012)));
            }}
          />
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">当前模式符号</div>
            <div style={{ fontSize: 15, marginTop: 4 }}>
              <MathTex tex={`Y_{${l}}^{${safeM}}(\\theta,\\phi)`} />
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">同一 l 的简并度 (2l + 1)</div>
            <div className="metric-val blue">{2 * l + 1} 个独立花瓣</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">球面拉普拉斯本征值 −l(l+1)</div>
            <div className="metric-val orange">{-l * (l + 1)}</div>
          </div>
        </div>

        <div className="live-narrator-bar">
          <strong>实时解说（旋转对称与原子轨道）：</strong>当前是 <strong>{['s', 'p', 'd', 'f', 'g', 'h'][l] ?? `l=${l}`} 轨道族</strong> 的{' '}
          <code>Y_{l}^{safeM}</code>（蓝正红负表示波函数反相节点）。共有 <strong>{l}</strong> 条角度节面（其中经线方向有{' '}
          <strong>{Math.abs(safeM)}</strong> 对绕赤道切分，纬线方向有 <strong>{l - Math.abs(safeM)}</strong> 条）。
          由于球面各方向完全对称，这 <strong>{2 * l + 1}</strong> 个不同朝向的花瓣能量（本征值 <code>{-l * (l + 1)}</code>）完全相同——这就是化学里 p 轨道 3 个、d 轨道 5 个、f 轨道 7 个“简并态”的几何根源！
        </div>
      </div>
    </div>
  );
};
