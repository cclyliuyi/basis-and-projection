import React, { useEffect, useMemo, useRef, useState } from 'react';
import { simulateMicrowaveOven, simulateNotchHowl } from '../../math/everydayCases';
import { computeNoisyPhotoSvd, reconstructPhotoSvd, synthesizeKtvAudio, type RgbImage } from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { AudioABPlayer, ImageCompareCurtain } from '../../viz/MediaCompare';
import { UserPhotoPicker } from '../../viz/UserMediaInputs';
import { useContainerWidth } from '../../viz/useContainerWidth';

/** U08：微波炉 2.45 GHz 驻波热点与转盘均匀化 */
export const U08CaseLab: React.FC = () => {
  const [turnTable, setTurnTable] = useState<boolean>(false);
  const [aspect, setAspect] = useState<number>(1.25);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => simulateMicrowaveOven(turnTable, aspect), [turnTable, aspect]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || width, h = 215;
    const ctx = setupHiDPICanvas(c, w, h);
    const padT = 28, N = sim.field.length;
    const height = Math.min((w - 28) / aspect, h - padT - 14), span = height * aspect;
    const ox = (w - span) / 2, dx = span / N, dy = height / N;
    ctx.fillStyle = COLORS.textDark; ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(turnTable ? '转盘内 · 沿圆周平均' : '转盘静止 · 相对场强平方', w / 2, 17);
    for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) {
      const v = sim.field[r][col];
      ctx.fillStyle = `rgb(${Math.round(35 + 220 * v)},${Math.round(45 + 115 * Math.sin(Math.PI * v))},${Math.round(180 * (1 - v))})`;
      ctx.fillRect(ox + col * dx, padT + r * dy, dx + 0.5, dy + 0.5);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(w / 2, padT + height / 2, Math.min(span, height) * 0.44, 0, Math.PI * 2); ctx.stroke();
  }, [sim, turnTable, width, aspect]);

  return (
    <div className="lab-card case-card" id="u08-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 厨房家电</span>
          <h4 className="lab-title">微波炉里转一圈，原来处在节点的食物还一直在节点上吗？</h4>
        </div>
        <button type="button" className={`lab-btn ${turnTable ? 'success-active' : 'danger-active'}`} onClick={() => setTurnTable((v) => !v)}>
          {turnTable ? '转盘已开 · 点击停止' : '转盘静止 · 点击旋转'}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 230 }}>
            <div className="slider-label"><span>腔体长宽比</span><span className="slider-value">{aspect.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.9} max={1.3} step={0.05} value={aspect} onChange={(e) => setAspect(parseFloat(e.target.value))} />
          </div>
          <div className="metric-card" style={{ padding: '6px 12px' }}><span className="metric-label">盘内均匀度：</span><strong style={{ color: turnTable ? COLORS.proj : COLORS.error }}>{(sim.uniformity * 100).toFixed(1)}%</strong></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} aria-label="红色强、蓝色弱，白圈为转盘" /></div>
        <p className="lab-caption">蓝色弱、红色强。把两个在矩形四边为零的场分量按固定权重叠加，再取平方。白圈内每一点随盘转一周取 32 次平均，中心点移动了吗？均匀度取 1 减去标准差与平均值之比，最低记为零。这里只比较空间分布，未求真实腔体的电磁场和食物温度。</p>
      </div>
    </div>
  );
};

/** U09：KTV 麦克风啸叫反馈抑制陷波器 */
export const U09CaseLab: React.FC = () => {
  const [gain, setGain] = useState<number>(1.03);
  const [notch, setNotch] = useState<boolean>(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => simulateNotchHowl(gain, notch), [gain, notch]);
  const audio = useMemo(() => synthesizeKtvAudio(gain, true), [gain]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 180;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const mx = linearScale([0, 119], [r.left, r.right]);
    const my = linearScale([-3.5, 3.5], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 60, label: '60' }, { value: 119, label: '119' }],
      yTicks: [{ value: -2, label: '-2' }, { value: 0, label: '0' }, { value: 2, label: '2' }],
      yLabel: `|z| = ${sim.poleRadius.toFixed(3)} · ${sim.behavior}`,
    });
    ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip();
    drawCurve(ctx, sim.ys.map((_, i) => i), sim.ys, mx, my, sim.howling ? COLORS.error : COLORS.proj, { lineWidth: 2.2 });
    ctx.restore();
  }, [sim, width]);

  return (
    <div className="lab-card case-card" id="u09-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 音响/KTV</span>
          <h4 className="lab-title">话筒与音箱组成回路，怎样让反馈从增长变成衰减？</h4>
        </div>
        <button type="button" className={`lab-btn ${notch ? 'success-active' : 'danger-active'}`} onClick={() => setNotch((v) => !v)}>
          {notch ? '啸叫陷波抑制器：ON ✓' : '开启陷波抑制器'}
        </button>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 240 }}>
            <div className="slider-label"><span>话筒-音箱回路增益</span><span className="slider-value">{gain.toFixed(2)}</span></div>
            <input type="range" className="styled-range" min={0.85} max={1.12} step={0.01} value={gain} onChange={(e) => setGain(parseFloat(e.target.value))} />
          </div>
        </div>
        <AudioABPlayer
          sampleRate={audio.sampleRate}
          before={audio.before}
          after={audio.after}
          beforeLabel="听原回路示意"
          afterLabel="听削弱 1150 Hz 后"
          summary="从低音量开始。试听用合成音演示某一频率被削弱，响度经过限制。定量判断看下图。"
        />
        <div className="canvas-frame"><canvas ref={cRef} aria-label={`极点半径 ${sim.poleRadius.toFixed(3)}，包络${sim.behavior}`} /></div>
        <p className="lab-caption">当前半径为 {sim.poleRadius.toFixed(3)}，包络{sim.behavior}。先试 0.99、1、1.01。模型只看一个频率，开陷波后该路增益乘 0.72。图中超过 ±3.5 的部分被裁掉，线性计算还在继续。</p>
      </div>
    </div>
  );
};

