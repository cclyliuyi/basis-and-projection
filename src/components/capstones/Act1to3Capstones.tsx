import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, SkipForward } from 'lucide-react';
import { simulateNotchHowl, simulateWifiRoom } from '../../math/everydayCases';
import {
  computeNoisyPhotoSvd,
  computeRoomModes2D,
  reconstructPhotoSvd,
  renderShSphereRgb,
  simulateAct1Pipeline,
  simulateVideoGopFrame,
  synthesizeKtvAudio,
  synthesizeMusicalAudio,
  type AudioPreset,
} from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { AudioABPlayer, drawRgbImageToCanvas, ImageCompareCurtain } from '../../viz/MediaCompare';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { ColorTransport } from './ColorTransport';

/**
 * 第一幕综合大实验（U01 + U02 + U03）：端到端彩色图像通信链路
 */
export const Act1CapstoneLab: React.FC = () => {
  const [original, setOriginal] = useState(false);
  return (
    <div className="lab-card capstone-card" id="act1-capstone">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">第一幕进阶实验 · U01 + U02 + U03</span>
          <h4 className="lab-title">从四格到彩色照片，沿途丢了什么？</h4>
        </div>
        <div className="seg-group" role="group" aria-label="通信实验版本">
          <button type="button" className={`seg-btn ${!original ? 'active' : ''}`} aria-pressed={!original} onClick={() => setOriginal(false)}>逐符号传输</button>
          <button type="button" className={`seg-btn ${original ? 'active' : ''}`} aria-pressed={original} onClick={() => setOriginal(true)}>原版概念演示</button>
        </div>
      </div>
      {original ? <OriginalLinkDemo /> : <ColorTransport />}
    </div>
  );
};

