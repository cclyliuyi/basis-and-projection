import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Box, Grid3x3, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { LAB3D_GUIDES, LAB3D_THEMES, type Lab3DId } from '../../data/lab3dGuides';
import {
  computeAmbiguitySurface3D,
  computeFourierHelix3D,
  computeKernelLift3D,
  computeL1L2Ball3D,
  computeLossLandscape3D,
  computeMembraneMesh3D,
  computePocs3D,
  computePowerCollapse3D,
  computeProjGs3D,
  computeSphericalHarmonicMesh3D,
  computeSurfaceApprox3D,
  computeSvdEllipsoid3D,
} from '../../math/lab3d';
import { setupHiDPICanvas } from '../../viz/canvas2d';
import {
  createCamera3D,
  drawArrow3D,
  drawAxes3D,
  drawDropStem3D,
  drawFloorGrid3D,
  drawPlane3D,
  drawPoints3D,
  drawPolyline3D,
  renderQuads3D,
  shadeSurfaceColor,
  type Quad3D,
  type Vec3,
} from '../../viz/canvas3d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

interface SpatialLab3DViewProps {
  onNavigateChapter: (id: string) => void;
}

interface LabTabMeta {
  id: Lab3DId;
  label: string;
  sub: string;
  chapters: string[];
  defaultYaw: number;
  defaultPitch: number;
  hasMesh?: boolean;
  legend: [string, string][];
}

const LAB_TABS: LabTabMeta[] = [
  { id: 'proj', label: '① 3D 正交投影 & GS', sub: '残差垂直平面 · 正交拉直', chapters: ['U01', 'U02'], defaultYaw: 0.68, defaultPitch: 0.42, legend: [['#60a5fa', '向量 x'], ['#34d399', '影子 Px'], ['#fb7185', '残差 e'], ['#fbbf24', '基向量']] },
  { id: 'helix', label: '② 3D 傅里叶复螺旋', sub: '三墙投影 · 实时旋转指针', chapters: ['U04', 'U05'], defaultYaw: -0.58, defaultPitch: 0.34, legend: [['#38bdf8', '复螺旋 z(t)'], ['#34d399', '实部 cos'], ['#fbbf24', '虚部 sin'], ['#c4b5fd', '复平面']] },
  { id: 'membrane', label: '③ 3D 鼓面 & 膜驻波', sub: 'Bessel 鼓面 · 节线高亮', chapters: ['U07', 'U08'], defaultYaw: 0.62, defaultPitch: 0.58, hasMesh: true, legend: [['#38bdf8', '正向凸起'], ['#fb7185', '反向凹陷'], ['#f8fafc', '节线零点'], ['#facc15', '固定边界']] },
  { id: 'sh3d', label: '④ 3D 球谐花瓣轨道', sub: 's/p/d/f/g 轨道 · 雕塑光泽', chapters: ['U07'], defaultYaw: 0.64, defaultPitch: 0.4, hasMesh: true, legend: [['#38bdf8', '正相位 (+)'], ['#fb7185', '负相位 (−)'], ['#e2e8f0', '节面交界']] },
  { id: 'svd', label: '⑤ 3D SVD 椭球变形', sub: '幽灵球对比 · Vᵀ→Σ→U', chapters: ['U03', 'U10'], defaultYaw: 0.58, defaultPitch: 0.38, hasMesh: true, legend: [['#fb7185', 'σ₁u₁'], ['#34d399', 'σ₂u₂'], ['#fbbf24', 'σ₃u₃'], ['#94a3b8', '原单位球']] },
  { id: 'ambiguity', label: '⑥ 3D 时频模糊山丘', sub: 'Chirp 斜脊 · 体积恒为 1', chapters: ['U14'], defaultYaw: 0.68, defaultPitch: 0.52, hasMesh: true, legend: [['#f59e0b', '主瓣峰值'], ['#38bdf8', '底座低能'], ['#f8fafc', '半高轮廓']] },
  { id: 'kernel', label: '⑦ 3D 升维核 & 切面', sub: '垂线投影杆 · 错分警示环', chapters: ['U16', 'U17'], defaultYaw: 0.58, defaultPitch: 0.42, hasMesh: true, legend: [['#38bdf8', '类别 +1'], ['#fb7185', '类别 −1'], ['#34d399', '水平切面'], ['#facc15', '错分样本']] },
  { id: 'landscape', label: '⑧ 3D 损失峡谷 & GD', sub: '病态锯齿 vs 特征基白化', chapters: ['U10', 'U17'], defaultYaw: 0.72, defaultPitch: 0.5, hasMesh: true, legend: [['#38bdf8', '低损失谷底'], ['#fb7185', '高损失崖壁'], ['#facc15', 'GD 轨迹'], ['#34d399', '终点']] },
  { id: 'l1l2', label: '⑨ 3D L¹ 八面体 vs L² 球', sub: '实心对比 · 稀疏顶点相切', chapters: ['U19'], defaultYaw: 0.72, defaultPitch: 0.36, hasMesh: true, legend: [['#fbbf24', 'L¹ 八面体/解'], ['#38bdf8', 'L² 球/解'], ['#34d399', '约束平面']] },
  { id: 'pocs', label: '⑩ 3D 交替投影 POCS', sub: '迭代收敛到交线 / 球面交圆', chapters: ['U02', 'U12', 'U19'], defaultYaw: 0.78, defaultPitch: 0.38, hasMesh: true, legend: [['#facc15', '收敛交集'], ['#fb7185', '起点'], ['#38bdf8', '反弹轨迹'], ['#34d399', '当前点']] },
  { id: 'power', label: '⑪ 3D 算子幂迭代塌缩', sub: '点云收敛到主本征平面', chapters: ['U03', 'U09', 'U10'], defaultYaw: 0.72, defaultPitch: 0.42, legend: [['#94a3b8', '初始球面'], ['#facc15', '塌缩轨迹'], ['#34d399', '当前点'], ['#38bdf8', '主特征平面']] },
  { id: 'surfapprox', label: '⑫ 3D 曲面基函数逼近', sub: '2D DCT / Haar 逐阶贴合', chapters: ['U01', 'U06', 'U15'], defaultYaw: 0.68, defaultPitch: 0.54, hasMesh: true, legend: [['#38bdf8', '逼近曲面'], ['#f8fafc', '目标线框'], ['#fb7185', '残差棒']] },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function bipolarRgb(val: number): [number, number, number] {
  const m = Math.min(1, Math.abs(val));
  if (val >= 0) return [lerp(205, 52, m), lerp(225, 184, m), lerp(242, 248, m)];
  return [lerp(235, 248, m), lerp(215, 108, m), lerp(218, 128, m)];
}

function heatRgb(norm01: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, norm01));
  if (u < 0.45) {
    const t = u / 0.45;
    return [lerp(30, 56, t), lerp(64, 189, t), lerp(175, 248, t)];
  }
  if (u < 0.78) {
    const t = (u - 0.45) / 0.33;
    return [lerp(56, 251, t), lerp(189, 191, t), lerp(248, 36, t)];
  }
  const t = (u - 0.78) / 0.22;
  return [lerp(251, 254, t), lerp(191, 113, t), lerp(36, 98, t)];
}