/** U10：SVD 低秩彩色图像去噪（36×36 全彩 + 卷帘对比 + 奇异值谱 + 自有照片上传） */
export const U10CaseLab: React.FC = () => {
  const [noise, setNoise] = useState<number>(0.15);
  const [rankK, setRankK] = useState<number>(6);
  const [compareClean, setCompareClean] = useState<boolean>(false);
  const [customPhoto, setCustomPhoto] = useState<RgbImage | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const cache = useMemo(() => computeNoisyPhotoSvd(noise, 202610, 36, customPhoto ?? undefined), [noise, customPhoto]);
  const res = useMemo(() => reconstructPhotoSvd(cache, rankK), [cache, rankK]);

  useEffect(() => {
    const c = svRef.current;
    if (!c) return;
    const h = 118;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 42, r: 16, t: 24, b: 22 });
    const sMax = Math.max(1, res.singularValues[0] * 1.08);
    const mx = linearScale([0, 35], [r.left, r.right]);
    const my = linearScale([0, sMax], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: 'σ₁' }, { value: 17, label: 'σ₁₈' }, { value: 35, label: 'σ₃₆' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `三通道奇异值均值 · 留前 ${rankK} 层`,
    });
    const bw = Math.max(3, (r.width / 36) * 0.72);
    res.singularValues.forEach((sv, idx) => {
      const px = mx(idx);
      ctx.fillStyle = idx < rankK ? COLORS.proj : '#cbd5e1';
      ctx.fillRect(px - bw / 2, my(sv), bw, r.bottom - my(sv));
    });
  }, [res.singularValues, rankK, width]);

  return (
    <div className="lab-card case-card" id="u10-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 夜景拍照</span>
          <h4 className="lab-title">夜景里删掉小奇异值，会同时删掉哪些细节？</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <UserPhotoPicker
            targetSize={36}
            hasCustom={customPhoto !== null}
            onSelectImage={(img) => setCustomPhoto(img)}
            onReset={() => setCustomPhoto(null)}
          />
          <button type="button" className="lab-btn" onClick={() => setCompareClean((v) => !v)}>
            {compareClean ? '改与夜拍噪点图比' : '改与无噪原图比'}
          </button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>夜拍噪声强度 σ</span><span className="slider-value">{noise.toFixed(2)}</span></div><input type="range" className="styled-range" min={0.05} max={0.3} step={0.01} value={noise} onChange={(e) => setNoise(parseFloat(e.target.value))} /></div>
          <div className="slider-control" style={{ minWidth: 190 }}><div className="slider-label"><span>保留主奇异值秩 K</span><span className="slider-value">{rankK} / 36</span></div><input type="range" className="styled-range" min={1} max={36} step={1} value={rankK} onChange={(e) => setRankK(parseInt(e.target.value, 10))} /></div>
          <div className="metric-card" style={{ padding: '6px 12px' }}><span className="metric-label">PSNR 变化</span><strong style={{ color: res.denoisedPsnr >= res.noisyPsnr ? COLORS.proj : COLORS.error }}>{res.denoisedPsnr >= res.noisyPsnr ? '+' : ''}{(res.denoisedPsnr - res.noisyPsnr).toFixed(1)} dB</strong></div>
        </div>
        <ImageCompareCurtain
          before={compareClean ? res.clean : res.noisy}
          after={res.denoised}
          beforeLabel={compareClean ? '无噪原图' : `夜拍噪点图 (${res.noisyPsnr.toFixed(1)} dB)`}
          afterLabel={`每通道前 ${rankK} 层 (${res.denoisedPsnr.toFixed(1)} dB)`}
          height={244}
          diffGain={4}
          caption="先保留全部 36 层，再逐步减少。PSNR 以加噪前的图为参照，越高表示全图均方误差越小。再切到无噪原图对照，窗口边缘和微小亮点还在吗？下图按层对红绿蓝三通道的奇异值取平均，灰色尾项里也可能有细节。"
        />
        <div className="canvas-frame" style={{ marginTop: 12 }}><canvas ref={svRef} /></div>
      </div>
    </div>
  );
};
