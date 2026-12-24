import React, { useEffect, useMemo, useRef, useState } from 'react';
import { simulateGpsAcquire, simulateQam16 } from '../../math/everydayCases';
import { compareYcbcrImage, type SceneName } from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { drawRgbImageToCanvas, ImageCompareCurtain } from '../../viz/MediaCompare';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

/** U01：手机 Wi-Fi / 4G 16-QAM 调制解调 */
export const U01CaseLab: React.FC = () => {
  const [snrDb, setSnrDb] = useState<number>(14);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => simulateQam16(snrDb, 202601), [snrDb]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 230;
    const ctx = setupHiDPICanvas(c, width, h);
    const size = Math.min(width - 40, h);
    const r = makeRect(width, h, { l: (width - size) / 2, r: (width - size) / 2, t: 28, b: 26 });
    const mx = linearScale([-1.35, 1.35], [r.left, r.right]);
    const my = linearScale([-1.35, 1.35], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '-I' }, { value: 0, label: '0' }, { value: 1, label: '+I' }],
      yTicks: [{ value: -1, label: '-Q' }, { value: 0, label: '0' }, { value: 1, label: '+Q' }],
      yLabel: `16-QAM 星座判决（SNR=${snrDb} dB，误码率 SER=${(sim.ser * 100).toFixed(1)}%）`,
    });
    const norm = Math.sqrt(10);
    // 理想 16 个星座格点
    for (const iLv of [-3, -1, 1, 3]) {
      for (const qLv of [-3, -1, 1, 3]) {
        ctx.strokeStyle = 'rgba(5,150,105,0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(mx(iLv / norm), my(qLv / norm), 9, 0, Math.PI * 2); ctx.stroke();
      }
    }
    sim.rx.forEach((pt, idx) => {
      const tx = sim.tx[idx];
      const err = Math.hypot(pt.re - tx.re, pt.im - tx.im) > 1 / norm;
      ctx.fillStyle = err ? 'rgba(220,38,38,0.85)' : 'rgba(37,99,235,0.72)';
      ctx.beginPath(); ctx.arc(mx(pt.re), my(pt.im), 3.4, 0, Math.PI * 2); ctx.fill();
    });
  }, [sim, snrDb, width]);

  return (
    <div className="lab-card case-card" id="u01-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 调制解调</span>
          <h4 className="lab-title">手机 4G/5G/Wi-Fi 怎么用两路正交波一次传 4 个比特？（16-QAM）</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <p className="hint-text" style={{ marginTop: 0, marginBottom: 10 }}>
          因为 <MathTex tex="\cos(\omega_{\mathrm{c}} t)" /> 和 <MathTex tex="\sin(\omega_{\mathrm{c}} t)" /> 互相垂直（正交），同一根电磁波能同时背着 <strong>I 路</strong> 和 <strong>Q 路</strong> 两条互不串台的坐标（各取 4 个电平 = 16 个点 = 4 bit）。拖动信噪比看看点云怎么从清晰 16 宫格炸成误码！
        </p>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 250 }}>
            <div className="slider-label"><span>信道信噪比 SNR</span><span className="slider-value">{snrDb} dB</span></div>
            <input type="range" className="styled-range" min={2} max={26} step={1} value={snrDb} onChange={(e) => setSnrDb(parseInt(e.target.value, 10))} />
          </div>
          <div className="metric-card" style={{ padding: '6px 14px' }}>
            <span className="metric-label">错判符号数：</span>
            <strong style={{ color: sim.errors === 0 ? COLORS.proj : COLORS.error, fontFamily: 'var(--font-mono)' }}>
              {sim.errors} / {sim.total} ({(sim.ser * 100).toFixed(1)}%)
            </strong>
          </div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};

