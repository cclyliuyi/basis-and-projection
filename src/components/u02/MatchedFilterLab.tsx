import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  TEMPLATE_LABEL,
  type TemplateKey,
  analyzeCorrelation,
  getTemplate,
  linearFilterSnr,
  shiftTemplate,
  slidingCorrelation,
  synthesizeReceivedSignal,
} from '../../math/u02';
import {
  COLORS,
  drawCurve,
  drawGridAndAxes,
  linearScale,
  makeRect,
  setupHiDPICanvas,
} from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { LinkedToken, MathTex } from '../MathTex';

const TOTAL_LEN = 160;
const EMBED_AT = 70;

export const MatchedFilterLab: React.FC = () => {
  const [templateKey, setTemplateKey] = useState<TemplateKey>('barker');
  const [snrDb, setSnrDb] = useState<number>(0);
  const [delayMismatch, setDelayMismatch] = useState<number>(0);
  const [activeToken, setActiveToken] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const tplRef = useRef<HTMLCanvasElement>(null);
  const sigRef = useRef<HTMLCanvasElement>(null);
  const corrRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const sim = useMemo(() => {
    const s = getTemplate(templateKey);
    const h = shiftTemplate(s, delayMismatch);
    const { signal, sigma } = synthesizeReceivedSignal(s, TOTAL_LEN, EMBED_AT, snrDb, 42, 0);
    const corr = slidingCorrelation(signal, h);
    const stats = analyzeCorrelation(corr, EMBED_AT);
    const snrOut = linearFilterSnr(s, h, sigma);
    const snrMax = linearFilterSnr(s, s, sigma);
    return { s, h, signal, corr, stats, snrOut, snrMax };
  }, [templateKey, snrDb, delayMismatch]);

  // 模板对比小图
  useEffect(() => {
    const canvas = tplRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 260;
    const h = 135;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const rect = makeRect(w, h, { l: 34, r: 10, t: 26, b: 22 });
    const mapX = linearScale([0, sim.s.length - 1], [rect.left, rect.right]);
    const mapY = linearScale([-1.35, 1.35], [rect.bottom, rect.top]);
    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: 0, label: '0' },
        { value: 6, label: '6' },
        { value: 12, label: '12' },
      ],
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: '发射波形 s(蓝) vs 接收模板 h(橙)',
    });
    const xs = sim.s.map((_, i) => i);
    drawCurve(ctx, xs, sim.s, mapX, mapY, COLORS.signal, {
      lineWidth: activeToken === 's' ? 3 : 2,
      alpha: activeToken === 'h' ? 0.35 : 1,
    });
    drawCurve(ctx, xs, sim.h, mapX, mapY, COLORS.basis, {
      lineWidth: activeToken === 'h' ? 3 : 2,
      dashed: delayMismatch !== 0,
      alpha: activeToken === 's' ? 0.35 : 1,
    });
  }, [sim, width, activeToken, delayMismatch]);

  // 含噪接收信号
  useEffect(() => {
    const canvas = sigRef.current;
    if (!canvas) return;
    const w = canvas.parentElement?.clientWidth || 540;
    const h = 135;
    const ctx = setupHiDPICanvas(canvas, w, h);
    const rect = makeRect(w, h, { l: 42, r: 12, t: 26, b: 22 });
    const ymax = Math.max(2, ...sim.signal.map(Math.abs)) * 1.1;
    const mapX = linearScale([0, TOTAL_LEN - 1], [rect.left, rect.right]);
    const mapY = linearScale([-ymax, ymax], [rect.bottom, rect.top]);
    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: 0, label: '0' },
        { value: EMBED_AT, label: `${EMBED_AT}` },
        { value: TOTAL_LEN - 1, label: `${TOTAL_LEN - 1}` },
      ],
      yTicks: [
        { value: -1, label: '-1' },
        { value: 0, label: '0' },
        { value: 1, label: '1' },
      ],
      yLabel: '接收信号 r = s + n（绿框为真实位置）',
    });
    ctx.save();
    ctx.fillStyle = 'rgba(5, 150, 105, 0.14)';
    ctx.fillRect(mapX(EMBED_AT), rect.top, mapX(EMBED_AT + sim.s.length - 1) - mapX(EMBED_AT), rect.height);
    ctx.restore();
    drawCurve(ctx, sim.signal.map((_, i) => i), sim.signal, mapX, mapY, COLORS.signal, {
      lineWidth: activeToken === 's' ? 2.1 : 1.4,
    });
  }, [sim, width, activeToken]);

  // 滑动内积输出
  useEffect(() => {
    const canvas = corrRef.current;
    if (!canvas) return;
    const h = 170;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 44, r: 14, t: 28, b: 26 });
    const ymax = Math.max(12, ...sim.corr.map(Math.abs)) * 1.15;
    const mapX = linearScale([0, sim.corr.length - 1], [rect.left, rect.right]);
    const mapY = linearScale([-ymax * 0.65, ymax], [rect.bottom, rect.top]);
    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: 0, label: '0' },
        { value: EMBED_AT, label: `真实=${EMBED_AT}` },
        { value: sim.corr.length - 1, label: `${sim.corr.length - 1}` },
      ],
      yTicks: [
        { value: 0, label: '0' },
        { value: 13, label: '13' },
      ],
      yLabel: '匹配滤波输出 y[n] = ⟨r[n:n+L], h⟩',
    });
    drawCurve(ctx, sim.corr.map((_, i) => i), sim.corr, mapX, mapY, COLORS.proj, {
      lineWidth: activeToken === 'snr' ? 2.8 : 2,
    });
    ctx.save();
    ctx.fillStyle = sim.stats.hit ? COLORS.proj : COLORS.error;
    ctx.beginPath();
    ctx.arc(mapX(sim.stats.peakIdx), mapY(sim.stats.peakVal), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }, [sim, width, activeToken]);

  const outDb = 10 * Math.log10(Math.max(1e-6, sim.snrOut));
  const maxDb = 10 * Math.log10(Math.max(1e-6, sim.snrMax));

  return (
    <div className="lab-card" id="u02-matched">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验室</span>
          <h4 className="lab-title">匹配滤波实验台：选暗号、调噪声、故意弄歪模板</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setTemplateKey('barker'); setSnrDb(-4); setDelayMismatch(0); }}>
            巴克码低噪捞针 SNR=-4dB
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setTemplateKey('rect'); setSnrDb(-4); setDelayMismatch(0); }}>
            矩形脉冲胖峰易跑偏
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setTemplateKey('barker'); setSnrDb(4); setDelayMismatch(3); }}>
            模板错位 3 点失配 ⚠
          </button>
        </div>

        <div className="lab-controls">
          <div className="seg-group" role="tablist" aria-label="模板选择">
            {(Object.keys(TEMPLATE_LABEL) as TemplateKey[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${templateKey === k ? 'active' : ''}`}
                onClick={() => setTemplateKey(k)}
              >
                {TEMPLATE_LABEL[k]}
              </button>
            ))}
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>输入 SNR</span>
              <span className="slider-value">{snrDb.toFixed(1)} dB</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-8}
              max={16}
              step={0.5}
              value={snrDb}
              onChange={(e) => setSnrDb(parseFloat(e.target.value))}
            />
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>模板错位（失配）</span>
              <span className="slider-value">{delayMismatch} 点</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-5}
              max={5}
              step={1}
              value={delayMismatch}
              onChange={(e) => setDelayMismatch(parseInt(e.target.value, 10))}
            />
          </div>
        </div>

        <div className="formula-bar">
          <LinkedToken
            id="snr"
            activeId={activeToken}
            onActiveChange={setActiveToken}
            tone="proj"
            tex="\mathrm{SNR}_{\mathrm{out}}"
          />
          <MathTex tex="=" />
          <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.15 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, paddingBottom: 3, borderBottom: '1.5px solid var(--text-primary)' }}>
              <MathTex tex="|\langle" />
              <LinkedToken
                id="s"
                activeId={activeToken}
                onActiveChange={setActiveToken}
                tone="signal"
                tex="s"
              />
              <MathTex tex="," />
              <LinkedToken
                id="h"
                activeId={activeToken}
                onActiveChange={setActiveToken}
                tone="basis"
                tex="h"
              />
              <MathTex tex="\rangle|^2" />
            </div>
            <div style={{ paddingTop: 3 }}>
              <MathTex tex="\sigma^2 \|h\|^2" />
            </div>
          </div>
          <MathTex tex="\;\le\; \dfrac{\|s\|^2}{\sigma^2}" />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: width > 720 ? 'minmax(0, 1fr) minmax(0, 1.9fr)' : 'minmax(0, 1fr)',
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div className="canvas-frame">
            <canvas ref={tplRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={sigRef} />
          </div>
        </div>

        <div className="canvas-frame">
          <canvas ref={corrRef} />
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">是否命中真位置（±1 点）</div>
            <div className={`metric-val ${sim.stats.hit ? 'green' : 'red'}`}>
              {sim.stats.hit ? `命中 n=${sim.stats.peakIdx}` : `跑偏 n=${sim.stats.peakIdx}`}
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">主峰 / 最大旁瓣比 (PSR)</div>
            <div className="metric-val blue">{sim.stats.psrDb.toFixed(1)} dB</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">当前输出 SNR（理论上限 {maxDb.toFixed(1)} dB）</div>
            <div className={`metric-val ${delayMismatch === 0 ? 'green' : 'orange'}`}>
              {outDb.toFixed(1)} dB
            </div>
          </div>
        </div>

        <div className={`live-narrator-bar${!sim.stats.hit || delayMismatch !== 0 ? ' warn' : ''}`}>
          {delayMismatch !== 0 ? (
            <>
              <strong>实时解说（模板失配扣分 ⚠）：</strong>接收模板错开了 <strong>{delayMismatch}</strong> 点，
              Cauchy–Schwarz 夹角不再是 0°！输出信噪比从理论天花板 <code>{maxDb.toFixed(1)} dB</code> 跌至{' '}
              <code>{outDb.toFixed(1)} dB</code>（白白损失 <strong>{Math.max(0, maxDb - outDb).toFixed(1)} dB</strong>），
              当前峰值 {sim.stats.hit ? `仍勉强落在 n=${sim.stats.peakIdx}` : `已跑偏到假位置 n=${sim.stats.peakIdx}`}。
            </>
          ) : !sim.stats.hit ? (
            <>
              <strong>实时解说（低噪跑偏 ⚠）：</strong>当前输入 SNR 仅 <code>{snrDb.toFixed(1)} dB</code>，
              {TEMPLATE_LABEL[templateKey]}的主峰/旁瓣比只有 <strong>{sim.stats.psrDb.toFixed(1)} dB</strong>，
              噪声偶然抬高了假峰（跑偏至 <code>n={sim.stats.peakIdx}</code>，真位置 <code>{EMBED_AT}</code>）。切到<strong>巴克码-13</strong>看看尖峰压缩威力！
            </>
          ) : (
            <>
              <strong>实时解说（精确锁定 ✓）：</strong>接收模板与真暗号严丝合缝对齐（损失 <strong>0.0 dB</strong>），
              输出 SNR 摸到 Cauchy–Schwarz 上限 <strong>{maxDb.toFixed(1)} dB</strong>，主峰/最大旁瓣比 PSR ={' '}
              <strong>{sim.stats.psrDb.toFixed(1)} dB</strong>，稳稳在 <code>n={sim.stats.peakIdx}</code> 处捞出信号！
            </>
          )}
        </div>

        <p className="hint-text">
          试一试：对比<strong>巴克码-13</strong>与<strong>随机 ±1 码</strong>和<strong>矩形脉冲</strong>——巴克码的峰特别尖、旁瓣特别矮；再把“模板错位”调成非零，看看为什么通信接收机一定要先做“同步”。
        </p>
      </div>
    </div>
  );
};
