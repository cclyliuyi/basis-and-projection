import React, { useEffect, useMemo, useRef, useState } from 'react';
import { simulateWifiRoom, type RoomPreset } from '../../math/everydayCases';
import {
  jpegCompressImage,
  renderShSphereRgb,
  synthesizeMusicalAudio,
  type AudioPreset,
  type RgbImage,
  type SceneName,
} from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { AudioABPlayer, ImageCompareCurtain } from '../../viz/MediaCompare';
import { UserPhotoPicker } from '../../viz/UserMediaInputs';
import { useContainerWidth } from '../../viz/useContainerWidth';

const BAND_LABELS = ['60 Hz 低鼓', '250 Hz 贝斯', '1 kHz 人声', '4 kHz 明亮', '12 kHz 空气'];

/** U04：5 段音频图形均衡器 EQ（带真实 Web Audio A/B 对比试听与频谱柱状图） */
export const U04CaseLab: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <div id="u04-case">
      {open ? <EqualizerLab /> : <div className="lab-card case-card">
        <div className="lab-body">
          <h4 className="lab-title">进阶案例 · 均衡器怎样改变各频段的增益？</h4>
          <p className="hint-text">先想想把某一段的乘数调低时，其他频段会怎样。打开实验后可对照原谱和处理后的频谱。</p>
          <button type="button" className="lab-btn" onClick={() => setOpen(true)}>展开均衡器实验</button>
        </div>
      </div>}
    </div>
  );
};

const EqualizerLab: React.FC = () => {
  const [gains, setGains] = useState<number[]>([8, 4, -2, 0, 2]);
  const [preset, setPreset] = useState<AudioPreset>('custom');
  const wrapRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const audio = useMemo(() => synthesizeMusicalAudio(gains, preset), [gains, preset]);

  useEffect(() => {
    const c1 = c1Ref.current, c2 = c2Ref.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300, h = 180;
    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 40, r: 14, t: 28, b: 26 });
    const maxB = Math.max(1, ...audio.freqBandsBefore, ...audio.freqBandsAfter) * 1.15;
    const mx1 = linearScale([0, 4.8], [r1.left, r1.right]);
    const my1 = linearScale([0, maxB], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0.4, label: '低鼓' }, { value: 1.4, label: '贝斯' }, { value: 2.4, label: '人声' }, { value: 3.4, label: '明亮' }, { value: 4.4, label: '高频' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: '5 段能量谱：原声(蓝) vs 调音后(绿)',
    });
    const bw = Math.max(8, r1.width / 15);
    for (let b = 0; b < 5; b++) {
      const cx = mx1(b + 0.4);
      ctx1.fillStyle = 'rgba(37, 99, 235, 0.48)';
      ctx1.fillRect(cx - bw - 1, my1(audio.freqBandsBefore[b]), bw, r1.bottom - my1(audio.freqBandsBefore[b]));
      ctx1.fillStyle = COLORS.proj;
      ctx1.fillRect(cx + 1, my1(audio.freqBandsAfter[b]), bw, r1.bottom - my1(audio.freqBandsAfter[b]));
    }

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 40, r: 14, t: 28, b: 26 });
    const ts = audio.wavePreviewBefore.map((_, n) => n);
    const mx2 = linearScale([0, audio.wavePreviewBefore.length - 1], [r2.left, r2.right]);
    const my2 = linearScale([-0.38, 0.38], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: 0, label: '0' }, { value: 80, label: '10 ms' }, { value: 159, label: '20 ms' }],
      yTicks: [{ value: -0.3, label: '-0.3' }, { value: 0, label: '0' }, { value: 0.3, label: '+0.3' }],
      yLabel: '时域波形放大：原声(蓝虚) vs 调音后(绿)',
    });
    drawCurve(ctx2, ts, audio.wavePreviewBefore, mx2, my2, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctx2, ts, audio.wavePreviewAfter, mx2, my2, COLORS.proj, { lineWidth: 2.1 });
  }, [audio, width]);

  const applyEqPreset = (nextGains: number[], nextPreset: AudioPreset = 'custom') => {
    setGains(nextGains);
    setPreset(nextPreset);
  };

  return (
    <div className="lab-card case-card">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 音乐播放</span>
          <h4 className="lab-title">音乐软件 5 段均衡器（EQ）：本质就是在傅里叶基上按频率拧旋钮！</h4>
        </div>
        <div className="seg-group">
          <button type="button" className="seg-btn" onClick={() => applyEqPreset([10, 5, -3, 0, 2], 'custom')}>重低音</button>
          <button type="button" className="seg-btn" onClick={() => applyEqPreset([-6, -2, 8, 5, -2], 'custom')}>人声清晰</button>
          <button type="button" className={`seg-btn ${preset === 'lowpass' ? 'active' : ''}`} onClick={() => applyEqPreset([0, 0, 0, 0, 0], 'lowpass')}>隔墙闷声</button>
          <button type="button" className="seg-btn" onClick={() => applyEqPreset([0, 0, 0, 0, 0], 'custom')}>平坦原声</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <AudioABPlayer
          sampleRate={audio.sampleRate}
          before={audio.before}
          after={audio.after}
          beforeLabel="听原声（合成乐段）"
          afterLabel={preset === 'lowpass' ? '听变换后（隔墙闷声低通）' : '听变换后（FFT EQ 调音）'}
          summary="真实 32768 点 Radix-2 FFT 频域乘子处理：点「隔墙闷声」或拉低高音，耳朵立刻听出差别！"
        />
        <div className="lab-controls">
          {gains.map((g, i) => (
            <div className="slider-control" key={i} style={{ minWidth: 118 }}>
              <div className="slider-label"><span>{BAND_LABELS[i]}</span><span className="slider-value">{g > 0 ? `+${g}` : g} dB</span></div>
              <input type="range" className="styled-range" min={-12} max={12} step={1} value={g} onChange={(e) => { setPreset('custom'); setGains((prev) => prev.map((v, idx) => (idx === i ? parseInt(e.target.value, 10) : v))); }} />
            </div>
          ))}
        </div>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={c1Ref} /></div>
          <div className="canvas-frame"><canvas ref={c2Ref} /></div>
        </div>
      </div>
    </div>
  );
};

