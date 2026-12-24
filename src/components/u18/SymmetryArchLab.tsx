import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  decomposeGraphLaplacian,
  globalAveragePool,
  makeRandomFcMatrix,
  measureTranslationEquivariance,
  ropeDotProduct,
  spectralGraphFilter,
  type GraphTopology,
} from '../../math/u18';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';

const BASE_SIGNAL = [0, 0.1, 1.0, -0.45, 0.25, 0, 0, 0, -0.2, 0.15];
const CONV_KERNEL = [0.25, 0.85, -0.35];
const RANDOM_FC = makeRandomFcMatrix(BASE_SIGNAL.length, 202618);
const GRAPH_SIGNAL = [1.0, -0.7, 0.8, -0.5, 0.9, -0.6, 0.7, -0.8];

export const SymmetryArchLab: React.FC = () => {
  const [shift, setShift] = useState<number>(3);
  const [topology, setTopology] = useState<GraphTopology>('ring');
  const [modeIdx, setModeIdx] = useState<number>(2);
  const [tau, setTau] = useState<number>(1.8);
  const [posM, setPosM] = useState<number>(2);
  const [posN, setPosN] = useState<number>(6);

  const wrapRef = useRef<HTMLDivElement>(null);
  const eqRef = useRef<HTMLCanvasElement>(null);
  const graphRef = useRef<HTMLCanvasElement>(null);
  const ropeRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const eq = useMemo(
    () => measureTranslationEquivariance(BASE_SIGNAL, CONV_KERNEL, RANDOM_FC, shift),
    [shift],
  );
  const spectrum = useMemo(() => decomposeGraphLaplacian(topology, 8), [topology]);
  const filtered = useMemo(() => spectralGraphFilter(spectrum, GRAPH_SIGNAL, tau), [spectrum, tau]);
  const rope = useMemo(() => ropeDotProduct([1.1, -0.55], [0.45, 1.2], posM, posN, 0.42), [posM, posN]);
  const gapDiff = Math.abs(globalAveragePool([1, 0, 0, 0]) - globalAveragePool([0, 0, 0, 1]));

  useEffect(() => {
    const cEq = eqRef.current;
    const cGr = graphRef.current;
    const cRo = ropeRef.current;
    if (!cEq || !cGr || !cRo) return;

    // 1. 平移等变性对比（循环卷积 vs 随机全连接）
    const w1 = cEq.parentElement?.clientWidth || 720;
    const h1 = 165;
    const ctx1 = setupHiDPICanvas(cEq, w1, h1);
    const halfW = (w1 - 24) / 2;
    const xs = BASE_SIGNAL.map((_, i) => i);

    const drawPair = (offsetX: number, a: number[], b: number[], title: string, colorA: string, colorB: string) => {
      const r = makeRect(halfW, h1, { l: 38, r: 12, t: 28, b: 26 });
      ctx1.save();
      ctx1.translate(offsetX, 0);
      const mx = linearScale([0, xs.length - 1], [r.left, r.right]);
      const my = linearScale([-1.25, 1.35], [r.bottom, r.top]);
      drawGridAndAxes(ctx1, r, mx, my, {
        xTicks: [{ value: 0, label: '0' }, { value: 4, label: '4' }, { value: 9, label: '9' }],
        yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
        yLabel: title,
      });
      drawCurve(ctx1, xs, a, mx, my, colorA, { lineWidth: 2.4 });
      drawCurve(ctx1, xs, b, mx, my, colorB, { lineWidth: 2.0, dashed: true });
      ctx1.restore();
    };

    drawPair(
      0,
      eq.convOfShift,
      eq.shiftOfConv,
      `卷积：先移位再算 vs 先算再移位（误差 ${eq.convError.toFixed(4)}）`,
      COLORS.proj,
      COLORS.signal,
    );
    drawPair(
      halfW + 24,
      eq.fcOfShift,
      eq.shiftOfFc,
      `全连接 FC：彻底错位（误差 ${eq.fcError.toFixed(3)}）`,
      COLORS.error,
      COLORS.basis,
    );

    // 2. 图拉普拉斯特征模态与谱低通滤波
    const w2 = cGr.parentElement?.clientWidth || 380;
    const h2 = 245;
    const ctx2 = setupHiDPICanvas(cGr, w2, h2);
    const gx = w2 * 0.5;
    const gy = h2 * 0.52;
    const gr = Math.min(w2, h2) * 0.34;
    const mapPos = (p: [number, number]): [number, number] => [gx + p[0] * gr, gy + p[1] * gr];

    ctx2.strokeStyle = '#cbd5e1';
    ctx2.lineWidth = 2;
    for (const [u, v] of spectrum.spec.edges) {
      const p1 = mapPos(spectrum.spec.positions[u]);
      const p2 = mapPos(spectrum.spec.positions[v]);
      ctx2.beginPath();
      ctx2.moveTo(p1[0], p1[1]);
      ctx2.lineTo(p2[0], p2[1]);
      ctx2.stroke();
    }
    for (let i = 0; i < spectrum.spec.N; i++) {
      const [px, py] = mapPos(spectrum.spec.positions[i]);
      const eigVal = spectrum.vectors[i][modeIdx];
      const filtVal = filtered.filtered[i];
      const mag = Math.min(1, Math.abs(eigVal) * 1.9);
      ctx2.beginPath();
      ctx2.arc(px, py, 16, 0, Math.PI * 2);
      ctx2.fillStyle = eigVal >= 0 ? `rgba(37,99,235,${0.2 + 0.72 * mag})` : `rgba(220,38,38,${0.2 + 0.72 * mag})`;
      ctx2.fill();
      ctx2.strokeStyle = COLORS.textDark;
      ctx2.lineWidth = 1.2;
      ctx2.stroke();
      ctx2.fillStyle = mag > 0.55 ? '#fff' : COLORS.textDark;
      ctx2.font = 'bold 10.5px "JetBrains Mono", monospace';
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText(`${i}:${filtVal.toFixed(1)}`, px, py);
    }
    ctx2.fillStyle = COLORS.text;
    ctx2.font = '11px "Inter", "PingFang SC", sans-serif';
    ctx2.textAlign = 'left';
    ctx2.fillText(
      `第 ${modeIdx} 阶本征模 (λ = ${spectrum.values[modeIdx].toFixed(3)}) · 圈内为滤波后值`,
      10,
      18,
    );

    // 3. RoPE 2D 相对位置旋转盘
    const w3 = cRo.parentElement?.clientWidth || 320;
    const h3 = 245;
    const ctx3 = setupHiDPICanvas(cRo, w3, h3);
    const rx = w3 / 2;
    const ry = h3 * 0.55;
    const rad = Math.min(w3, h3) * 0.34;
    ctx3.strokeStyle = COLORS.grid;
    ctx3.lineWidth = 1.2;
    ctx3.beginPath();
    ctx3.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx3.stroke();
    ctx3.beginPath();
    ctx3.moveTo(rx - rad - 10, ry);
    ctx3.lineTo(rx + rad + 10, ry);
    ctx3.moveTo(rx, ry - rad - 10);
    ctx3.lineTo(rx, ry + rad + 10);
    ctx3.stroke();

    const drawArrow = (vec: [number, number], color: string, label: string) => {
      const tx = rx + vec[0] * rad * 0.72;
      const ty = ry - vec[1] * rad * 0.72;
      ctx3.strokeStyle = color;
      ctx3.lineWidth = 3;
      ctx3.beginPath();
      ctx3.moveTo(rx, ry);
      ctx3.lineTo(tx, ty);
      ctx3.stroke();
      ctx3.beginPath();
      ctx3.arc(tx, ty, 5, 0, Math.PI * 2);
      ctx3.fillStyle = color;
      ctx3.fill();
      ctx3.fillStyle = color;
      ctx3.font = 'bold 11.5px "Inter", sans-serif';
      ctx3.textAlign = 'center';
      ctx3.fillText(label, tx, ty - 11);
    };

    drawArrow(rope.qRot, COLORS.signal, `R(mω)q  m=${posM}`);
    drawArrow(rope.kRot, COLORS.basis, `R(nω)k  n=${posN}`);

    ctx3.fillStyle = COLORS.textDark;
    ctx3.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx3.textAlign = 'left';
    ctx3.fillText(`RoPE 旋转盘：位移差 m−n = ${posM - posN}`, 10, 18);
    ctx3.fillStyle = COLORS.proj;
    ctx3.font = 'bold 12px "JetBrains Mono", monospace';
    ctx3.fillText(`内积 ⟨Rₘq, Rₙk⟩ = ${rope.dot.toFixed(4)}`, 10, 36);
  }, [eq, spectrum, modeIdx, filtered, rope, posM, posN, width]);

  return (
    <div className="lab-card" id="u18-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge">核心实验</span>
          <h4 className="lab-title">平移等变卷积 · 图拉普拉斯谱基 · RoPE 旋转位置盘</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <p className="hint-text" style={{ marginTop: 0, marginBottom: 10 }}>
          <strong>第一组（平移等变）：</strong>拖动输入移位量，左图卷积两曲线严丝合缝重合（误差 = 0），右图全连接层直接错乱！
        </p>

        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label">
              <span>输入移位 s</span>
              <span className="slider-value">{shift}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={9}
              step={1}
              value={shift}
              onChange={(e) => setShift(Number(e.target.value))}
            />
          </div>

          <div className="seg-group">
            {([
              ['ring', '环图（退化为 DFT）'],
              ['path', '链图'],
              ['star', '星图'],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${topology === k ? 'active' : ''}`}
                onClick={() => setTopology(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>模态 k</span>
              <span className="slider-value">{modeIdx}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={7}
              step={1}
              value={modeIdx}
              onChange={(e) => setModeIdx(Number(e.target.value))}
            />
          </div>

          <div className="slider-control">
            <div className="slider-label">
              <span>低通截止 τ</span>
              <span className="slider-value">{tau.toFixed(1)}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0.2}
              max={5.0}
              step={0.1}
              value={tau}
              onChange={(e) => setTau(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="canvas-frame" style={{ marginBottom: 14 }}>
          <canvas ref={eqRef} />
        </div>

        <div className="lab-controls">
          <div className="slider-control">
            <div className="slider-label">
              <span>RoPE 查询位置 m</span>
              <span className="slider-value">{posM}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={12}
              step={1}
              value={posM}
              onChange={(e) => setPosM(Number(e.target.value))}
            />
          </div>
          <div className="slider-control">
            <div className="slider-label">
              <span>RoPE 键位置 n</span>
              <span className="slider-value">{posN}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={12}
              step={1}
              value={posN}
              onChange={(e) => setPosN(Number(e.target.value))}
            />
          </div>
          <button
            type="button"
            className="lab-btn"
            onClick={() => {
              setPosM((v) => (v + 2) % 11);
              setPosN((v) => (v + 2) % 11);
            }}
          >
            同步平移 m, n (+2) 看内积纹丝不动
          </button>
        </div>

        <div className="grid-2">
          <div className="canvas-frame">
            <canvas ref={graphRef} />
          </div>
          <div className="canvas-frame">
            <canvas ref={ropeRef} />
          </div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">卷积平移等变误差</div>
            <div className="metric-val green">{eq.convError.toExponential(1)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">全连接等变误差</div>
            <div className="metric-val red">{eq.fcError.toFixed(3)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">RoPE 相对内积 ⟨q, Rₙ₋ₘk⟩</div>
            <div className="metric-val blue">{rope.dot.toFixed(4)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">过度对称失效（GAP 差异）</div>
            <div className="metric-val orange">{gapDiff.toFixed(2)}</div>
          </div>
        </div>

        <div className="status-banner warn">
          <strong>红灯提醒（过度不变性）：</strong>
          全局平均池化（GAP）对 <code>[1,0,0,0]</code> 和 <code>[0,0,0,1]</code> 算出完全一样的值（差异 <code>0.00</code>）——强行把不该丢掉的位置对称性焊死，模型就会沦为“位置盲”。
        </div>
      </div>
    </div>
  );
};