export const SpatialLab3DView: React.FC<SpatialLab3DViewProps> = ({ onNavigateChapter }) => {
  const [active, setActive] = useState<Lab3DId>('proj');
  const [yaw, setYaw] = useState<number>(0.68);
  const [pitch, setPitch] = useState<number>(0.42);
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [showWire, setShowWire] = useState<boolean>(false);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  // ① 投影 & GS
  const [tiltDeg, setTiltDeg] = useState<number>(18);
  const [vecX, setVecX] = useState<number>(1.15);
  const [vecY, setVecY] = useState<number>(0.85);
  const [vecZ, setVecZ] = useState<number>(1.45);
  const [gsMorph, setGsMorph] = useState<number>(0.0);

  // ② 傅里叶复螺旋
  const [freq1, setFreq1] = useState<number>(2);
  const [freq2, setFreq2] = useState<number>(5);
  const [amp2, setAmp2] = useState<number>(0.0);
  const [cursorT, setCursorT] = useState<number>(0.22);
  const [helixPlaying, setHelixPlaying] = useState<boolean>(true);

  // ③ 鼓面 & 膜驻波
  const [memShape, setMemShape] = useState<'rect' | 'disk'>('disk');
  const [memM, setMemM] = useState<number>(2);
  const [memN, setMemN] = useState<number>(1);
  const [memAnimate, setMemAnimate] = useState<boolean>(true);
  const [memPhase, setMemPhase] = useState<number>(0);

  // ④ 球谐花瓣
  const [shL, setShL] = useState<number>(2);
  const [shM, setShM] = useState<number>(1);
  const [shDeform, setShDeform] = useState<boolean>(true);

  // ⑤ SVD 椭球
  const [s1, setS1] = useState<number>(1.65);
  const [s2, setS2] = useState<number>(0.95);
  const [s3, setS3] = useState<number>(0.42);
  const [svdT, setSvdT] = useState<number>(2.0);
  const [svdPlaying, setSvdPlaying] = useState<boolean>(false);

  // ⑥ 时频模糊山丘
  const [ambSigma, setAmbSigma] = useState<number>(0.68);
  const [ambChirp, setAmbChirp] = useState<number>(0.65);

  // ⑦ 升维核
  const [kMode, setKMode] = useState<'circles' | 'xor' | 'rbf'>('circles');
  const [kLift, setKLift] = useState<number>(1.0);
  const [kCut, setKCut] = useState<number>(-0.04);

  // ⑧ 损失峡谷
  const [lossKappa, setLossKappa] = useState<number>(10);
  const [lossLr, setLossLr] = useState<number>(1.45);
  const [lossWhite, setLossWhite] = useState<boolean>(false);

  // ⑨ L1 vs L2
  const [azDeg, setAzDeg] = useState<number>(32);
  const [elDeg, setElDeg] = useState<number>(24);
  const [ballView, setBallView] = useState<'both' | 'l1' | 'l2'>('both');

  // ⑩ POCS 交替投影收敛
  const [pocsMode, setPocsMode] = useState<'planes' | 'sphere'>('planes');
  const [pocsParam, setPocsParam] = useState<number>(24);
  const [pocsSteps, setPocsSteps] = useState<number>(10);
  const [pocsPlaying, setPocsPlaying] = useState<boolean>(false);

  // ⑪ 算子幂迭代塌缩
  const [powLam2, setPowLam2] = useState<number>(0.88);
  const [powLam3, setPowLam3] = useState<number>(0.32);
  const [powSpiral, setPowSpiral] = useState<number>(0);
  const [powStep, setPowStep] = useState<number>(5);
  const [powPlaying, setPowPlaying] = useState<boolean>(false);

  // ⑫ 曲面正交基逼近
  const [surfTarget, setSurfTarget] = useState<'peaks' | 'mesa' | 'hat'>('peaks');
  const [surfBasis, setSurfBasis] = useState<'dct' | 'haar'>('dct');
  const [surfK, setSurfK] = useState<number>(8);
  const [surfShowTarget, setSurfShowTarget] = useState<boolean>(true);
  const [surfShowErr, setSurfShowErr] = useState<boolean>(true);
  const [surfPlaying, setSurfPlaying] = useState<boolean>(false);

  const safeShM = Math.max(-shL, Math.min(shL, shM));
  const activeMeta = LAB_TABS.find((t) => t.id === active) ?? LAB_TABS[0];
  const activeGuide = LAB3D_GUIDES[active];

  const switchTab = (next: Lab3DId) => {
    const meta = LAB_TABS.find((t) => t.id === next) ?? LAB_TABS[0];
    setActive(next);
    setYaw(meta.defaultYaw);
    setPitch(meta.defaultPitch);
    setZoomScale(1.0);
    setAutoSpin(next !== 'helix' && next !== 'landscape' && next !== 'pocs');
  };

  const jumpToLab = (next: Lab3DId) => {
    switchTab(next);
    wrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // 按需驱动动画循环
  useEffect(() => {
    const needMem = active === 'membrane' && memAnimate;
    const needSvd = active === 'svd' && svdPlaying;
    const needHelix = active === 'helix' && helixPlaying;
    const needPocs = active === 'pocs' && pocsPlaying;
    const needPow = active === 'power' && powPlaying;
    const needSurf = active === 'surfapprox' && surfPlaying;
    if (!autoSpin && !needMem && !needSvd && !needHelix && !needPocs && !needPow && !needSurf) return;
    let raf = 0;
    let last = performance.now();
    let accum = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      accum += dt;
      if (autoSpin && !dragRef.current) setYaw((v) => v - dt * 0.28);
      if (needMem) setMemPhase((v) => (v + dt * 3.1) % (Math.PI * 2));
      if (needHelix) setCursorT((v) => (v + dt * 0.22) % 1);
      if (needSvd) {
        setSvdT((v) => {
          const nxt = v + dt * 0.72;
          if (nxt >= 3.0) {
            setSvdPlaying(false);
            return 3.0;
          }
          return nxt;
        });
      }
      if (needPocs && accum >= 0.34) {
        accum = 0;
        setPocsSteps((v) => {
          if (v >= 24) {
            setPocsPlaying(false);
            return 24;
          }
          return v + 1;
        });
      }
      if (needPow && accum >= 0.3) {
        accum = 0;
        setPowStep((v) => {
          if (v >= 16) {
            setPowPlaying(false);
            return 16;
          }
          return v + 1;
        });
      }
      if (needSurf && accum >= 0.14) {
        accum = 0;
        setSurfK((v) => {
          if (v >= 64) {
            setSurfPlaying(false);
            return 64;
          }
          return Math.min(64, v + (v < 16 ? 1 : 2));
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoSpin, active, memAnimate, svdPlaying, helixPlaying, pocsPlaying, powPlaying, surfPlaying]);

  // 计算各 3D 模型
  const projData = useMemo(() => computeProjGs3D([vecX, vecY, vecZ], (tiltDeg * Math.PI) / 180, gsMorph), [vecX, vecY, vecZ, tiltDeg, gsMorph]);
  const helixData = useMemo(() => computeFourierHelix3D(freq1, freq2, amp2, cursorT), [freq1, freq2, amp2, cursorT]);
  const memData = useMemo(() => computeMembraneMesh3D(memShape, memM, memN, memPhase), [memShape, memM, memN, memPhase]);
  const shData = useMemo(() => computeSphericalHarmonicMesh3D(shL, safeShM, shDeform), [shL, safeShM, shDeform]);
  const svdData = useMemo(() => computeSvdEllipsoid3D(s1, s2, s3, svdT), [s1, s2, s3, svdT]);
  const ambData = useMemo(() => computeAmbiguitySurface3D(ambSigma, ambChirp), [ambSigma, ambChirp]);
  const kernelData = useMemo(() => computeKernelLift3D(kMode, kLift, kCut), [kMode, kLift, kCut]);
  const lossData = useMemo(() => computeLossLandscape3D(lossKappa, lossLr, lossWhite), [lossKappa, lossLr, lossWhite]);
  const l1l2Data = useMemo(() => computeL1L2Ball3D(azDeg, elDeg), [azDeg, elDeg]);
  const pocsData = useMemo(() => computePocs3D(pocsMode, pocsParam, pocsSteps), [pocsMode, pocsParam, pocsSteps]);
  const powData = useMemo(() => computePowerCollapse3D(powLam2, powLam3, powSpiral, powStep), [powLam2, powLam3, powSpiral, powStep]);
  const surfData = useMemo(() => computeSurfaceApprox3D(surfTarget, surfBasis, surfK), [surfTarget, surfBasis, surfK]);

  // 渲染 3D 画布
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const h = width < 560 ? 320 : 410;
    const ctx = setupHiDPICanvas(c, width, h);

    // 渐变深空背景 + 轻微网格光晕
    const grad = ctx.createRadialGradient(width * 0.5, h * 0.44, 18, width * 0.5, h * 0.5, Math.max(width, h) * 0.72);
    grad.addColorStop(0, '#162642');
    grad.addColorStop(1, '#070d18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, h);

    const cam = createCamera3D(width, h, yaw, pitch, {
      dist: active === 'helix' ? 6.5 : 5.65,
      zoom: Math.min(width, h) * (active === 'helix' ? 1.24 : 1.46),
      zoomScale,
      cyRatio: 0.53,
    });

    const wireStroke = (alpha = 0.72) => `rgba(226, 232, 240, ${alpha})`;

    if (active === 'proj') {
      drawFloorGrid3D(ctx, cam, -1.25, 1.5, 6, 'rgba(148,163,184,0.12)');
      drawAxes3D(ctx, cam, 1.72, ['x₁', 'x₂', 'x₃']);
      const R = 1.45;
      const { q1, q2, a1, a2, a2ProjOnQ1, b2, px, err } = projData;
      const corner = (u: number, v: number): Vec3 => [u * q1[0] + v * q2[0], u * q1[1] + v * q2[1], u * q1[2] + v * q2[2]];
      drawPlane3D(ctx, cam, [corner(-R, -R), corner(R, -R), corner(R, R), corner(-R, R)], 'rgba(56,189,248,0.14)', 'rgba(56,189,248,0.55)', 6);
      // Gram-Schmidt 投影减法虚线：从 a2 落到 q1 上的影子
      if (gsMorph < 0.99) {
        drawPolyline3D(ctx, cam, [a2, a2ProjOnQ1], 'rgba(251,191,36,0.55)', { lineWidth: 1.5, dashed: true });
        drawArrow3D(ctx, cam, [0, 0, 0], a2ProjOnQ1, 'rgba(251,146,60,0.85)', { lineWidth: 1.8, head: 6.5 });
      }
      drawArrow3D(ctx, cam, [0, 0, 0], a1, '#f59e0b', { lineWidth: 2.6, label: 'a₁=q₁' });
      drawArrow3D(ctx, cam, [0, 0, 0], b2, '#fbbf24', { lineWidth: 2.6, dashed: gsMorph < 0.99, label: gsMorph > 0.95 ? 'q₂' : 'b₂' });
      drawArrow3D(ctx, cam, [0, 0, 0], [vecX, vecY, vecZ], '#60a5fa', { lineWidth: 3.1, label: 'x' });
      drawArrow3D(ctx, cam, [0, 0, 0], px, '#34d399', { lineWidth: 3.1, label: 'Px' });
      drawArrow3D(ctx, cam, px, [vecX, vecY, vecZ], '#fb7185', { lineWidth: 2.5, dashed: true, label: 'e = x−Px' });

      const pLen = Math.hypot(...px), eLen = Math.hypot(...err);
      if (pLen > 0.15 && eLen > 0.15) {
        const s = 0.16;
        const dP: Vec3 = [-px[0] / pLen * s, -px[1] / pLen * s, -px[2] / pLen * s];
        const dE: Vec3 = [err[0] / eLen * s, err[1] / eLen * s, err[2] / eLen * s];
        drawPolyline3D(ctx, cam, [[px[0] + dP[0], px[1] + dP[1], px[2] + dP[2]], [px[0] + dP[0] + dE[0], px[1] + dP[1] + dE[1], px[2] + dP[2] + dE[2]], [px[0] + dE[0], px[1] + dE[1], px[2] + dE[2]]], '#fb7185', { lineWidth: 1.6 });
      }
    } else if (active === 'helix') {
      drawPlane3D(ctx, cam, [[-1.65, -1.25, -1.25], [1.65, -1.25, -1.25], [1.65, 1.25, -1.25], [-1.65, 1.25, -1.25]], 'rgba(52,211,153,0.06)', 'rgba(52,211,153,0.28)', 4);
      drawPlane3D(ctx, cam, [[-1.65, -1.25, -1.25], [1.65, -1.25, -1.25], [1.65, -1.25, 1.25], [-1.65, -1.25, 1.25]], 'rgba(251,191,36,0.06)', 'rgba(251,191,36,0.28)', 4);
      drawPlane3D(ctx, cam, [[-1.65, -1.25, -1.25], [-1.65, 1.25, -1.25], [-1.65, 1.25, 1.25], [-1.65, -1.25, 1.25]], 'rgba(167,139,250,0.08)', 'rgba(167,139,250,0.34)', 4);
      drawAxes3D(ctx, cam, 1.45, ['t 时间', 'Re(cos)', 'Im(sin)'], 'rgba(148,163,184,0.38)');
      drawPolyline3D(ctx, cam, helixData.wallReal, 'rgba(52,211,153,0.88)', { lineWidth: 2.0 });
      drawPolyline3D(ctx, cam, helixData.wallImag, 'rgba(251,191,36,0.88)', { lineWidth: 2.0 });
      drawPolyline3D(ctx, cam, helixData.wallComplex, 'rgba(196,181,253,0.92)', { lineWidth: 2.0 });
      drawPolyline3D(ctx, cam, helixData.helix, '#38bdf8', { lineWidth: 3.1 });
      // 动态旋转指针 + 三墙同步投影线
      const { cursorPt, cursorReal, cursorImag, cursorComplex } = helixData;
      drawPolyline3D(ctx, cam, [cursorPt, cursorReal], 'rgba(52,211,153,0.65)', { lineWidth: 1.3, dashed: true });
      drawPolyline3D(ctx, cam, [cursorPt, cursorImag], 'rgba(251,191,36,0.65)', { lineWidth: 1.3, dashed: true });
      drawPolyline3D(ctx, cam, [cursorPt, cursorComplex], 'rgba(196,181,253,0.65)', { lineWidth: 1.3, dashed: true });
      drawArrow3D(ctx, cam, [cursorPt[0], 0, 0], cursorPt, '#facc15', { lineWidth: 2.3, head: 7 });
      drawPoints3D(ctx, cam, [
        { pos: cursorPt, color: '#facc15', radius: 5.5, label: `t=${helixData.cursorT.toFixed(2)}` },
        { pos: cursorReal, color: '#34d399', radius: 4.0 },
        { pos: cursorImag, color: '#fbbf24', radius: 4.0 },
        { pos: cursorComplex, color: '#c4b5fd', radius: 4.2 },
      ]);
    } else if (active === 'membrane') {
      drawFloorGrid3D(ctx, cam, -0.92, 1.35, 6, 'rgba(148,163,184,0.12)');
      drawAxes3D(ctx, cam, 1.48, ['x', 'y', '位移 u']);
      const quads: Quad3D[] = memData.faces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15, 23, 42, 0.16)'
          : f.isNodal
            ? 'rgba(248, 250, 252, 0.85)'
            : shadeSurfaceColor(bipolarRgb(f.value), f.normal, cam.viewDir, { specular: 0.42, shininess: 28 }),
        stroke: showWire ? wireStroke(0.68) : f.isNodal ? 'rgba(255,255,255,0.4)' : 'rgba(15,23,42,0.2)',
        lineWidth: showWire ? 0.8 : 0.42,
      }));
      renderQuads3D(ctx, cam, quads);
      if (memShape === 'disk') {
        const ring: Vec3[] = Array.from({ length: 56 }, (_, i) => {
          const a = (2 * Math.PI * i) / 56;
          return [1.3 * Math.cos(a), 1.3 * Math.sin(a), 0];
        });
        drawPolyline3D(ctx, cam, ring, '#facc15', { lineWidth: 2.5, close: true });
      } else {
        drawPolyline3D(ctx, cam, [[-1.25, -1.25, 0], [1.25, -1.25, 0], [1.25, 1.25, 0], [-1.25, 1.25, 0]], '#facc15', { lineWidth: 2.5, close: true });
      }
    } else if (active === 'sh3d') {
      drawFloorGrid3D(ctx, cam, -1.32, 1.35, 6, 'rgba(148,163,184,0.11)');
      drawAxes3D(ctx, cam, 1.48, ['x', 'y', 'z']);
      const quads: Quad3D[] = shData.faces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15, 23, 42, 0.14)'
          : f.isNodal
            ? 'rgba(226, 232, 240, 0.6)'
            : shadeSurfaceColor(bipolarRgb(f.value), f.normal, cam.viewDir, { ambient: 0.28, specular: 0.52, shininess: 34 }),
        stroke: showWire ? wireStroke(0.62) : 'rgba(15,23,42,0.14)',
        lineWidth: showWire ? 0.72 : 0.35,
      }));
      renderQuads3D(ctx, cam, quads);
    } else if (active === 'svd') {
      drawFloorGrid3D(ctx, cam, -1.35, 1.5, 6, 'rgba(148,163,184,0.1)');
      drawAxes3D(ctx, cam, 1.72, ['x₁', 'x₂', 'x₃']);
      // 原始单位球幽灵参考环
      for (const ring of svdData.unitSphereRings) {
        drawPolyline3D(ctx, cam, ring, 'rgba(148, 163, 184, 0.28)', { lineWidth: 1.0, dashed: true, close: true });
      }
      const quads: Quad3D[] = svdData.faces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15, 23, 42, 0.12)'
          : shadeSurfaceColor([56, 178, 232], f.normal, cam.viewDir, { ambient: 0.32, specular: 0.48, shininess: 30, alpha: 0.76 }),
        stroke: showWire ? wireStroke(0.64) : 'rgba(226,232,240,0.16)',
        lineWidth: showWire ? 0.72 : 0.45,
      }));
      renderQuads3D(ctx, cam, quads);
      const axisColors = ['#fb7185', '#34d399', '#fbbf24'];
      const axisLabels = ['σ₁u₁', 'σ₂u₂', 'σ₃u₃'];
      svdData.axes.forEach((ax, i) => {
        drawArrow3D(ctx, cam, [0, 0, 0], ax, axisColors[i], { lineWidth: 3.1, label: axisLabels[i] });
      });
    } else if (active === 'ambiguity') {
      drawFloorGrid3D(ctx, cam, -0.34, 1.3, 6, 'rgba(148,163,184,0.16)');
      drawAxes3D(ctx, cam, 1.48, ['时延 τ', '频移 f', '|χ|²']);
      const quads: Quad3D[] = ambData.faces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15,23,42,0.16)'
          : f.isNodal
            ? 'rgba(248, 250, 252, 0.85)'
            : shadeSurfaceColor(heatRgb(f.value), f.normal, cam.viewDir, { ambient: 0.34, specular: 0.42, shininess: 26 }),
        stroke: showWire ? wireStroke(0.62) : 'rgba(15,23,42,0.16)',
        lineWidth: showWire ? 0.72 : 0.35,
      }));
      renderQuads3D(ctx, cam, quads);
      drawPoints3D(ctx, cam, [{ pos: [0, 0, 1.28 - 0.34], color: '#fef08a', radius: 5.0, stroke: '#b45309', label: 'χ(0,0)=1' }]);
    } else if (active === 'kernel') {
      drawFloorGrid3D(ctx, cam, -0.68, 1.3, 6, 'rgba(148,163,184,0.18)');
      drawAxes3D(ctx, cam, 1.5, ['x₁', 'x₂', '特征 z']);
      const quads: Quad3D[] = kernelData.faces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15,23,42,0.1)'
          : shadeSurfaceColor(bipolarRgb(f.value * 0.9), f.normal, cam.viewDir, { ambient: 0.34, specular: 0.32, shininess: 22, alpha: 0.46 }),
        stroke: showWire ? wireStroke(0.55) : 'rgba(226,232,240,0.1)',
        lineWidth: showWire ? 0.65 : 0.35,
      }));
      renderQuads3D(ctx, cam, quads);
      if (kLift > 0.05) {
        drawPlane3D(ctx, cam, [[-1.3, -1.3, kCut], [1.3, -1.3, kCut], [1.3, 1.3, kCut], [-1.3, 1.3, kCut]], 'rgba(52,211,153,0.18)', 'rgba(52,211,153,0.88)', 4);
      }
      // 垂线投影杆（从 2D 地板升起到 3D 曲面）
      for (const pt of kernelData.points) {
        drawDropStem3D(ctx, cam, pt.pos, -0.68, pt.label === 1 ? 'rgba(56,189,248,0.38)' : 'rgba(251,113,133,0.38)');
      }
      drawPoints3D(
        ctx,
        cam,
        kernelData.points.map((pt) => ({
          pos: pt.pos,
          color: pt.label === 1 ? '#38bdf8' : '#fb7185',
          radius: pt.correct ? 4.8 : 5.8,
          stroke: pt.correct ? '#0f172a' : '#facc15',
        })),
      );
    } else if (active === 'landscape') {
      drawFloorGrid3D(ctx, cam, -0.36, 1.25, 6, 'rgba(148,163,184,0.14)');
      drawAxes3D(ctx, cam, 1.48, ['w₁', 'w₂', 'Loss']);
      const quads: Quad3D[] = lossData.faces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15,23,42,0.16)'
          : shadeSurfaceColor(heatRgb(f.value), f.normal, cam.viewDir, { ambient: 0.34, specular: 0.36, shininess: 24, alpha: 0.86 }),
        stroke: showWire ? wireStroke(0.6) : 'rgba(15,23,42,0.16)',
        lineWidth: showWire ? 0.68 : 0.35,
      }));
      renderQuads3D(ctx, cam, quads);
      // 特征方向参考箭头
      drawArrow3D(ctx, cam, [0, 0, -0.34], lossData.eig1, 'rgba(248,113,113,0.75)', { lineWidth: 1.8, dashed: true, head: 6, label: '陡峭轴' });
      drawArrow3D(ctx, cam, [0, 0, -0.34], lossData.eig2, 'rgba(52,211,153,0.75)', { lineWidth: 1.8, dashed: true, head: 6, label: '平缓谷' });
      // 梯度下降折线轨迹
      drawPolyline3D(ctx, cam, lossData.trail, '#facc15', { lineWidth: 2.6 });
      const lastPt = lossData.trail[lossData.trail.length - 1];
      drawPoints3D(ctx, cam, [
        { pos: lossData.trail[0], color: '#fb7185', radius: 5.5, stroke: '#fff', label: '起点' },
        { pos: lastPt, color: lossData.diverged ? '#ef4444' : '#34d399', radius: 6.2, stroke: '#fff', label: lossData.diverged ? '发散!' : '终点' },
      ]);
    } else if (active === 'l1l2') {
      drawFloorGrid3D(ctx, cam, -1.28, 1.45, 6, 'rgba(148,163,184,0.12)');
      drawAxes3D(ctx, cam, 1.56, ['x₁', 'x₂', 'x₃']);
      if (ballView !== 'l1') {
        const sQuads: Quad3D[] = l1l2Data.sphereFaces.map((f) => ({
          verts: f.verts,
          fill: showWire
            ? 'rgba(56,189,248,0.06)'
            : shadeSurfaceColor([56, 189, 248], f.normal, cam.viewDir, { ambient: 0.34, specular: 0.5, shininess: 30, alpha: ballView === 'l2' ? 0.68 : 0.3 }),
          stroke: showWire ? 'rgba(56,189,248,0.58)' : 'rgba(56,189,248,0.12)',
          lineWidth: showWire ? 0.72 : 0.35,
        }));
        renderQuads3D(ctx, cam, sQuads);
      }
      if (ballView !== 'l2') {
        const octaQuads: Quad3D[] = l1l2Data.octaFaces.map((f) => ({
          verts: f.verts,
          fill: showWire
            ? 'rgba(245,158,11,0.08)'
            : shadeSurfaceColor([245, 158, 11], f.normal, cam.viewDir, { ambient: 0.34, specular: 0.56, shininess: 36, alpha: ballView === 'l1' ? 0.66 : 0.42 }),
          stroke: 'rgba(251, 191, 36, 0.92)',
          lineWidth: 1.4,
        }));
        renderQuads3D(ctx, cam, octaQuads);
      }
      drawPlane3D(ctx, cam, l1l2Data.planeCorners, 'rgba(52,211,153,0.14)', 'rgba(52,211,153,0.78)', 4);
      if (ballView !== 'l2') drawArrow3D(ctx, cam, [0, 0, 0], l1l2Data.xL1, '#fbbf24', { lineWidth: 2.3, dashed: true });
      if (ballView !== 'l1') drawArrow3D(ctx, cam, [0, 0, 0], l1l2Data.xL2, '#38bdf8', { lineWidth: 2.3, dashed: true });
      const pts = [];
      if (ballView !== 'l2') pts.push({ pos: l1l2Data.xL1, color: '#fbbf24', radius: 6.8, stroke: '#fff', label: `L¹ (${l1l2Data.dominantAxis} 稀疏顶点)` });
      if (ballView !== 'l1') pts.push({ pos: l1l2Data.xL2, color: '#38bdf8', radius: 6.2, stroke: '#fff', label: 'L² (3 分量全非零)' });
      drawPoints3D(ctx, cam, pts);
    } else if (active === 'pocs') {
      drawFloorGrid3D(ctx, cam, -1.25, 1.45, 6, 'rgba(148,163,184,0.12)');
      drawAxes3D(ctx, cam, 1.56, ['x₁', 'x₂', 'x₃']);
      if (pocsData.mode === 'planes') {
        drawPlane3D(ctx, cam, pocsData.plane1Corners, 'rgba(56,189,248,0.14)', 'rgba(56,189,248,0.58)', 4);
        drawPlane3D(ctx, cam, pocsData.plane2Corners, 'rgba(251,146,60,0.14)', 'rgba(251,146,60,0.58)', 4);
        drawPolyline3D(ctx, cam, pocsData.targetLine, '#facc15', { lineWidth: 3.0 });
        drawPoints3D(ctx, cam, [{ pos: pocsData.limitPt, color: '#facc15', radius: 5.5, stroke: '#0f172a', label: '理论收敛点' }]);
      } else {
        const sQuads: Quad3D[] = pocsData.sphereFaces.map((f) => ({
          verts: f.verts,
          fill: showWire
            ? 'rgba(56,189,248,0.06)'
            : shadeSurfaceColor([56, 189, 248], f.normal, cam.viewDir, { ambient: 0.34, specular: 0.48, shininess: 30, alpha: 0.34 }),
          stroke: showWire ? 'rgba(56,189,248,0.52)' : 'rgba(56,189,248,0.1)',
          lineWidth: showWire ? 0.7 : 0.35,
        }));
        renderQuads3D(ctx, cam, sQuads);
        drawPlane3D(ctx, cam, pocsData.plane1Corners, 'rgba(251,146,60,0.14)', 'rgba(251,146,60,0.62)', 4);
        drawPolyline3D(ctx, cam, pocsData.targetRing, '#facc15', { lineWidth: 3.0, close: true });
      }
      drawPolyline3D(ctx, cam, pocsData.trail, '#38bdf8', { lineWidth: 2.4 });
      const last = pocsData.trail[pocsData.trail.length - 1];
      drawPoints3D(ctx, cam, [
        { pos: pocsData.trail[0], color: '#fb7185', radius: 6.0, stroke: '#fff', label: '起点 x₀' },
        { pos: last, color: '#34d399', radius: 6.2, stroke: '#fff', label: `x_${pocsData.steps}` },
      ]);
    } else if (active === 'power') {
      drawFloorGrid3D(ctx, cam, -1.25, 1.4, 6, 'rgba(148,163,184,0.12)');
      drawAxes3D(ctx, cam, 1.56, ['x₁', 'x₂', 'x₃']);
      drawPlane3D(ctx, cam, powData.planeCorners, 'rgba(56,189,248,0.14)', 'rgba(56,189,248,0.6)', 6);
      drawArrow3D(ctx, cam, [0, 0, 0], powData.q1, '#fb7185', { lineWidth: 2.8, label: 'q₁ (λ₁=1)' });
      drawArrow3D(ctx, cam, [0, 0, 0], powData.q2, '#fbbf24', { lineWidth: 2.5, label: `q₂ (λ₂=${powData.lam2.toFixed(2)})` });
      drawArrow3D(ctx, cam, [0, 0, 0], powData.q3, '#94a3b8', { lineWidth: 2.0, dashed: true, label: `q₃ (λ₃=${powData.lam3.toFixed(2)})` });
      // 初始球面微弱点 + 代表轨迹
      drawPoints3D(ctx, cam, powData.initPts.map((pos) => ({ pos, color: 'rgba(148,163,184,0.38)', radius: 2.5, stroke: 'rgba(15,23,42,0.3)' })));
      for (const path of powData.trails) {
        drawPolyline3D(ctx, cam, path, 'rgba(250,204,21,0.72)', { lineWidth: 1.5 });
      }
      drawPoints3D(ctx, cam, powData.currentPts.map((pos) => ({ pos, color: '#34d399', radius: 4.5, stroke: '#0f172a' })));
    } else if (active === 'surfapprox') {
      drawFloorGrid3D(ctx, cam, -0.92, 1.35, 6, 'rgba(148,163,184,0.14)');
      drawAxes3D(ctx, cam, 1.48, ['x', 'y', '高度 f']);
      const quads: Quad3D[] = surfData.approxFaces.map((f) => ({
        verts: f.verts,
        fill: showWire
          ? 'rgba(15,23,42,0.16)'
          : shadeSurfaceColor(bipolarRgb(f.value * 1.1), f.normal, cam.viewDir, { ambient: 0.32, specular: 0.44, shininess: 28, alpha: 0.88 }),
        stroke: showWire ? wireStroke(0.66) : 'rgba(15,23,42,0.16)',
        lineWidth: showWire ? 0.72 : 0.35,
      }));
      renderQuads3D(ctx, cam, quads);
      if (surfShowTarget) {
        for (const line of surfData.targetContours) {
          drawPolyline3D(ctx, cam, line, 'rgba(248,250,252,0.62)', { lineWidth: 1.25, dashed: true });
        }
      }
      if (surfShowErr) {
        for (const stem of surfData.errorStems) {
          drawPolyline3D(ctx, cam, [stem.approx, stem.target], 'rgba(251,113,133,0.82)', { lineWidth: 1.5 });
        }
      }
    }

    // 左上角轻操作提示
    ctx.save();
    ctx.fillStyle = 'rgba(226,232,240,0.8)';
    ctx.font = '11.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(`拖拽 / 触控旋转 · 缩放 ${Math.round(zoomScale * 100)}%`, 14, 22);

    // 右上角半透明色标 HUD
    const leg = activeMeta.legend;
    const hudW = width < 480 ? 112 : 126;
    const hudH = 12 + leg.length * 16;
    const hx = width - hudW - 12;
    const hy = 12;
    ctx.fillStyle = 'rgba(7, 13, 24, 0.72)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(hx, hy, hudW, hudH, 8);
    ctx.fill();
    ctx.stroke();
    ctx.font = '11px "Inter", "PingFang SC", sans-serif';
    leg.forEach(([color, text], i) => {
      const ly = hy + 16 + i * 16;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(hx + 12, ly - 3.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(226,232,240,0.92)';
      ctx.fillText(text, hx + 22, ly);
    });
    ctx.restore();
  }, [active, activeMeta, yaw, pitch, zoomScale, showWire, width, projData, helixData, memData, memShape, shData, svdData, ambData, kernelData, kLift, kCut, lossData, l1l2Data, ballView, pocsData, powData, surfData, surfShowTarget, surfShowErr, gsMorph, vecX, vecY, vecZ]);

  const fmtVec = (v: Vec3) => `(${v.map((x) => (Math.abs(x) < 1e-4 ? '0' : x.toFixed(2))).join(', ')})`;

  return (
    <div className="chapter-container">
      <header className="global-header">
        <div className="hero-meta-row">
          <span className="meta-chip purple"><Box size={12} style={{ verticalAlign: -2, marginRight: 3 }} />3D 空间几何实验室</span>
          <span className="meta-chip green">12 组零依赖可旋转立体模型 · 含迭代收敛专题</span>
        </div>
        <h1>转一转视角，数学书上画不出来的几何真相一下就通了！</h1>
        <p>
          正交投影为何垂直、复指数怎么投影出正余弦、Bessel 鼓面与球谐花瓣如何形成节面、SVD 为何是三步几何变形、雷达模糊山丘怎样守恒体积、梯度下降为何在病态峡谷里锯齿震荡、L¹ 为什么天然稀疏。
          <strong>全部零 WebGL 依赖，支持触控拖拽、缩放、线框透视与预设一键切换。</strong>
        </p>
      </header>

      <div className="ai-stage-tabs">
        {LAB_TABS.map((t) => (
          <button key={t.id} type="button" className={`theater-tab-btn ${active === t.id ? 'active' : ''}`} onClick={() => switchTab(t.id)}>
            <span className="theater-tab-label">{t.label}</span>
            <span className="theater-tab-sub">{t.sub}</span>
          </button>
        ))}
      </div>

      <div className="lab-card capstone-card" ref={wrapRef} id="spatial-lab-3d-stage">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">高清软件 3D · 离线可用</span>
            <h4 className="lab-title">{activeMeta.label}</h4>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="lab-btn" aria-label="缩小视角" onClick={() => setZoomScale((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}>
              <ZoomOut size={13} />
            </button>
            <button type="button" className="lab-btn" aria-label="放大视角" onClick={() => setZoomScale((z) => Math.min(1.65, +(z + 0.15).toFixed(2)))}>
              <ZoomIn size={13} />
            </button>
            {activeMeta.hasMesh && (
              <button type="button" className={`lab-btn ${showWire ? 'primary' : ''}`} onClick={() => setShowWire((v) => !v)}>
                <Grid3x3 size={13} /> {showWire ? '实体光影' : '线框透视'}
              </button>
            )}
            <button type="button" className={`lab-btn ${autoSpin ? 'primary' : ''}`} onClick={() => setAutoSpin((v) => !v)}>
              {autoSpin ? <><Pause size={13} /> 暂停自转</> : <><Play size={13} /> 自动旋转</>}
            </button>
            <button type="button" className="lab-btn" onClick={() => { setYaw(activeMeta.defaultYaw); setPitch(activeMeta.defaultPitch); setZoomScale(1.0); }}>
              <RotateCcw size={13} /> 重置视角
            </button>
            {activeMeta.chapters.map((cid) => (
              <button key={cid} type="button" className="lab-btn" onClick={() => onNavigateChapter(cid)}>
                精读 {cid} <ArrowRight size={12} />
              </button>
            ))}
          </div>
        </div>

        <div className="lab-body">
          {active === 'proj' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\boldsymbol{q}_2 \propto \boldsymbol{a}_2 - \langle\boldsymbol{a}_2,\boldsymbol{q}_1\rangle\boldsymbol{q}_1,\qquad \langle \boldsymbol{x}-\boldsymbol{P}\boldsymbol{x},\,\boldsymbol{P}\boldsymbol{x}\rangle = 0" />
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => setGsMorph(0)}>斜交基 44°</button>
                  <button type="button" className="seg-btn" onClick={() => setGsMorph(1)}>一键 GS 拉直 90°</button>
                </div>
                <div className="slider-control" style={{ minWidth: 130 }}>
                  <div className="slider-label"><span>平面倾角</span><span className="slider-value">{tiltDeg}°</span></div>
                  <input type="range" className="styled-range" aria-label="子空间平面倾角" min={-45} max={45} step={2} value={tiltDeg} onChange={(e) => setTiltDeg(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 110 }}>
                  <div className="slider-label"><span>x₁</span><span className="slider-value">{vecX.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="观测向量 x1" min={-1.4} max={1.5} step={0.05} value={vecX} onChange={(e) => setVecX(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 110 }}>
                  <div className="slider-label"><span>x₂</span><span className="slider-value">{vecY.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="观测向量 x2" min={-1.4} max={1.5} step={0.05} value={vecY} onChange={(e) => setVecY(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 110 }}>
                  <div className="slider-label"><span>x₃</span><span className="slider-value">{vecZ.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="观测向量 x3" min={-1.5} max={1.7} step={0.05} value={vecZ} onChange={(e) => setVecZ(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 155 }}>
                  <div className="slider-label"><span>GS 拉直进度</span><span className="slider-value">{projData.basisDeg.toFixed(1)}°</span></div>
                  <input type="range" className="styled-range" aria-label="Gram-Schmidt 正交拉直" min={0} max={1} step={0.02} value={gsMorph} onChange={(e) => setGsMorph(parseFloat(e.target.value))} />
                </div>
              </div>
            </>
          )}

          {active === 'helix' && (
            <>
              <div className="formula-bar">
                <MathTex tex={`z(t) = \\mathrm{e}^{\\mathrm{j}2\\pi(${freq1})t} + ${amp2.toFixed(2)}\\,\\mathrm{e}^{\\mathrm{j}2\\pi(${freq2})t}`} />
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setAutoSpin(false); setYaw(-0.58); setPitch(0.34); }}>3D 螺旋</button>
                  <button type="button" className="seg-btn" onClick={() => { setAutoSpin(false); setYaw(0); setPitch(0); }}>正看虚部 sin</button>
                  <button type="button" className="seg-btn" onClick={() => { setAutoSpin(false); setYaw(0); setPitch(1.42); }}>俯看实部 cos</button>
                  <button type="button" className="seg-btn" onClick={() => { setAutoSpin(false); setYaw(Math.PI / 2); setPitch(0); }}>沿 t 看复平面</button>
                </div>
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setFreq1(2); setAmp2(0); }}>纯单频</button>
                  <button type="button" className="seg-btn" onClick={() => { setFreq1(2); setFreq2(5); setAmp2(0.5); }}>双频拍波</button>
                  <button type="button" className="seg-btn" onClick={() => { setFreq1(2); setFreq2(-2); setAmp2(1); }}>正负共轭→纯实 cos</button>
                </div>
                <button type="button" className={`lab-btn ${helixPlaying ? 'primary' : ''}`} onClick={() => setHelixPlaying((v) => !v)}>
                  {helixPlaying ? <><Pause size={13} /> 停指针</> : <><Play size={13} /> 扫指针</>}
                </button>
                <div className="slider-control" style={{ minWidth: 115 }}>
                  <div className="slider-label"><span>主频 f₁</span><span className="slider-value">{freq1}</span></div>
                  <input type="range" className="styled-range" aria-label="主频 f1" min={1} max={6} step={1} value={freq1} onChange={(e) => setFreq1(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 115 }}>
                  <div className="slider-label"><span>叠频 f₂</span><span className="slider-value">{freq2}</span></div>
                  <input type="range" className="styled-range" aria-label="叠频 f2" min={-6} max={6} step={1} value={freq2} onChange={(e) => setFreq2(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 120 }}>
                  <div className="slider-label"><span>叠频 A₂</span><span className="slider-value">{amp2.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="叠频幅度 A2" min={0} max={1} step={0.05} value={amp2} onChange={(e) => setAmp2(parseFloat(e.target.value))} />
                </div>
              </div>
            </>
          )}

          {active === 'membrane' && (
            <>
              <div className="formula-bar">
                <MathTex tex={memShape === 'disk' ? 'u(r,\\theta)=J_m(\\alpha_{m,k}r)\\cos(m\\theta)' : 'u(x,y)=\\sin(m\\pi x)\\sin(n\\pi y)'} />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>{memData.label} · 本征值 λ ∝ <strong>{memData.eigenvalue.toFixed(2)}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setMemShape('disk'); setMemM(0); setMemN(1); }}>基频 (0,1)</button>
                  <button type="button" className="seg-btn" onClick={() => { setMemShape('disk'); setMemM(1); setMemN(1); }}>偶极 (1,1)</button>
                  <button type="button" className="seg-btn" onClick={() => { setMemShape('disk'); setMemM(2); setMemN(1); }}>四瓣 (2,1)</button>
                  <button type="button" className="seg-btn" onClick={() => { setMemShape('disk'); setMemM(0); setMemN(2); }}>双环 (0,2)</button>
                  <button type="button" className="seg-btn" onClick={() => { setMemShape('rect'); setMemM(2); setMemN(3); }}>方膜 (2,3)</button>
                </div>
                <button type="button" className={`lab-btn ${memAnimate ? 'primary' : ''}`} onClick={() => setMemAnimate((v) => !v)}>
                  {memAnimate ? '暂停振动' : '继续振动'}
                </button>
                <div className="slider-control" style={{ minWidth: 120 }}>
                  <div className="slider-label"><span>{memShape === 'disk' ? '角向 m' : '横向 m'}</span><span className="slider-value">{memShape === 'disk' ? Math.min(3, memM) : Math.max(1, memM)}</span></div>
                  <input type="range" className="styled-range" aria-label="阶数 m" min={memShape === 'disk' ? 0 : 1} max={memShape === 'disk' ? 3 : 4} step={1} value={memShape === 'disk' ? Math.min(3, memM) : Math.max(1, memM)} onChange={(e) => setMemM(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 120 }}>
                  <div className="slider-label"><span>{memShape === 'disk' ? '径向 k' : '纵向 n'}</span><span className="slider-value">{memShape === 'disk' ? Math.min(3, Math.max(1, memN)) : Math.max(1, memN)}</span></div>
                  <input type="range" className="styled-range" aria-label="阶数 n 或圈数 k" min={1} max={memShape === 'disk' ? 3 : 4} step={1} value={memShape === 'disk' ? Math.min(3, Math.max(1, memN)) : Math.max(1, memN)} onChange={(e) => setMemN(parseInt(e.target.value, 10))} />
                </div>
              </div>
            </>
          )}

          {active === 'sh3d' && (
            <>
              <div className="formula-bar">
                <MathTex tex={`-\\nabla_\\Omega^2 Y_{${shData.l}}^{${shData.m}}(\\theta,\\phi) = ${-shData.eigenvalue}\\,Y_{${shData.l}}^{${shData.m}}(\\theta,\\phi)`} />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}><strong>{shData.orbitalFamily}</strong> 轨道族 · 简并度 <strong>{shData.degeneracy}</strong> 个独立花瓣</span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  {([[0, 0, 's'], [1, 0, 'p'], [2, 1, 'd'], [3, 2, 'f'], [4, 2, 'g']] as const).map(([l, m, name]) => (
                    <button key={name} type="button" className="seg-btn" onClick={() => { setShL(l); setShM(m); }}>{name} (l={l},m={m})</button>
                  ))}
                </div>
                <button type="button" className={`lab-btn ${shDeform ? 'primary' : ''}`} onClick={() => setShDeform((v) => !v)}>
                  {shDeform ? '半径形变 |Y|' : '纯球面染色'}
                </button>
                <div className="slider-control" style={{ minWidth: 120 }}>
                  <div className="slider-label"><span>阶数 l</span><span className="slider-value">{shL}</span></div>
                  <input type="range" className="styled-range" aria-label="球谐阶数 l" min={0} max={4} step={1} value={shL} onChange={(e) => setShL(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 120 }}>
                  <div className="slider-label"><span>次数 m</span><span className="slider-value">{safeShM}</span></div>
                  <input type="range" className="styled-range" aria-label="球谐次数 m" min={-shL} max={shL} step={1} value={safeShM} onChange={(e) => setShM(parseInt(e.target.value, 10))} />
                </div>
              </div>
            </>
          )}

          {active === 'svd' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\boldsymbol{A} = \boldsymbol{U}\,\boldsymbol{\Sigma}\,\boldsymbol{V}^{\mathrm{T}}" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>当前：<strong>{svdData.stage}</strong> · |det| = <strong>{svdData.detVolume.toFixed(2)}</strong> · 条件数 κ = <strong>{Number.isFinite(svdData.condNumber) ? svdData.condNumber.toFixed(1) : '∞'}</strong> · 秩 <strong>{svdData.effectiveRank}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setSvdPlaying(false); setSvdT(0); }}>单位球</button>
                  <button type="button" className="seg-btn" onClick={() => { setSvdPlaying(false); setSvdT(1); }}>Vᵀ 对齐</button>
                  <button type="button" className="seg-btn" onClick={() => { setSvdPlaying(false); setSvdT(2); }}>Σ 椭球</button>
                  <button type="button" className="seg-btn" onClick={() => { setSvdPlaying(false); setSvdT(3); }}>U 到位</button>
                  <button type="button" className="seg-btn" onClick={() => { setSvdPlaying(false); setS1(1.65); setS2(1.0); setS3(0); setSvdT(2.2); }}>拍扁 σ₃=0</button>
                </div>
                <button type="button" className="lab-btn primary" onClick={() => { setSvdT(0); setSvdPlaying(true); }}><Play size={13} /> 播放三步</button>
                <div className="slider-control" style={{ minWidth: 110 }}>
                  <div className="slider-label"><span>σ₁</span><span className="slider-value">{s1.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="奇异值 σ1" min={0} max={1.9} step={0.05} value={s1} onChange={(e) => setS1(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 110 }}>
                  <div className="slider-label"><span>σ₂</span><span className="slider-value">{s2.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="奇异值 σ2" min={0} max={1.9} step={0.05} value={s2} onChange={(e) => setS2(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 110 }}>
                  <div className="slider-label"><span>σ₃</span><span className="slider-value">{s3.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="奇异值 σ3" min={0} max={1.9} step={0.05} value={s3} onChange={(e) => setS3(parseFloat(e.target.value))} />
                </div>
              </div>
            </>
          )}

          {active === 'ambiguity' && (
            <>
              <div className="formula-bar">
                <MathTex tex="|\chi(\tau,f)|^2 = \exp\!\Bigl(-\frac{\tau^2}{2\sigma_t^2} - 2\pi^2\sigma_t^2(f-\beta\tau)^2\Bigr),\qquad \iint |\chi|^2\,\mathrm{d}\tau\,\mathrm{d}f = 1" />
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setAmbSigma(0.4); setAmbChirp(0); }}>窄脉冲·测距准</button>
                  <button type="button" className="seg-btn" onClick={() => { setAmbSigma(1.1); setAmbChirp(0); }}>宽脉冲·测速准</button>
                  <button type="button" className="seg-btn" onClick={() => { setAmbSigma(0.85); setAmbChirp(1.1); }}>Chirp 斜脊压缩</button>
                </div>
                <div className="slider-control" style={{ minWidth: 165 }}>
                  <div className="slider-label"><span>脉宽 σ_t</span><span className="slider-value">{ambSigma.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="脉宽 sigma_t" min={0.35} max={1.3} step={0.05} value={ambSigma} onChange={(e) => setAmbSigma(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 165 }}>
                  <div className="slider-label"><span>Chirp 调频率 β</span><span className="slider-value">{ambChirp.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="Chirp 调频率 beta" min={-1.5} max={1.5} step={0.05} value={ambChirp} onChange={(e) => setAmbChirp(parseFloat(e.target.value))} />
                </div>
              </div>
            </>
          )}

          {active === 'kernel' && (
            <>
              <div className="formula-bar">
                <MathTex tex={kMode === 'circles' ? '\\phi(x_1,x_2)=x_1^2+x_2^2' : kMode === 'xor' ? '\\phi(x_1,x_2)=x_1 x_2' : '\\phi(x_1,x_2)=\\mathrm{e}^{-\\gamma(x_1^2+x_2^2)}'} />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>当前绿色水平切面准确率：<strong>{kernelData.accuracy.toFixed(1)}%</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${kMode === 'circles' ? 'active' : ''}`} onClick={() => { setKMode('circles'); setKCut(-0.04); }}>同心圆 · 抛物面</button>
                  <button type="button" className={`seg-btn ${kMode === 'xor' ? 'active' : ''}`} onClick={() => { setKMode('xor'); setKCut(0); }}>异或 XOR · 马鞍面</button>
                  <button type="button" className={`seg-btn ${kMode === 'rbf' ? 'active' : ''}`} onClick={() => { setKMode('rbf'); setKCut(0.28); }}>同心圆 · RBF 峰</button>
                </div>
                <div className="slider-control" style={{ minWidth: 155 }}>
                  <div className="slider-label"><span>升维抬升比例</span><span className="slider-value">{Math.round(kLift * 100)}%</span></div>
                  <input type="range" className="styled-range" aria-label="升维抬升比例" min={0} max={1} step={0.02} value={kLift} onChange={(e) => setKLift(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 155 }}>
                  <div className="slider-label"><span>水平切刀 z₀</span><span className="slider-value">{kCut.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="水平切刀高度 z0" min={-0.6} max={0.85} step={0.02} value={kCut} onChange={(e) => setKCut(parseFloat(e.target.value))} />
                </div>
              </div>
            </>
          )}

          {active === 'landscape' && (
            <>
              <div className="formula-bar">
                <MathTex tex={lossWhite ? 'L\'(\\boldsymbol{u}) = \\tfrac{1}{2}(u_1^2 + u_2^2)\\quad(\\text{白化圆碗})' : `L(\\boldsymbol{w}) = \\tfrac{1}{2}\\bigl(u_1^2 + \\tfrac{1}{${lossKappa}}u_2^2\\bigr)\\quad(\\kappa=${lossKappa})`} />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>28 步后损失：<strong>{lossData.startLoss.toFixed(2)} → {lossData.diverged ? '∞ 发散' : lossData.finalLoss.toExponential(1)}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setLossWhite(false); setLossKappa(1); setLossLr(0.75); }}>圆碗 κ=1</button>
                  <button type="button" className="seg-btn" onClick={() => { setLossWhite(false); setLossKappa(12); setLossLr(1.55); }}>峡谷锯齿 κ=12</button>
                  <button type="button" className="seg-btn" onClick={() => { setLossWhite(true); setLossKappa(12); setLossLr(1.55); }}>特征基白化 ✓</button>
                </div>
                <button type="button" className={`lab-btn ${lossWhite ? 'success-active' : ''}`} onClick={() => setLossWhite((v) => !v)}>
                  {lossWhite ? '白化预处理：开' : '开启特征基白化'}
                </button>
                <div className="slider-control" style={{ minWidth: 140 }}>
                  <div className="slider-label"><span>条件数 κ</span><span className="slider-value">{lossKappa}</span></div>
                  <input type="range" className="styled-range" aria-label="条件数 kappa" min={1} max={16} step={1} value={lossKappa} onChange={(e) => setLossKappa(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 140 }}>
                  <div className="slider-label"><span>学习率 η</span><span className="slider-value">{lossLr.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="学习率 eta" min={0.15} max={1.9} step={0.05} value={lossLr} onChange={(e) => setLossLr(parseFloat(e.target.value))} />
                </div>
              </div>
            </>
          )}

          {active === 'l1l2' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\boldsymbol{a}^{\mathrm{T}}\boldsymbol{x}=0.85" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>L¹ 解 <strong>{fmtVec(l1l2Data.xL1)}</strong> · L² 解 <strong>{fmtVec(l1l2Data.xL2)}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${ballView === 'both' ? 'active' : ''}`} onClick={() => setBallView('both')}>同屏对比</button>
                  <button type="button" className={`seg-btn ${ballView === 'l1' ? 'active' : ''}`} onClick={() => setBallView('l1')}>仅 L¹ 八面体</button>
                  <button type="button" className={`seg-btn ${ballView === 'l2' ? 'active' : ''}`} onClick={() => setBallView('l2')}>仅 L² 球</button>
                </div>
                <div className="slider-control" style={{ minWidth: 175 }}>
                  <div className="slider-label"><span>平面方位角</span><span className="slider-value">{azDeg}°</span></div>
                  <input type="range" className="styled-range" aria-label="约束平面方位角" min={5} max={85} step={2} value={azDeg} onChange={(e) => setAzDeg(parseInt(e.target.value, 10))} />
                </div>
                <div className="slider-control" style={{ minWidth: 175 }}>
                  <div className="slider-label"><span>平面仰角</span><span className="slider-value">{elDeg}°</span></div>
                  <input type="range" className="styled-range" aria-label="约束平面仰角" min={5} max={82} step={2} value={elDeg} onChange={(e) => setElDeg(parseInt(e.target.value, 10))} />
                </div>
              </div>
            </>
          )}

          {active === 'pocs' && (
            <>
              <div className="formula-bar">
                <MathTex tex={pocsMode === 'planes' ? '\\boldsymbol{x}_{k+1} = \\boldsymbol{P}_2\\boldsymbol{P}_1\\boldsymbol{x}_k \\;\\longrightarrow\\; V_1\\cap V_2' : '\\boldsymbol{x}_{k+1} = \\boldsymbol{P}_S\\boldsymbol{P}_V\\boldsymbol{x}_k \\;\\longrightarrow\\; V\\cap S'} />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>当前步 <strong>k={pocsData.steps}</strong> · 距目标交集误差 <strong>{pocsData.distToSet.toExponential(1)}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${pocsMode === 'planes' ? 'active' : ''}`} onClick={() => { setPocsMode('planes'); setPocsParam(24); setPocsSteps(0); setPocsPlaying(true); }}>双平面交线</button>
                  <button type="button" className={`seg-btn ${pocsMode === 'sphere' ? 'active' : ''}`} onClick={() => { setPocsMode('sphere'); setPocsParam(0.35); setPocsSteps(0); setPocsPlaying(true); }}>平面 ∩ 球面交圆</button>
                </div>
                <div className="seg-group">
                  {pocsMode === 'planes' ? (
                    <>
                      <button type="button" className="seg-btn" onClick={() => { setPocsParam(20); setPocsSteps(0); setPocsPlaying(true); }}>锐角 20° 慢锯齿</button>
                      <button type="button" className="seg-btn" onClick={() => { setPocsParam(90); setPocsSteps(2); setPocsPlaying(false); }}>正交 90° 一步到位</button>
                    </>
                  ) : (
                    <button type="button" className="seg-btn" onClick={() => { setPocsParam(0.35); setPocsSteps(0); setPocsPlaying(true); }}>重播交圆收敛</button>
                  )}
                </div>
                <button type="button" className="lab-btn primary" onClick={() => { if (pocsSteps >= 24) setPocsSteps(0); setPocsPlaying((v) => !v); }}>
                  {pocsPlaying ? <><Pause size={13} /> 暂停</> : <><Play size={13} /> 播放迭代</>}
                </button>
                <div className="slider-control" style={{ minWidth: 145 }}>
                  <div className="slider-label"><span>{pocsMode === 'planes' ? '两平面夹角 θ' : '平面偏置 d'}</span><span className="slider-value">{pocsMode === 'planes' ? `${pocsParam}°` : pocsParam.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="POCS 几何参数" min={pocsMode === 'planes' ? 12 : 0} max={pocsMode === 'planes' ? 90 : 0.8} step={pocsMode === 'planes' ? 2 : 0.05} value={pocsParam} onChange={(e) => setPocsParam(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 135 }}>
                  <div className="slider-label"><span>投影步数 k</span><span className="slider-value">{pocsSteps} / 24</span></div>
                  <input type="range" className="styled-range" aria-label="交替投影步数 k" min={0} max={24} step={1} value={pocsSteps} onChange={(e) => { setPocsPlaying(false); setPocsSteps(parseInt(e.target.value, 10)); }} />
                </div>
              </div>
            </>
          )}

          {active === 'power' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\boldsymbol{x}_{k+1} = \frac{\boldsymbol{A}\boldsymbol{x}_k}{\|\boldsymbol{A}\boldsymbol{x}_k\|_2} \;\longrightarrow\; \mathrm{span}(\boldsymbol{q}_1,\boldsymbol{q}_2)" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>点云距主特征平面平均高度：<strong>{powData.meanPlaneDist.toFixed(3)}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => { setPowLam2(0.92); setPowLam3(0.32); setPowSpiral(0); setPowStep(0); setPowPlaying(true); }}>塌缩到 2D 平面</button>
                  <button type="button" className="seg-btn" onClick={() => { setPowLam2(0.38); setPowLam3(0.28); setPowSpiral(0); setPowStep(0); setPowPlaying(true); }}>塌缩到 1D 直线</button>
                  <button type="button" className="seg-btn" onClick={() => { setPowLam2(1.0); setPowLam3(0.4); setPowSpiral(28); setPowStep(0); setPowPlaying(true); }}>平面螺旋吸引子</button>
                </div>
                <button type="button" className="lab-btn primary" onClick={() => { if (powStep >= 16) setPowStep(0); setPowPlaying((v) => !v); }}>
                  {powPlaying ? <><Pause size={13} /> 暂停</> : <><Play size={13} /> 播放塌缩</>}
                </button>
                <div className="slider-control" style={{ minWidth: 115 }}>
                  <div className="slider-label"><span>迭代 k</span><span className="slider-value">{powStep} / 16</span></div>
                  <input type="range" className="styled-range" aria-label="幂迭代步数" min={0} max={16} step={1} value={powStep} onChange={(e) => { setPowPlaying(false); setPowStep(parseInt(e.target.value, 10)); }} />
                </div>
                <div className="slider-control" style={{ minWidth: 115 }}>
                  <div className="slider-label"><span>λ₂</span><span className="slider-value">{powLam2.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="第二特征值" min={0.15} max={1.0} step={0.05} value={powLam2} onChange={(e) => setPowLam2(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 115 }}>
                  <div className="slider-label"><span>λ₃</span><span className="slider-value">{powLam3.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="第三特征值" min={0.05} max={0.95} step={0.05} value={powLam3} onChange={(e) => setPowLam3(parseFloat(e.target.value))} />
                </div>
                <div className="slider-control" style={{ minWidth: 115 }}>
                  <div className="slider-label"><span>螺旋角 φ</span><span className="slider-value">{powSpiral}°</span></div>
                  <input type="range" className="styled-range" aria-label="面内螺旋角" min={0} max={45} step={2} value={powSpiral} onChange={(e) => setPowSpiral(parseInt(e.target.value, 10))} />
                </div>
              </div>
            </>
          )}

          {active === 'surfapprox' && (
            <>
              <div className="formula-bar">
                <MathTex tex="f_K(x,y) = \sum_{i=1}^{K} \langle f,\varphi_i\rangle\,\varphi_i(x,y)" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>保留 <strong>{surfData.keepK}/256</strong> 项 · Parseval 能量 <strong>{surfData.energyPct.toFixed(1)}%</strong> · RMSE <strong>{surfData.rmse.toFixed(3)}</strong></span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${surfTarget === 'peaks' ? 'active' : ''}`} onClick={() => setSurfTarget('peaks')}>双峰山谷</button>
                  <button type="button" className={`seg-btn ${surfTarget === 'mesa' ? 'active' : ''}`} onClick={() => setSurfTarget('mesa')}>悬崖台地 (Gibbs)</button>
                  <button type="button" className={`seg-btn ${surfTarget === 'hat' ? 'active' : ''}`} onClick={() => setSurfTarget('hat')}>墨西哥帽</button>
                </div>
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${surfBasis === 'dct' ? 'active' : ''}`} onClick={() => setSurfBasis('dct')}>2D 余弦 DCT 基</button>
                  <button type="button" className={`seg-btn ${surfBasis === 'haar' ? 'active' : ''}`} onClick={() => setSurfBasis('haar')}>2D Haar 小波基</button>
                </div>
                <button type="button" className="lab-btn primary" onClick={() => { if (surfK >= 64) setSurfK(1); setSurfPlaying((v) => !v); }}>
                  {surfPlaying ? <><Pause size={13} /> 暂停叠加</> : <><Play size={13} /> 逐项收敛</>}
                </button>
                <button type="button" className={`lab-btn ${surfShowTarget ? 'active' : ''}`} onClick={() => setSurfShowTarget((v) => !v)}>目标线框</button>
                <button type="button" className={`lab-btn ${surfShowErr ? 'active' : ''}`} onClick={() => setSurfShowErr((v) => !v)}>残差棒</button>
                <div className="slider-control" style={{ minWidth: 165 }}>
                  <div className="slider-label"><span>保留主系数 K</span><span className="slider-value">{surfK} / 64</span></div>
                  <input type="range" className="styled-range" aria-label="保留基函数项数 K" min={1} max={64} step={1} value={surfK} onChange={(e) => { setSurfPlaying(false); setSurfK(parseInt(e.target.value, 10)); }} />
                </div>
              </div>
            </>
          )}

          <div className="canvas-3d-frame">
            <canvas
              ref={canvasRef}
              style={{ display: 'block', width: '100%', cursor: 'grab', touchAction: 'none' }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragRef.current = { x: e.clientX, y: e.clientY, yaw, pitch };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current) return;
                setYaw(dragRef.current.yaw - (e.clientX - dragRef.current.x) * 0.01);
                setPitch(Math.max(-1.42, Math.min(1.42, dragRef.current.pitch + (e.clientY - dragRef.current.y) * 0.01)));
              }}
              onPointerUp={() => { dragRef.current = null; }}
              onPointerCancel={() => { dragRef.current = null; }}
            />
          </div>

          {active === 'proj' && (
            <>
              <div className="metrics-row" style={{ marginTop: 12 }}>
                <div className="metric-card"><div className="metric-label">正交验证 ⟨e, Px⟩</div><div className="metric-val green">{projData.dotErrPx.toExponential(1)}</div></div>
                <div className="metric-card"><div className="metric-label">勾股误差</div><div className="metric-val blue">{projData.pythagorasGap.toExponential(1)}</div></div>
                <div className="metric-card"><div className="metric-label">基向量夹角 ∠(a₁, b₂)</div><div className="metric-val orange">{projData.basisDeg.toFixed(1)}°</div></div>
              </div>
              <div className="shock-callout"><strong>精细看点：</strong>虚线展示的正是 Gram–Schmidt 核心动作——先把 a₂ 往 q₁ 上投出橙色影子，再减掉这份影子，b₂ 就笔直立成 90° 正交基 q₂，而蓝色子空间和绿色影子 Px 纹丝不动！</div>
            </>
          )}
          {active === 'helix' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>点「正负共轭→纯实 cos」，观察虚部墙上的黄线如何彻底抵消归零！动画指针同步在三面墙上投出 cos、sin 和复平面相位圆。</div>
          )}
          {active === 'membrane' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>白色亮带实时标出永远不动的<strong>节点圆与节点径</strong>；点「线框透视」可从任意角度穿透观察正负反相振动。</div>
          )}
          {active === 'sh3d' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>双光源 Blinn–Phong 高光让每一瓣球谐花瓣呈现陶瓷雕塑立体感。白色环带是波函数反相的节面；同一个 <code>l</code> 下改变 <code>m</code>，本征值 <strong>{shData.eigenvalue}</strong> 完全不变（这就是原子简并态！）。</div>
          )}
          {active === 'svd' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>灰色虚线环永远锁定原始单位球，方便一眼看清椭球哪些方向被拉长、哪些方向被压扁。点「拍扁 σ₃=0」，体积 |det| 归零，3D 空间瞬间塌缩成 2D 薄饼。</div>
          )}
          {active === 'ambiguity' && (
            <>
              <div className="metrics-row" style={{ marginTop: 12 }}>
                <div className="metric-card"><div className="metric-label">Moyal 体积积分 ∬|χ|²</div><div className="metric-val green">{ambData.volumeIntegral.toFixed(3)}</div></div>
                <div className="metric-card"><div className="metric-label">时延主瓣宽度 σ_τ</div><div className="metric-val blue">{ambData.delayWidth.toFixed(2)}</div></div>
                <div className="metric-card"><div className="metric-label">多普勒宽度 σ_f</div><div className="metric-val orange">{ambData.dopplerWidth.toFixed(2)}</div></div>
              </div>
              <div className="shock-callout"><strong>精细看点：</strong>不管你把脉冲拉宽、压窄还是加 Chirp 线性调频，这座山丘的<strong>总沙堆体积永远守恒等于 1</strong>（按住水袋一头，另一头必鼓起）。Chirp 把沙堆斜着拧成一道窄脊，就是雷达脉冲压缩的 3D 秘诀！</div>
            </>
          )}
          {active === 'kernel' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>每一根垂直虚线投影杆展示样本点怎样从二维地板被「吊」上三维曲面。带<strong>黄色警示环</strong>的点就是当前切面判错的样本——把抬升比例从 0% 拉到 100%，看警示环瞬间清零！</div>
          )}
          {active === 'landscape' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>高条件数 <code>κ=12</code> 的峡谷里，梯度下降会在陡峭两侧疯狂来回撞墙（黄色锯齿），沿着平缓谷底几乎原地踏步；<strong>点「特征基白化 ✓」</strong>把椭球峡谷变回圆碗，同样 28 步直冲谷底！</div>
          )}
          {active === 'l1l2' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>精细看点：</strong>开启「同屏对比」并切换线框模式，亲眼看清绿色约束平面怎样同时碰到圆润蓝色 <strong>L² 球面</strong>（3 个坐标全非零）和尖锐琥珀 <strong>L¹ 八面体顶点</strong>（只有 {l1l2Data.dominantAxis} 非零）！</div>
          )}
          {active === 'pocs' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>迭代收敛真相：</strong>只要反复把点往两个约束集上做正交投影，它就会像乒乓球一样沿着夹角一路弹向两者的交集！<strong>两平面正交（90°）时只需 2 步直达终点</strong>；夹角越尖锐（20°），锯齿收敛越慢。切到「平面 ∩ 球面交圆」，亲眼看点怎样落到弯曲的交圆上——这正是 MRI、CT 与压缩感知交替投影重建（POCS）的几何本质！</div>
          )}
          {active === 'power' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>迭代收敛真相：</strong>一开始 32 个点均匀铺满整颗球面；只要重复施加同一个线性算子再归一化，<strong>所有方向在弱特征轴 <code>q₃</code> 上的分量都按 <code>λ₃ᵏ → 0</code> 指数衰减</strong>，整团 3D 点云像被压扁一样塌缩到主本征平面 <code>span(q₁, q₂)</code>！若 <code>λ₂</code> 也远小于 1，则继续收束成一条直线。</div>
          )}
          {active === 'surfapprox' && (
            <div className="shock-callout" style={{ marginTop: 12 }}><strong>迭代收敛真相：</strong>每一次加一项基函数，都是把当前曲面往下一个正交方向再做一次投影。<strong>切换到「悬崖台地」分别比较 DCT 与 Haar</strong>：2D 余弦 DCT 在平滑坡面上极省系数，但在圆形悬崖边会出现 3D Gibbs 振铃波纹；而局部化的 2D Haar 小波则用阶梯方块迅速贴合陡峭边缘！</div>
          )}

          <section className="lab3d-guide" aria-label="本实验详细说明">
            <div className="lab3d-guide-head">
              <span className="lab3d-guide-tag">看懂当前实验 · {activeMeta.label}</span>
              <h5>{activeGuide.headline}</h5>
            </div>
            <div className="lab3d-guide-grid">
              <div className="lab3d-guide-box">
                <h6>画面里每样东西是什么？</h6>
                <ul className="lab3d-guide-list">
                  {activeGuide.whatYouSee.map((w) => (
                    <li key={w.item}><strong>{w.item}：</strong>{w.meaning}</li>
                  ))}
                </ul>
              </div>
              <div className="lab3d-guide-box">
                <h6>推荐这样动手试（3 步）</h6>
                <ol className="lab3d-guide-steps">
                  {activeGuide.trySteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
              <div className="lab3d-guide-box">
                <h6>这背后到底讲了什么道理？</h6>
                <p>{activeGuide.corePrinciple}</p>
              </div>
              <div className="lab3d-guide-box">
                <h6>现实工程与 AI 哪里用到了它？</h6>
                <p>{activeGuide.realWorld}</p>
                <div className="lab3d-guide-chapters">
                  {activeMeta.chapters.map((cid) => (
                    <button key={cid} type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => onNavigateChapter(cid)}>
                      去正文精读 {cid} <ArrowRight size={12} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="lab3d-overview" aria-label="12 组 3D 实验总览说明">
        <h3>这 12 组 3D 实验合在一起想讲什么？</h3>
        <p>
          很多时候“看不懂数学”，只是因为二维纸面把最关键的垂直关系、相位旋转和收敛轨迹压扁了。
          这 12 个场景按《基与投影》的主线排成四组，你可以先看自己最困惑的那一块，再点击任意按钮直接跳到上方舞台旋转观察：
        </p>
        <div className="lab3d-overview-grid">
          {LAB3D_THEMES.map((group) => (
            <div className="lab3d-overview-card" key={group.title}>
              <h4>{group.title}</h4>
              <p>{group.subtitle}</p>
              <div className="lab3d-overview-pills">
                {group.ids.map((id) => {
                  const meta = LAB_TABS.find((t) => t.id === id)!;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`lab-btn ${active === id ? 'primary' : ''}`}
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => jumpToLab(id)}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
