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
          <h4 className="lab-title">压缩感知欠采样恢复：重抽随机采样掩码，L¹ 精确复原 vs 非稀疏翻车！</h4>
        </div>
        <button type="button" className="lab-btn" onClick={() => setSeed((s) => s + 13)}>重抽采样掩码</button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDenseMode(false); setSampleM(10); }}>
            稀疏信号 + 10 点精准复原 ✓
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDenseMode(false); setSampleM(6); }}>
            极限 6 点欠采边界 ⚠
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setDenseMode(true); setSampleM(10); }}>
            非稀疏信号 L¹ 失效 ⚠
          </button>
        </div>

        <div className="formula-bar">
          <LinkedToken id="l1" activeId={activeToken} onActiveChange={setActiveToken} tone="proj" tex="\min \|\boldsymbol{s}\|_1" title="绿色 ISTA 稀疏恢复曲线" />
          <span style={{ color: 'var(--text-muted)' }}>vs</span>
          <LinkedToken id="l2" activeId={activeToken} onActiveChange={setActiveToken} tone="error" tex="\min \|\boldsymbol{s}\|_2" title="红色最小能量伪逆解（失真！）" />
        </div>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 200 }}><div className="slider-label"><span>随机采样点数 M/32</span><span className="slider-value">{sampleM}</span></div><input type="range" className="styled-range" min={6} max={20} step={1} value={sampleM} onChange={(e) => setSampleM(parseInt(e.target.value, 10))} /></div>
          <button type="button" className={`lab-btn ${denseMode ? 'danger-active' : 'success-active'}`} onClick={() => setDenseMode((v) => !v)}>
            {denseMode ? '当前：非稀疏信号（失效测试）' : '当前：稀疏信号（突破 Nyquist）'}
          </button>
        </div>
        <div className="canvas-frame"><canvas ref={csRef} /></div>
        <div className="metrics-row">
          <div className="metric-card"><div className="metric-label">L² 相对误差</div><div className="metric-val red">{(cs.l2Error * 100).toFixed(1)}%</div></div>
          <div className="metric-card"><div className="metric-label">L¹ 相对误差</div><div className={`metric-val ${cs.l1Error < 0.25 ? 'green' : 'red'}`}>{(cs.l1Error * 100).toFixed(1)}%</div></div>
        </div>

        <div className={`live-narrator-bar${denseMode || cs.l1Error >= 0.25 ? ' warn' : ''}`}>
          {denseMode ? (
            <>
              <strong>实时解说（先验失效 ⚠）：</strong>当前信号在变换域里不是稀疏的，仅仅 <strong>{cs.M}/32</strong> 个采样点压根不够锁定无穷多非零分量！
              L¹ 误差飙到 <strong>{(cs.l1Error * 100).toFixed(1)}%</strong>（L² 为 {(cs.l2Error * 100).toFixed(1)}%）——压缩感知不是无中生有，必须靠“先验稀疏”撑腰！
            </>
          ) : cs.l1Error < 0.25 ? (
            <>
              <strong>实时解说（以少胜多 ✓）：</strong>只采了 <strong>{cs.M}/32</strong> 个橙点（远低于传统奈奎斯特门槛！），
              红色 L² 最小能量解把能量摊平产生 <strong>{(cs.l2Error * 100).toFixed(1)}%</strong> 误差；
              绿色 L¹ 稀疏解精准挑出少数主频，把误差压到仅 <strong>{(cs.l1Error * 100).toFixed(1)}%</strong>！
            </>
          ) : (
            <>
              <strong>实时解说（欠采样过狠 ⚠）：</strong>采样点数压到极限 <strong>{cs.M}/32</strong>，
              连稀疏先验也捉襟见肘（L¹ 误差 {(cs.l1Error * 100).toFixed(1)}% vs L² {(cs.l2Error * 100).toFixed(1)}%）。试着把 M 调回 10 或点击「重抽采样掩码」观察随机观测矩阵的运气影响。
            </>
          )}
        </div>
      </div>
    </div>
  );
};
