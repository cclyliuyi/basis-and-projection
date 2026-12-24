import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  compareDataOnlyVsPinn,
  minL1OnLine,
  minL2OnLine,
  runCompressedSensingDemo,
  runFnoLayerDemo,
} from '../../math/u19';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const FNO_SIG = Array.from({ length: 64 }, (_, n) => {
  const t = (2 * Math.PI * n) / 64;
  return 0.9 * Math.sin(2 * t) + 0.45 * Math.cos(5 * t) + 0.35 * Math.sin(14 * t);
});

export const PhysicsMeetsMlLab: React.FC = () => {
  const [slopeA, setSlopeA] = useState<number>(2.1);
  const [sampleM, setSampleM] = useState<number>(10);
  const [denseMode, setDenseMode] = useState<boolean>(false);
  const [mu, setMu] = useState<number>(0.8);
  const [freqK, setFreqK] = useState<number>(2);
  const [fnoModes, setFnoModes] = useState<number>(6);

  const wrapRef = useRef<HTMLDivElement>(null);
  const geoRef = useRef<HTMLCanvasElement>(null);
  const csRef = useRef<HTMLCanvasElement>(null);
  const pinnRef = useRef<HTMLCanvasElement>(null);
  const fnoRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const l2Pt = useMemo(() => minL2OnLine(slopeA, 1, 2), [slopeA]);
  const l1Pt = useMemo(() => minL1OnLine(slopeA, 1, 2), [slopeA]);
  const cs = useMemo(
    () => runCompressedSensingDemo({ denseMode, M: sampleM, lambda: 0.032, iters: 280 }),
    [denseMode, sampleM],
  );
  const pinn = useMemo(
    () => compareDataOnlyVsPinn({ freqK, physicsWeight: mu, basisCount: 6 }),
    [freqK, mu],
  );
  const fno = useMemo(() => runFnoLayerDemo(FNO_SIG, fnoModes, 0.25), [fnoModes]);

  useEffect(() => {
    const cGeo = geoRef.current;
    const cCs = csRef.current;
    const cPinn = pinnRef.current;
    const cFno = fnoRef.current;
    if (!cGeo || !cCs || !cPinn || !cFno) return;

    // 1. L² 圆 vs L¹ 菱形碰线几何证明
    const w1 = cGeo.parentElement?.clientWidth || 340;
    const h1 = 230;
    const ctx1 = setupHiDPICanvas(cGeo, w1, h1);
    const r1 = makeRect(w1, h1, { l: 38, r: 22, t: 30, b: 26 });
    const lim = 2.4;
    const mx1 = linearScale([-lim, lim], [r1.left, r1.right]);
    const my1 = linearScale([-lim, lim], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yLabel: `几何：${slopeA.toFixed(1)}s₁ + s₂ = 2`,
    });

    // L² 圆
    ctx1.save();
    ctx1.strokeStyle = COLORS.error;
    ctx1.lineWidth = 1.8;
    ctx1.beginPath();
    const radPx = Math.abs(mx1(l2Pt.norm) - mx1(0));
    const radPy = Math.abs(my1(l2Pt.norm) - my1(0));
    ctx1.ellipse(mx1(0), my1(0), radPx, radPy, 0, 0, Math.PI * 2);
    ctx1.stroke();
    ctx1.restore();

    // L¹ 菱形
    ctx1.save();
    ctx1.strokeStyle = COLORS.proj;
    ctx1.fillStyle = 'rgba(5, 150, 105, 0.12)';
    ctx1.lineWidth = 2;
    const d = l1Pt.norm;
    ctx1.beginPath();
    ctx1.moveTo(mx1(d), my1(0));
    ctx1.lineTo(mx1(0), my1(d));
    ctx1.lineTo(mx1(-d), my1(0));
    ctx1.lineTo(mx1(0), my1(-d));
    ctx1.closePath();
    ctx1.fill();
    ctx1.stroke();
    ctx1.restore();

    // 仿射解直线
    const lineXs = [-lim, lim];
    const lineYs = lineXs.map((x) => 2 - slopeA * x);
    drawCurve(ctx1, lineXs, lineYs, mx1, my1, COLORS.signal, { lineWidth: 2.2 });

    // 切点
    ctx1.fillStyle = COLORS.error;
    ctx1.beginPath();
    ctx1.arc(mx1(l2Pt.x), my1(l2Pt.y), 5, 0, Math.PI * 2);
    ctx1.fill();
    ctx1.fillStyle = COLORS.proj;
    ctx1.beginPath();
    ctx1.arc(mx1(l1Pt.x), my1(l1Pt.y), 6, 0, Math.PI * 2);
    ctx1.fill();
    ctx1.font = 'bold 10.5px "Inter", sans-serif';
    const cornerLabel = `L¹(${l1Pt.x.toFixed(2)}, ${l1Pt.y.toFixed(2)})`;
    const placeLeft = l1Pt.x > 0.35;
    ctx1.textAlign = placeLeft ? 'right' : 'left';
    ctx1.fillText(cornerLabel, mx1(l1Pt.x) + (placeLeft ? -8 : 8), my1(l1Pt.y) + 14);

    // 2. 欠采样稀疏恢复（L² 失败 vs L¹ ISTA 成功）
    const w2 = cCs.parentElement?.clientWidth || 380;
    const h2 = 230;
    const ctx2 = setupHiDPICanvas(cCs, w2, h2);
    const r2 = makeRect(w2, h2, { l: 42, r: 12, t: 26, b: 26 });
    const xs2 = cs.trueSignal.map((_, i) => i);
    const mx2 = linearScale([0, cs.N - 1], [r2.left, r2.right]);
    const my2 = linearScale([-1.2, 1.2], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 16, label: '16' }, { value: 31, label: '31' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `仅采 ${cs.M}/${cs.N} 点 · 蓝虚=真值 红=L² 绿=L¹`,
    });
    drawCurve(ctx2, xs2, cs.trueSignal, mx2, my2, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx2, xs2, cs.l2Signal, mx2, my2, COLORS.error, { lineWidth: 1.5, alpha: 0.8 });
    drawCurve(ctx2, xs2, cs.l1Signal, mx2, my2, COLORS.proj, { lineWidth: 2.3 });
    for (const idx of cs.sampleIndices) {
      ctx2.fillStyle = COLORS.basis;
      ctx2.beginPath();
      ctx2.arc(mx2(idx), my2(cs.trueSignal[idx]), 3.3, 0, Math.PI * 2);
      ctx2.fill();
    }

    // 3. PINN vs 纯数据拟合（两端各 2 个点，中间留白）
    const w3 = cPinn.parentElement?.clientWidth || 360;
    const h3 = 215;
    const ctx3 = setupHiDPICanvas(cPinn, w3, h3);
    const r3 = makeRect(w3, h3, { l: 46, r: 14, t: 26, b: 26 });
    const peak = Math.max(0.02, ...pinn.exact.map(Math.abs), ...pinn.pinn.map(Math.abs)) * 1.25;
    const mx3 = linearScale([0, 1], [r3.left, r3.right]);
    const my3 = linearScale([freqK >= 2 ? -peak : -peak * 0.45, peak], [r3.bottom, r3.top]);
    drawGridAndAxes(ctx3, r3, mx3, my3, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1' }],
      yTicks: [{ value: 0, label: '0' }, { value: peak * 0.8, label: (peak * 0.8).toFixed(3) }],
      yLabel: `PINN μ=${mu.toFixed(1)} · 蓝虚=真 红=数据 绿=PINN`,
    });
    drawCurve(ctx3, pinn.xs, pinn.exact, mx3, my3, COLORS.signal, { lineWidth: 2, dashed: true });
    drawCurve(ctx3, pinn.xs, pinn.dataOnly, mx3, my3, COLORS.error, { lineWidth: 1.8 });
    drawCurve(ctx3, pinn.xs, pinn.pinn, mx3, my3, COLORS.proj, { lineWidth: 2.3 });
    for (const pt of pinn.dataPts) {
      ctx3.fillStyle = COLORS.basis;
      ctx3.beginPath();
      ctx3.arc(mx3(pt.x), my3(pt.y), 4.5, 0, Math.PI * 2);
      ctx3.fill();
    }

    // 4. 1D FNO 截断低频傅里叶模式算子
    const w4 = cFno.parentElement?.clientWidth || 360;
    const h4 = 215;
    const ctx4 = setupHiDPICanvas(cFno, w4, h4);
    const r4 = makeRect(w4, h4, { l: 42, r: 14, t: 26, b: 26 });
    const xs4 = FNO_SIG.map((_, i) => i);
    const mx4 = linearScale([0, 63], [r4.left, r4.right]);
    const my4 = linearScale([-1.7, 1.7], [r4.bottom, r4.top]);
    drawGridAndAxes(ctx4, r4, mx4, my4, {
      xTicks: [{ value: 0, label: '0' }, { value: 32, label: '32' }, { value: 63, label: '63' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `FNO 截断保留前 ${fnoModes} 个低频模式（紫=输出，蓝虚=输入）`,
    });
    drawCurve(ctx4, xs4, FNO_SIG, mx4, my4, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctx4, xs4, fno.output, mx4, my4, COLORS.accent, { lineWidth: 2.4 });
  }, [slopeA, l2Pt, l1Pt, cs, pinn, mu, freqK, fno, fnoModes, width]);

  return (
    <div className="lab-card" id="u19-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验</span>
          <h4 className="lab-title">压缩感知 L¹ 尖角 · PINN 配点余量 · FNO 傅里叶神经算子</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label">
              <span>解直线斜率 a</span>
              <span className="slider-value">{slopeA.toFixed(1)}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0.4}
              max={3.0}
              step={0.1}
              value={slopeA}
              onChange={(e) => setSlopeA(Number(e.target.value))}
            />
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>采样点数 M/32</span>
              <span className="slider-value">{sampleM}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={6}
              max={20}
              step={1}
              value={sampleM}
              onChange={(e) => setSampleM(Number(e.target.value))}
            />
          </div>

          <button
            type="button"
            className={`lab-btn ${denseMode ? 'danger-active' : 'success-active'}`}
            onClick={() => setDenseMode((v) => !v)}
          >
            {denseMode ? '当前：非稀疏信号（失效测试）' : '当前：稀疏信号（突破 Nyquist）'}
          </button>
        </div>

        <div className="grid-2" style={{ marginBottom: 16 }}>
          <div className="canvas-frame">
            <canvas ref={geoRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={csRef} />
          </div>
        </div>

        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label">
              <span>PINN 物理权重 μ</span>
              <span className="slider-value">{mu.toFixed(1)}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={2.0}
              step={0.1}
              value={mu}
              onChange={(e) => setMu(Number(e.target.value))}
            />
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>PDE 源项频率 k</span>
              <span className="slider-value">{freqK}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={1}
              max={3}
              step={1}
              value={freqK}
              onChange={(e) => setFreqK(Number(e.target.value))}
            />
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>FNO 保留频模数</span>
              <span className="slider-value">{fnoModes}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={1}
              max={15}
              step={1}
              value={fnoModes}
              onChange={(e) => setFnoModes(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas ref={pinnRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={fnoRef} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">压缩感知 L² 相对误差</div>
            <div className="metric-val red">{(cs.l2Error * 100).toFixed(1)}%</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">压缩感知 L¹ 相对误差</div>
            <div className={`metric-val ${cs.l1Error < 0.25 ? 'green' : 'red'}`}>
              {(cs.l1Error * 100).toFixed(1)}%
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">纯数据拟合误差</div>
            <div className="metric-val red">{pinn.dataOnlyErr.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">PINN 误差（配点余量）</div>
            <div className={`metric-val ${pinn.pinnErr < pinn.dataOnlyErr * 0.4 ? 'green' : 'orange'}`}>
              {pinn.pinnErr.toFixed(4)}
            </div>
          </div>
        </div>

        <div className="status-banner ok">
          <strong>三大跨界合流一眼看穿：</strong>
          压缩感知 = 在<strong>稀疏基</strong>上用 L¹ 菱形尖角替代 L² 圆；PINN = 把 U12 配点加权余量法塞进损失函数补齐中间数据空白；FNO = 把 U04 傅里叶频域乘子升级成可训练神经网络！
        </div>
      </div>
    </div>
  );
};