/** U02：GPS 弱信号伪随机码匹配捕获 */
export const U02CaseLab: React.FC = () => {
  const [noiseStd, setNoiseStd] = useState<number>(1.8);
  const [trueDelay, setTrueDelay] = useState<number>(17);
  const wrapRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => simulateGpsAcquire(noiseStd, trueDelay, 202602), [noiseStd, trueDelay]);

  useEffect(() => {
    const c1 = c1Ref.current, c2 = c2Ref.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300, h = 185;
    const xs = sim.received.map((_, i) => i);

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 16, t: 32, b: 26 });
    const yMax = Math.max(2.5, ...sim.received.map(Math.abs)) * 1.1;
    const mx1 = linearScale([0, 30], [r1.left, r1.right]);
    const my1 = linearScale([-yMax, yMax], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 15, label: '15' }, { value: 30, label: '30' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `接收信号（SNR = ${sim.inputSnrDb.toFixed(1)} dB）`,
    });
    drawCurve(ctx1, xs, sim.received, mx1, my1, COLORS.error, { lineWidth: 1.7 });

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 42, r: 16, t: 32, b: 26 });
    const mx2 = linearScale([0, 30], [r2.left, r2.right]);
    const my2 = linearScale([-0.5, 1.48], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: trueDelay, label: `${trueDelay}` }, { value: 30, label: '30' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `相关峰（延迟=${sim.peakDelay}，+${sim.gainDb.toFixed(1)} dB）`,
    });
    drawCurve(ctx2, xs, sim.corr, mx2, my2, sim.peakDelay === trueDelay ? COLORS.proj : COLORS.error, { lineWidth: 2.3 });
    ctx2.fillStyle = sim.peakDelay === trueDelay ? COLORS.proj : COLORS.error;
    ctx2.beginPath(); ctx2.arc(mx2(sim.peakDelay), my2(sim.peakVal), 5.2, 0, Math.PI * 2); ctx2.fill();
  }, [sim, trueDelay, width]);

  return (
    <div className="lab-card case-card" id="u02-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 卫星导航</span>
          <h4 className="lab-title">GPS 信号比背景噪声弱十几倍，手机是怎么精准定位的？（匹配相关峰）</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 210 }}><div className="slider-label"><span>噪声标准差 σ</span><span className="slider-value">{noiseStd.toFixed(1)}</span></div><input type="range" className="styled-range" min={0.4} max={3.5} step={0.1} value={noiseStd} onChange={(e) => setNoiseStd(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 210 }}><div className="slider-label"><span>卫星真实延迟（码片）</span><span className="slider-value">{trueDelay}</span></div><input type="range" className="styled-range" min={2} max={28} step={1} value={trueDelay} onChange={(e) => setTrueDelay(parseInt(e.target.value, 10))} /></div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={c1Ref} /></div>
          <div className="canvas-frame"><canvas ref={c2Ref} /></div>
        </div>
        <div className={`status-banner ${sim.peakDelay === trueDelay ? 'ok' : 'warn'}`}>
          <strong>噪声底里捞针：</strong>把 31 个码片跟本地密码本做内积，有效信号同向叠加 31 倍，噪声正负抵消只涨 √31 倍——净赚 <strong>+{sim.gainDb.toFixed(1)} dB</strong> 处理增益！真实 GPS 码长 1023，增益高达 +30 dB。
        </div>
      </div>
    </div>
  );
};

