import React, { useEffect, useMemo, useRef, useState } from 'react';
import { runCompressedSensingDemo } from '../../math/u19';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken } from '../MathTex';

export const CsRecoveryLab: React.FC = () => {
  const [sampleM, setSampleM] = useState<number>(10);
  const [denseMode, setDenseMode] = useState<boolean>(false);
  const [seed, setSeed] = useState<number>(202619);
  const [activeToken, setActiveToken] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const csRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const cs = useMemo(() => runCompressedSensingDemo({ denseMode, M: sampleM, lambda: 0.032, iters: 280, seed }), [denseMode, sampleM, seed]);
  const rms = (v: number[], measured: boolean) => {
    const delta = v.map((x, i) => x - cs.trueSignal[i]).filter((_, i) => cs.sampleIndices.includes(i) === measured);
    return Math.sqrt(delta.reduce((s, x) => s + x * x, 0) / delta.length).toFixed(4);
  };

  useEffect(() => {
    const c = csRef.current;
    if (!c) return;
    const h = 210;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const xs = cs.trueSignal.map((_, i) => i);
    const mx = linearScale([0, cs.N - 1], [r.left, r.right]);
    const my = linearScale([-1.25, 1.25], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 16, label: '16' }, { value: 31, label: '31' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `仅采 ${cs.M}/${cs.N} 点（橙点）· 蓝虚=真值 红=L² 绿=L¹`,
    });
    drawCurve(ctx, xs, cs.trueSignal, mx, my, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx, xs, cs.l2Signal, mx, my, COLORS.error, { lineWidth: activeToken === 'l2' ? 3 : 1.5, alpha: 0.8 });
    drawCurve(ctx, xs, cs.l1Signal, mx, my, COLORS.proj, { lineWidth: activeToken === 'l1' ? 3.4 : 2.3 });
    for (const idx of cs.sampleIndices) {
      ctx.fillStyle = COLORS.basis; ctx.beginPath(); ctx.arc(mx(idx), my(cs.trueSignal[idx]), 4, 0, Math.PI * 2); ctx.fill();
    }
  }, [cs, activeToken, width]);

  return (
    <div className="lab-card" id="u19-cs">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">压缩感知 · 保持点数不变，换一组位置能否找回信号？</h4>
        </div>
        <button type="button" className="lab-btn" onClick={() => setSeed((s) => s + 13)}>重抽采样掩码</button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDenseMode(false); setSampleM(10); }}>
            3 个活跃频率 · 采 10 点
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDenseMode(false); setSampleM(6); }}>
            3 个活跃频率 · 只采 6 点
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDenseMode(true); setSampleM(10); }}>
            16 个活跃频率 · 采 10 点
          </button>
        </div>

        <div className="formula-bar">
          <LinkedToken id="l1" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="\min_s\tfrac12\|As-y\|_2^2+0.032\|s\|_1" title="绿色 ISTA 正则化解" />
          <span style={{ color: 'var(--text-muted)' }}>vs</span>
          <LinkedToken id="l2" activeId={activeToken} onActiveChange={setActiveToken} tone="error" tex="\min_{As=y}\|s\|_2" title="红色最小能量伪逆解" />
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 200 }}><div className="slider-label"><span>随机采样点数 M/32</span><span className="slider-value">{sampleM}</span></div><input type="range" className="styled-range" min={6} max={20} step={1} value={sampleM} onChange={(e) => setSampleM(parseInt(e.target.value, 10))} /></div>
          <button type="button" className={`lab-btn ${denseMode ? 'danger-active' : 'success-active'}`} onClick={() => setDenseMode((v) => !v)}>
            {denseMode ? '当前有 16 个非零系数' : '当前有 3 个非零系数'}
          </button>
        </div>
        <div className="canvas-frame"><canvas ref={csRef} /></div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">L² 相对误差</div><div className="metric-val red">{(cs.l2Error * 100).toFixed(1)}%</div></div>
          <div className="metric-card"><div className="metric-label">L¹ 相对误差</div><div className={`metric-val ${cs.l1Error < 0.25 ? 'green' : 'red'}`}>{(cs.l1Error * 100).toFixed(1)}%</div></div>
        </div>

        <div className="comparison-table-wrap">
          <table className="comparison-table" aria-label="分开计算采样点和其余点的均方根误差">
            <thead><tr><th>均方根误差</th><th>实测 {cs.M} 点</th><th>其余 {cs.N - cs.M} 点</th></tr></thead>
            <tbody>
              <tr><td>最小能量</td><td>{rms(cs.l2Signal, true)}</td><td>{rms(cs.l2Signal, false)}</td></tr>
              <tr><td>绝对值惩罚</td><td>{rms(cs.l1Signal, true)}</td><td>{rms(cs.l1Signal, false)}</td></tr>
            </tbody>
          </table>
        </div>
        <div className="live-narrator-bar">
          <strong>{cs.l1Error < cs.l2Error ? '这次绿色曲线的整体误差较小。' : '这次绿色曲线没有胜出。'}</strong>
          已采样的点能检验是否符合观测。其余点的真值只在这次模拟中可见，可以用来查外推判断。
          {denseMode ? '非零系数增至 16 个，用相同位置换回 3 个比较。' : '重抽位置，看看先验不变时结果能相差多少。'}
          绿线经过 280 步软阈值迭代，惩罚还会压低非零幅度。
        </div>
      </div>
    </div>
  );
};
