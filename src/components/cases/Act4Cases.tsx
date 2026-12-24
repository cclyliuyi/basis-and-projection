import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  denoiseEcgWavelet,
  fmcwPulseCompress,
  solvePcbThermal1D,
  synthesizeArrayPattern,
  wienerDeblur1D,
  type ArrayWindowKind,
} from '../../math/everydayCases';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

/** U11：5G / 雷达阵列综合加窗压低旁瓣 */
export const U11CaseLab: React.FC = () => {
  const [win, setWin] = useState<ArrayWindowKind>('uniform');
  const [steerDeg, setSteerDeg] = useState<number>(0);
  const [numElem, setNumElem] = useState<number>(16);
  const wrapRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const syn = useMemo(() => synthesizeArrayPattern(numElem, steerDeg, win), [numElem, steerDeg, win]);

  useEffect(() => {
    const c1 = c1Ref.current, c2 = c2Ref.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300, h = 190;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx1 = linearScale([0, numElem - 1], [r1.left, r1.right]);
    const my1 = linearScale([0, Math.max(...syn.weights) * 1.2], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '阵元1' }, { value: numElem - 1, label: `${numElem}` }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `阵元加权分布（${win === 'uniform' ? '均匀等幅' : win === 'hann' ? '汉宁窗' : 'Blackman 低旁瓣'}）`,
    });
    const bw = Math.max(4, (r1.width / numElem) * 0.55);
    syn.weights.forEach((wt, n) => {
      ctx1.fillStyle = COLORS.basis;
      ctx1.fillRect(mx1(n) - bw / 2, my1(wt), bw, r1.bottom - my1(wt));
    });

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 44, r: 18, t: 28, b: 26 });
    const mx2 = linearScale([-90, 90], [r2.left, r2.right]);
    const my2 = linearScale([-55, 2], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -90, label: '-90°' }, { value: 0, label: '0°' }, { value: 90, label: '90°' }],
      yTicks: [{ value: -40, label: '-40' }, { value: -20, label: '-20' }, { value: 0, label: '0 dB' }],
      yLabel: `最高旁瓣 SLL=${syn.sllDb.toFixed(1)} dB · 波束宽 ${syn.beamwidthDeg.toFixed(1)}°`,
    });
    drawCurve(ctx2, syn.degs, syn.db, mx2, my2, win === 'uniform' ? COLORS.error : COLORS.proj, { lineWidth: 2.2 });
  }, [syn, numElem, win, width]);

  return (
    <div className="lab-card case-card" id="u11-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 阵列综合</span>
          <h4 className="lab-title">5G 基站 / 相控阵雷达阵列综合：加窗把干扰旁瓣从 −13 dB 压到 −40 dB！</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${win === 'uniform' ? 'active' : ''}`} onClick={() => setWin('uniform')}>均匀窗 (−13 dB)</button>
          <button type="button" className={`seg-btn ${win === 'hann' ? 'active' : ''}`} onClick={() => setWin('hann')}>汉宁窗 (−31 dB)</button>
          <button type="button" className={`seg-btn ${win === 'blackman' ? 'active' : ''}`} onClick={() => setWin('blackman')}>Blackman（超低）</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>波束指向角 θ₀</span><span className="slider-value">{steerDeg}°</span></div><input type="range" className="styled-range" min={-45} max={45} step={5} value={steerDeg} onChange={(e) => setSteerDeg(parseInt(e.target.value, 10))} /></div>
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>阵元个数 N</span><span className="slider-value">{numElem}</span></div><input type="range" className="styled-range" min={8} max={24} step={2} value={numElem} onChange={(e) => setNumElem(parseInt(e.target.value, 10))} /></div>
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={c1Ref} /></div>
          <div className="canvas-frame"><canvas ref={c2Ref} /></div>
        </div>
      </div>
    </div>
  );
};

/** U12：PCB 芯片散热 1D 有限元仿真 */
export const U12CaseLab: React.FC = () => {
  const [powerW, setPowerW] = useState<number>(2.5);
  const [meshN, setMeshN] = useState<number>(16);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => solvePcbThermal1D(powerW, meshN), [powerW, meshN]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 185;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 48, r: 22, t: 28, b: 26 });
    const yMax = Math.max(95, sim.tMax + 10);
    const mx = linearScale([0, 1], [r.left, r.right]);
    const my = linearScale([20, yMax], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '板左 25°C' }, { value: 0.5, label: 'SoC 芯片' }, { value: 1, label: '板右 25°C' }],
      yTicks: [{ value: 25, label: '25°C' }, { value: 60, label: '60°C' }, { value: 85, label: '85°C' }],
      yLabel: `PCB 稳态温度分布（峰值 Tmax = ${sim.tMax.toFixed(1)} °C，网格节点 ${meshN}）`,
    });
    // 85°C 警戒线
    ctx.strokeStyle = 'rgba(220,38,38,0.5)'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(r.left, my(85)); ctx.lineTo(r.right, my(85)); ctx.stroke(); ctx.setLineDash([]);
    drawCurve(ctx, sim.xs, sim.temps, mx, my, sim.tMax > 85 ? COLORS.error : COLORS.proj, { lineWidth: 2.5 });
  }, [sim, meshN, width]);

  return (
    <div className="lab-card case-card" id="u12-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 芯片热仿真</span>
          <h4 className="lab-title">手机/笔记本散热仿真：用一维帽函数有限元预测芯片最高温度！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 210 }}><div className="slider-label"><span>SoC 功耗</span><span className="slider-value">{powerW.toFixed(1)} W</span></div><input type="range" className="styled-range" min={0.5} max={5.0} step={0.2} value={powerW} onChange={(e) => setPowerW(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 210 }}><div className="slider-label"><span>有限元网格节点 N</span><span className="slider-value">{meshN}</span></div><input type="range" className="styled-range" min={6} max={28} step={2} value={meshN} onChange={(e) => setMeshN(parseInt(e.target.value, 10))} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};

/** U13：长焦拍照运动/散焦去模糊 Wiener 滤波 */
export const U13CaseLab: React.FC = () => {
  const [reg, setReg] = useState<number>(0.05);
  const [noise, setNoise] = useState<number>(0.03);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const res = useMemo(() => wienerDeblur1D(1.7, noise, reg, 202613), [noise, reg]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 185;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const xs = res.sharp.map((_, i) => i);
    const mx = linearScale([0, 63], [r.left, r.right]);
    const my = linearScale([-0.6, 1.5], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 32, label: '32' }, { value: 63, label: '63' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `模糊 RMS=${res.blurRms.toFixed(3)} → 复原 RMS=${res.restRms.toFixed(3)}（λ=${reg.toFixed(3)}）`,
    });
    drawCurve(ctx, xs, res.sharp, mx, my, COLORS.signal, { lineWidth: 1.6, dashed: true });
    drawCurve(ctx, xs, res.blurredNoisy, mx, my, COLORS.basis, { lineWidth: 1.6, alpha: 0.7 });
    drawCurve(ctx, xs, res.restored.map((v) => Math.max(-0.6, Math.min(1.5, v))), mx, my, res.restRms < res.blurRms ? COLORS.proj : COLORS.error, { lineWidth: 2.3 });
  }, [res, reg, width]);

  return (
    <div className="lab-card case-card" id="u13-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 手机长焦</span>
          <h4 className="lab-title">拍糊的照片怎么变清？Wiener 去模糊在“细节与雪花”间走钢丝！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 220 }}><div className="slider-label"><span>正则项 λ（拉太小爆雪花！）</span><span className="slider-value">{reg.toFixed(3)}</span></div><input type="range" className="styled-range" min={0.002} max={0.35} step={0.004} value={reg} onChange={(e) => setReg(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>传感器噪声</span><span className="slider-value">{noise.toFixed(2)}</span></div><input type="range" className="styled-range" min={0.01} max={0.12} step={0.01} value={noise} onChange={(e) => setNoise(parseFloat(e.target.value))} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};

/** U14：77 GHz 车载毫米波雷达 FMCW 脉压测距 */
export const U14CaseLab: React.FC = () => {
  const [bwMHz, setBwMHz] = useState<number>(150);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => fmcwPulseCompress(bwMHz, 38), [bwMHz]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 180;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 18, t: 28, b: 26 });
    const mx = linearScale([20, 60], [r.left, r.right]);
    const my = linearScale([0, 1.15], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 25, label: '25m' }, { value: 38, label: '两车相距2.5m' }, { value: 55, label: '55m' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `带宽 B=${bwMHz} MHz ⇒ 距离分辨率 ΔR = c/(2B) = ${sim.rangeResM.toFixed(2)} m`,
    });
    const maskR = sim.ranges.filter((x) => x >= 20 && x <= 60);
    const maskP = sim.profile.filter((_, i) => sim.ranges[i] >= 20 && sim.ranges[i] <= 60);
    drawCurve(ctx, maskR, maskP, mx, my, sim.resolved ? COLORS.proj : COLORS.error, { lineWidth: 2.3 });
  }, [sim, bwMHz, width]);

  return (
    <div className="lab-card case-card" id="u14-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 自动驾驶</span>
          <h4 className="lab-title">77 GHz 车载毫米波雷达：带宽决定能不能分清并排的两辆电动车！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 250 }}><div className="slider-label"><span>扫频带宽 B</span><span className="slider-value">{bwMHz} MHz</span></div><input type="range" className="styled-range" min={50} max={500} step={25} value={bwMHz} onChange={(e) => setBwMHz(parseInt(e.target.value, 10))} /></div>
          <div className="metric-card" style={{ padding: '6px 12px' }}><span className="metric-label">能否分清两车：</span><strong style={{ color: sim.resolved ? COLORS.proj : COLORS.error }}>{sim.resolved ? '清晰双峰 ✓' : '糊成一团!'}</strong></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};

/** U15：智能手表 ECG 心电信号小波去噪 */
export const U15CaseLab: React.FC = () => {
  const [noise, setNoise] = useState<number>(0.15);
  const [thresh, setThresh] = useState<number>(0.42);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const ecg = useMemo(() => denoiseEcgWavelet(noise, thresh, 202615), [noise, thresh]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 190;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const xs = ecg.clean.map((_, i) => i);
    const maxIdx = ecg.clean.length - 1;
    const mx = linearScale([0, maxIdx], [r.left, r.right]);
    const my = linearScale([-0.7, 1.7], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: Math.round(0.39 * ecg.clean.length), label: 'R 尖峰' }, { value: maxIdx, label: String(maxIdx) }],
      yTicks: [{ value: 0, label: '0' }, { value: 1.4, label: '1.4' }],
      yLabel: `SNR: ${ecg.snrIn.toFixed(1)} dB → ${ecg.snrOut.toFixed(1)} dB（R 波保留 ${(ecg.peakKept * 100).toFixed(0)}%）`,
    });
    drawCurve(ctx, xs, ecg.noisy, mx, my, COLORS.error, { lineWidth: 1.4, alpha: 0.55 });
    drawCurve(ctx, xs, ecg.clean, mx, my, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctx, xs, ecg.denoised, mx, my, COLORS.proj, { lineWidth: 2.3 });
  }, [ecg, width]);

  return (
    <div className="lab-card case-card" id="u15-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 智能手表</span>
          <h4 className="lab-title">手表测心电图（ECG）：小波去噪干掉手抖噪声，同时保住尖锐 R 波峰！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 200 }}><div className="slider-label"><span>肌电/抖动噪声</span><span className="slider-value">{noise.toFixed(2)}</span></div><input type="range" className="styled-range" min={0.05} max={0.3} step={0.02} value={noise} onChange={(e) => setNoise(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 200 }}><div className="slider-label"><span>小波去噪阈值</span><span className="slider-value">{thresh.toFixed(2)}</span></div><input type="range" className="styled-range" min={0.05} max={0.65} step={0.02} value={thresh} onChange={(e) => setThresh(parseFloat(e.target.value))} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};
