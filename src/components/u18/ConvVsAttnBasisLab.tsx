import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type ConvAttnScenario, computeConvVsAttention } from '../../math/contrastLabs';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

export const ConvVsAttnBasisLab: React.FC = () => {
  const [scenario, setScenario] = useState<ConvAttnScenario>('longRange');
  const [queryIdx, setQueryIdx] = useState<number>(1);
  const [temperature, setTemperature] = useState<number>(0.3);

  const wrapRef = useRef<HTMLDivElement>(null);
  const convRef = useRef<HTMLCanvasElement>(null);
  const attnRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const data = useMemo(
    () => computeConvVsAttention({ scenario, queryIdx, temperature }),
    [scenario, queryIdx, temperature],
  );

  useEffect(() => {
    const drawMat = (
      canvas: HTMLCanvasElement,
      mat: number[][],
      title: string,
      rgb: string,
      highlightRow: number,
      partnerIdx: number | null,
    ) => {
      const w = canvas.parentElement?.clientWidth || Math.floor((width - 14) / 2);
      const h = 265;
      const ctx = setupHiDPICanvas(canvas, w, h);
      const N = mat.length;
      const padL = 48;
      const padR = 14;
      const padT = 30;
      const padB = 46;
      const box = Math.min(w - padL - padR, h - padT - padB);
      const ox = padL + Math.max(0, (w - padL - padR - box) / 2);
      const oy = padT;
      const cell = box / N;

      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(title, w / 2, 8);

      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const val = mat[i][j];
          ctx.fillStyle = val < 0.005 ? '#f8f7f3' : `rgba(${rgb}, ${Math.min(1, 0.14 + val * 0.92).toFixed(3)})`;
          ctx.fillRect(ox + j * cell, oy + i * cell, cell - 0.5, cell - 0.5);
          if (i === highlightRow && val >= 0.08) {
            ctx.fillStyle = val > 0.42 ? '#fff' : COLORS.textDark;
            ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((val * 100).toFixed(0), ox + (j + 0.5) * cell, oy + (i + 0.5) * cell);
          }
        }
        // 行标签
        ctx.fillStyle = i === highlightRow ? COLORS.accent : COLORS.text;
        ctx.font = i === highlightRow ? 'bold 10px "Inter", sans-serif' : '10px "Inter", sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(data.labels[i], ox - 6, oy + (i + 0.5) * cell);
      }

      // 高亮当前查询行
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(ox - 1, oy + highlightRow * cell, box + 2, cell);

      // 若存在呼应目标词，用橙/绿框标出单元格
      if (partnerIdx !== null) {
        ctx.strokeStyle = mat[highlightRow][partnerIdx] > 0.15 ? '#059669' : '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ox + partnerIdx * cell + 1, oy + highlightRow * cell + 1, cell - 2, cell - 2);
      }

      // 底部条形权重条（展示当前查询行权重分配）
      const barBaseY = h - 14;
      const maxBarH = 22;
      for (let j = 0; j < N; j++) {
        const val = mat[highlightRow][j];
        const bh = Math.max(1.5, val * maxBarH);
        ctx.fillStyle = j === partnerIdx ? (val > 0.15 ? COLORS.proj : COLORS.error) : `rgba(${rgb}, 0.65)`;
        ctx.fillRect(ox + j * cell + 3, barBaseY - bh, Math.max(3, cell - 6), bh);
        ctx.fillStyle = j === partnerIdx ? COLORS.textDark : COLORS.text;
        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`T${j}`, ox + (j + 0.5) * cell, barBaseY + 2);
      }
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, box, box);
    };

    if (convRef.current) {
      drawMat(convRef.current, data.convMatrix, '① CNN 固定 3-tap 局部卷积核（带状对角）', '37, 99, 235', queryIdx, data.partnerIdx);
    }
    if (attnRef.current) {
      drawMat(attnRef.current, data.attnMatrix, `② 自注意力动态权重（温度 τ=${temperature.toFixed(2)}）`, '124, 58, 237', queryIdx, data.partnerIdx);
    }
  }, [data, queryIdx, temperature, width]);

  const cnnBlind = data.partnerIdx !== null && data.convPartnerWeight < 0.01 && data.attnPartnerWeight > 0.25;
  const tooHot = temperature >= 2.5;

  return (
    <div className="lab-card" id="u18-conv-attn">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.accent }}>新增对比实验</span>
          <h4 className="lab-title">CNN 固定局部基 vs Transformer 动态自注意力：谁能一眼连上远方呼应词？</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setScenario('local'); setQueryIdx(2); setTemperature(0.3); }}>
            局部相邻依赖 (CNN/Attn 都行)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setScenario('longRange'); setQueryIdx(1); setTemperature(0.3); }}>
            长程跨距呼应 (CNN 失明, Attn 直连 ✓)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setScenario('shifted'); setQueryIdx(2); setTemperature(0.3); }}>
            整体右移 +1 (验证平移等变)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setScenario('longRange'); setQueryIdx(1); setTemperature(0.25); }}>
            低温尖锐聚焦 τ=0.25
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setScenario('longRange'); setQueryIdx(1); setTemperature(3.2); }}>
            高温退化均池 τ=3.2 ⚠
          </button>
        </div>

        <div className="formula-bar">
          <MathTex tex="\boldsymbol{A}_{ij} = \mathrm{softmax}_j\!\left(\dfrac{\boldsymbol{q}_i^{\mathrm{T}}\boldsymbol{k}_j}{\tau}\right)" />
          <span style={{ margin: '0 8px', color: 'var(--text-muted)' }}>vs</span>
          <span style={{ fontSize: 12.5 }}>CNN 卷积核只看左中右 3 格，权值焊死不随输入变化！</span>
        </div>

        <div className="lab-controls">
          <div className="seg-group" aria-label="选择查询词元">
            {data.labels.map((lbl, idx) => (
              <button
                key={idx}
                type="button"
                className={`seg-btn ${queryIdx === idx ? 'active' : ''}`}
                style={{ padding: '5px 9px', fontSize: 11.5 }}
                onClick={() => setQueryIdx(idx)}
              >
                T{idx}:{lbl}
              </button>
            ))}
          </div>
          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>注意力温度 τ</span><span className="slider-value">{temperature.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.15} max={3.5} step={0.05} value={temperature} onChange={(e) => setTemperature(parseFloat(e.target.value))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={convRef} /></div>
          <div className="canvas-frame"><canvas ref={attnRef} /></div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">CNN 分配给目标呼应词的权重</div>
            <div className={`metric-val ${data.partnerIdx !== null && data.convPartnerWeight < 0.01 ? 'red' : 'blue'}`}>
              {data.partnerIdx !== null ? `${(data.convPartnerWeight * 100).toFixed(1)}%` : '无预设配对'}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">自注意力分配给目标呼应词的权重</div>
            <div className={`metric-val ${data.attnPartnerWeight > 0.25 ? 'green' : 'orange'}`}>
              {data.partnerIdx !== null ? `${(data.attnPartnerWeight * 100).toFixed(1)}%` : '无预设配对'}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">当前注意力熵（越低越聚焦，满 3.0 bit）</div>
            <div className={`metric-val ${tooHot ? 'red' : 'blue'}`}>{data.entropyBits.toFixed(2)} bit</div>
          </div>
        </div>

        <div className={`live-narrator-bar${cnnBlind || tooHot ? ' warn' : ''}`}>
          {tooHot ? (
            <>
              <strong>实时解说（高温退化成平均池化 ⚠）：</strong>温度拉到 <strong>τ = {temperature.toFixed(2)}</strong> 后，
              <code>softmax</code> 把所有得分几乎拉平，注意力熵升至 <strong>{data.entropyBits.toFixed(2)} / 3.00 bit</strong>——
              Transformer 退化成了毫无选择的“全局大锅饭平均”，失去聚焦能力！
            </>
          ) : cnnBlind ? (
            <>
              <strong>实时解说（长程跨距对比 ⚠→✓）：</strong>词元 <code>T{queryIdx}({data.labels[queryIdx]})</code> 与远方的{' '}
              <code>T{data.partnerIdx}({data.labels[data.partnerIdx!]})</code> 语义匹配，但中间隔了好几个词！
              左图固定 3-tap <strong>CNN 视野只有 ±1 格，权重死死为 0.0%</strong>；右图<strong>自注意力无视距离一步直连</strong>，
              直接给到 <strong>{(data.attnPartnerWeight * 100).toFixed(1)}%</strong> 权重！点「整体右移 +1」还会看到它俩的相对权重纹丝不动（等变性）。
            </>
          ) : scenario === 'local' && data.partnerIdx !== null ? (
            <>
              <strong>实时解说（局部依赖双方都拿手 ✓）：</strong><code>T{queryIdx}</code> 和 <code>T{data.partnerIdx}</code> 紧挨着，
              CNN 不用学就靠局部权重抓到 <strong>{(data.convPartnerWeight * 100).toFixed(1)}%</strong>，算力极省；
              自注意力也聚焦给了 <strong>{(data.attnPartnerWeight * 100).toFixed(1)}%</strong>。
            </>
          ) : (
            <>
              <strong>实时解说：</strong>当前选中的是 <code>T{queryIdx}({data.labels[queryIdx]})</code>（注意力熵{' '}
              <strong>{data.entropyBits.toFixed(2)} bit</strong>）。点 <code>T1</code>/<code>T6</code>（长程）或 <code>T2</code>/<code>T7</code>（右移）即可对比 CNN 与注意力的本质差异：
              <strong>CNN 是“焊死的局部平移基”，Transformer 是“看输入现场生成的全局动态基”。</strong>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
