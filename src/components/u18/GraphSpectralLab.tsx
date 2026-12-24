import React, { useEffect, useMemo, useRef, useState } from 'react';
import { jacobiEigenSymmetric } from '../../math/common';
import { buildGraphSpec, spectralGraphFilter, type GraphSpec, type GraphTopology } from '../../math/u18';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const GRAPH_SIGNAL = [1.0, -0.7, 0.8, -0.5, 0.9, -0.6, 0.7, -0.8];
const N = 8;

function makeSpecFromEdges(base: GraphSpec, edges: [number, number][]): GraphSpec {
  const L: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  for (const [u, v] of edges) {
    L[u][u] += 1; L[v][v] += 1; L[u][v] -= 1; L[v][u] -= 1;
  }
  return { ...base, edges, laplacian: L };
}

export const GraphSpectralLab: React.FC = () => {
  const [topology, setTopology] = useState<GraphTopology>('ring');
  const [edges, setEdges] = useState<[number, number][]>(() => buildGraphSpec('ring', N).edges);
  const [pickNode, setPickNode] = useState<number | null>(null);
  const [modeIdx, setModeIdx] = useState<number>(2);
  const [tau, setTau] = useState<number>(1.8);

  const wrapRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const eigRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const baseSpec = useMemo(() => buildGraphSpec(topology, N), [topology]);
  const spec = useMemo(() => makeSpecFromEdges(baseSpec, edges), [baseSpec, edges]);
  const spectrum = useMemo(() => {
    const eig = jacobiEigenSymmetric(spec.laplacian);
    return { spec, values: eig.values, vectors: eig.vectors };
  }, [spec]);
  const filtered = useMemo(() => spectralGraphFilter(spectrum, GRAPH_SIGNAL, tau), [spectrum, tau]);

  const applyTopology = (k: GraphTopology) => {
    setTopology(k);
    setEdges(buildGraphSpec(k, N).edges);
    setPickNode(null);
  };

  const handleGraphClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = graphRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const gx = rect.width * 0.5, gy = rect.height * 0.52, gr = Math.min(rect.width, rect.height) * 0.34;
    let hit: number | null = null;
    for (let i = 0; i < N; i++) {
      const px = gx + spec.positions[i][0] * gr;
      const py = gy + spec.positions[i][1] * gr;
      if (Math.hypot(e.clientX - rect.left - px, e.clientY - rect.top - py) <= 22) { hit = i; break; }
    }
    if (hit === null) { setPickNode(null); return; }
    if (pickNode === null) { setPickNode(hit); return; }
    if (pickNode === hit) { setPickNode(null); return; }
    const u = Math.min(pickNode, hit), v = Math.max(pickNode, hit);
    setEdges((prev) => {
      const has = prev.some(([a, b]) => Math.min(a, b) === u && Math.max(a, b) === v);
      return has ? prev.filter(([a, b]) => !(Math.min(a, b) === u && Math.max(a, b) === v)) : [...prev, [u, v]];
    });
    setPickNode(null);
  };

  useEffect(() => {
    const c1 = graphRef.current, c2 = eigRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 320, h = 235;
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const gx = wHalf * 0.5, gy = h * 0.52, gr = Math.min(wHalf, h) * 0.34;
    const mapPos = (p: [number, number]): [number, number] => [gx + p[0] * gr, gy + p[1] * gr];

    ctx1.strokeStyle = '#cbd5e1'; ctx1.lineWidth = 2.2;
    for (const [u, v] of spec.edges) {
      const p1 = mapPos(spec.positions[u]), p2 = mapPos(spec.positions[v]);
      ctx1.beginPath(); ctx1.moveTo(p1[0], p1[1]); ctx1.lineTo(p2[0], p2[1]); ctx1.stroke();
    }
    for (let i = 0; i < N; i++) {
      const [px, py] = mapPos(spec.positions[i]);
      const eigVal = spectrum.vectors[i][modeIdx];
      const filtVal = filtered.filtered[i];
      const mag = Math.min(1, Math.abs(eigVal) * 1.9);
      ctx1.beginPath(); ctx1.arc(px, py, 16, 0, Math.PI * 2);
      ctx1.fillStyle = eigVal >= 0 ? `rgba(37,99,235,${0.2 + 0.72 * mag})` : `rgba(220,38,38,${0.2 + 0.72 * mag})`;
      ctx1.fill();
      ctx1.strokeStyle = pickNode === i ? COLORS.accent : COLORS.textDark;
      ctx1.lineWidth = pickNode === i ? 3.2 : 1.2;
      ctx1.stroke();
      ctx1.fillStyle = mag > 0.55 ? '#fff' : COLORS.textDark;
      ctx1.font = 'bold 10px "JetBrains Mono", monospace';
      ctx1.textAlign = 'center'; ctx1.textBaseline = 'middle';
      ctx1.fillText(`${i}:${filtVal.toFixed(1)}`, px, py);
    }
    ctx1.fillStyle = COLORS.text; ctx1.font = '11px "Inter", "PingFang SC", sans-serif'; ctx1.textAlign = 'left';
    ctx1.fillText(`依次点两节点可连/删边！λ${modeIdx}=${spectrum.values[modeIdx].toFixed(2)}`, 10, 18);

    // 右：图拉普拉斯本征值谱柱
    const w2 = c2.parentElement?.clientWidth || 300;
    const ctx2 = setupHiDPICanvas(c2, w2, h);
    const padL = 36, padR = 16, padT = 30, padB = 28;
    const maxL = Math.max(4, ...spectrum.values) * 1.1;
    const slotW = (w2 - padL - padR) / N;
    ctx2.fillStyle = COLORS.textDark; ctx2.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx2.textAlign = 'left'; ctx2.textBaseline = 'alphabetic';
    ctx2.fillText('图拉普拉斯本征值谱（频域频率 λₖ）', padL, 18);
    spectrum.values.forEach((lam, k) => {
      const bx = padL + k * slotW + 6, bw = Math.max(10, slotW - 12);
      const bh = (Math.max(0, lam) / maxL) * (h - padT - padB);
      ctx2.fillStyle = k === modeIdx ? COLORS.accent : `rgba(37,99,235,${(0.25 + 0.65 * Math.exp(-Math.max(0, lam) / tau)).toFixed(2)})`;
      ctx2.fillRect(bx, h - padB - bh, bw, Math.max(2, bh));
      ctx2.fillStyle = COLORS.text; ctx2.font = '10px "JetBrains Mono", monospace'; ctx2.textAlign = 'center';
      ctx2.fillText(`k${k}`, bx + bw / 2, h - 10);
    });
  }, [spec, spectrum, filtered, modeIdx, tau, pickNode, width]);

  return (
    <div className="lab-card" id="u18-graph">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">交互拓扑编辑器</span>
          <h4 className="lab-title">图傅里叶基：自己连边/删边改拓扑，实时重算拉普拉斯谱！</h4>
        </div>
        <div className="seg-group">
          {([['ring', '环图 (=DFT)'], ['path', '链图'], ['star', '星图']] as const).map(([k, label]) => (
            <button key={k} type="button" className={`seg-btn ${topology === k ? 'active' : ''}`} onClick={() => applyTopology(k)}>{label}</button>
          ))}
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { applyTopology('ring'); setModeIdx(1); setTau(1.8); }}>
            环图低频平滑模态 k=1
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { applyTopology('ring'); setModeIdx(7); setTau(1.8); }}>
            环图高频锯齿模态 k=7
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { applyTopology('star'); setModeIdx(7); setTau(1.8); }}>
            星图中心枢纽模式 k=7
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { applyTopology('ring'); setModeIdx(7); setTau(0.6); }}>
            强低通滤波抹平噪声 τ=0.6
          </button>
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 160 }}><div className="slider-label"><span>观察模态 k</span><span className="slider-value">{modeIdx}</span></div><input type="range" className="styled-range" min={0} max={7} step={1} value={modeIdx} onChange={(e) => setModeIdx(parseInt(e.target.value, 10))} /></div>
          <div className="slider-control" style={{ minWidth: 170 }}><div className="slider-label"><span>低通截止 τ</span><span className="slider-value">{tau.toFixed(1)}</span></div><input type="range" className="styled-range" min={0.2} max={5.0} step={0.1} value={tau} onChange={(e) => setTau(parseFloat(e.target.value))} /></div>
          <span className="hint-text" style={{ marginTop: 0 }}>{pickNode !== null ? `已选节点 ${pickNode}，再点另一节点连/删边` : '点两个节点即可改造图结构！'}</span>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={graphRef} style={{ cursor: 'pointer' }} onClick={handleGraphClick} /></div>
          <div className="canvas-frame"><canvas ref={eigRef} /></div>
        </div>

        {(() => {
          const lam = Math.max(0, spectrum.values[modeIdx] ?? 0);
          const gain = Math.exp(-lam / tau);
          return (
            <div className={`live-narrator-bar${gain < 0.25 ? ' warn' : ''}`}>
              <strong>实时解说（图傅里叶谱）：</strong>当前拓扑 <strong>{topology === 'ring' ? '环图（等价 1D DFT！）' : topology === 'path' ? '链图（等价 DCT！）' : '星图（中心辐射！）'}</strong>，
              第 <strong>k = {modeIdx}</strong> 个模态的拉普拉斯“频率” <code>λ_{modeIdx} = {lam.toFixed(2)}</code>
              （{lam < 0.05 ? '常数直流，全图同色' : lam < 1.5 ? '相邻节点缓慢渐变（低频平滑）' : '相邻节点红蓝猛烈交替（高频锯齿）'}），
              在热核低通 <code>exp(−λ/τ)</code>（<code>τ = {tau.toFixed(1)}</code>）下保留增益 <strong>{(gain * 100).toFixed(0)}%</strong>！
            </div>
          );
        })()}
      </div>
    </div>
  );
};
