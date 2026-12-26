import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Zap } from 'lucide-react';
import {
  computeDctDual,
  computeDftWifiBloch,
  computeFourierOpticsAudio,
  computeInnerProductDual,
  computeMovieRecommenderSvd,
  computePolesDual,
  computeSamplingDual,
  computeShTwinWorld,
  computeSparseCsDual,
  computeStandingWaveDual,
  computeWaveletDual,
  synthesizePluckedHarmonic,
} from '../../math/crossDomainLab';
import { computeNoisyPhotoSvd, reconstructPhotoSvd } from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { AudioABPlayer, drawRgbImageToCanvas, ImageCompareCurtain } from '../../viz/MediaCompare';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';
import { QuantumCollapseDividerLab } from './AiFrontierPanels';

interface CrossDomainTheaterViewProps {
  onNavigateChapter: (id: string) => void;
  onNavigateAnchor: (chapterId: string, anchorId: string) => void;
}

type ExhibitId =
  | 'sh'
  | 'fourier'
  | 'dft'
  | 'standing'
  | 'inner'
  | 'svd'
  | 'dct'
  | 'poles'
  | 'sampling'
  | 'wavelet'
  | 'sparse'
  | 'quantum';

const EXHIBITS: { id: ExhibitId; label: string; basisName: string; chapters: string[] }[] = [
  { id: 'sh', label: '⚛ 原子轨道 ⇄ 📡 5G 天线', basisName: '球谐基', chapters: ['U07'] },
  { id: 'fourier', label: '🎵 音乐闷声 ⇄ 🔦 激光衍射', basisName: '傅里叶基', chapters: ['U04'] },
  { id: 'dft', label: '📶 Wi-Fi 穿墙 ⇄ 💎 芯片能带', basisName: '循环 DFT 基', chapters: ['U05'] },
  { id: 'standing', label: '🎸 吉他泛音 ⇄ 📦 量子能级', basisName: '驻波正弦基', chapters: ['U08'] },
  { id: 'inner', label: '🛰 GPS 捕星 ⇄ 🔬 量子测量', basisName: '正交内积', chapters: ['U01', 'U02'] },
  { id: 'svd', label: '🌃 夜景降噪 ⇄ 🎬 电影推荐', basisName: '奇异值 SVD 基', chapters: ['U10'] },
  { id: 'dct', label: '📷 JPEG 压缩 ⇄ 🔥 绝热导热', basisName: '余弦 DCT 基', chapters: ['U06'] },
  { id: 'poles', label: '🎤 KTV 啸叫 ⇄ 🚁 无人机失稳', basisName: '复平面极点基', chapters: ['U09'] },
  { id: 'sampling', label: '🎬 倒转车轮 ⇄ 📡 雷达栅瓣', basisName: '采样 sinc 基', chapters: ['U11'] },
  { id: 'wavelet', label: '💓 心电去噪 ⇄ 🌍 地震定位', basisName: 'Haar 小波基', chapters: ['U15'] },
  { id: 'sparse', label: '🏥 MRI 加速 ⇄ 🔭 射电星空', basisName: '压缩感知 L¹ 基', chapters: ['U19'] },
  { id: 'quantum', label: '📡 经典读数 ⇄ 🎲 量子坍缩 & Hadamard', basisName: '90%同构与10%分水岭', chapters: ['U01', 'U15'] },
];

