import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Brain, Pause, Play, Shuffle } from 'lucide-react';
import {
  CNN_KERNELS,
  inspectGnnNodeStep,
  runCnnPipeline64,
  runGnnLayers,
  runTransformerDemo,
  trainAndInspectMlp,
  type ActivationName,
  type DatasetName,
  type SentenceContext,
} from '../../math/aiGeometryLab';
import { type SceneName } from '../../math/mediaLab';
import { COLORS, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { drawRgbImageToCanvas } from '../../viz/MediaCompare';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';
import {
  CnnMicroscopePanel,
  GnnMessageXrayPanel,
  MLP_STEP_INFO,
  MlpStepXrayPanel,
  TransformerAttnXrayPanel,
} from './AiStepXrayPanels';
import { DiffusionSpectralLabPanel, HippoMambaLabPanel } from './AiFrontierPanels';

interface AiGeometrySuperLabViewProps {
  onNavigateChapter: (id: string) => void;
}

type StageTab = 'mlp' | 'cnn' | 'gnn' | 'transformer' | 'mamba' | 'diffusion';

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export const AiGeometrySuperLabView: React.FC<AiGeometrySuperLabViewProps> = ({
  onNavigateChapter,
}) => {
  const [tab, setTab] = useState<StageTab>('mlp');
  const wrapRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  // ==================== 1. MLP 深度非线性几何剧场 ====================
  const [dataset, setDataset] = useState<DatasetName>('circles');
  const [activation, setActivation] = useState<ActivationName>('tanh');
  const [seed, setSeed] = useState<number>(202617);
  const [morphT, setMorphT] = useState<number>(2.0);
  const [playingMlp, setPlayingMlp] = useState<boolean>(false);
  const [probeIdx, setProbeIdx] = useState<number>(0);
  const [showBasisLines, setShowBasisLines] = useState<boolean>(true);

  const mlp = useMemo(() => trainAndInspectMlp(dataset, activation, seed), [dataset, activation, seed]);
  const safeProbeIdx = Math.min(mlp.points.length - 1, Math.max(0, probeIdx));
  const mlpLeftRef = useRef<HTMLCanvasElement>(null);
  const mlpRightRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!playingMlp || tab !== 'mlp') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (now - last >= 33) {
        const dt = (now - last) / 1000;
        last = now;
        setMorphT((prev) => {
          const nxt = prev + dt * 0.65;
          if (nxt >= 5.0) {
            setPlayingMlp(false);
            return 5.0;
          }
          return nxt;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playingMlp, tab]);

  useEffect(() => {
    if (tab !== 'mlp' || !mlpLeftRef.current || !mlpRightRef.current) return;
    const w = mlpLeftRef.current.parentElement?.clientWidth || 320;
    const h = 278;

    const seg = Math.min(4, Math.floor(morphT));
    const u = morphT - seg;
    // 缓动让变形丝滑
    const ease = u * u * (3 - 2 * u);

    // 左侧：橡皮膜坐标网格 + 数据点连续几何变形
    const ctxL = setupHiDPICanvas(mlpLeftRef.current, w, h);
    const r = makeRect(w, h, { l: 26, r: 22, t: 30, b: 24 });
    const mx = linearScale([-1.25, 1.25], [r.left, r.right]);
    const my = linearScale([-1.25, 1.25], [r.bottom, r.top]);
    ctxL.fillStyle = '#0f172a';
    ctxL.fillRect(0, 0, w, h);

    // 背景网格变形（在 stage0..4 最直观，stage5 淡出以凸显 1D 阈值）
    const gridAlpha = morphT > 4 ? Math.max(0.08, 0.35 * (5 - morphT)) : 0.35;
    ctxL.save();
    ctxL.beginPath(); ctxL.rect(r.left, r.top, r.width, r.height); ctxL.clip();
    ctxL.strokeStyle = `rgba(148,163,184,${gridAlpha})`;
    ctxL.lineWidth = 1;
    const gA = mlp.gridLines[seg];
    const gB = mlp.gridLines[seg + 1];
    for (let li = 0; li < gA.length; li++) {
      ctxL.beginPath();
      for (let pi = 0; pi < gA[li].length; pi++) {
        const px = mx(lerp(gA[li][pi][0], gB[li][pi][0], ease));
        const py = my(lerp(gA[li][pi][1], gB[li][pi][1], ease));
        if (pi === 0) ctxL.moveTo(px, py); else ctxL.lineTo(px, py);
      }
      ctxL.stroke();
    }

    // 在 2D 瓶颈 (stage4) 画真实线性决策直线，在一维 (stage5) 画垂直阈值 x=0
    if (morphT >= 3.7 && morphT <= 4.35 && mlp.bottleLine) {
      const [[x0, y0], [x1, y1]] = mlp.bottleLine;
      ctxL.strokeStyle = '#fde047';
      ctxL.lineWidth = 2.4;
      ctxL.setLineDash([6, 4]);
      ctxL.beginPath(); ctxL.moveTo(mx(x0), my(y0)); ctxL.lineTo(mx(x1), my(y1)); ctxL.stroke();
      ctxL.setLineDash([]);
    }
    if (morphT > 4.35) {
      ctxL.strokeStyle = '#fde047';
      ctxL.lineWidth = 2.6;
      ctxL.setLineDash([6, 4]);
      ctxL.beginPath(); ctxL.moveTo(mx(0), r.top); ctxL.lineTo(mx(0), r.bottom); ctxL.stroke();
      ctxL.setLineDash([]);
    }

    // 数据点 + ★ 探针点光环
    const pA = mlp.stages[seg];
    const pB = mlp.stages[seg + 1];
    for (let i = 0; i < mlp.points.length; i++) {
      const px = mx(lerp(pA[i][0], pB[i][0], ease));
      const py = my(lerp(pA[i][1], pB[i][1], ease));
      const isProbe = i === safeProbeIdx;
      ctxL.fillStyle = mlp.points[i].label === 0 ? '#38bdf8' : '#fb7185';
      ctxL.beginPath(); ctxL.arc(px, py, isProbe ? 6.8 : 4.2, 0, Math.PI * 2); ctxL.fill();
      ctxL.strokeStyle = isProbe ? '#facc15' : '#0f172a';
      ctxL.lineWidth = isProbe ? 2.6 : 0.8;
      ctxL.stroke();
    }
    ctxL.restore();

    ctxL.fillStyle = '#e2e8f0';
    ctxL.font = 'bold 11.2px "Inter", "PingFang SC", sans-serif';
    ctxL.textAlign = 'center';
    const stageIdx = Math.min(5, Math.round(morphT));
    ctxL.fillText(`t=${morphT.toFixed(2)} · ${MLP_STEP_INFO[stageIdx].short}`, w / 2, 18);

    // 右侧：低维直线投影回输入空间的弯曲决策边界 + 8 条学习到的基函数投影线
    const ctxR = setupHiDPICanvas(mlpRightRef.current, w, h);
    const r2 = makeRect(w, h, { l: 26, r: 22, t: 30, b: 24 });
    const size = Math.min(r2.width, r2.height);
    const ox = r2.left + (r2.width - size) / 2;
    const oy = r2.top + (r2.height - size) / 2;
    const dSize = mlp.decisionGrid.size;
    const cell = size / dSize;

    for (let row = 0; row < dSize; row++) {
      for (let col = 0; col < dSize; col++) {
        const prob = mlp.decisionGrid.probs[row * dSize + col];
        const red = Math.round(lerp(28, 225, prob));
        const green = Math.round(lerp(132, 72, Math.abs(prob - 0.5) * 2) * 0.65 + lerp(60, 42, prob));
        const blue = Math.round(lerp(220, 68, prob));
        ctxR.fillStyle = `rgba(${red},${green},${blue},0.55)`;
        ctxR.fillRect(ox + col * cell, oy + row * cell, cell + 0.6, cell + 0.6);
      }
    }

    const mxR = linearScale([-mlp.decisionGrid.bound, mlp.decisionGrid.bound], [ox, ox + size]);
    const myR = linearScale([-mlp.decisionGrid.bound, mlp.decisionGrid.bound], [oy + size, oy]);

    if (showBasisLines) {
      ctxR.save();
      ctxR.beginPath(); ctxR.rect(ox, oy, size, size); ctxR.clip();
      ctxR.strokeStyle = 'rgba(255,255,255,0.58)';
      ctxR.lineWidth = 1.05;
      ctxR.setLineDash([4, 3]);
      for (const [[x0, y0], [x1, y1]] of mlp.layer1Lines) {
        ctxR.beginPath(); ctxR.moveTo(mxR(x0), myR(y0)); ctxR.lineTo(mxR(x1), myR(y1)); ctxR.stroke();
      }
      ctxR.setLineDash([]);
      ctxR.restore();
    }

    ctxR.strokeStyle = '#94a3b8';
    ctxR.strokeRect(ox, oy, size, size);

    mlp.points.forEach((pt, idx) => {
      const isProbe = idx === safeProbeIdx;
      ctxR.fillStyle = pt.label === 0 ? '#0284c7' : '#e11d48';
      ctxR.beginPath(); ctxR.arc(mxR(pt.x), myR(pt.y), isProbe ? 6.8 : 4.0, 0, Math.PI * 2); ctxR.fill();
      ctxR.strokeStyle = isProbe ? '#facc15' : '#ffffff';
      ctxR.lineWidth = isProbe ? 2.6 : 1.0;
      ctxR.stroke();
    });
    ctxR.fillStyle = COLORS.textDark;
    ctxR.font = 'bold 11.2px "Inter", "PingFang SC", sans-serif';
    ctxR.textAlign = 'center';
    ctxR.fillText(`输入空间边界（点任意圆点跟踪 P）· ${(mlp.accuracy * 100).toFixed(1)}%`, w / 2, 18);
  }, [tab, mlp, morphT, width, safeProbeIdx, showBasisLines]);

  // ==================== 2. CNN 透视镜 ====================
  const [cnnScene, setCnnScene] = useState<SceneName>('citySunset');
  const [kernelIdx, setKernelIdx] = useState<number>(1);
  const [reluOn, setReluOn] = useState<boolean>(true);
  const [shiftX, setShiftX] = useState<number>(0);
  const [cnnProbe, setCnnProbe] = useState<{ x: number; y: number }>({ x: 24, y: 28 });
  const cnn = useMemo(
    () => runCnnPipeline64(cnnScene, kernelIdx, reluOn, shiftX, cnnProbe.x, cnnProbe.y),
    [cnnScene, kernelIdx, reluOn, shiftX, cnnProbe],
  );
  const cInRef = useRef<HTMLCanvasElement>(null);
  const cConvRef = useRef<HTMLCanvasElement>(null);
  const cPoolRef = useRef<HTMLCanvasElement>(null);
  const cVecRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (tab !== 'cnn') return;
    const drawImg = (c: HTMLCanvasElement | null, img: typeof cnn.shiftedInput, title: string, drawProbe = false, probeKind: 'box' | 'dot' = 'box') => {
      if (!c) return;
      const w = c.parentElement?.clientWidth || 180;
      const h = 176;
      const ctx = setupHiDPICanvas(c, w, h);
      const sz = Math.min(w - 20, h - 32);
      const ox = (w - sz) / 2;
      ctx.fillStyle = COLORS.textDark; ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 16);
      drawRgbImageToCanvas(ctx, img, ox, 24, sz, sz, false);
      ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(ox, 24, sz, sz);
      if (drawProbe) {
        const sc = sz / img.width;
        if (probeKind === 'box') {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
          ctx.strokeRect(ox + (cnn.microscope.probeX - 1) * sc, 24 + (cnn.microscope.probeY - 1) * sc, 3 * sc, 3 * sc);
        } else {
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(ox + (cnn.microscope.probeX + 0.5) * sc, 24 + (cnn.microscope.probeY + 0.5) * sc, 3.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    };
    drawImg(cInRef.current, cnn.shiftedInput, `输入 64×64（点图挪黄框 · 平移 ${shiftX} px）`, true, 'box');
    drawImg(cConvRef.current, cnn.convMap, `3×3 ${CNN_KERNELS[kernelIdx].name}${reluOn ? ' + ReLU' : ' (线性)'}`, true, 'dot');
    drawImg(cPoolRef.current, cnn.pool16Map, '2 次 2×2 MaxPool → 16×16', false);

    if (cVecRef.current) {
      const h = 112;
      const ctx = setupHiDPICanvas(cVecRef.current, width, h);
      const r = makeRect(width, h, { l: 42, r: 16, t: 24, b: 22 });
      const maxV = Math.max(0.5, ...cnn.semanticVec4) * 1.18;
      const mx = linearScale([0, 3.8], [r.left, r.right]);
      const my = linearScale([0, maxV], [r.bottom, r.top]);
      drawGridAndAxes(ctx, r, mx, my, {
        xTicks: CNN_KERNELS.map((k, i) => ({ value: i + 0.4, label: k.name })),
        yTicks: [{ value: 0, label: '0' }],
        yLabel: `全局池化 4D 语义指纹（向右平移输入图，这 4 根柱子几乎不动！ReLU 激活率 ${cnn.activeRatioPct.toFixed(0)}%）`,
      });
      const bw = Math.max(24, r.width / 10);
      cnn.semanticVec4.forEach((val, i) => {
        const cx = mx(i + 0.4);
        ctx.fillStyle = i === kernelIdx ? '#4f46e5' : '#0f766e';
        ctx.fillRect(cx - bw / 2, my(val), bw, r.bottom - my(val));
      });
    }
  }, [tab, cnn, kernelIdx, reluOn, shiftX, width]);

  // ==================== 3. GNN 透视镜 ====================
  const [gnnLayers, setGnnLayers] = useState<number>(2);
  const [selectedNode, setSelectedNode] = useState<number>(2);
  const gnn = useMemo(() => runGnnLayers(gnnLayers), [gnnLayers]);
  const gnnXray = useMemo(() => inspectGnnNodeStep(gnnLayers, selectedNode), [gnnLayers, selectedNode]);
  const gnnGraphRef = useRef<HTMLCanvasElement>(null);
  const gnnEmbRef = useRef<HTMLCanvasElement>(null);
  const gnnSpecRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (tab !== 'gnn' || !gnnGraphRef.current || !gnnEmbRef.current || !gnnSpecRef.current) return;
    const w = gnnGraphRef.current.parentElement?.clientWidth || 300;
    const h = 235;

    // 左：社区图结构（点击高亮邻居）
    const ctxG = setupHiDPICanvas(gnnGraphRef.current, w, h);
    ctxG.fillStyle = COLORS.textDark; ctxG.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif'; ctxG.textAlign = 'center';
    ctxG.fillText(`12 节点双社区图（点击节点高亮邻居聚合）`, w / 2, 18);
    const padX = 24, padTop = 30, gw = w - padX * 2, gh = h - padTop - 16;
    const posOf = (nd: typeof gnn.nodes[0]) => [padX + nd.layoutX * gw, padTop + nd.layoutY * gh] as const;
    for (const [u, v] of gnn.edges) {
      const [x1, y1] = posOf(gnn.nodes[u]);
      const [x2, y2] = posOf(gnn.nodes[v]);
      const hi = u === selectedNode || v === selectedNode;
      const isBridge = (u === 2 && v === 6) || (u === 5 && v === 9);
      ctxG.strokeStyle = hi ? '#f59e0b' : isBridge ? '#ef4444' : '#cbd5e1';
      ctxG.lineWidth = hi ? 2.6 : isBridge ? 1.8 : 1.3;
      if (isBridge && !hi) ctxG.setLineDash([4, 3]);
      ctxG.beginPath(); ctxG.moveTo(x1, y1); ctxG.lineTo(x2, y2); ctxG.stroke();
      ctxG.setLineDash([]);
    }
    gnn.nodes.forEach((nd) => {
      const [nx, ny] = posOf(nd);
      ctxG.fillStyle = nd.label === 0 ? COLORS.signal : COLORS.error;
      ctxG.beginPath(); ctxG.arc(nx, ny, nd.id === selectedNode ? 11.5 : 8.5, 0, Math.PI * 2); ctxG.fill();
      ctxG.strokeStyle = nd.id === selectedNode ? '#facc15' : '#ffffff';
      ctxG.lineWidth = nd.id === selectedNode ? 2.8 : 1.5;
      ctxG.stroke();
      ctxG.fillStyle = '#fff'; ctxG.font = 'bold 9.5px sans-serif'; ctxG.textAlign = 'center'; ctxG.textBaseline = 'middle';
      ctxG.fillText(String(nd.id), nx, ny + 0.5);
    });

    // 右：2D 特征聚类空间
    const ctxE = setupHiDPICanvas(gnnEmbRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 16, t: 30, b: 24 });
    const mx = linearScale([-1.15, 1.15], [r.left, r.right]);
    const my = linearScale([-1.05, 1.05], [r.bottom, r.top]);
    drawGridAndAxes(ctxE, r, mx, my, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 1, label: '+1' }],
      yLabel: `2D 特征空间 (L=${gnnLayers} 层 · 准确率 ${(gnn.accuracy * 100).toFixed(0)}%)`,
    });
    gnn.features.forEach(([fx, fy], i) => {
      const nd = gnn.nodes[i];
      ctxE.fillStyle = nd.label === 0 ? COLORS.signal : COLORS.error;
      ctxE.beginPath(); ctxE.arc(mx(fx), my(fy), nd.id === selectedNode ? 7.5 : 5.5, 0, Math.PI * 2); ctxE.fill();
      ctxE.strokeStyle = nd.id === selectedNode ? '#facc15' : '#fff'; ctxE.lineWidth = 1.4; ctxE.stroke();
    });

    // 下：图傅里叶谱能量柱图
    const hS = 112;
    const ctxS = setupHiDPICanvas(gnnSpecRef.current, width, hS);
    const rS = makeRect(width, hS, { l: 42, r: 28, t: 24, b: 22 });
    const maxE = Math.max(0.5, ...gnn.spectrumEnergy) * 1.12;
    const mxS = linearScale([0, 11], [rS.left, rS.right]);
    const myS = linearScale([0, maxE], [rS.bottom, rS.top]);
    drawGridAndAxes(ctxS, rS, mxS, myS, {
      xTicks: [{ value: 0, label: 'λ₀(直流)' }, { value: 1, label: 'λ₁(社区)' }, { value: 6, label: '中频' }, { value: 11, label: '高频噪声' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `图傅里叶谱能量（高频占比 ${(gnn.highFreqRatio * 100).toFixed(1)}% · 方差 ${gnn.clusterVariance.toFixed(3)}）`,
    });
    const bw = Math.max(10, (rS.width / 12) * 0.65);
    gnn.spectrumEnergy.forEach((ev, k) => {
      ctxS.fillStyle = k <= 1 ? COLORS.proj : '#94a3b8';
      ctxS.fillRect(mxS(k) - bw / 2, myS(ev), bw, rS.bottom - myS(ev));
    });
  }, [tab, gnn, gnnLayers, selectedNode, width]);

  // ==================== 4. Transformer 透视镜 ====================
  const [tfCtx, setTfCtx] = useState<SentenceContext>('tech');
  const [tfQuery, setTfQuery] = useState<number>(1);
  const [tfTemp, setTfTemp] = useState<number>(0.42);
  const [useRope, setUseRope] = useState<boolean>(true);
  const [tfStep, setTfStep] = useState<0 | 1 | 2>(2);
  const safeQ = Math.min(5, tfQuery);

  const tf = useMemo(
    () => runTransformerDemo({ context: tfCtx, queryIdx: safeQ, temp: tfTemp, useRope, layerStep: tfStep }),
    [tfCtx, safeQ, tfTemp, useRope, tfStep],
  );
  const tfAttnRef = useRef<HTMLCanvasElement>(null);
  const tfEmbRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (tab !== 'transformer' || !tfAttnRef.current || !tfEmbRef.current) return;
    const w = tfAttnRef.current.parentElement?.clientWidth || 300;
    const h = 248;

    // 左：6×6 动态注意力矩阵
    const ctxA = setupHiDPICanvas(tfAttnRef.current, w, h);
    ctxA.fillStyle = COLORS.textDark; ctxA.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif'; ctxA.textAlign = 'center';
    ctxA.fillText(`6×6 动态注意力权重 softmax(QKᵀ/τ)`, w / 2, 18);
    const padL = 52, padT = 50, sz = Math.min(w - padL - 16, h - padT - 14), cell = sz / 6;
    const ox = padL + (w - padL - 16 - sz) / 2;
    for (let i = 0; i < 6; i++) {
      ctxA.fillStyle = i === safeQ ? '#4f46e5' : COLORS.textDark;
      ctxA.font = i === safeQ ? 'bold 11px sans-serif' : '10.5px sans-serif';
      ctxA.textAlign = 'right';
      ctxA.fillText(tf.tokens[i], ox - 6, padT + i * cell + cell * 0.62);
      ctxA.textAlign = 'center';
      ctxA.fillText(tf.tokens[i], ox + i * cell + cell / 2, padT - 8);
      for (let j = 0; j < 6; j++) {
        const val = tf.attn[i][j];
        ctxA.fillStyle = `rgba(79, 70, 229, ${0.08 + val * 0.88})`;
        ctxA.fillRect(ox + j * cell, padT + i * cell, cell - 1.5, cell - 1.5);
        if (i === safeQ) {
          ctxA.strokeStyle = '#facc15'; ctxA.lineWidth = 1.6;
          ctxA.strokeRect(ox + j * cell, padT + i * cell, cell - 1.5, cell - 1.5);
        }
        ctxA.fillStyle = val > 0.45 ? '#fff' : '#1e293b';
        ctxA.font = '9.5px sans-serif';
        ctxA.fillText(val.toFixed(2), ox + j * cell + cell / 2, padT + i * cell + cell * 0.6);
      }
    }

    // 右：2D 语义流形消歧轨迹
    const ctxE = setupHiDPICanvas(tfEmbRef.current, w, h);
    const r = makeRect(w, h, { l: 38, r: 16, t: 30, b: 24 });
    const mx = linearScale([-1.05, 1.05], [r.left, r.right]);
    const my = linearScale([-1.05, 1.05], [r.bottom, r.top]);
    drawGridAndAxes(ctxE, r, mx, my, {
      xTicks: [{ value: -0.8, label: '水果簇' }, { value: 0, label: '0' }, { value: 0.8, label: '科技簇' }],
      yTicks: [{ value: -0.8, label: '-0.8' }, { value: 0.8, label: '+0.8' }],
      yLabel: `2D 语义空间（层数 L=${tfStep}，看“苹果”滑动）`,
    });
    // 线性分类斜线 x + y = 0
    ctxE.strokeStyle = '#94a3b8'; ctxE.setLineDash([5, 4]);
    ctxE.beginPath(); ctxE.moveTo(mx(-1), my(1)); ctxE.lineTo(mx(1), my(-1)); ctxE.stroke();
    ctxE.setLineDash([]);

    // 画出“苹果”从 (0,0) 滑动的轨迹箭头
    const [ax0, ay0] = tf.positions0[tf.appleIdx];
    const [ax1, ay1] = tf.positionsCur[tf.appleIdx];
    ctxE.strokeStyle = '#f59e0b'; ctxE.lineWidth = 2.6;
    ctxE.beginPath(); ctxE.moveTo(mx(ax0), my(ay0)); ctxE.lineTo(mx(ax1), my(ay1)); ctxE.stroke();

    // 先画圆点；根据聚簇紧密度选择直接标注（L=0 分散）或空旷象限扇出引线列表（L=1/2 紧簇，数学保证零重叠！）
    tf.tokens.forEach((_, i) => {
      const [px, py] = tf.positionsCur[i];
      const isApple = i === tf.appleIdx;
      ctxE.fillStyle = isApple ? '#f59e0b' : tfCtx === 'tech' ? '#4f46e5' : '#0f766e';
      ctxE.beginPath(); ctxE.arc(mx(px), my(py), isApple ? 8 : 5.5, 0, Math.PI * 2); ctxE.fill();
      ctxE.strokeStyle = '#fff'; ctxE.lineWidth = 1.4; ctxE.stroke();
    });

    if (tfStep === 0) {
      tf.tokens.forEach((tok, i) => {
        const [px, py] = tf.positionsCur[i];
        const isApple = i === tf.appleIdx;
        ctxE.fillStyle = isApple ? '#b45309' : COLORS.textDark;
        ctxE.font = isApple ? 'bold 11.5px sans-serif' : '10.5px sans-serif';
        ctxE.textAlign = 'center';
        ctxE.fillText(tok, mx(px), my(py) - 11);
      });
    } else {
      // L=1/2 紧簇时按纵坐标排序，把全部 6 个词元扇出排列在空闲对角象限，18px 等距排布零重叠
      const orderByY = tf.tokens.map((_, i) => i).sort((a, b) => my(tf.positionsCur[a][1]) - my(tf.positionsCur[b][1]));
      const placeLeft = tfCtx === 'tech';
      const labelX = placeLeft ? r.left + 44 : r.right - 44;
      const startY = placeLeft ? r.bottom - 108 : r.top + 18;
      orderByY.forEach((i, rank) => {
        const tok = tf.tokens[i];
        const [px, py] = tf.positionsCur[i];
        const sx = mx(px), sy = my(py);
        const ly = startY + rank * 19;
        const isApple = i === tf.appleIdx;
        const anchorX = placeLeft ? labelX + 20 : labelX - 20;

        ctxE.strokeStyle = isApple ? 'rgba(245,158,11,0.75)' : 'rgba(100,116,139,0.42)';
        ctxE.lineWidth = isApple ? 1.4 : 0.9;
        ctxE.beginPath(); ctxE.moveTo(sx, sy); ctxE.lineTo(anchorX, ly - 3); ctxE.stroke();

        ctxE.fillStyle = isApple ? '#b45309' : COLORS.textDark;
        ctxE.font = isApple ? 'bold 11.5px sans-serif' : '10.5px sans-serif';
        ctxE.textAlign = placeLeft ? 'right' : 'left';
        ctxE.fillText(isApple ? `★ ${tok}` : tok, anchorX + (placeLeft ? -4 : 4), ly + 1);
      });
    }
  }, [tab, tf, safeQ, tfCtx, tfStep, width]);

  return (
    <div className="chapter-container">
      <header className="global-header">
        <div className="hero-meta-row">
          <span className="meta-chip purple"><Brain size={12} style={{ verticalAlign: -2, marginRight: 3 }} />全篇超级交互实验</span>
          <span className="meta-chip green">MLP · CNN · GNN · Transformer · Mamba · Diffusion</span>
        </div>
        <h1>AI 架构几何透视：从可学习基、动态注意力到状态记忆与扩散生成</h1>
        <p>
          现代深度学习并不是魔法黑箱——撕开代码外壳，所有顶流架构都长在本书的基函数大树上：
          <strong>MLP 折叠空间学岭基、CNN 焊死平移卷积、GNN 做图谱低通、Transformer 做动态内积软匹配、Mamba 用勒让德基在线记历史、Diffusion 在 2D 频谱上由粗到细维纳去噪！</strong>
        </p>
      </header>

      <div className="ai-stage-tabs">
        <button type="button" className={`theater-tab-btn ${tab === 'mlp' ? 'active' : ''}`} onClick={() => setTab('mlp')}>
          <span className="theater-tab-label">① 深度非线性几何剧场</span>
          <span className="theater-tab-sub">MLP 2→8→2→1 弯曲折叠降维</span>
        </button>
        <button type="button" className={`theater-tab-btn ${tab === 'cnn' ? 'active' : ''}`} onClick={() => setTab('cnn')}>
          <span className="theater-tab-label">② CNN 透视镜</span>
          <span className="theater-tab-sub">局部基卷积 + ReLU + 池化降维</span>
        </button>
        <button type="button" className={`theater-tab-btn ${tab === 'gnn' ? 'active' : ''}`} onClick={() => setTab('gnn')}>
          <span className="theater-tab-label">③ GNN 透视镜</span>
          <span className="theater-tab-sub">图谱低通聚类 &amp; 深层过平滑</span>
        </button>
        <button type="button" className={`theater-tab-btn ${tab === 'transformer' ? 'active' : ''}`} onClick={() => setTab('transformer')}>
          <span className="theater-tab-label">④ Transformer 透视镜</span>
          <span className="theater-tab-sub">动态内积核 + RoPE 语义消歧</span>
        </button>
        <button type="button" className={`theater-tab-btn ${tab === 'mamba' ? 'active' : ''}`} onClick={() => setTab('mamba')}>
          <span className="theater-tab-label">⑤ Mamba / HiPPO 状态记忆</span>
          <span className="theater-tab-sub">勒让德正交基 O(L) 压缩长序列</span>
        </button>
        <button type="button" className={`theater-tab-btn ${tab === 'diffusion' ? 'active' : ''}`} onClick={() => setTab('diffusion')}>
          <span className="theater-tab-label">⑥ Diffusion 扩散频域透视</span>
          <span className="theater-tab-sub">1/f 功率谱由低频到高频逐级浮出</span>
        </button>
      </div>

      <div className="lab-card capstone-card" ref={wrapRef} id="ai-super-lab-stage">
        <div className="lab-body">
          {tab === 'mlp' && (
            <>
              <div className="formula-bar" style={{ marginBottom: 12 }}>
                <MathTex tex="\boldsymbol{h}^{(l+1)} = \sigma\!\bigl(\boldsymbol{W}^{(l)}\boldsymbol{h}^{(l)} + \boldsymbol{b}^{(l)}\bigr)" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>
                  <strong>浏览器里真·Adam 反向传播现训网络</strong>（关掉 <MathTex tex="\sigma" /> 立刻退回死板的单层直线！）
                </span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${dataset === 'circles' ? 'active' : ''}`} onClick={() => setDataset('circles')}>同心圆环</button>
                  <button type="button" className={`seg-btn ${dataset === 'moons' ? 'active' : ''}`} onClick={() => setDataset('moons')}>双月牙</button>
                  <button type="button" className={`seg-btn ${dataset === 'xor' ? 'active' : ''}`} onClick={() => setDataset('xor')}>异或四象限</button>
                </div>
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${activation === 'tanh' ? 'active' : ''}`} onClick={() => setActivation('tanh')}>tanh 橡皮膜</button>
                  <button type="button" className={`seg-btn ${activation === 'relu' ? 'active' : ''}`} onClick={() => setActivation('relu')}>ReLU 折纸</button>
                  <button type="button" className={`seg-btn ${activation === 'linear' ? 'active' : ''}`} onClick={() => setActivation('linear')}>❌ 关闭非线性</button>
                </div>
                <button type="button" className="lab-btn" onClick={() => setSeed((s) => s + 137)}>
                  <Shuffle size={13} /> 随机重训
                </button>
                <button type="button" className={`lab-btn ${showBasisLines ? 'primary' : ''}`} onClick={() => setShowBasisLines((v) => !v)}>
                  {showBasisLines ? '隐藏 8 条投影线' : '显示 8 条投影线'}
                </button>
              </div>
              <div className="lab-controls">
                <button
                  type="button"
                  className="lab-btn primary"
                  onClick={() => {
                    if (playingMlp) setPlayingMlp(false);
                    else {
                      if (morphT >= 4.95) setMorphT(0);
                      setPlayingMlp(true);
                    }
                  }}
                >
                  {playingMlp ? <><Pause size={13} /> 暂停演化</> : <><Play size={13} /> 播放 6 步演化</>}
                </button>
                <div className="slider-control" style={{ flex: 1, minWidth: 240 }}>
                  <div className="slider-label">
                    <span>细粒度层间滑块 t（看 1→2 线性变折叠、4→5 直线变阈值！）</span>
                    <span className="slider-value">{morphT.toFixed(2)} / 5.00</span>
                  </div>
                  <input type="range" className="styled-range" min={0} max={5} step={0.02} value={morphT} onChange={(e) => { setPlayingMlp(false); setMorphT(parseFloat(e.target.value)); }} />
                </div>
              </div>
              <div className="grid-2">
                <div className="canvas-frame" style={{ padding: 0, overflow: 'hidden', background: '#0f172a' }}><canvas ref={mlpLeftRef} style={{ display: 'block' }} /></div>
                <div className="canvas-frame">
                  <canvas
                    ref={mlpRightRef}
                    style={{ display: 'block', cursor: 'pointer' }}
                    onClick={(e) => {
                      const c = mlpRightRef.current;
                      if (!c) return;
                      const rect = c.getBoundingClientRect();
                      const r2 = makeRect(rect.width, 278, { l: 26, r: 22, t: 30, b: 24 });
                      const size = Math.min(r2.width, r2.height);
                      const ox = r2.left + (r2.width - size) / 2;
                      const oy = r2.top + (r2.height - size) / 2;
                      const mxR = linearScale([-mlp.decisionGrid.bound, mlp.decisionGrid.bound], [ox, ox + size]);
                      const myR = linearScale([-mlp.decisionGrid.bound, mlp.decisionGrid.bound], [oy + size, oy]);
                      const cx = e.clientX - rect.left;
                      const cy = e.clientY - rect.top;
                      let best = safeProbeIdx, bestD = Infinity;
                      mlp.points.forEach((pt, idx) => {
                        const d = Math.hypot(cx - mxR(pt.x), cy - myR(pt.y));
                        if (d < bestD) { bestD = d; best = idx; }
                      });
                      if (bestD < 28) setProbeIdx(best);
                    }}
                  />
                </div>
              </div>
              <MlpStepXrayPanel
                morphT={morphT}
                onJumpStep={(st) => { setPlayingMlp(false); setMorphT(Math.max(0, Math.min(5, st))); }}
                activation={activation}
                probe={mlp.perPointXray[safeProbeIdx]}
                probeIdx={safeProbeIdx}
              />
              <div className={`shock-callout`} style={{ marginTop: 12 }}>
                <strong>为什么一定要加非线性 <MathTex tex="\sigma" />？</strong>
                {activation === 'linear'
                  ? <> 没了 <MathTex tex="\sigma" />，三层矩阵相乘 <MathTex tex="\boldsymbol{W}_3\boldsymbol{W}_2\boldsymbol{W}_1" /> 直接坍缩成<strong>一层直线</strong>，在圆环和异或上的准确率惨跌到 <strong>{(mlp.accuracy * 100).toFixed(1)}%</strong>！</>
                  : <> 加上 <MathTex tex={activation === 'tanh' ? '\\tanh' : '\\mathrm{ReLU}'} /> 后，第 1→2 步和第 3→4 步分别把坐标纸<strong>弯曲或对折</strong>——到了第 4 步（2D 瓶颈）仅凭<strong>一条黄色直线</strong>就能斩获 <strong>{(mlp.accuracy * 100).toFixed(1)}%</strong> 准确率！</>}
              </div>
            </>
          )}

          {tab === 'cnn' && (
            <>
              <div className="formula-bar" style={{ marginBottom: 12 }}>
                <MathTex tex="\boldsymbol{y} = \mathrm{MaxPool}\!\bigl(\mathrm{ReLU}(\boldsymbol{h} * \boldsymbol{x})\bigr)" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>平移群 <MathTex tex="\mathbb{R}^2" /> 送来的局部基（U04+U15）→ 空间尺寸 64×64 一路压缩成 4 个语义数！</span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${cnnScene === 'citySunset' ? 'active' : ''}`} onClick={() => setCnnScene('citySunset')}>城市日落</button>
                  <button type="button" className={`seg-btn ${cnnScene === 'stripeBoard' ? 'active' : ''}`} onClick={() => setCnnScene('stripeBoard')}>条纹测试卡</button>
                </div>
                <div className="seg-group">
                  {CNN_KERNELS.map((k, i) => (
                    <button key={k.name} type="button" className={`seg-btn ${kernelIdx === i ? 'active' : ''}`} onClick={() => setKernelIdx(i)}>{k.name}</button>
                  ))}
                </div>
                <button type="button" className={`lab-btn ${reluOn ? 'success-active' : 'danger-active'}`} onClick={() => setReluOn((v) => !v)}>
                  {reluOn ? 'ReLU 门控：ON ✓' : 'ReLU 门控：OFF（线性）'}
                </button>
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 280 }}>
                  <div className="slider-label"><span>水平平移输入图像（验证等变与不变！）</span><span className="slider-value">{shiftX} px</span></div>
                  <input type="range" className="styled-range" min={0} max={28} step={2} value={shiftX} onChange={(e) => setShiftX(parseInt(e.target.value, 10))} />
                </div>
              </div>
              <div className="grid-3">
                <div className="canvas-frame">
                  <canvas
                    ref={cInRef}
                    style={{ display: 'block', cursor: 'crosshair' }}
                    onClick={(e) => {
                      const c = cInRef.current;
                      if (!c) return;
                      const rect = c.getBoundingClientRect();
                      const sz = Math.min(rect.width - 20, 176 - 32);
                      const ox = (rect.width - sz) / 2;
                      const px = Math.floor(((e.clientX - rect.left - ox) / Math.max(1, sz)) * 64);
                      const py = Math.floor(((e.clientY - rect.top - 24) / Math.max(1, sz)) * 64);
                      setCnnProbe({ x: Math.max(1, Math.min(62, px)), y: Math.max(1, Math.min(62, py)) });
                    }}
                  />
                </div>
                <div className="canvas-frame"><canvas ref={cConvRef} style={{ display: 'block' }} /></div>
                <div className="canvas-frame"><canvas ref={cPoolRef} style={{ display: 'block' }} /></div>
              </div>
              <div className="canvas-frame" style={{ marginTop: 12 }}><canvas ref={cVecRef} style={{ display: 'block' }} /></div>
              <CnnMicroscopePanel microscope={cnn.microscope} kernelName={CNN_KERNELS[kernelIdx].name} reluOn={reluOn} />
              <div className="shock-callout"><strong>震撼直觉：</strong>拖动「水平平移」滑块，中间的特征图跟着同步平移（<strong>平移等变</strong>），但池化浓缩出来的底部 4 根语义柱几乎纹丝不动（<strong>平移不变</strong>）——这就是猫不管跑去屏幕左边还是右边，CNN 都照样认出来的几何秘密！</div>
            </>
          )}

          {tab === 'gnn' && (
            <>
              <div className="formula-bar" style={{ marginBottom: 12 }}>
                <MathTex tex="\boldsymbol{H}^{(l+1)} = \tilde{\boldsymbol{A}}\,\boldsymbol{H}^{(l)}\quad\Longleftrightarrow\quad \hat{\boldsymbol{h}}_k^{(l)} = (1-\lambda_k)^l\,\hat{\boldsymbol{h}}_k^{(0)}" />
              </div>
              <div className="lab-controls">
                <div className="slider-control" style={{ minWidth: 240 }}>
                  <div className="slider-label"><span>GNN 邻居消息传递层数 L</span><span className="slider-value">L = {gnnLayers}</span></div>
                  <input type="range" className="styled-range" min={0} max={10} step={1} value={gnnLayers} onChange={(e) => setGnnLayers(parseInt(e.target.value, 10))} />
                </div>
                <div className="seg-group">
                  <button type="button" className="seg-btn" onClick={() => setGnnLayers(0)}>L=0 原始混杂</button>
                  <button type="button" className="seg-btn" onClick={() => setGnnLayers(2)}>L=2 清晰分群 ✓</button>
                  <button type="button" className="seg-btn" onClick={() => setGnnLayers(10)}>L=10 过平滑塌缩 ⚠</button>
                </div>
              </div>
              <div className="grid-2">
                <div className="canvas-frame">
                  <canvas
                    ref={gnnGraphRef}
                    style={{ display: 'block', cursor: 'pointer' }}
                    onClick={(e) => {
                      const c = gnnGraphRef.current;
                      if (!c) return;
                      const rect = c.getBoundingClientRect();
                      const mx = e.clientX - rect.left;
                      const my = e.clientY - rect.top;
                      const gw = rect.width - 48, gh = 235 - 46;
                      let best = 0, bestD = Infinity;
                      gnn.nodes.forEach((nd) => {
                        const d = Math.hypot(mx - (24 + nd.layoutX * gw), my - (30 + nd.layoutY * gh));
                        if (d < bestD) { bestD = d; best = nd.id; }
                      });
                      if (bestD < 26) setSelectedNode(best);
                    }}
                  />
                </div>
                <div className="canvas-frame"><canvas ref={gnnEmbRef} style={{ display: 'block' }} /></div>
              </div>
              <div className="canvas-frame" style={{ marginTop: 12 }}><canvas ref={gnnSpecRef} style={{ display: 'block' }} /></div>
              <GnnMessageXrayPanel xray={gnnXray} layers={gnnLayers} />
              <div className="shock-callout"><strong>这就是 GNN 和图谱基函数的血缘关系：</strong>每堆一层 GNN，就在图拉普拉斯频率轴上乘一次低通滤波器！<strong>L=2~3</strong> 恰好滤掉高频噪声让红蓝社区拉开（准确率 <strong>{(gnn.accuracy * 100).toFixed(0)}%</strong>）；堆到 <strong>L=10</strong> 连低频社区信号也被平均抹平，所有节点挤成同一个点（过平滑）！</div>
            </>
          )}

          {tab === 'transformer' && (
            <>
              <div className="formula-bar" style={{ marginBottom: 12 }}>
                <MathTex tex="\mathrm{Attn}(\boldsymbol{Q},\boldsymbol{K},\boldsymbol{V}) = \mathrm{softmax}\!\left(\frac{\boldsymbol{Q}\boldsymbol{K}^{\mathrm{T}}}{\tau}\right)\boldsymbol{V}" />
                <span style={{ color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 13 }}>每一行都是用 <strong>动态内积核（U02+U16）</strong> 给上下文拼出的一套专属新基！</span>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  <button type="button" className={`seg-btn ${tfCtx === 'tech' ? 'active' : ''}`} onClick={() => { setTfCtx('tech'); setTfQuery(1); }}>科技语境：新款苹果手机…</button>
                  <button type="button" className={`seg-btn ${tfCtx === 'fruit' ? 'active' : ''}`} onClick={() => { setTfCtx('fruit'); setTfQuery(4); }}>水果语境：咬一口红甜苹果…</button>
                </div>
                <button type="button" className={`lab-btn ${useRope ? 'success-active' : ''}`} onClick={() => setUseRope((v) => !v)}>
                  {useRope ? 'RoPE 旋转位置基：ON ✓' : 'RoPE：OFF'}
                </button>
              </div>
              <div className="lab-controls">
                <div className="seg-group">
                  {tf.tokens.map((tok, i) => (
                    <button key={`${tok}-${i}`} type="button" className={`seg-btn ${safeQ === i ? 'active' : ''}`} onClick={() => setTfQuery(i)}>
                      Q: {tok}
                    </button>
                  ))}
                </div>
                <div className="slider-control" style={{ minWidth: 165 }}>
                  <div className="slider-label"><span>注意力温度 τ</span><span className="slider-value">{tfTemp.toFixed(2)}</span></div>
                  <input type="range" className="styled-range" min={0.18} max={1.5} step={0.04} value={tfTemp} onChange={(e) => setTfTemp(parseFloat(e.target.value))} />
                </div>
                <div className="seg-group">
                  {([0, 1, 2] as const).map((lv) => (
                    <button key={lv} type="button" className={`seg-btn ${tfStep === lv ? 'active' : ''}`} onClick={() => setTfStep(lv)}>
                      {lv === 0 ? 'L=0 原始歧义' : lv === 1 ? 'L=1 注意力聚合' : 'L=2 语义聚簇'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid-2">
                <div className="canvas-frame"><canvas ref={tfAttnRef} style={{ display: 'block' }} /></div>
                <div className="canvas-frame"><canvas ref={tfEmbRef} style={{ display: 'block' }} /></div>
              </div>
              <TransformerAttnXrayPanel breakdown={tf.stepBreakdown} temp={tfTemp} useRope={useRope} context={tfCtx} />
              <div className="shock-callout"><strong>一句话看透大模型：</strong>「苹果」一开始站在几何原点 <strong>(0, 0)</strong> 毫无偏向。一旦进入注意力层，它用内积 <MathTex tex="\langle\boldsymbol{q},\boldsymbol{k}\rangle" /> 动态借来周围词语的向量权重，再靠 <MathTex tex="\mathrm{SO}(2)" /> 旋转基 RoPE（U07+U18）记住相对距离——瞬间沿着橙色箭头跨过分界线，滑进「科技簇」或「水果簇」！</div>
            </>
          )}

          {tab === 'mamba' && <HippoMambaLabPanel />}

          {tab === 'diffusion' && <DiffusionSpectralLabPanel />}
        </div>
      </div>

      {/* 全景对照总表 */}
      <div className="comparison-table-wrap" style={{ maxWidth: 940, margin: '20px auto 28px' }}>
        <table className="comparison-table">
          <thead>
            <tr>
              <th style={{ width: 130 }}>架构</th>
              <th>底层投影 / 基函数老熟人</th>
              <th>非线性从哪来？</th>
              <th>怎么降维判别？</th>
              <th style={{ width: 110 }}>直达章节</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>传统线性基</strong></td>
              <td>傅里叶 / DCT / SVD（固定或数据正交）</td>
              <td>无（只做线性截断）</td>
              <td>扔掉尾部小系数</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U04')}>U04</button></td>
            </tr>
            <tr>
              <td><strong>MLP 感知机</strong></td>
              <td>可学习岭基 <MathTex tex="\sigma(\boldsymbol{w}^{\mathrm{T}}\boldsymbol{x}+b)" /></td>
              <td><MathTex tex="\mathrm{ReLU}/\tanh" /> 逐层弯折坐标纸</td>
              <td>瓶颈压缩后直线切开</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U17')}>U17 <ArrowRight size={11} /></button></td>
            </tr>
            <tr>
              <td><strong>CNN 卷积网</strong></td>
              <td>平移等变局部基（U04+U15）</td>
              <td>ReLU 门控 + MaxPool</td>
              <td>逐级池化得全局语义</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U18')}>U18 <ArrowRight size={11} /></button></td>
            </tr>
            <tr>
              <td><strong>GNN 图网络</strong></td>
              <td>图拉普拉斯谱基（U05+U08）</td>
              <td>邻居聚合 + 激活函数</td>
              <td>低通滤噪分离社区</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U18')}>U18 <ArrowRight size={11} /></button></td>
            </tr>
            <tr>
              <td><strong>Transformer</strong></td>
              <td>动态内积核（U02+U16）+ RoPE（U07）</td>
              <td><MathTex tex="\mathrm{softmax}" /> + 残差 FFN</td>
              <td>上下文聚合入语义簇</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U18')}>U18 <ArrowRight size={11} /></button></td>
            </tr>
            <tr>
              <td><strong>Mamba / S4</strong></td>
              <td>勒让德正交多项式（U01）+ 状态极点（U09）</td>
              <td>选择性输入门控步长 <MathTex tex="\Delta_t" /></td>
              <td><MathTex tex="N" /> 维状态实时压缩无限历史</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U09')}>U09 <ArrowRight size={11} /></button></td>
            </tr>
            <tr>
              <td><strong>Diffusion 扩散</strong></td>
              <td>2D 傅里叶 <MathTex tex="1/f^\alpha" /> 谱（U04）+ 维纳注水（U13）</td>
              <td>U-Net / DiT 条件得分网络</td>
              <td>由低频轮廓向高频细节逐级去噪</td>
              <td><button type="button" className="lab-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => onNavigateChapter('U13')}>U13 <ArrowRight size={11} /></button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