/** U03：视频/照片 YCbCr 4:2:0 色度下采样（96×96 高清全彩 + 卷帘对比） */
export const U03CaseLab: React.FC = () => {
  const [scene, setScene] = useState<SceneName>('stripeBoard');
  const [compareTarget, setCompareTarget] = useState<'rgb' | 'ycbcr'>('rgb');
  const cYRef = useRef<HTMLCanvasElement>(null);
  const cCbRef = useRef<HTMLCanvasElement>(null);
  const cCrRef = useRef<HTMLCanvasElement>(null);
  const cmp = useMemo(() => compareYcbcrImage(scene, 96), [scene]);

  useEffect(() => {
    const drawThumb = (canvas: HTMLCanvasElement | null, img: typeof cmp.yImg, title: string) => {
      if (!canvas) return;
      const w = canvas.parentElement?.clientWidth || 160;
      const h = 112;
      const ctx = setupHiDPICanvas(canvas, w, h);
      const size = Math.min(w - 16, h - 26);
      const ox = (w - size) / 2;
      ctx.fillStyle = COLORS.textDark;
      ctx.font = 'bold 10.5px "Inter", "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 14);
      drawRgbImageToCanvas(ctx, img, ox, 20, size, size, false);
      ctx.strokeStyle = '#cbd5e1';
      ctx.strokeRect(ox, 20, size, size);
    };
    drawThumb(cYRef.current, cmp.yImg, 'Y 亮度（保留全分辨率）');
    drawThumb(cCbRef.current, cmp.cbImg, 'Cb 蓝色差（砍剩 1/4）');
    drawThumb(cCrRef.current, cmp.crImg, 'Cr 红色差（砍剩 1/4）');
  }, [cmp]);

  const activeImg = compareTarget === 'rgb' ? cmp.rgbSub : cmp.ycbcrSub;
  const activeLabel =
    compareTarget === 'rgb'
      ? `RGB 暴力减半（${cmp.rgbPsnr.toFixed(1)} dB）`
      : `YCbCr 4:2:0（${cmp.ycbcrPsnr.toFixed(1)} dB ✓）`;

  return (
    <div className="lab-card case-card" id="u03-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 视频图像</span>
          <h4 className="lab-title">刷短视频不卡顿的秘密：换到 YCbCr 基把颜色砍掉 75% 却几乎看不出糊！</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${scene === 'stripeBoard' ? 'active' : ''}`} onClick={() => setScene('stripeBoard')}>条纹测试卡</button>
          <button type="button" className={`seg-btn ${scene === 'citySunset' ? 'active' : ''}`} onClick={() => setScene('citySunset')}>城市日落</button>
        </div>
      </div>
      <div className="lab-body">
        <p className="hint-text" style={{ marginTop: 0, marginBottom: 10 }}>
          人眼对明暗细节（亮度 <MathTex tex="Y" />）极度敏感，对颜色变化（色度 <MathTex tex="C_{\mathrm{b}}, C_{\mathrm{r}}" />）却很迟钝。H.264/HEVC/JPEG 先做 <strong>3×3 换基去相关</strong>：保留全分辨率 <MathTex tex="Y" />，把 <MathTex tex="C_{\mathrm{b}}, C_{\mathrm{r}}" /> 面积砍成 1/4（数据量直接省掉一半！）。
        </p>
        <div className="lab-controls" style={{ marginBottom: 10 }}>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${compareTarget === 'rgb' ? 'active' : ''}`} onClick={() => setCompareTarget('rgb')}>
              对比：RGB 暴力减半（{cmp.rgbPsnr.toFixed(1)} dB）
            </button>
            <button type="button" className={`seg-btn ${compareTarget === 'ycbcr' ? 'active' : ''}`} onClick={() => setCompareTarget('ycbcr')}>
              对比：YCbCr 4:2:0（{cmp.ycbcrPsnr.toFixed(1)} dB）
            </button>
          </div>
          <span className="hint-text" style={{ margin: 0 }}>同样省掉 50% 数据量，净赚 <strong>+{(cmp.ycbcrPsnr - cmp.rgbPsnr).toFixed(1)} dB</strong>！</span>
        </div>
        <ImageCompareCurtain
          before={cmp.orig}
          after={activeImg}
          beforeLabel="原始 96×96 高清图"
          afterLabel={activeLabel}
          height={252}
          diffGain={5}
          caption="提示：切到「×5 误差图」或拖动卷帘到细条纹与建筑窗格上，RGB 误差大片亮黄，YCbCr 4:2:0 几乎一片深蓝！"
        />
        <div className="grid-3" style={{ marginTop: 12 }}>
          <div className="canvas-frame" style={{ padding: 6 }}><canvas ref={cYRef} /></div>
          <div className="canvas-frame" style={{ padding: 6 }}><canvas ref={cCbRef} /></div>
          <div className="canvas-frame" style={{ padding: 6 }}><canvas ref={cCrRef} /></div>
        </div>
      </div>
    </div>
  );
};