/** U05：家庭 Wi-Fi 6 多径房间均衡 */
export const U05CaseLab: React.FC = () => {
  const [preset, setPreset] = useState<RoomPreset>('twoWalls');
  const wrapRef = useRef<HTMLDivElement>(null);
  const c1Ref = useRef<HTMLCanvasElement>(null);
  const c2Ref = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const sim = useMemo(() => simulateWifiRoom(preset, 202605), [preset]);

  useEffect(() => {
    const c1 = c1Ref.current, c2 = c2Ref.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || 300, h = 180;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 42, r: 16, t: 28, b: 26 });
    const mx1 = linearScale([0, 15], [r1.left, r1.right]);
    const my1 = linearScale([0, Math.max(1.8, ...sim.Hmag) * 1.1], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 8, label: '8' }, { value: 15, label: '15' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: '16 路子载波信道响应 |H[k]|（凹陷处最怕噪声）',
    });
    sim.Hmag.forEach((m, k) => {
      const px = mx1(k);
      ctx1.fillStyle = m < 0.45 ? COLORS.error : COLORS.proj;
      ctx1.fillRect(px - 6, my1(m), 12, r1.bottom - my1(m));
    });

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const size = Math.min(wHalf - 30, h);
    const r2 = makeRect(wHalf, h, { l: (wHalf - size) / 2, r: (wHalf - size) / 2, t: 28, b: 26 });
    const mx2 = linearScale([-1.6, 1.6], [r2.left, r2.right]);
    const my2 = linearScale([-1.6, 1.6], [r2.bottom, r2.top]);
    drawGridAndAxes(ctx2, r2, mx2, my2, {
      xTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '1' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 1, label: '1' }],
      yLabel: `单抽头均衡后星座（估算速率 ${sim.rateMbps} Mbps）`,
    });
    sim.rxEq.forEach((z) => {
      ctx2.fillStyle = COLORS.signal;
      ctx2.beginPath(); ctx2.arc(mx2(z.re), my2(z.im), 4.2, 0, Math.PI * 2); ctx2.fill();
    });
  }, [sim, width]);

  return (
    <div className="lab-card case-card" id="u05-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 家庭 Wi-Fi</span>
          <h4 className="lab-title">为什么卫生间关门网速骤降？看房间多径在 Wi-Fi 子载波挖的深坑！</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${preset === 'living' ? 'active' : ''}`} onClick={() => setPreset('living')}>客厅直视</button>
          <button type="button" className={`seg-btn ${preset === 'twoWalls' ? 'active' : ''}`} onClick={() => setPreset('twoWalls')}>穿两堵墙</button>
          <button type="button" className={`seg-btn ${preset === 'bathEcho' ? 'active' : ''}`} onClick={() => setPreset('bathEcho')}>卫生间强回声</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={c1Ref} /></div>
          <div className="canvas-frame"><canvas ref={c2Ref} /></div>
        </div>
      </div>
    </div>
  );
};

/** U06：96×96 全彩色 JPEG 质量滑块压缩（卷帘对比 + 8×8 网格叠加 + 支持上传自有照片） */
export const U06CaseLab: React.FC = () => {
  const [scene, setScene] = useState<SceneName>('citySunset');
  const [customPhoto, setCustomPhoto] = useState<RgbImage | null>(null);
  const [quality, setQuality] = useState<number>(20);
  const [showGrid8, setShowGrid8] = useState<boolean>(true);
  const res = useMemo(() => jpegCompressImage(customPhoto ?? scene, quality, 96), [customPhoto, scene, quality]);

  return (
    <div className="lab-card case-card" id="u06-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 手机相册</span>
          <h4 className="lab-title">发微信/修图导出时拖动的「JPEG 质量滑块」，背后就是 8×8 DCT 量化表！</h4>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${!customPhoto && scene === 'citySunset' ? 'active' : ''}`} onClick={() => { setCustomPhoto(null); setScene('citySunset'); }}>城市日落</button>
            <button type="button" className={`seg-btn ${!customPhoto && scene === 'stripeBoard' ? 'active' : ''}`} onClick={() => { setCustomPhoto(null); setScene('stripeBoard'); }}>条纹测试卡</button>
          </div>
          <UserPhotoPicker
            targetSize={96}
            hasCustom={customPhoto !== null}
            onSelectImage={(img) => setCustomPhoto(img)}
            onReset={() => setCustomPhoto(null)}
          />
        </div>
      </div>
      <div className="lab-body">
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 220 }}>
            <div className="slider-label"><span>JPEG 导出质量 Q</span><span className="slider-value">{quality} / 95</span></div>
            <input type="range" className="styled-range" min={10} max={95} step={5} value={quality} onChange={(e) => setQuality(parseInt(e.target.value, 10))} />
          </div>
          <button type="button" className={`lab-btn ${showGrid8 ? 'primary' : ''}`} onClick={() => setShowGrid8((v) => !v)}>
            {showGrid8 ? '8×8 分块网格：开' : '8×8 分块网格：关'}
          </button>
          <div className="metric-card" style={{ padding: '5px 12px' }}><span className="metric-label">非零系数：</span><strong style={{ color: COLORS.proj }}>{res.keptPct.toFixed(1)}%（~{res.compressionRatio.toFixed(1)}× 压缩）</strong></div>
          <div className="metric-card" style={{ padding: '5px 12px' }}><span className="metric-label">PSNR：</span><strong style={{ color: COLORS.signal }}>{res.psnrDb.toFixed(1)} dB</strong></div>
        </div>
        <ImageCompareCurtain
          before={res.orig}
          after={res.rec}
          beforeLabel="原始 96×96 无损图"
          afterLabel={`JPEG Q=${quality} (${res.psnrDb.toFixed(1)} dB)`}
          height={252}
          gridOverlay8={showGrid8}
          diffGain={5}
          caption="先在 Q=15~20 拖动卷帘看太阳渐变带的方块断层与建筑边振铃，再拉到 Q=85 对比误差热力图！"
        />
      </div>
    </div>
  );
};

