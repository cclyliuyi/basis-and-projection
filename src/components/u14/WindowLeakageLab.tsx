import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type WindowKind, computeWindowedSpectrum } from '../../math/contrastLabs';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const WINDOW_LABELS: Record<WindowKind, string> = {
  rect: '矩形窗',
  hann: '汉宁窗',
  blackman: '布莱克曼窗',
};

const WINDOW_TRADEOFF: Record<WindowKind, string> = {
  rect: '主瓣极窄 · 旁瓣 -13 dB（泄漏严重）',
  hann: '主瓣适中 · 旁瓣 -31 dB（平衡好用）',
  blackman: '主瓣偏宽 · 旁瓣 -58 dB（弱信号救星）',
};

export const WindowLeakageLab: React.FC = () => {
  const [windowKind, setWindowKind] = useState<WindowKind>('rect');
  const [k1, setK1] = useState<number>(8.45);
  const [k2, setK2] = useState<number>(16.0);
  const [weakDb, setWeakDb] = useState<number>(-35);

  const wrapRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const res = useMemo(
    () => computeWindowedSpectrum({ k1, k2, weakDb, windowKind, N: 128 }),
    [k1, k2, weakDb, windowKind],
  );

  useEffect(() => {
    const c1 = timeRef.current;
    const c2 = specRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 215;

    // 左图：时域加窗信号与窗包络
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 12, t: 28, b: 26 });
    const xs = res.windowVals.map((_, i) => i);
    const mx1 = linearScale([0, res.windowVals.length - 1], [r1.left, r1.right]);
    const my1 = linearScale([-1.35, 1.35], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 64, label: '64' }, { value: 127, label: '127' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `时域截断信号 × ${WINDOW_LABELS[windowKind]}（橙虚线为包络）`,
    });
    drawCurve(ctx1, xs, res.windowedSignal, mx1, my1, COLORS.signal, { lineWidth: 1.5 });
    drawCurve(ctx1, xs, res.windowVals, mx1, my1, COLORS.basis, { lineWidth: 1.9, dashed: true });
    drawCurve(ctx1, xs, res.windowVals.map((v) => -v), mx1, my1, COLORS.basis, { lineWidth: 1.5, dashed: true, alpha: 0.65 });

    // 右图：对数频谱（dB）与强弱双峰标线
    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 44, r: 12, t: 28, b: 26 });
    const maxF = 28;
    const visIdx = res.freqs.map((f, i) => ({ f, d: res.magDb[i] })).filter((p) => p.f <= maxF);
    const mx2 = linearScale([0, maxF], [r2.left, r2.right]);
    const my2 = linearScale([-85, 4], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 8, label: '8' }, { value: 16, label: '16' }, { value: 24, label: '24' }],
      yTicks: [{ value: -80, label: '-80' }, { value: -40, label: '-40' }, { value: 0, label: '0 dB' }],
      yLabel: `对数频谱（强峰 ${k1.toFixed(2)} · 弱峰 ${k2.toFixed(1)} = ${weakDb} dB）`,
    });

    // 标出强峰 k1（蓝）和弱峰 k2（绿/红）
    ctx2.save();
    ctx2.strokeStyle = 'rgba(37, 99, 235, 0.35)';
    ctx2.setLineDash([4, 3]);
    ctx2.beginPath();
    ctx2.moveTo(mx2(k1), r2.top);
    ctx2.lineTo(mx2(k1), r2.bottom);
    ctx2.stroke();

    ctx2.strokeStyle = res.detected ? 'rgba(5, 150, 105, 0.55)' : 'rgba(220, 38, 38, 0.55)';
    ctx2.beginPath();
    ctx2.moveTo(mx2(k2), r2.top);
    ctx2.lineTo(mx2(k2), r2.bottom);
    ctx2.stroke();
    ctx2.restore();

    drawCurve(
      ctx2,
      visIdx.map((p) => p.f),
      visIdx.map((p) => p.d),
      mx2,
      my2,
      res.detected ? COLORS.proj : COLORS.error,
      { lineWidth: 2.0 },
    );

    ctx2.save();
    ctx2.fillStyle = res.detected ? COLORS.proj : COLORS.error;
    ctx2.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx2.textAlign = 'right';
    ctx2.textBaseline = 'top';
    ctx2.fillText(res.detected ? '✓ 弱信号清晰浮出' : '⚠ 弱信号被淹没/合并', r2.right - 4, r2.top + 4);
    ctx2.restore();
  }, [res, windowKind, k1, k2, weakDb, width]);

  const tooClose = Math.abs(k2 - k1) < res.mainlobeHalfCycles;

  return (
    <div className="lab-card" id="u14-window-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.accent }}>新增对比实验</span>
          <h4 className="lab-title">加窗频谱泄漏实验室：主瓣宽度 vs 旁瓣裙摆（救出 -35 dB 弱信号！）</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setK1(8.0); setK2(16.0); setWeakDb(-35); setWindowKind('rect'); }}>
            整周期无泄漏 ✓
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setK1(8.45); setK2(16.0); setWeakDb(-35); setWindowKind('rect'); }}>
            非整周期 + 矩形窗 (弱信号被淹死 ⚠)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setK1(8.45); setK2(16.0); setWeakDb(-35); setWindowKind('blackman'); }}>
            换布莱克曼窗 (弱信号浮出 ✓)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setK1(8.45); setK2(10.5); setWeakDb(-12); setWindowKind('blackman'); }}>
            双近频分辨 (主瓣太宽糊成一团 ⚠)
          </button>
        </div>

        <div className="formula-bar">
          <MathTex tex="x_{\mathrm{w}}[n] = x[n]\,w[n] \;\xleftrightarrow{\;\mathcal{F}\;}\; X(\omega) * W(\omega)" />
          <span style={{ margin: '0 6px', color: 'var(--text-muted)' }}>·</span>
          <span style={{ fontSize: 12.5 }}>时域切两刀越柔顺，旁瓣泄漏越低，代价是主瓣变胖！</span>
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            {(Object.keys(WINDOW_LABELS) as WindowKind[]).map((wk) => (
              <button key={wk} type="button" className={`seg-btn ${windowKind === wk ? 'active' : ''}`} onClick={() => setWindowKind(wk)}>
                {WINDOW_LABELS[wk]}
              </button>
            ))}
          </div>
          <div className="slider-control" style={{ minWidth: 155 }}>
            <div className="slider-label"><span>强信号周期 k₁</span><span className="slider-value">{k1.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={6} max={12} step={0.05} value={k1} onChange={(e) => setK1(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 155 }}>
            <div className="slider-label"><span>弱信号周期 k₂</span><span className="slider-value">{k2.toFixed(1)}</span></div>
            <input type="range" className="styled-range" min={9.5} max={24} step={0.5} value={k2} onChange={(e) => setK2(parseFloat(e.target.value))} />
          </div>
          <div className="slider-control" style={{ minWidth: 155 }}>
            <div className="slider-label"><span>弱信号强度</span><span className="slider-value">{weakDb} dB</span></div>
            <input type="range" className="styled-range" min={-55} max={-6} step={1} value={weakDb} onChange={(e) => setWeakDb(parseInt(e.target.value, 10))} />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={timeRef} /></div>
          <div className="canvas-frame"><canvas ref={specRef} /></div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">弱信号高出底噪余量</div>
            <div className={`metric-val ${res.weakPeakMarginDb >= 6 ? 'green' : 'red'}`}>{res.weakPeakMarginDb.toFixed(1)} dB</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">弱信号检出状态</div>
            <div className={`metric-val ${res.detected ? 'green' : 'red'}`} style={{ fontSize: 14.5 }}>
              {tooClose ? '主瓣重叠糊在一起' : res.detected ? '成功检出 ✓' : '被泄漏淹没 ⚠'}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">当前窗主瓣 / 旁瓣权衡</div>
            <div className="metric-val blue" style={{ fontSize: 12.5 }}>{WINDOW_TRADEOFF[windowKind]}</div>
          </div>
        </div>

        <div className={`live-narrator-bar${res.detected ? '' : ' warn'}`}>
          {tooClose ? (
            <>
              <strong>实时解说（主瓣太宽分不开 ⚠）：</strong>两根信号只差 <strong>{Math.abs(k2 - k1).toFixed(2)}</strong> 个周期，
              小于 <strong>{WINDOW_LABELS[windowKind]}</strong> 的主瓣分辨率门限（约 {res.mainlobeHalfCycles.toFixed(1)} 周期），
              两个山峰糊成了一坨——这就是“压低旁瓣必然加宽主瓣”的不确定性账单！试着切回<strong>矩形窗</strong>对比。
            </>
          ) : !res.detected ? (
            <>
              <strong>实时解说（强峰旁瓣淹死弱峰 ⚠）：</strong>强信号 <code>k₁ = {k1.toFixed(2)}</code> 没落在整数周期上，
              硬截断在首尾留下跳崖，{WINDOW_LABELS[windowKind]}的泄漏裙摆直接盖过了 <code>{weakDb} dB</code> 的弱信号
              （高出底噪仅 <strong>{res.weakPeakMarginDb.toFixed(1)} dB</strong>）。点上方「<strong>换布莱克曼窗</strong>」把裙摆压下去！
            </>
          ) : (
            <>
              <strong>实时解说（成功抓出弱信号 ✓）：</strong>当前 <strong>{WINDOW_LABELS[windowKind]}</strong> 把 <code>k₂ = {k2.toFixed(1)}</code> 处的弱信号
              稳稳托出底噪 <strong>{res.weakPeakMarginDb.toFixed(1)} dB</strong>（
              {windowKind === 'rect' && Math.abs(k1 - Math.round(k1)) < 0.05
                ? '恰好踩中整周期，所有泄漏都精准落在其他频点零点上！'
                : '柔和的窗包络消除了边界断崖，大幅压制了频谱泄漏。'}
              ）
            </>
          )}
        </div>
      </div>
    </div>
  );
};