export const CrossDomainTheaterView: React.FC<CrossDomainTheaterViewProps> = ({
  onNavigateChapter,
  onNavigateAnchor,
}) => {
  const [active, setActive] = useState<ExhibitId>('sh');
  const wrapRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  // --- Exhibit 1: SH 球谐（原子电子云 ⇄ 5G 天线方向图）---
  const [shL, setShL] = useState<number>(2);
  const [shM, setShM] = useState<number>(0);
  const safeM = Math.max(-shL, Math.min(shL, shM));
  const shDual = useMemo(() => computeShTwinWorld(shL, safeM, 64), [shL, safeM]);
  const shLeftRef = useRef<HTMLCanvasElement>(null);
  const shRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'sh' || !shLeftRef.current || !shRightRef.current) return;
    const w = shLeftRef.current.parentElement?.clientWidth || 300;
    const h = 238;
    const ctxL = setupHiDPICanvas(shLeftRef.current, w, h);
    ctxL.fillStyle = '#090f1d';
    ctxL.fillRect(0, 0, w, h);
    const sz = Math.min(w - 28, h - 42);
    const ox = (w - sz) / 2;
    drawRgbImageToCanvas(ctxL, shDual.orbital, ox, 26, sz, sz, true);
    ctxL.fillStyle = '#e2e8f0'; ctxL.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif'; ctxL.textAlign = 'center';
    ctxL.fillText(`原子角向波函数剖面 (l=${shL}, m=${safeM})`, w / 2, 16);

    const ctxR = setupHiDPICanvas(shRightRef.current, w, h);
    const cx = w / 2, cy = h / 2 + 12, rad = Math.min(w, h) * 0.36;
    ctxR.strokeStyle = '#cbd5e1'; ctxR.lineWidth = 1;
    [0.5, 1.0].forEach((f) => { ctxR.beginPath(); ctxR.arc(cx, cy, rad * f, 0, Math.PI * 2); ctxR.stroke(); });
    ctxR.beginPath(); ctxR.moveTo(cx - rad - 10, cy); ctxR.lineTo(cx + rad + 10, cy); ctxR.moveTo(cx, cy - rad - 10); ctxR.lineTo(cx, cy + rad + 10); ctxR.stroke();
    ctxR.beginPath();
    shDual.thetaAngles.forEach((th, i) => {
      const rr = shDual.patternMag[i] * rad;
      const px = cx + rr * Math.sin(th);
      const py = cy - rr * Math.cos(th);
      if (i === 0) ctxR.moveTo(px, py); else ctxR.lineTo(px, py);
    });
    ctxR.closePath();
    ctxR.fillStyle = 'rgba(15,118,110,0.22)';
    ctxR.fill();
    ctxR.strokeStyle = '#0f766e';
    ctxR.lineWidth = 2.4;
    ctxR.stroke();
    ctxR.fillStyle = COLORS.textDark; ctxR.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif'; ctxR.textAlign = 'center';
    ctxR.fillText(`5G 天线极坐标远场方向图 |Y_${shL}^${safeM}(θ,0)|`, w / 2, 16);
  }, [active, shDual, shL, safeM, width]);

  // --- Exhibit 2: 傅里叶对偶（激光单缝衍射 ⇄ 音乐低通闷声）---
  const [slit, setSlit] = useState<number>(0.32);
  const fDual = useMemo(() => computeFourierOpticsAudio(slit), [slit]);
  const fLeftRef = useRef<HTMLCanvasElement>(null);
  const fRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'fourier' || !fLeftRef.current || !fRightRef.current) return;
    const w = fLeftRef.current.parentElement?.clientWidth || 300;
    const h = 195;
    const ctxL = setupHiDPICanvas(fLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([-1, 1], [r.left, r.right]);
    const my = linearScale([0, 1.12], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: -1, label: '左' }, { value: 0, label: '0°' }, { value: 1, label: '右' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `激光衍射条纹（缝越窄，光斑越散！宽 ${(fDual.fwhm * 100).toFixed(0)}%）`,
    });
    drawCurve(ctxL, fDual.angles, fDual.intensity, mx, my, COLORS.error, { lineWidth: 2.3 });

    const ctxR = setupHiDPICanvas(fRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const maxB = Math.max(1, ...fDual.audio.freqBandsBefore, ...fDual.audio.freqBandsAfter) * 1.15;
    const mx2 = linearScale([0, 4.8], [r2.left, r2.right]);
    const my2 = linearScale([0, maxB], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 0.4, label: '低鼓' }, { value: 1.4, label: '贝斯' }, { value: 2.4, label: '人声' }, { value: 3.4, label: '明亮' }, { value: 4.4, label: '高频' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: '音乐五频段：原声(蓝) vs 带宽受限(绿)',
    });
    const bw = Math.max(8, r2.width / 15);
    for (let b = 0; b < 5; b++) {
      const cx = mx2(b + 0.4);
      ctxR.fillStyle = 'rgba(37,99,235,0.45)';
      ctxR.fillRect(cx - bw - 1, my2(fDual.audio.freqBandsBefore[b]), bw, r2.bottom - my2(fDual.audio.freqBandsBefore[b]));
      ctxR.fillStyle = COLORS.proj;
      ctxR.fillRect(cx + 1, my2(fDual.audio.freqBandsAfter[b]), bw, r2.bottom - my2(fDual.audio.freqBandsAfter[b]));
    }
  }, [active, fDual, width]);

  // --- Exhibit 3: 循环 DFT（Wi-Fi 子载波 ⇄ 半导体 Bloch 能带）---
  const [coupling, setCoupling] = useState<number>(0.42);
  const dDual = useMemo(() => computeDftWifiBloch(coupling), [coupling]);
  const dLeftRef = useRef<HTMLCanvasElement>(null);
  const dRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'dft' || !dLeftRef.current || !dRightRef.current) return;
    const w = dLeftRef.current.parentElement?.clientWidth || 300;
    const h = 210;
    const ctxL = setupHiDPICanvas(dLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 15], [r.left, r.right]);
    const my = linearScale([0, 2.2], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 0, label: 'k=0' }, { value: 8, label: '8' }, { value: 15, label: '15' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }, { value: 2, label: '2' }],
      yLabel: 'Wi-Fi 16 路子载波增益 |H[k]|（凹陷=掉速）',
    });
    dDual.wifiSubcarriers.forEach((v, k) => {
      const px = mx(k);
      ctxL.fillStyle = v < 0.45 ? COLORS.error : COLORS.proj;
      ctxL.fillRect(px - 5, my(v), 10, r.bottom - my(v));
    });

    const ctxR = setupHiDPICanvas(dRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 40, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 15], [r2.left, r2.right]);
    const my2 = linearScale([-1.3, 1.3], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 0, label: 'k=0' }, { value: 8, label: 'π/a' }, { value: 15, label: '2π/a' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yLabel: `硅晶格 Bloch 能带 E(k)（带宽 ${dDual.bandwidth.toFixed(2)}t）`,
    });
    drawCurve(ctxR, dDual.ks, dDual.blochBand, mx2, my2, COLORS.accent, { lineWidth: 2.3 });
    dDual.blochBand.forEach((ev, k) => {
      ctxR.fillStyle = COLORS.accent;
      ctxR.beginPath(); ctxR.arc(mx2(k), my2(ev), 3.6, 0, Math.PI * 2); ctxR.fill();
    });
  }, [active, dDual, width]);

  // --- Exhibit 4: 驻波正弦基（吉他弦泛音 ⇄ 量子势阱能级）---
  const [harmN, setHarmN] = useState<number>(3);
  const swDual = useMemo(() => computeStandingWaveDual(harmN, 0.25), [harmN]);
  const swAudio = useMemo(() => synthesizePluckedHarmonic(harmN), [harmN]);
  const swLeftRef = useRef<HTMLCanvasElement>(null);
  const swRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'standing' || !swLeftRef.current || !swRightRef.current) return;
    const w = swLeftRef.current.parentElement?.clientWidth || 300;
    const h = 195;
    const ctxL = setupHiDPICanvas(swLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 1], [r.left, r.right]);
    const my = linearScale([-1.2, 1.2], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: 'L/2' }, { value: 1, label: 'L' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yLabel: `吉他第 ${harmN} 阶泛音驻波（频率 ${swDual.freqHz} Hz）`,
    });
    drawCurve(ctxL, swDual.xs, swDual.stringY, mx, my, COLORS.signal, { lineWidth: 2.5 });

    const ctxR = setupHiDPICanvas(swRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 1], [r2.left, r2.right]);
    const my2 = linearScale([0, 2.25], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: 'L/2' }, { value: 1, label: 'L' }],
      yTicks: [{ value: 0, label: '0' }, { value: 2, label: '2/L' }],
      yLabel: `量子势阱电子概率 |ψ_${harmN}|²（能量 ${swDual.energyRatio}E₁）`,
    });
    drawCurve(ctxR, swDual.xs, swDual.quantumProb, mx2, my2, COLORS.proj, { lineWidth: 2.4 });
  }, [active, swDual, harmN, width]);

  // --- Exhibit 5: 正交内积（GPS 同步峰 ⇄ 量子马吕斯偏振测量）---
  const [deg, setDeg] = useState<number>(30);
  const ipDual = useMemo(() => computeInnerProductDual(deg), [deg]);
  const ipLeftRef = useRef<HTMLCanvasElement>(null);
  const ipRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'inner' || !ipLeftRef.current || !ipRightRef.current) return;
    const w = ipLeftRef.current.parentElement?.clientWidth || 300;
    const h = 205;
    const ctxL = setupHiDPICanvas(ipLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 30], [r.left, r.right]);
    const my = linearScale([-0.2, 1.15], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 15, label: '对齐点' }, { value: 30, label: '30' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `GPS 密码本内积峰 = ${ipDual.gpsPeak.toFixed(2)}（${ipDual.snrDropDb.toFixed(1)} dB）`,
    });
    drawCurve(ctxL, ipDual.corrCurve.map((_, i) => i), ipDual.corrCurve, mx, my, COLORS.proj, { lineWidth: 2.3 });

    const ctxR = setupHiDPICanvas(ipRightRef.current, w, h);
    const cx = w / 2, cy = h / 2 + 12, rad = Math.min(w, h) * 0.34;
    ctxR.strokeStyle = '#cbd5e1'; ctxR.lineWidth = 1.2;
    ctxR.beginPath(); ctxR.arc(cx, cy, rad, 0, Math.PI * 2); ctxR.stroke();
    // |ψ_0⟩ 垂直基矢
    ctxR.strokeStyle = COLORS.signal; ctxR.lineWidth = 3;
    ctxR.beginPath(); ctxR.moveTo(cx, cy); ctxR.lineTo(cx, cy - rad); ctxR.stroke();
    // |φ_θ⟩ 检偏器方向
    const th = (deg * Math.PI) / 180;
    ctxR.strokeStyle = COLORS.accent; ctxR.lineWidth = 3;
    ctxR.beginPath(); ctxR.moveTo(cx, cy); ctxR.lineTo(cx + rad * Math.sin(th), cy - rad * Math.cos(th)); ctxR.stroke();
    ctxR.fillStyle = COLORS.textDark; ctxR.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif'; ctxR.textAlign = 'center';
    ctxR.fillText(`光子通过概率 |⟨φ_θ|ψ₀⟩|² = cos²${deg}° = ${(ipDual.quantumProb * 100).toFixed(1)}%`, w / 2, 18);
  }, [active, ipDual, deg, width]);

  // --- Exhibit 6: SVD（夜景降噪 ⇄ 电影推荐系统）---
  const [svdK, setSvdK] = useState<number>(3);
  const photoCache = useMemo(() => computeNoisyPhotoSvd(0.16, 202610, 36), []);
  const photoRes = useMemo(() => reconstructPhotoSvd(photoCache, svdK), [photoCache, svdK]);
  const movieRes = useMemo(() => computeMovieRecommenderSvd(svdK), [svdK]);

  // --- Exhibit 7: DCT（JPEG 压缩 ⇄ 绝热金属棒导热）---
  const [dctModes, setDctModes] = useState<number>(6);
  const dctDual = useMemo(() => computeDctDual(dctModes), [dctModes]);
  const dctLeftRef = useRef<HTMLCanvasElement>(null);
  const dctRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'dct' || !dctLeftRef.current || !dctRightRef.current) return;
    const w = dctLeftRef.current.parentElement?.clientWidth || 300;
    const h = 200;
    const ctxL = setupHiDPICanvas(dctLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 31], [r.left, r.right]);
    const my = linearScale([0, 1.08], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 15, label: '15' }, { value: 31, label: '31' }],
      yTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yLabel: `JPEG 扫描线（保留 ${dctDual.keepModes}/32 系数 · RMSE ${dctDual.jpegRmse.toFixed(3)}）`,
    });
    drawCurve(ctxL, dctDual.xs, dctDual.jpegOrig, mx, my, COLORS.signal, { lineWidth: 1.8, dashed: true });
    drawCurve(ctxL, dctDual.xs, dctDual.jpegRec, mx, my, COLORS.proj, { lineWidth: 2.3 });

    const ctxR = setupHiDPICanvas(dctRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 31], [r2.left, r2.right]);
    const my2 = linearScale([0, 1.08], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '绝热左端' }, { value: 15, label: '中点' }, { value: 31, label: '绝热右端' }],
      yTicks: [{ value: 0, label: '凉' }, { value: 1, label: '热' }],
      yLabel: `金属棒导热演化（扩散时间 τ = ${dctDual.tau.toFixed(3)}）`,
    });
    drawCurve(ctxR, dctDual.xs, dctDual.heatInit, mx2, my2, COLORS.signal, { lineWidth: 1.8, dashed: true });
    drawCurve(ctxR, dctDual.xs, dctDual.heatTemp, mx2, my2, COLORS.error, { lineWidth: 2.3 });
  }, [active, dctDual, width]);

  // --- Exhibit 8: 极点（KTV 啸叫 ⇄ 无人机闭环震荡）---
  const [poleR, setPoleR] = useState<number>(0.93);
  const poleDual = useMemo(() => computePolesDual(poleR), [poleR]);
  const poleLeftRef = useRef<HTMLCanvasElement>(null);
  const poleRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'poles' || !poleLeftRef.current || !poleRightRef.current) return;
    const w = poleLeftRef.current.parentElement?.clientWidth || 300;
    const h = 200;
    const ctxL = setupHiDPICanvas(poleLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 63], [r.left, r.right]);
    const my = linearScale([-3.2, 3.2], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 30, label: '30' }, { value: 63, label: '63' }],
      yTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '+2' }],
      yLabel: `KTV 冲激响应（|z|=${poleDual.poleRadius.toFixed(2)} · ${poleDual.unstable ? '啸叫发散!' : '衰减稳定'}）`,
    });
    ctxL.save();
    ctxL.beginPath();
    ctxL.rect(r.left, r.top, r.width, r.height);
    ctxL.clip();
    drawCurve(ctxL, poleDual.ns, poleDual.ktvImpulse, mx, my, poleDual.unstable ? COLORS.error : COLORS.proj, { lineWidth: 2.2 });
    ctxL.restore();

    const ctxR = setupHiDPICanvas(poleRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 63], [r2.left, r2.right]);
    const my2 = linearScale([-0.5, 2.8], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 30, label: '30' }, { value: 63, label: '63' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '目标1' }, { value: 2, label: '2' }],
      yLabel: `无人机高度阶跃（峰值 ${poleDual.maxDrone.toFixed(2)} · ${poleDual.unstable ? '失控震荡!' : '趋稳收敛'}）`,
    });
    ctxR.save();
    ctxR.beginPath();
    ctxR.rect(r2.left, r2.top, r2.width, r2.height);
    ctxR.clip();
    drawCurve(ctxR, poleDual.ns, poleDual.ns.map(() => 1), mx2, my2, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctxR, poleDual.ns, poleDual.droneStep, mx2, my2, poleDual.unstable ? COLORS.error : COLORS.accent, { lineWidth: 2.2 });
    ctxR.restore();
  }, [active, poleDual, width]);

  // --- Exhibit 9: 采样与栅瓣（电影倒转车轮 ⇄ 相控阵假目标）---
  const [nyqRatio, setNyqRatio] = useState<number>(1.35);
  const sampDual = useMemo(() => computeSamplingDual(nyqRatio), [nyqRatio]);
  const sampLeftRef = useRef<HTMLCanvasElement>(null);
  const sampRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'sampling' || !sampLeftRef.current || !sampRightRef.current) return;
    const w = sampLeftRef.current.parentElement?.clientWidth || 300;
    const h = 200;
    const ctxL = setupHiDPICanvas(sampLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 3], [r.left, r.right]);
    const my = linearScale([-1.25, 1.25], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 1.5, label: '1.5s' }, { value: 3, label: '3s' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yLabel: `时域采样（fₐ=${sampDual.fAlias.toFixed(2)} Hz · ${sampDual.isAliased ? '混叠倒转!' : '无混叠'}）`,
    });
    drawCurve(ctxL, sampDual.ts, sampDual.trueWave, mx, my, COLORS.signal, { lineWidth: 1.7, dashed: true });
    drawCurve(ctxL, sampDual.ts, sampDual.aliasWave, mx, my, sampDual.isAliased ? COLORS.error : COLORS.proj, { lineWidth: 2.2 });
    sampDual.sampleTs.forEach((t, i) => {
      ctxL.fillStyle = '#0f172a';
      ctxL.beginPath();
      ctxL.arc(mx(t), my(sampDual.sampleYs[i]), 3.8, 0, Math.PI * 2);
      ctxL.fill();
    });

    const ctxR = setupHiDPICanvas(sampRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([-90, 90], [r2.left, r2.right]);
    const my2 = linearScale([0, 1.12], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: -90, label: '-90°' }, { value: 0, label: '0°' }, { value: 20, label: '主20°' }, { value: 90, label: '+90°' }],
      yTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yLabel: `相控阵方向图（d=${sampDual.dOverLambda.toFixed(2)}λ · 假瓣${(sampDual.gratingPeak * 100).toFixed(0)}%）`,
    });
    drawCurve(ctxR, sampDual.anglesDeg, sampDual.arrayFactor, mx2, my2, sampDual.gratingPeak > 0.7 ? COLORS.error : COLORS.proj, { lineWidth: 2.3 });
  }, [active, sampDual, width]);

  // --- Exhibit 10: 小波（心电去噪 ⇄ 地震初至波定位）---
  const [wavTh, setWavTh] = useState<number>(0.24);
  const wavDual = useMemo(() => computeWaveletDual(wavTh), [wavTh]);
  const wavLeftRef = useRef<HTMLCanvasElement>(null);
  const wavRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'wavelet' || !wavLeftRef.current || !wavRightRef.current) return;
    const w = wavLeftRef.current.parentElement?.clientWidth || 300;
    const h = 200;
    const ctxL = setupHiDPICanvas(wavLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 63], [r.left, r.right]);
    const my = linearScale([-0.8, 2.05], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 12, label: 'R1' }, { value: 32, label: 'R2' }, { value: 52, label: 'R3' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1.5, label: '1.5' }],
      yLabel: `心电图（SNR ${wavDual.ecgSnrIn.toFixed(1)} → ${wavDual.ecgSnrOut.toFixed(1)} dB）`,
    });
    drawCurve(ctxL, wavDual.xs, wavDual.ecgNoisy, mx, my, 'rgba(100,116,139,0.55)', { lineWidth: 1.4 });
    drawCurve(ctxL, wavDual.xs, wavDual.ecgDenoised, mx, my, COLORS.proj, { lineWidth: 2.3 });

    const ctxR = setupHiDPICanvas(wavRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 63], [r2.left, r2.right]);
    const my2 = linearScale([-1.75, 1.75], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 26, label: '初至' }, { value: 63, label: '63' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yLabel: `地震波形（SNR ${wavDual.quakeSnrIn.toFixed(1)} → ${wavDual.quakeSnrOut.toFixed(1)} dB）`,
    });
    drawCurve(ctxR, wavDual.xs, wavDual.quakeNoisy, mx2, my2, 'rgba(100,116,139,0.55)', { lineWidth: 1.4 });
    drawCurve(ctxR, wavDual.xs, wavDual.quakeDenoised, mx2, my2, COLORS.accent, { lineWidth: 2.3 });
  }, [active, wavDual, width]);

  // --- Exhibit 11: 压缩感知（MRI 加速 ⇄ 黑洞射电星空）---
  const [csPct, setCsPct] = useState<number>(45);
  const csDual = useMemo(() => computeSparseCsDual(csPct), [csPct]);
  const csLeftRef = useRef<HTMLCanvasElement>(null);
  const csRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (active !== 'sparse' || !csLeftRef.current || !csRightRef.current) return;
    const w = csLeftRef.current.parentElement?.clientWidth || 300;
    const h = 200;
    const ctxL = setupHiDPICanvas(csLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx = linearScale([0, 63], [r.left, r.right]);
    const my = linearScale([-0.3, 1.2], [r.bottom, r.top]);
    drawGridAndAxes(ctxL, r, mx, my, {
      xTicks: [{ value: 10, label: '10' }, { value: 32, label: '32' }, { value: 53, label: '53' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `MRI（填零RMSE ${csDual.mriZeroRmse.toFixed(2)} → L¹ ${csDual.mriL1Rmse.toFixed(2)}）`,
    });
    drawCurve(ctxL, csDual.xs, csDual.mriZero, mx, my, 'rgba(220,38,38,0.55)', { lineWidth: 1.5, dashed: true });
    drawCurve(ctxL, csDual.xs, csDual.mriClean, mx, my, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctxL, csDual.xs, csDual.mriL1, mx, my, COLORS.proj, { lineWidth: 2.3 });

    const ctxR = setupHiDPICanvas(csRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 38, r: 14, t: 28, b: 26 });
    const mx2 = linearScale([0, 63], [r2.left, r2.right]);
    const my2 = linearScale([-0.3, 1.2], [r2.bottom, r2.top]);
    drawGridAndAxes(ctxR, r2, mx2, my2, {
      xTicks: [{ value: 15, label: '源1' }, { value: 34, label: '源2' }, { value: 49, label: '源3' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `射电星空（填零 ${csDual.radioZeroRmse.toFixed(2)} → L¹ ${csDual.radioL1Rmse.toFixed(2)}）`,
    });
    drawCurve(ctxR, csDual.xs, csDual.radioZero, mx2, my2, 'rgba(220,38,38,0.55)', { lineWidth: 1.5, dashed: true });
    drawCurve(ctxR, csDual.xs, csDual.radioClean, mx2, my2, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctxR, csDual.xs, csDual.radioL1, mx2, my2, COLORS.accent, { lineWidth: 2.3 });
  }, [active, csDual, width]);

  const activeMeta = EXHIBITS.find((e) => e.id === active) ?? EXHIBITS[0];

  return (
    <div className="chapter-container">
      <header className="global-header">
        <div className="hero-meta-row">
          <span className="meta-chip purple"><Zap size={12} style={{ verticalAlign: -2, marginRight: 3 }} />跨学科共基震撼馆</span>
          <span className="meta-chip green">12 组完全不同领域的双生世界</span>
        </div>
        <h1>同一个基函数，拉动一个旋钮，两个世界同步变！</h1>
        <p>
          为什么把这本教材叫「<strong>从基函数出发的跨学科方法论</strong>」？
          因为天线、原子、音乐、激光、Wi-Fi、芯片、吉他、无人机、雷达、心电、地震、MRI、射电星空、推荐算法与量子力学，
          撕掉名词外壳后，底层跑的竟然是<strong>同一段数学代码</strong>。亲手拉动下面每组里的唯一旋钮试试！
        </p>
      </header>

      <div className="theater-tabs">
        {EXHIBITS.map((ex) => (
          <button
            key={ex.id}
            type="button"
            className={`theater-tab-btn ${active === ex.id ? 'active' : ''}`}
            onClick={() => setActive(ex.id)}
          >
            <span className="theater-tab-label">{ex.label}</span>
            <span className="theater-tab-sub">共基：{ex.basisName}</span>
          </button>
        ))}
      </div>

      <div className="lab-card capstone-card" ref={wrapRef} id="cross-domain-theater-stage">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge capstone-badge">共基：{activeMeta.basisName}</span>
            <h4 className="lab-title">{activeMeta.label}</h4>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {activeMeta.chapters.map((cid) => (
              <button key={cid} type="button" className="lab-btn" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => onNavigateChapter(cid)}>
                精读 {cid} <ArrowRight size={12} />
              </button>
            ))}
            {active === 'sh' && (
              <button type="button" className="lab-btn primary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => onNavigateAnchor('U07', 'u07-atom-radiation')}>
                去 U07 看电子为何不辐射
              </button>
            )}
          </div>
        </div>

        <div className="lab-body">
          {active === 'sh' && (
            <>
              <div className="formula-bar">
                <MathTex tex={`-\\nabla_{\\Omega}^2 Y_{${shL}}^{${safeM}}(\\theta,\\phi) = ${shL * (shL + 1)}\\,Y_{${shL}}^{${safeM}}(\\theta,\\phi)`} />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>左右两幅图调用的是<strong>同一个 <code>realSphericalHarmonic(l, m, θ, φ)</code> 函数</strong>！</span>
              </div>
              <div className="lab-controls">
                <div className="slider-control"><div className="slider-label"><span>角动量 / 波瓣阶数 l</span><span className="slider-value">{shL}</span></div><input type="range" className="styled-range" aria-label="角动量或波瓣阶数 l" min={0} max={4} step={1} value={shL} onChange={(e) => setShL(parseInt(e.target.value, 10))} /></div>
                <div className="slider-control"><div className="slider-label"><span>方位次数 m（−l..+l）</span><span className="slider-value">{safeM}</span></div><input type="range" className="styled-range" aria-label="方位次数 m" min={-shL} max={shL} step={1} value={safeM} onChange={(e) => setShM(parseInt(e.target.value, 10))} /></div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">量子化学 · 电子云轨道</span><div className="canvas-frame" style={{ padding: 0, overflow: 'hidden', background: '#090f1d' }}><canvas ref={shLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">无线通信 · 5G 天线辐射图</span><div className="canvas-frame"><canvas ref={shRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>元素周期表里 s(1)、p(3)、d(5)、f(7) 的轨道花瓣，和 5G 基站天线的波束瓣图，根本就是同一份球对称群 <MathTex tex="\mathrm{SO}(3)" /> 送出的「身份证模板」！</div>
            </>
          )}

          {active === 'fourier' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\Delta x\cdot\Delta k \ge \tfrac{1}{2}\quad\Longleftrightarrow\quad \Delta t\cdot\Delta\omega \ge \tfrac{1}{2}" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>缝越窄 ↔ 时间窗越窄 ↔ 频谱越糊开 / 高音越切光！</span>
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}><div className="slider-label"><span>共同旋钮：光学狭缝宽度 / 音频通带宽度</span><span className="slider-value">{(slit * 100).toFixed(0)}%</span></div><input type="range" className="styled-range" aria-label="光学狭缝宽度与音频通带宽度" min={0.15} max={1.0} step={0.03} value={slit} onChange={(e) => setSlit(parseFloat(e.target.value))} /></div>
              </div>
              <AudioABPlayer sampleRate={fDual.audio.sampleRate} before={fDual.audio.before} after={fDual.audio.after} beforeLabel="听原声（全带宽）" afterLabel="听受限带宽后效果" summary="把旋钮拉到 20%，左边激光光斑轰然炸开，右边音乐瞬间变闷！" />
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">波动光学 · 激光单缝衍射</span><div className="canvas-frame"><canvas ref={fLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">数字音频 · FFT 低通滤波</span><div className="canvas-frame"><canvas ref={fRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>透镜背后看到的夫琅禾费衍射图样，数学上就是狭缝形状的傅里叶变换；耳机里切掉高频变闷的声音，背后也是同一条不确定性对偶律！</div>
            </>
          )}

          {active === 'dft' && (
            <>
              <div className="formula-bar">
                <MathTex tex="H[k] = \sum_{n=0}^{N-1} h[n]\,\mathrm{e}^{-\mathrm{j}2\pi kn/N}\quad\Longleftrightarrow\quad E(k) = -2t\cos(ka)" />
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}><div className="slider-label"><span>共同旋钮：多径回声强度 / 晶格跃迁耦合 t</span><span className="slider-value">{coupling.toFixed(2)}</span></div><input type="range" className="styled-range" aria-label="多径回声强度与晶格跃迁耦合" min={0.05} max={0.65} step={0.03} value={coupling} onChange={(e) => setCoupling(parseFloat(e.target.value))} /></div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">无线通信 · Wi-Fi 16 子载波</span><div className="canvas-frame"><canvas ref={dLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">半导体物理 · 硅晶体 Bloch 能带</span><div className="canvas-frame"><canvas ref={dRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>房间墙面造成的周期回声矩阵，和硅片里排列整齐的原子晶格哈密顿量，都是<strong>循环对称矩阵</strong>——同一个 DFT 瞬间把两者都对角化成了一根根独立频道（子载波 / 能带）！</div>
            </>
          )}

          {active === 'standing' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\varphi_n(x) = \sin\!\left(\frac{n\pi x}{L}\right),\qquad n=1,2,3,\dots" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>两端钉死这一个边界条件，同时造出了<strong>音乐音阶</strong>和<strong>量子能级</strong>！</span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" className={`seg-btn ${harmN === n ? 'active' : ''}`} onClick={() => setHarmN(n)}>
                      第 {n} 阶（{n * 220} Hz / {n * n}E₁）
                    </button>
                  ))}
                </div>
              </div>
              <AudioABPlayer sampleRate={swAudio.sampleRate} before={swAudio.base} after={swAudio.harmonic} beforeLabel="听基频 (220 Hz)" afterLabel={`听第 ${harmN} 阶泛音 (${swDual.freqHz} Hz)`} summary="点击直接听琴弦第 n 个本征模的音高！" />
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">经典声学 · 吉他弦驻波</span><div className="canvas-frame"><canvas ref={swLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">量子力学 · 一维无限深势阱</span><div className="canvas-frame"><canvas ref={swRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>量子力学最神秘的「能量为什么是一份一份量子化的？」，本质和吉他弦为什么只能弹出整数倍泛音一模一样：边界钉死了，中间只能塞下整数个半波长！</div>
            </>
          )}

          {active === 'inner' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\mathrm{SNR}\propto |\langle s,\varphi_\theta\rangle|^2\quad\Longleftrightarrow\quad P(\text{通过}) = |\langle\varphi_\theta|\psi_0\rangle|^2 = \cos^2\theta" />
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}><div className="slider-label"><span>共同旋钮：模板 / 偏振片失准夹角 θ</span><span className="slider-value">{deg}°</span></div><input type="range" className="styled-range" aria-label="模板或偏振片失准夹角 θ" min={0} max={90} step={2} value={deg} onChange={(e) => setDeg(parseInt(e.target.value, 10))} /></div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">卫星导航 · GPS 匹配相关峰</span><div className="canvas-frame"><canvas ref={ipLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">量子测量 · 光子马吕斯定律</span><div className="canvas-frame"><canvas ref={ipRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>手机从太空噪声里捞出 GPS 卫星信号，和量子实验里测量一只光子能不能穿过偏振片，在希尔伯特空间里写的是同一行代码：<strong>求两个矢量的内积！</strong></div>
            </>
          )}

          {active === 'svd' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\boldsymbol{A} = \sum_{k=1}^{K} \sigma_k\,\boldsymbol{u}_k\boldsymbol{v}_k^{\mathrm{T}}" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>哪怕没有任何对称性，SVD 照样把「真结构」和「噪声」劈成两半！</span>
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}><div className="slider-label"><span>共同旋钮：保留主奇异值秩 K</span><span className="slider-value">{svdK}（电影推荐 MAE={movieRes.mae.toFixed(2)}）</span></div><input type="range" className="styled-range" aria-label="保留主奇异值秩 K" min={1} max={6} step={1} value={svdK} onChange={(e) => setSvdK(parseInt(e.target.value, 10))} /></div>
              </div>
              <div className="grid-2" style={{ alignItems: 'start' }}>
                <div className="twin-world-card">
                  <span className="twin-badge">计算摄影 · 夜景照片低秩降噪</span>
                  <ImageCompareCurtain before={photoRes.noisy} after={photoRes.denoised} beforeLabel={`噪点原图 (${photoRes.noisyPsnr.toFixed(1)} dB)`} afterLabel={`SVD K=${svdK} (${photoRes.denoisedPsnr.toFixed(1)} dB)`} height={224} diffGain={4} />
                </div>
                <div className="twin-world-card">
                  <span className="twin-badge teal">互联网 AI · 电影评分矩阵补全</span>
                  <div className="comparison-table-wrap" style={{ margin: 0, overflowX: 'auto' }}>
                    <table className="comparison-table" style={{ fontSize: 11.5 }}>
                      <thead><tr><th>用户</th>{movieRes.movies.map((m) => <th key={m} style={{ padding: '4px 5px' }}>{m.slice(0, 2)}</th>)}</tr></thead>
                      <tbody>
                        {movieRes.users.map((u, ri) => (
                          <tr key={u}>
                            <td style={{ padding: '4px 6px', whiteSpace: 'nowrap' }}>{u}</td>
                            {movieRes.predRatings[ri].map((val, ci) => {
                              const hot = val >= 4.0;
                              return (
                                <td key={ci} style={{ padding: '4px 5px', textAlign: 'center', fontWeight: hot ? 700 : 400, background: hot ? 'rgba(15,118,110,0.14)' : undefined, color: hot ? '#0f766e' : undefined }}>
                                  {val.toFixed(1)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="hint-text" style={{ marginTop: 6 }}>绿色高分代表自动挖掘出的真实题材偏好（拉到 K=3 最贴合 3 类潜在口味！）</div>
                </div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>一张照片是「行×列像素亮度矩阵」，一个视频网站是「用户×电影评分矩阵」——SVD 压根不在乎里面装的是光子还是人情世故，只看哪几个方向奇异值最大！</div>
            </>
          )}

          {active === 'dct' && (
            <>
              <div className="formula-bar">
                <MathTex tex="c_k = \alpha_k\sum_{n=0}^{N-1} x[n]\cos\!\frac{\pi(n+\tfrac{1}{2})k}{N}\quad\Longleftrightarrow\quad T(x,t)=\sum_k c_k\mathrm{e}^{-k^2\tau}\cos(kx)" />
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}>
                  <div className="slider-label"><span>共同旋钮：保留低频余弦模式数 K（右图同步冷却）</span><span className="slider-value">K = {dctDual.keepModes}（{dctDual.keptPct.toFixed(0)}%）</span></div>
                  <input type="range" className="styled-range" aria-label="保留低频余弦模式数 K" min={1} max={16} step={1} value={dctModes} onChange={(e) => setDctModes(parseInt(e.target.value, 10))} />
                </div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">图像压缩 · JPEG 亮度扫描线</span><div className="canvas-frame"><canvas ref={dctLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">热力学 · 绝热金属棒导热冷却</span><div className="canvas-frame"><canvas ref={dctRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>图像分块不想出现接缝振铃，金属棒两端不漏热（法向斜率为零）——两边都在做<strong>偶对称镜面延拓</strong>，自然长出同一套余弦 DCT 基！往左拉滑块，图片变糊的过程和金属棒散热抹平的过程一模一样。</div>
            </>
          )}

          {active === 'poles' && (
            <>
              <div className="formula-bar">
                <MathTex tex="z = r\,\mathrm{e}^{\pm\mathrm{j}\omega},\qquad |r|<1\;\text{衰减}\;\big|\;|r|>1\;\text{指数炸裂}" />
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}>
                  <div className="slider-label"><span>共同旋钮：复平面极点半径 |z|</span><span className="slider-value">{poleDual.poleRadius.toFixed(2)} {poleDual.unstable ? '（越过单位圆！）' : '（单位圆内）'}</span></div>
                  <input type="range" className="styled-range" aria-label="复平面极点半径" min={0.7} max={1.06} step={0.01} value={poleR} onChange={(e) => setPoleR(parseFloat(e.target.value))} />
                </div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">现场声学 · KTV 反馈啸叫</span><div className="canvas-frame"><canvas ref={poleLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">自动控制 · 无人机定高阶跃</span><div className="canvas-frame"><canvas ref={poleRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>话筒对着音箱发出刺耳啸叫，和无人机 PID 参数调激进后的剧烈翻滚，在数学上都是同一对共轭极点跨过了单位圆边界 <MathTex tex="|z|=1" />！</div>
            </>
          )}

          {active === 'sampling' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\alpha = \frac{f_0}{f_{\mathrm{s}}/2} = \frac{d}{\lambda/2}\qquad(\alpha>1\;\Longrightarrow\;\text{混叠 / 栅瓣!})" />
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}>
                  <div className="slider-label"><span>共同旋钮：超越 Nyquist 的采样比例 α</span><span className="slider-value">α = {sampDual.alpha.toFixed(2)} {sampDual.isAliased ? '（欠采样！）' : '（安全）'}</span></div>
                  <input type="range" className="styled-range" aria-label="超越 Nyquist 的采样比例" min={0.4} max={1.8} step={0.05} value={nyqRatio} onChange={(e) => setNyqRatio(parseFloat(e.target.value))} />
                </div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">时间采样 · 电影倒转车轮</span><div className="canvas-frame"><canvas ref={sampLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">空间采样 · 相控阵雷达假目标</span><div className="canvas-frame"><canvas ref={sampRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>电影里往前飙的汽车轮子看起来在倒转，和相控阵雷达在 {sampDual.gratingAngleDeg}° 凭空扫出一个假目标，竟然是同一个采样定理在“时间轴”与“空间轴”上的双胞胎！</div>
            </>
          )}

          {active === 'wavelet' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\hat{w}_{j,k} = \mathrm{sgn}(w_{j,k})\max(|w_{j,k}|-\tau,\,0)" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>同样把散落的噪声系数砍掉，尖峰能量却牢牢留在几个小波砖里！</span>
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}>
                  <div className="slider-label"><span>共同旋钮：Haar 小波软阈值 τ</span><span className="slider-value">τ = {wavTh.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" aria-label="Haar 小波软阈值" min={0} max={0.65} step={0.02} value={wavTh} onChange={(e) => setWavTh(parseFloat(e.target.value))} />
                </div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">生物医学 · 心电图 R 波去噪</span><div className="canvas-frame"><canvas ref={wavLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">地球物理 · 地震初至波定位</span><div className="canvas-frame"><canvas ref={wavRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>医生要保住心脏一闪而过的尖锐 R 波，地震台要掐准地壳第一声剧震——傅里叶会把突变抹匀，而局部化的 Haar 小波基用同一个阈值就能把两边噪声同时剃干净！</div>
            </>
          )}

          {active === 'sparse' && (
            <>
              <div className="formula-bar">
                <MathTex tex="\min_{\boldsymbol{x}\ge 0}\;\|\boldsymbol{F}_\Omega\boldsymbol{x}-\boldsymbol{y}\|_2^2 + \lambda\|\boldsymbol{x}\|_1" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>同一个共轭对称频域掩码，只采 {csDual.actualPct.toFixed(0)}% 频率点！</span>
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}>
                  <div className="slider-label"><span>共同旋钮：频域采样比例（越低扫描越快）</span><span className="slider-value">{csDual.sampledCount}/64（{csDual.actualPct.toFixed(0)}%）</span></div>
                  <input type="range" className="styled-range" aria-label="频域采样比例" min={25} max={90} step={5} value={csPct} onChange={(e) => setCsPct(parseInt(e.target.value, 10))} />
                </div>
              </div>
              <div className="grid-2">
                <div className="twin-world-card"><span className="twin-badge">医疗影像 · MRI 欠采样加速（绿=L¹ 红虚=填零）</span><div className="canvas-frame"><canvas ref={csLeftRef} style={{ display: 'block' }} /></div></div>
                <div className="twin-world-card"><span className="twin-badge teal">天文观测 · 射电望远镜稀疏成像</span><div className="canvas-frame"><canvas ref={csRightRef} style={{ display: 'block' }} /></div></div>
              </div>
              <div className="shock-callout"><strong>震撼同构：</strong>医院想让 MRI 核磁共振少躺一半时间，天文学家想用几台零散射电望远镜给黑洞拍照——两边都是“只测了部分傅里叶频率”。加上「世界本来稀疏」这条 L¹ 先验，同一段 ISTA 迭代就把两张清晰峰图同时救回来了！</div>
            </>
          )}

          {active === 'quantum' && <QuantumCollapseDividerLab />}
        </div>
      </div>
    </div>
  );
};
