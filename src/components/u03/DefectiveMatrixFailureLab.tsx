import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight } from 'lucide-react';
import { svd2x2 } from '../../math/contrastLabs';
import { offDiagonalEnergy, orthogonalTransform2, shearMatrix } from '../../math/u03';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

interface DefectiveMatrixFailureLabProps {
  onNavigateChapter?: (id: string) => void;
}

const fmtZ = (v: number) => (Math.abs(v) < 1e-6 ? '0.000' : v.toFixed(3));

export const DefectiveMatrixFailureLab: React.FC<DefectiveMatrixFailureLabProps> = ({
  onNavigateChapter,
}) => {
  const [shear, setShear] = useState<number>(1.2);
  const [thetaDeg, setThetaDeg] = useState<number>(35);
  const [showSvdExample, setShowSvdExample] = useState<boolean>(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const S = useMemo(() => shearMatrix(shear), [shear]);
  const currAp = useMemo(() => orthogonalTransform2(S, (thetaDeg * Math.PI) / 180), [S, thetaDeg]);
  const currOff = offDiagonalEnergy(currAp);

  const svdCheck = useMemo(() => {
    const svd = svd2x2([[1, shear], [0, 1]]);
    const sv00 = 1 * svd.V[0][0] + shear * svd.V[1][0];
    const sv01 = 1 * svd.V[0][1] + shear * svd.V[1][1];
    const sv10 = svd.V[1][0];
    const sv11 = svd.V[1][1];
    const m00 = svd.U[0][0] * sv00 + svd.U[1][0] * sv10;
    const m01 = svd.U[0][0] * sv01 + svd.U[1][0] * sv11;
    const m10 = svd.U[0][1] * sv00 + svd.U[1][1] * sv10;
    const m11 = svd.U[0][1] * sv01 + svd.U[1][1] * sv11;
    const thetaInDeg = (Math.atan2(svd.V[1][0], svd.V[0][0]) * 180) / Math.PI;
    const thetaOutDeg = (Math.atan2(svd.U[1][0], svd.U[0][0]) * 180) / Math.PI;
    return { svd, m00, m01, m10, m11, thetaInDeg, thetaOutDeg };
  }, [shear]);

  const curve = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    let minVal = Infinity;
    for (let deg = -90; deg <= 90; deg += 2) {
      const val = offDiagonalEnergy(orthogonalTransform2(S, (deg * Math.PI) / 180));
      xs.push(deg);
      ys.push(val);
      minVal = Math.min(minVal, val);
    }
    return { xs, ys, minVal };
  }, [S]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const h = 195;
    const ctx = setupHiDPICanvas(canvas, width, h);
    const rect = makeRect(width, h, { l: 48, r: 16, t: 28, b: 28 });
    const ymax = Math.max(1.5, ...curve.ys) * 1.15;
    const mapX = linearScale([-90, 90], [rect.left, rect.right]);
    const mapY = linearScale([0, ymax], [rect.bottom, rect.top]);

    drawGridAndAxes(ctx, rect, mapX, mapY, {
      xTicks: [
        { value: -90, label: '-90°' },
        { value: -45, label: '-45°' },
        { value: 0, label: '0°' },
        { value: 45, label: '45°' },
        { value: 90, label: '90°' },
      ],
      yTicks: [
        { value: 0, label: '0' },
        { value: ymax / 2, label: (ymax / 2).toFixed(1) },
      ],
      yLabel: '非对角耦合能量 (A′₁₂² + A′₂₁²) 随旋转角 θ 变化（想归零却永远摸不到底！）',
    });

    drawCurve(ctx, curve.xs, curve.ys, mapX, mapY, COLORS.error, { lineWidth: 2.3 });

    // 当前位置圆点
    const px = mapX(thetaDeg);
    const py = mapY(currOff);
    ctx.save();
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }, [curve, thetaDeg, currOff, width]);

  return (
    <div className="lab-card" id="u03-failure">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.error }}>
            失效实验室
          </span>
          <h4 className="lab-title">当矩阵不再对称：把坐标轴转烂了也对角化不了</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 200 }}>
            <div className="slider-label">
              <span>剪切强度 s</span>
              <span className="slider-value">{shear.toFixed(2)}</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={0}
              max={2.0}
              step={0.05}
              value={shear}
              onChange={(e) => setShear(parseFloat(e.target.value))}
            />
          </div>
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label">
              <span>尝试旋转坐标轴 θ</span>
              <span className="slider-value">{thetaDeg.toFixed(0)}°</span>
            </div>
            <input
              type="range"
              className="styled-range"
              min={-90}
              max={90}
              step={1}
              value={thetaDeg}
              onChange={(e) => setThetaDeg(parseFloat(e.target.value))}
            />
          </div>
        </div>

        <div className="canvas-frame">
          <canvas ref={canvasRef} />
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">剪切矩阵 <MathTex tex="\boldsymbol{S}" /></div>
            <div style={{ fontSize: 13.5, marginTop: 4 }}>
              <MathTex tex={`\\begin{bmatrix}1 & ${shear.toFixed(2)}\\\\0 & 1\\end{bmatrix}`} />
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-label">当前非对角能量</div>
            <div className={`metric-val ${currOff < 1e-4 ? 'green' : 'red'}`}>{currOff.toFixed(3)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">转满整圈的最低值</div>
            <div className={`metric-val ${curve.minVal < 1e-4 ? 'green' : 'red'}`}>{curve.minVal.toFixed(3)}</div>
          </div>
        </div>

        <div className={`status-banner ${shear ? 'warn' : 'ok'}`}>
          {shear === 0 ? <><strong>现在是单位矩阵。</strong>无论怎么转，两个非对角位置都是 0。把 s 调大再试。</> : <>
            <strong>最低能降到 {fmtZ(shear ** 2 / 2)}。</strong> 正交旋转后的非对角能量为
            <MathTex tex="s^2(\cos^4\theta+\sin^4\theta)\ge s^2/2" />。在 45° 处能达到下界，仍大于 0。
            非零剪切只有一个独立特征方向。
          </>}
          <strong>那怎么办？</strong>如果允许输入和输出<strong>各自用不同的正交基</strong>（
          <MathTex tex="\boldsymbol{U}^{\mathrm{T}}\boldsymbol{A}\boldsymbol{V}=\boldsymbol{\Sigma}" />
          ），就能彻底消掉非对角耦合——这就是 U10 要正式登场的<strong>奇异值分解（SVD）</strong>。
        </div>

        <div className="inline-worked-drawer">
          <button
            type="button"
            className="resolution-trigger"
            onClick={() => setShowSvdExample((v) => !v)}
            aria-expanded={showSvdExample}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', textAlign: 'left', flex: 1, minWidth: 0 }}>
              <span className="resolution-badge">还没说完 · 现场举个例子</span>
              <span className="resolution-title">
                就拿当前 s = {shear.toFixed(2)} 算一遍 SVD：看{' '}
                <MathTex tex="\boldsymbol{U}^{\mathrm{T}}\boldsymbol{S}\boldsymbol{V}" /> 如何把非对角从{' '}
                {curve.minVal.toFixed(3)} 直接归零！
              </span>
            </div>
            <span className="resolution-action">
              {showSvdExample ? '收起算例' : '展开手算'}
              {showSvdExample ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </span>
          </button>

          {showSvdExample && (
            <div className="resolution-body">
              <div className="resolution-step">
                <strong>① 为什么只转一套坐标轴必卡死？</strong>
                {shear < 1e-4 ? (
                  <> 当前 <code>s = 0</code>，矩阵本身就是单位阵，没有任何耦合；把上方滑块 <code>s</code> 拖到 <code>1.40</code> 再来看非对称剪切！</>
                ) : (
                  <>
                    {' '}剪切阵 <MathTex tex={`\\boldsymbol{S}=\\begin{bmatrix}1 & ${shear.toFixed(2)}\\\\0 & 1\\end{bmatrix}`} /> 的特征值二重为{' '}
                    <code>1</code>，唯一特征方向是水平轴 <MathTex tex="[1,0]^{\mathrm{T}}" />。你拿同一对正交轴{' '}
                    <MathTex tex="\boldsymbol{Q}" /> 去夹它（<MathTex tex="\boldsymbol{Q}^{\mathrm{T}}\boldsymbol{S}\boldsymbol{Q}" />），非对角能量最低也死守{' '}
                    <code>s²/2 = {((shear * shear) / 2).toFixed(3)}</code>（图中红线谷底 ≈ <code>{curve.minVal.toFixed(3)}</code>）。
                  </>
                )}
              </div>

              <div className="resolution-step">
                <strong>② 松开限制——输入转 {svdCheck.thetaInDeg.toFixed(1)}°，输出转 {svdCheck.thetaOutDeg.toFixed(1)}°：</strong>
                <div style={{ marginTop: 6, overflowX: 'auto' }}>
                  <MathTex
                    display
                    tex={`\\boldsymbol{V}=\\begin{bmatrix}${svdCheck.svd.V[0][0].toFixed(3)} & ${svdCheck.svd.V[0][1].toFixed(3)}\\\\${svdCheck.svd.V[1][0].toFixed(3)} & ${svdCheck.svd.V[1][1].toFixed(3)}\\end{bmatrix},\\qquad \\boldsymbol{U}=\\begin{bmatrix}${svdCheck.svd.U[0][0].toFixed(3)} & ${svdCheck.svd.U[0][1].toFixed(3)}\\\\${svdCheck.svd.U[1][0].toFixed(3)} & ${svdCheck.svd.U[1][1].toFixed(3)}\\end{bmatrix}`}
                  />
                </div>
                <span style={{ fontSize: 12.6, color: 'var(--text-secondary)' }}>
                  注意 <MathTex tex="\boldsymbol{V}" /> 和 <MathTex tex="\boldsymbol{U}" /> 各自都是严格的正交旋转矩阵（列向量彼此 90° 垂直、长度为 1），只是不再强求它俩相等！
                </span>
              </div>

              <div className="resolution-step">
                <strong>③ 把数真乘一遍，亲眼看耦合清零：</strong>
                <div style={{ marginTop: 6, overflowX: 'auto' }}>
                  <MathTex
                    display
                    tex={`\\boldsymbol{U}^{\\mathrm{T}}\\boldsymbol{S}\\boldsymbol{V} = \\begin{bmatrix}${svdCheck.m00.toFixed(3)} & ${fmtZ(svdCheck.m01)}\\\\${fmtZ(svdCheck.m10)} & ${svdCheck.m11.toFixed(3)}\\end{bmatrix} = \\boldsymbol{\\Sigma}`}
                  />
                </div>
                <span style={{ fontSize: 12.6, color: 'var(--text-secondary)' }}>
                  非对角元素从 <code>{curve.minVal.toFixed(3)}</code> 彻底砸成 <strong>0.000</strong>！而且两个奇异值乘积{' '}
                  <code>{svdCheck.svd.s1.toFixed(3)} × {svdCheck.svd.s2.toFixed(3)} = {(svdCheck.svd.s1 * svdCheck.svd.s2).toFixed(3)}</code>{' '}
                  正好等于面积行列式 <code>det(S) = 1.000</code>——这组随滑块 <code>s</code> 实时重算的数字，就是 SVD 对非对称矩阵的真实解耦！
                </span>
              </div>

              <div className="resolution-bridge">
                <span>
                  <strong>平滑过渡：</strong>在正式进第三幕 U10 学完整 SVD 之前，先往下看一个“对称换基照样神效”的日常案例（照片 RGB → YCbCr 去相关）和第一幕综合实验，再把这套双正交基思想留作伏笔。
                </span>
                {onNavigateChapter && (
                  <button
                    type="button"
                    className="lab-btn primary"
                    style={{ padding: '4px 11px', fontSize: 12, whiteSpace: 'nowrap', flexShrink: 0 }}
                    onClick={() => onNavigateChapter('U10')}
                  >
                    去 U10 看三步 SVD 动画 <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