/** U07：游戏引擎 3D 球谐实时漫反射光照（48×48 暖铜球体 + 卷帘对比） */
export const U07CaseLab: React.FC = () => {
  const [az, setAz] = useState<number>(35);
  const [order, setOrder] = useState<0 | 1 | 2>(1);
  const sh = useMemo(() => renderShSphereRgb(az, 32, order, 48), [az, order]);

  return (
    <div className="lab-card case-card" id="u07-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 3D 游戏渲染</span>
          <h4 className="lab-title">3A 游戏怎么用 9 个数字存下整个天空的环境光？（球谐光照 SH）</h4>
        </div>
        <div className="seg-group">
          {([0, 1, 2] as const).map((o) => (
            <button key={o} type="button" className={`seg-btn ${order === o ? 'active' : ''}`} onClick={() => setOrder(o)}>
              {o} 阶（{(o + 1) ** 2} 系数）
            </button>
          ))}
        </div>
      </div>
      <div className="lab-body">
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 250 }}>
            <div className="slider-label"><span>旋转太阳方位角</span><span className="slider-value">{az}°</span></div>
            <input type="range" className="styled-range" min={-85} max={85} step={5} value={az} onChange={(e) => setAz(parseInt(e.target.value, 10))} />
          </div>
          <div className="metric-card" style={{ padding: '5px 12px' }}>
            <span className="metric-label">压缩精度：</span>
            <strong style={{ color: COLORS.proj }}>仅 {sh.coeffCount} 个数字 · RMSE={sh.rmse.toFixed(3)} ({sh.psnrDb.toFixed(1)} dB)</strong>
          </div>
        </div>
        <ImageCompareCurtain
          before={sh.exact}
          after={sh.approx}
          beforeLabel="逐像素太阳光精确计算"
          afterLabel={`${order} 阶 SH（仅存 ${sh.coeffCount} 个数）`}
          height={232}
          diffGain={5}
          smooth={true}
          caption="从 0 阶（均匀球）切到 1 阶（明暗分界）再到 2 阶（几乎严丝合缝！），切到误差图看残差快速归零。"
        />
      </div>
    </div>
  );
};
