import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  type ActivationName,
  type CnnMicroscope,
  type GnnNodeXray,
  type MlpPointXray,
  type TransformerStepBreakdown,
} from '../../math/aiGeometryLab';
import { MathTex } from '../MathTex';

export const MLP_STEP_INFO: { short: string; title: string; explain: string }[] = [
  { short: '0 原输入', title: '第 0 步：原始二维坐标 x = (x₁, x₂)', explain: '蓝点（内圈）和红点（外圈）混在同一张平纸上——此时无论你拿尺子怎么摆，都找不到一条直线能把它们完全分开！' },
  { short: '1 投影 z₁', title: '第 1 步：线性投影 z₁ = W₁x + b₁（升到 8 维）', explain: '把平面里的每个点，同时量出它对 8 条不同方向直线的带符号距离（相当于换到 8 个新基函数上读数）。注意：这一步只是“拉伸旋转”，背景网格仍然是笔直的！' },
  { short: '2 折叠 h₁', title: '第 2 步：非线性激活 h₁ = σ(z₁)（真正弯折！）', explain: '关键魔法就在这里！每个维度单独过一次 σ：ReLU 把负数一律折到 0（像把纸沿折痕对折），tanh 把两端压平弯曲（像揉橡皮膜）。原本笔直的网格立刻弯折变形！' },
  { short: '3 降维 z₂', title: '第 3 步：线性压缩 z₂ = W₂h₁ + b₂（8D → 2D）', explain: '把折叠好的 8 维高维特征，再做一次矩阵投影压回 2 维平面！因为前一步已经把纸折好了，压回来后蓝点和红点已经初步各自抱团。' },
  { short: '4 瓶颈 h₂', title: '第 4 步：非线性定型 h₂ = σ(z₂)（2D 瓶颈层）', explain: '再做最后一次轻量弯曲/截断，蓝红两团彻底分家！黄色虚线是输出层画出的唯一一条直线——它现在轻松一刀切开两组数据。' },
  { short: '5 判别 z', title: '第 5 步：一维判别 z = w₃ᵀh₂ + b₃（投到数轴）', explain: '把 2D 瓶颈点再往那条黄色直线的法向量上做一次内积，压到一维数轴上！只要看 z ≥ 0（判红）还是 z < 0（判蓝），大功告成。' },
];