const OriginalLinkDemo: React.FC = () => {
  const [useYcbcr, setUseYcbcr] = useState<boolean>(true);
  const [snrDb, setSnrDb] = useState<number>(18);
  const [matchedFilterOn, setMatchedFilterOn] = useState<boolean>(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const constRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const sim = useMemo(
    () => simulateAct1Pipeline({ useYcbcr, snrDb, matchedFilterOn, seed: 20260101 }),
    [useYcbcr, snrDb, matchedFilterOn],
  );

  useEffect(() => {
    const c = constRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || 260;
    const h = 152;
    const ctx = setupHiDPICanvas(c, w, h);
    const size = Math.min(w - 30, h - 42);
    const r = makeRect(w, h, { l: (w - size) / 2, r: (w - size) / 2, t: 24, b: 18 });
    const mx = linearScale([-1.5, 1.5], [r.left, r.right]);
    const my = linearScale([-1.5, 1.5], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '-I' }, { value: 1, label: '+I' }],
      yTicks: [{ value: -1, label: '-Q' }, { value: 1, label: '+Q' }],
      yLabel: `16-QAM 星座 · 误符号率 ${sim.berPct.toFixed(1)}%`,
    });
    sim.constellationRx.forEach((z) => {
      ctx.fillStyle = sim.berPct > 20 ? COLORS.error : COLORS.proj;
      ctx.beginPath();
      ctx.arc(mx(z.re), my(z.im), 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }, [sim, width]);

  return (
    <div className="ct-original">
      <div className="lab-body" ref={wrapRef}>
        <p className="hint-text">原版用 120 个随机符号示意星座，另外模拟照片上的噪点和行偏移。每四个像素，RGB 留 3 个数，YCbCr 留 6 个。若要对比相同预算或核对实际接收的每一位，请切到“逐符号传输”。</p>
        <div className="pipeline-strip">
          <div className="pipeline-step-card">
            <span className="pipeline-step-tag">第 1 站 · U03 换基即换视角</span>
            <div className="seg-group">
              <button type="button" className={`seg-btn ${!useYcbcr ? 'active' : ''}`} onClick={() => setUseYcbcr(false)}>RGB 块均值</button>
              <button type="button" className={`seg-btn ${useYcbcr ? 'active' : ''}`} onClick={() => setUseYcbcr(true)}>YCbCr 4:2:0</button>
            </div>
            <span className="hint-text" style={{ margin: 0 }}>压缩保真：{sim.stage1Psnr.toFixed(1)} dB</span>
          </div>
          <div className="pipeline-step-card">
            <span className="pipeline-step-tag">第 2 站 · U01 正交投影信道</span>
            <div className="slider-control" style={{ minWidth: 0 }}>
              <div className="slider-label"><span>信道 SNR</span><span className="slider-value">{snrDb} dB</span></div>
              <input type="range" className="styled-range" aria-label="信道 SNR" min={8} max={26} step={1} value={snrDb} onChange={(e) => setSnrDb(parseInt(e.target.value, 10))} />
            </div>
          </div>
          <div className="pipeline-step-card">
            <span className="pipeline-step-tag">第 3 站 · U02 匹配滤波同步</span>
            <button type="button" className={`lab-btn ${matchedFilterOn ? 'success-active' : 'danger-active'}`} onClick={() => setMatchedFilterOn((v) => !v)}>
              {matchedFilterOn ? '同步已开' : '模拟失同步'}
            </button>
            <span className="hint-text" style={{ margin: 0 }}>本演示假设关闭同步时，等效信噪比下降 9 dB，并产生逐行横移。</span>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <ImageCompareCurtain
            before={sim.orig}
            after={sim.finalImg}
            beforeLabel="发射端原图"
            afterLabel={`接收端重建 (${sim.finalPsnr.toFixed(1)} dB)`}
            height={236}
            diffGain={4}
            caption="分别切换三站的条件，观察示意图。"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="canvas-frame"><canvas ref={constRef} /></div>
            <div className={`status-banner ${sim.finalPsnr >= 23 ? 'ok' : 'warn'}`} style={{ margin: 0 }}>
              <strong>链路总成绩：PSNR {sim.finalPsnr.toFixed(1)} dB · 误符号率 {sim.berPct.toFixed(1)}%</strong>
              <div style={{ marginTop: 4, fontSize: 13 }}>
                星座的误符号率按随机点统计，图像 PSNR 由模拟退化后的像素计算。这里的失同步代价是预设值。
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * 第二幕综合大实验（U04 + U05 + U06 + U07）：对称性多媒体压缩与渲染工坊
 */
export const Act2CapstoneLab: React.FC = () => {
  const [tab, setTab] = useState<'video' | 'audio' | 'sh'>('video');

  // 视频 GOP 状态
  const [frameIdx, setFrameIdx] = useState<number>(4);
  const [playing, setPlaying] = useState<boolean>(false);
  const [videoQ, setVideoQ] = useState<number>(35);
  const [cpOn, setCpOn] = useState<boolean>(true);
  const resRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (!playing || tab !== 'video') return;
    const id = window.setInterval(() => setFrameIdx((f) => (f % 15) + 1), 240);
    return () => window.clearInterval(id);
  }, [playing, tab]);

  const video = useMemo(() => simulateVideoGopFrame(frameIdx, videoQ, 64), [frameIdx, videoQ]);
  const wifi = useMemo(() => simulateWifiRoom('twoWalls', 202605, cpOn), [cpOn]);

  useEffect(() => {
    if (tab !== 'video' || !resRef.current) return;
    const c = resRef.current;
    const w = c.parentElement?.clientWidth || 220;
    const h = 152;
    const ctx = setupHiDPICanvas(c, w, h);
    const size = Math.min(w - 20, h - 30);
    const ox = (w - size) / 2;
    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`帧间残差（灰=静止省掉！只有车和球在动）`, w / 2, 15);
    drawRgbImageToCanvas(ctx, video.residualVis, ox, 22, size, size, false);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(ox, 22, size, size);
  }, [tab, video.residualVis, width]);

  // 音频变声工坊状态
  const [audioPreset, setAudioPreset] = useState<AudioPreset>('lowpass');
  const audio = useMemo(() => tab === 'audio' ? synthesizeMusicalAudio([0, 0, 0, 0, 0], audioPreset) : null, [tab, audioPreset]);

  useEffect(() => {
    if (!audio || !specRef.current) return;
    const c = specRef.current;
    const h = 175;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 42, r: 16, t: 28, b: 26 });
    const maxB = Math.max(1, ...audio.freqBandsBefore, ...audio.freqBandsAfter) * 1.15;
    const mx = linearScale([0, 4.8], [r.left, r.right]);
    const my = linearScale([0, maxB], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0.4, label: '低鼓' }, { value: 1.4, label: '贝斯' }, { value: 2.4, label: '人声' }, { value: 3.4, label: '明亮' }, { value: 4.4, label: '高频' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: '变换前后 FFT 五频段能量对比：原声(蓝) vs 滤波后(绿)',
    });
    const bw = Math.max(12, r.width / 16);
    for (let b = 0; b < 5; b++) {
      const cx = mx(b + 0.4);
      ctx.fillStyle = 'rgba(37,99,235,0.45)';
      ctx.fillRect(cx - bw - 1, my(audio.freqBandsBefore[b]), bw, r.bottom - my(audio.freqBandsBefore[b]));
      ctx.fillStyle = COLORS.proj;
      ctx.fillRect(cx + 1, my(audio.freqBandsAfter[b]), bw, r.bottom - my(audio.freqBandsAfter[b]));
    }
  }, [tab, audio, width]);

  // 3D 球谐状态
  const [az, setAz] = useState<number>(35);
  const [el, setEl] = useState<number>(28);
  const [shOrder, setShOrder] = useState<0 | 1 | 2>(1);
  const sh = useMemo(() => renderShSphereRgb(az, el, shOrder, 48), [az, el, shOrder]);

  return (
    <div className="lab-card capstone-card" id="act2-capstone">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">第二幕进阶实验 · U04–U07</span>
          <h4 className="lab-title">对称性多媒体工坊：短视频 GOP 压缩 · FFT 音频变声 · 3D 天空球谐</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${tab === 'video' ? 'active' : ''}`} onClick={() => setTab('video')}>短视频 I/P 帧与 Wi-Fi</button>
          <button type="button" className={`seg-btn ${tab === 'audio' ? 'active' : ''}`} onClick={() => setTab('audio')}>音频 FFT 变声</button>
          <button type="button" className={`seg-btn ${tab === 'sh' ? 'active' : ''}`} onClick={() => setTab('sh')}>3D 球谐光照</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        {tab === 'video' && (
          <>
            <div className="lab-controls">
              <button type="button" className={`lab-btn ${playing ? 'danger-active' : 'primary'}`} onClick={() => setPlaying((v) => !v)}>
                {playing ? <><Pause size={13} /> 暂停播放</> : <><Play size={13} /> 播放动画</>}
              </button>
              <button type="button" className="lab-btn" onClick={() => setFrameIdx((f) => (f % 15) + 1)}>
                <SkipForward size={13} /> 下一帧 ({frameIdx}/15)
              </button>
              <div className="slider-control" style={{ minWidth: 165 }}>
                <div className="slider-label"><span>DCT 压缩质量 Q</span><span className="slider-value">{videoQ}</span></div>
                <input type="range" className="styled-range" aria-label="DCT 压缩质量 Q" min={15} max={90} step={5} value={videoQ} onChange={(e) => setVideoQ(parseInt(e.target.value, 10))} />
              </div>
              <button type="button" className={`lab-btn ${cpOn ? 'success-active' : 'danger-active'}`} onClick={() => setCpOn((v) => !v)}>
                {cpOn ? 'U05 循环前缀 CP：开' : 'CP：关（强多径掉速）'}
              </button>
            </div>
            <div className="grid-2" style={{ alignItems: 'start' }}>
              <ImageCompareCurtain
                before={video.iFrameRec}
                after={video.pFrameRec}
                beforeLabel={`I 帧独立编 (${video.iKeptPct.toFixed(1)}% 系数)`}
                afterLabel={`P 帧残差编 (${video.pKeptPct.toFixed(1)}% 系数)`}
                height={232}
                gridOverlay8={true}
                diffGain={6}
                caption={`同样清晰度（P 帧 ${video.pPsnr.toFixed(1)} dB），静止楼房与夜空只编码一次——码率直省 ${video.bitrateSavedPct.toFixed(0)}%！`}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="canvas-frame"><canvas ref={resRef} /></div>
                <div className={`status-banner ${cpOn ? 'ok' : 'warn'}`} style={{ margin: 0 }}>
                  {cpOn ? (
                    <><strong>省流量 + 稳传输闭环：</strong>U06 的 8×8 DCT 压掉单帧冗余，P 帧只传会动的红车与黄球再省 <strong>{video.bitrateSavedPct.toFixed(0)}%</strong> 系数；随后交给 U05 的 OFDM + CP 稳送过双墙多径（EVM <strong>{(wifi.evm * 100).toFixed(0)}%</strong>，估算吞吐 <strong>{wifi.rateMbps} Mbps</strong>）。</>
                  ) : (
                    <><strong>关闭 CP 后发生码间串扰（ISI）：</strong>同一双墙多径房间里，上一符号的拖尾漏进当前窗口，破坏循环卷积对角化；单抽头均衡失效，EVM 飙升至 <strong>{(wifi.evm * 100).toFixed(0)}%</strong>，估算吞吐骤降至 <strong>{wifi.rateMbps} Mbps</strong>。</>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'audio' && audio && (
          <>
            <div className="lab-controls">
              <div className="seg-group">
                <button type="button" className={`seg-btn ${audioPreset === 'lowpass' ? 'active' : ''}`} onClick={() => setAudioPreset('lowpass')}>电话/隔墙低通（闷）</button>
                <button type="button" className={`seg-btn ${audioPreset === 'highpass' ? 'active' : ''}`} onClick={() => setAudioPreset('highpass')}>去低频轰鸣（脆薄）</button>
                <button type="button" className={`seg-btn ${audioPreset === 'vocalCut' ? 'active' : ''}`} onClick={() => setAudioPreset('vocalCut')}>削掉中频人声区</button>
              </div>
            </div>
            <AudioABPlayer
              sampleRate={audio.sampleRate}
              before={audio.before}
              after={audio.after}
              beforeLabel="听原声（全频段）"
              afterLabel={`听变换后（${audioPreset === 'lowpass' ? '低通闷声' : audioPreset === 'highpass' ? '高通薄声' : '中频挖空'}）`}
              summary="同一个 FFT 频谱，切掉高频就变隔墙闷声，切掉低频就变手机外放——这就是卷积即频域逐点相乘（U04）！"
            />
            <div className="canvas-frame"><canvas ref={specRef} /></div>
          </>
        )}

        {tab === 'sh' && (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 190 }}>
                <div className="slider-label"><span>太阳方位角</span><span className="slider-value">{az}°</span></div>
                <input type="range" className="styled-range" aria-label="太阳方位角" min={-85} max={85} step={5} value={az} onChange={(e) => setAz(parseInt(e.target.value, 10))} />
              </div>
              <div className="slider-control" style={{ minWidth: 190 }}>
                <div className="slider-label"><span>太阳仰角</span><span className="slider-value">{el}°</span></div>
                <input type="range" className="styled-range" aria-label="太阳仰角" min={-15} max={75} step={5} value={el} onChange={(e) => setEl(parseInt(e.target.value, 10))} />
              </div>
              <div className="seg-group">
                {([0, 1, 2] as const).map((o) => (
                  <button key={o} type="button" className={`seg-btn ${shOrder === o ? 'active' : ''}`} onClick={() => setShOrder(o)}>{o} 阶 ({(o + 1) ** 2} 系数)</button>
                ))}
              </div>
            </div>
            <ImageCompareCurtain
              before={sh.exact}
              after={sh.approx}
              beforeLabel="精确光照计算"
              afterLabel={`${shOrder} 阶球谐（${sh.coeffCount} 个系数 · RMSE ${sh.rmse.toFixed(3)}）`}
              height={236}
              smooth={true}
              diffGain={5}
            />
          </>
        )}
      </div>
    </div>
  );
};

/**
 * 第三幕综合大实验（U08 + U09 + U10）：物理驻波 · 极点啸叫 · SVD 夜景降噪三重奏
 */
export const Act3CapstoneLab: React.FC = () => {
  const [mx, setMx] = useState<number>(2);
  const [my, setMy] = useState<number>(3);
  const [gain, setGain] = useState<number>(1.04);
  const [notchOn, setNotchOn] = useState<boolean>(false);
  const [rankK, setRankK] = useState<number>(6);

  const modeImg = useMemo(() => computeRoomModes2D(mx, my, 48), [mx, my]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const modeCanvasRef = useRef<HTMLCanvasElement>(null);
  const poleRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const howl = useMemo(() => simulateNotchHowl(gain, notchOn), [gain, notchOn]);
  const ktvAudio = useMemo(() => synthesizeKtvAudio(gain, true), [gain]);
  const svdCache = useMemo(() => computeNoisyPhotoSvd(0.16, 202610, 36), []);
  const svdRes = useMemo(() => reconstructPhotoSvd(svdCache, rankK), [svdCache, rankK]);

  useEffect(() => {
    const c = modeCanvasRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || 260;
    const h = 165;
    const ctx = setupHiDPICanvas(c, w, h);
    const size = Math.min(w - 24, h - 30);
    const ox = (w - size) / 2;
    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`声压平方 (${mx}, ${my}) · 橙色强，蓝色弱`, w / 2, 16);
    drawRgbImageToCanvas(ctx, modeImg, ox, 24, size, size, true);
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(ox, 24, size, size);
  }, [modeImg, mx, my, width]);

  useEffect(() => {
    const c = poleRef.current;
    if (!c) return;
    const w = c.parentElement?.clientWidth || 260;
    const h = 135;
    const ctx = setupHiDPICanvas(c, w, h);
    const r = makeRect(w, h, { l: 38, r: 12, t: 24, b: 20 });
    const mx1 = linearScale([0, 119], [r.left, r.right]);
    const my1 = linearScale([-3.2, 3.2], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 119, label: '119' }],
      yTicks: [{ value: 0, label: '0' }],
      yLabel: `|z|=${howl.poleRadius.toFixed(3)} · ${howl.behavior}`,
    });
    ctx.save(); ctx.beginPath(); ctx.rect(r.left, r.top, r.width, r.height); ctx.clip();
    drawCurve(ctx, howl.ys.map((_, i) => i), howl.ys, mx1, my1, howl.howling ? COLORS.error : COLORS.proj, { lineWidth: 2 });
    ctx.restore();
  }, [howl, width]);

  return (
    <div className="lab-card capstone-card" id="act3-capstone">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">第三幕进阶实验 · U08–U10</span>
          <h4 className="lab-title">从礼堂到夜景，分别用什么证据检验三种判断？</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="grid-2" style={{ marginBottom: 14 }}>
          <div className="pipeline-step-card">
            <span className="pipeline-step-tag">① U08 边界驻波本征模</span>
            <div style={{ display: 'flex', gap: 10 }}>
              <div className="slider-control" style={{ flex: 1, minWidth: 0 }}>
                <div className="slider-label"><span>横向阶数</span><span className="slider-value">{mx}</span></div>
                <input type="range" className="styled-range" aria-label="横向阶数" min={1} max={5} step={1} value={mx} onChange={(e) => setMx(parseInt(e.target.value, 10))} />
              </div>
              <div className="slider-control" style={{ flex: 1, minWidth: 0 }}>
                <div className="slider-label"><span>纵向阶数</span><span className="slider-value">{my}</span></div>
                <input type="range" className="styled-range" aria-label="纵向阶数" min={1} max={5} step={1} value={my} onChange={(e) => setMy(parseInt(e.target.value, 10))} />
              </div>
            </div>
            <div className="canvas-frame"><canvas ref={modeCanvasRef} aria-label="矩形硬壁房间的声压振幅平方" /></div>
            <p className="lab-caption">墙上声压的法向斜率为零。找出蓝色节点线，再改一个阶数。哪些位置会漏听？颜色给出振幅平方，无法读出正负。</p>
          </div>

          <div className="pipeline-step-card">
            <span className="pipeline-step-tag">② U09 反馈与极点半径</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="slider-control" style={{ flex: 1, minWidth: 110 }}>
                <div className="slider-label"><span>回路增益</span><span className="slider-value">{gain.toFixed(2)}</span></div>
                <input type="range" className="styled-range" aria-label="回路增益" min={0.88} max={1.1} step={0.01} value={gain} onChange={(e) => setGain(parseFloat(e.target.value))} />
              </div>
              <button type="button" className={`lab-btn ${notchOn ? 'success-active' : 'danger-active'}`} onClick={() => setNotchOn((v) => !v)}>
                {notchOn ? '陷波 ON ✓' : '开启陷波'}
              </button>
            </div>
            <AudioABPlayer
              sampleRate={ktvAudio.sampleRate}
              before={ktvAudio.before}
              after={ktvAudio.after}
              beforeLabel="听原回路"
              afterLabel="听削弱后"
              summary="低音量试听频率变化，数值看下图。"
            />
            <div className="canvas-frame"><canvas ref={poleRef} aria-label={`半径 ${howl.poleRadius.toFixed(3)}，包络${howl.behavior}`} /></div>
            <p className="lab-caption">半径 {howl.poleRadius.toFixed(3)}，当前{howl.behavior}。让增益正好等于 1，再开关陷波。此模型在该频率上把增益乘 0.72，图中仅显示 ±3.2 以内的部分。</p>
          </div>
        </div>

        <div className="pipeline-step-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span className="pipeline-step-tag">③ U10 SVD 低秩重建 · 36×36 彩色夜景</span>
            <div className="slider-control" style={{ minWidth: 220 }}>
              <div className="slider-label"><span>保留主奇异值秩 K</span><span className="slider-value">{rankK} / 36</span></div>
              <input type="range" className="styled-range" aria-label="保留主奇异值秩 K" min={1} max={36} step={1} value={rankK} onChange={(e) => setRankK(parseInt(e.target.value, 10))} />
            </div>
          </div>
          <ImageCompareCurtain
            before={svdRes.noisy}
            after={svdRes.denoised}
            beforeLabel={`夜景噪点原图 (${svdRes.noisyPsnr.toFixed(1)} dB)`}
            afterLabel={`SVD 秩 ${rankK} (${svdRes.denoisedPsnr.toFixed(1)} dB)`}
            height={224}
            diffGain={4}
            caption="对三个颜色通道分别保留前 K 层，比较相对加噪前原图的 PSNR，越高表示全图均方误差越小。再挑一盏灯单独检查。整幅图的指标能代替这盏灯的验收吗？"
          />
        </div>
      </div>
    </div>
  );
};