export const MlpStepXrayPanel: React.FC<{
  morphT: number;
  onJumpStep: (step: number) => void;
  activation: ActivationName;
  probe: MlpPointXray;
  probeIdx: number;
}> = ({ morphT, onJumpStep, activation, probe, probeIdx }) => {
  const activeStep = Math.min(5, Math.max(0, Math.round(morphT)));
  const maxAbsZ = Math.max(1.2, ...probe.z1.map(Math.abs), ...probe.h1.map(Math.abs));
  const pred = probe.prob >= 0.5 ? 1 : 0;
  const hit = pred === probe.label;
  const zTerm1 = probe.w3[0] * probe.h2[0];
  const zTerm2 = probe.w3[1] * probe.h2[1];

  return (
    <div className="xray-panel">
      <div className="xray-stepper-row">
        <div className="xray-step-pills">
          {MLP_STEP_INFO.map((st, idx) => (
            <button
              key={st.short}
              type="button"
              className={`seg-btn ${activeStep === idx ? 'active' : ''}`}
              onClick={() => onJumpStep(idx)}
            >
              {st.short}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} disabled={activeStep <= 0} onClick={() => onJumpStep(activeStep - 1)}>
            <ChevronLeft size={13} /> 上一步
          </button>
          <button type="button" className="lab-btn primary" style={{ padding: '4px 10px', fontSize: 12 }} disabled={activeStep >= 5} onClick={() => onJumpStep(activeStep + 1)}>
            下一步 <ChevronRight size={13} />
          </button>
        </div>
      </div>

      <div className="xray-explain-box">
        <strong>{MLP_STEP_INFO[activeStep].title}</strong>
        <div style={{ marginTop: 4 }}>{MLP_STEP_INFO[activeStep].explain}</div>
      </div>

      <div className="xray-subhead">
        <span>★ 探针点 P<sub>{probeIdx}</sub> 实算透视（点右图任意圆点可切换样本）</span>
        <span className="xray-chip" style={{ background: probe.label === 0 ? '#e0f2fe' : '#ffe4e6', color: probe.label === 0 ? '#0369a1' : '#be123c' }}>
          真实类别：{probe.label === 0 ? '蓝点 (0)' : '红点 (1)'}
        </span>
      </div>

      <div className="xray-mlp-grid">
        <div className="xray-mini-box">
          <div className="xray-box-title">① 输入坐标 <MathTex tex="\boldsymbol{x}" /></div>
          <div className="xray-mono">
            x₁ = <strong>{probe.x.toFixed(2)}</strong><br />
            x₂ = <strong>{probe.y.toFixed(2)}</strong>
          </div>
          <div className="hint-text" style={{ margin: '6px 0 0', fontSize: 11.5 }}>右图 8 条细虚线即第 1 层的 8 把投影尺。</div>
        </div>

        <div className="xray-mini-box" style={{ gridColumn: 'span 2' }}>
          <div className="xray-box-title">
            ② 第 1 层 8 个神经元：激活前 <MathTex tex="\boldsymbol{z}_1" />（灰） vs 激活后 <MathTex tex="\boldsymbol{h}_1 = \sigma(\boldsymbol{z}_1)" />（彩）
          </div>
          <div className="neuron-bar-grid">
            {probe.z1.map((zv, i) => {
              const hv = probe.h1[i];
              const zeroed = activation === 'relu' && zv < 0;
              return (
                <div key={i} className="neuron-bar-col" title={`神经元 ${i + 1}: z₁=${zv.toFixed(2)} → h₁=${hv.toFixed(2)}`}>
                  <div className="neuron-bar-track">
                    <div className="neuron-bar-fill pre" style={{ height: `${Math.min(100, (Math.abs(zv) / maxAbsZ) * 100)}%`, background: zv >= 0 ? '#94a3b8' : '#cbd5e1' }} />
                    <div className="neuron-bar-fill post" style={{ height: `${Math.min(100, (Math.abs(hv) / maxAbsZ) * 100)}%`, background: zeroed ? '#f87171' : '#0f766e' }} />
                  </div>
                  <div className="neuron-bar-num">{zeroed ? '0' : hv.toFixed(1)}</div>
                </div>
              );
            })}
          </div>
          <div className="hint-text" style={{ margin: '4px 0 0', fontSize: 11 }}>
            {activation === 'relu' ? '标为 0 的格子就是被 ReLU 折断归零的负距离——这就是“折纸”！' : activation === 'tanh' ? 'tanh 把过大的 z₁ 柔和压进 (−1, +1)，形成橡皮膜弯曲！' : '当前已关闭 σ，彩柱与灰柱完全一样，没有任何弯折！'}
          </div>
        </div>

        <div className="xray-mini-box">
          <div className="xray-box-title">③ 降维瓶颈 → ④ 1D 判决</div>
          <div className="xray-mono" style={{ fontSize: 11.6, lineHeight: 1.55 }}>
            z₂ = ({probe.z2[0].toFixed(2)}, {probe.z2[1].toFixed(2)})<br />
            h₂ = (<strong>{probe.h2[0].toFixed(2)}</strong>, <strong>{probe.h2[1].toFixed(2)}</strong>)<br />
            z = {zTerm1.toFixed(2)} + ({zTerm2.toFixed(2)}) + ({probe.b3.toFixed(2)}) = <strong>{probe.logit.toFixed(2)}</strong><br />
            P(红) = <strong>{(probe.prob * 100).toFixed(1)}%</strong> → {hit ? <span style={{ color: '#059669', fontWeight: 700 }}>判对 ✓</span> : <span style={{ color: '#dc2626', fontWeight: 700 }}>判错 ✗</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

export const CnnMicroscopePanel: React.FC<{
  microscope: CnnMicroscope;
  kernelName: string;
  reluOn: boolean;
}> = ({ microscope, kernelName, reluOn }) => {
  const { probeX, probeY, patch3x3, kernel3x3, rawDot, reluOut, pool2x2, poolMax } = microscope;
  const clamped = reluOn && rawDot < 0;

  return (
    <div className="xray-panel">
      <div className="xray-subhead">
        <span>★ 单像素显微计算台：位置 ({probeX}, {probeY}) · 点击左上「输入 64×64」任意处移动黄框！</span>
        <span className="xray-chip" style={{ background: '#ede9fe', color: '#5b21b6' }}>卷积核：{kernelName}</span>
      </div>
      <div className="xray-cnn-grid">
        <div className="xray-mini-box">
          <div className="xray-box-title">① 局部 3×3 亮度块</div>
          <div className="mini-matrix-3x3">
            {patch3x3.flat().map((v, idx) => (
              <div key={idx} className="mini-cell" style={{ background: `rgb(${Math.round(v * 235)},${Math.round(v * 235)},${Math.round(v * 235)})`, color: v > 0.55 ? '#0f172a' : '#f8fafc' }}>
                {v.toFixed(2)}
              </div>
            ))}
          </div>
        </div>
        <div className="xray-mini-box">
          <div className="xray-box-title">× ② 3×3 卷积核权重</div>
          <div className="mini-matrix-3x3">
            {kernel3x3.flat().map((w, idx) => (
              <div key={idx} className="mini-cell" style={{ background: w > 0 ? '#ccfbf1' : w < 0 ? '#ffe4e6' : '#f1f5f9', color: w > 0 ? '#0f766e' : w < 0 ? '#be123c' : '#64748b' }}>
                {w > 0 ? `+${w}` : w}
              </div>
            ))}
          </div>
        </div>
        <div className="xray-mini-box">
          <div className="xray-box-title">= ③ 逐格乘加 + ReLU</div>
          <div className="xray-mono" style={{ fontSize: 12, lineHeight: 1.65 }}>
            内积之和 = <strong>{rawDot.toFixed(3)}</strong><br />
            {reluOn ? (
              <>ReLU(x) = max(0, x)<br />输出 = <strong style={{ color: clamped ? '#dc2626' : '#0f766e' }}>{reluOut.toFixed(3)}</strong>{clamped ? '（负数被截为 0！）' : '（保留特征 ✓）'}</>
            ) : (
              <>线性透传（未开 ReLU）<br />输出 = <strong>{reluOut.toFixed(3)}</strong></>
            )}
          </div>
        </div>
        <div className="xray-mini-box">
          <div className="xray-box-title">→ ④ 2×2 MaxPool 取最大</div>
          <div className="mini-matrix-2x2">
            {pool2x2.flat().map((v, idx) => {
              const isMax = Math.abs(v - poolMax) < 1e-6;
              return (
                <div key={idx} className="mini-cell" style={{ background: isMax ? '#fef08a' : '#f1f5f9', color: isMax ? '#854d0e' : '#475569', fontWeight: isMax ? 700 : 500, border: isMax ? '1.5px solid #ca8a04' : '1px solid #e2e8f0' }}>
                  {v.toFixed(2)}{isMax ? '★' : ''}
                </div>
              );
            })}
          </div>
          <div className="hint-text" style={{ margin: '5px 0 0', fontSize: 11 }}>4 格只留最大值 {poolMax.toFixed(2)}，面积砍掉 75%！</div>
        </div>
      </div>
    </div>
  );
};

export const GnnMessageXrayPanel: React.FC<{
  xray: GnnNodeXray;
  layers: number;
}> = ({ xray, layers }) => {
  return (
    <div className="xray-panel">
      <div className="xray-subhead">
        <span>★ 节点 {xray.nodeId} 邻居消息传递算术单（点击左图任意节点切换）</span>
        <span className="xray-chip" style={{ background: xray.label === 0 ? '#e0f2fe' : '#ffe4e6', color: xray.label === 0 ? '#0369a1' : '#be123c' }}>
          第 {layers} → {layers + 1} 层：一步加权平均
        </span>
      </div>
      <div className="xray-explain-box" style={{ marginBottom: 10 }}>
        旧坐标 <strong>({xray.currentFeat[0].toFixed(2)}, {xray.currentFeat[1].toFixed(2)})</strong> →
        按下面 {xray.neighbors.length} 个邻居（含自身）的归一化权重 <MathTex tex="w_{vu}=1/\sqrt{\tilde{d}_v\tilde{d}_u}" /> 加权求和后，
        新坐标变为 <strong style={{ color: '#0f766e' }}>({xray.nextFeat[0].toFixed(2)}, {xray.nextFeat[1].toFixed(2)})</strong>！
        {layers >= 6 && <span style={{ color: '#dc2626', fontWeight: 600 }}> ⚠ 注意：平均次数太多，红桥边把另一社区的颜色也搅进来了！</span>}
      </div>
      <div className="comparison-table-wrap" style={{ margin: 0, overflowX: 'auto' }}>
        <table className="comparison-table" style={{ fontSize: 12 }}>
          <thead>
            <tr>
              <th>来源节点 u</th>
              <th>真实社区</th>
              <th>归一化权重 w<sub>vu</sub></th>
              <th>当前特征 h<sub>u</sub></th>
              <th>贡献 w<sub>vu</sub>·h<sub>u</sub></th>
            </tr>
          </thead>
          <tbody>
            {xray.neighbors.map((nb) => (
              <tr key={nb.id}>
                <td><strong>节点 {nb.id}</strong>{nb.isSelf ? '（自身）' : ''}</td>
                <td style={{ color: nb.label === 0 ? '#0284c7' : '#e11d48', fontWeight: 600 }}>
                  {nb.label === 0 ? '蓝社区' : '红社区'}{nb.label !== xray.label ? ' (跨桥!)' : ''}
                </td>
                <td className="xray-mono">{nb.weight.toFixed(3)}</td>
                <td className="xray-mono">({nb.feat[0].toFixed(2)}, {nb.feat[1].toFixed(2)})</td>
                <td className="xray-mono">({(nb.weight * nb.feat[0]).toFixed(2)}, {(nb.weight * nb.feat[1]).toFixed(2)})</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const TransformerAttnXrayPanel: React.FC<{
  breakdown: TransformerStepBreakdown;
  temp: number;
  useRope: boolean;
  context: 'tech' | 'fruit';
}> = ({ breakdown, temp, useRope, context }) => {
  const isTechSide = breakdown.nextVec[0] + breakdown.nextVec[1] >= 0;
  return (
    <div className="xray-panel">
      <div className="xray-subhead">
        <span>★ 词元「{breakdown.queryToken}」四步注意力算术拆解（{useRope ? '已套 RoPE 旋转位置基' : '未加位置编码'}，τ={temp.toFixed(2)}）</span>
        <span className="xray-chip" style={{ background: isTechSide ? '#e0e7ff' : '#ccfbf1', color: isTechSide ? '#3730a3' : '#0f766e' }}>
          更新后落入：{isTechSide ? '科技簇' : '水果簇'}
        </span>
      </div>
      <div className="comparison-table-wrap" style={{ margin: '0 0 10px', overflowX: 'auto' }}>
        <table className="comparison-table" style={{ fontSize: 12 }}>
          <thead>
            <tr>
              <th>Key 词元</th>
              <th>① 点积 q·k</th>
              <th>② 缩放 ÷ τ</th>
              <th>③ softmax 权重 α</th>
              <th>④ 贡献向量 α·V</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.rows.map((row, idx) => (
              <tr key={`${row.token}-${idx}`} style={row.weight >= 0.22 ? { background: 'rgba(79,70,229,0.08)' } : undefined}>
                <td><strong>{row.token}</strong></td>
                <td className="xray-mono">{row.rawDot.toFixed(2)}</td>
                <td className="xray-mono">{row.scaledDot.toFixed(2)}</td>
                <td className="xray-mono"><strong>{(row.weight * 100).toFixed(1)}%</strong></td>
                <td className="xray-mono">({row.contribVec[0].toFixed(2)}, {row.contribVec[1].toFixed(2)})</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="xray-explain-box">
        <strong>汇总：</strong>把 6 个贡献向量相加得到聚合上下文向量 <strong>({breakdown.aggregatedVec[0].toFixed(2)}, {breakdown.aggregatedVec[1].toFixed(2)})</strong>，
        再与旧坐标 ({breakdown.residualStart[0].toFixed(2)}, {breakdown.residualStart[1].toFixed(2)}) 做残差相加 + tanh 非线性 →
        新坐标 <strong style={{ color: '#4f46e5' }}>({breakdown.nextVec[0].toFixed(2)}, {breakdown.nextVec[1].toFixed(2)})</strong>
        （在当前「{context === 'tech' ? '科技' : '水果'}」语境下，原本毫无偏向的词汇瞬间被拉进对应簇！）。
      </div>
    </div>
  );
};
