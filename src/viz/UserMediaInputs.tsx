import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Mic, RotateCcw, Volume2 } from 'lucide-react';
import { createRgbImage, type RgbImage } from '../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from './canvas2d';
import { useContainerWidth } from './useContainerWidth';

interface UserPhotoPickerProps {
  targetSize: number;
  hasCustom: boolean;
  onSelectImage: (img: RgbImage) => void;
  onReset: () => void;
  label?: string;
}

/**
 * 纯前端零上传本地照片导入器（自动居中正方形裁剪并转为教材统一 RgbImage）
 * 100% 适配 GitHub Pages 静态托管，无任何后端请求
 */
export const UserPhotoPicker: React.FC<UserPhotoPickerProps> = ({
  targetSize,
  hasCustom,
  onSelectImage,
  onReset,
  label = '传一张你自己的照片试试',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setErr(null);
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        const side = Math.min(image.naturalWidth || image.width, image.naturalHeight || image.height);
        const sx = Math.max(0, ((image.naturalWidth || image.width) - side) / 2);
        const sy = Math.max(0, ((image.naturalHeight || image.height) - side) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D unavailable');
        ctx.drawImage(image, sx, sy, side, side, 0, 0, targetSize, targetSize);
        const imgData = ctx.getImageData(0, 0, targetSize, targetSize).data;
        const out = createRgbImage(targetSize, targetSize);
        const pxCount = targetSize * targetSize;
        for (let p = 0; p < pxCount; p++) {
          out.data[p * 3] = imgData[p * 4] / 255;
          out.data[p * 3 + 1] = imgData[p * 4 + 1] / 255;
          out.data[p * 3 + 2] = imgData[p * 4 + 2] / 255;
        }
        onSelectImage(out);
      } catch {
        setErr('图片解析失败，请换一张 JPG/PNG 图片');
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      setErr('无法读取该图片格式');
    };
    image.src = url;
  };

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
      <button
        type="button"
        className={`lab-btn ${hasCustom ? 'success-active' : ''}`}
        style={{ padding: '4px 10px', fontSize: 12 }}
        onClick={() => inputRef.current?.click()}
        title="纯浏览器本地解码裁剪，照片绝不上传任何服务器"
      >
        <Camera size={13} /> {hasCustom ? '已用自选照片（点此更换）' : label}
      </button>
      {hasCustom && (
        <button
          type="button"
          className="lab-btn"
          style={{ padding: '4px 9px', fontSize: 12 }}
          onClick={onReset}
        >
          <RotateCcw size={12} /> 恢复内置图
        </button>
      )}
      {err && <span style={{ fontSize: 11.5, color: 'var(--math-error)' }}>{err}</span>}
    </span>
  );
};

function buildPresetAudio128(kind: 'tap' | 'whistle'): number[] {
  const N = 128;
  return Array.from({ length: N }, (_, i) => {
    const t = i / N;
    if (kind === 'tap') {
      const hum = 0.45 * Math.sin(2 * Math.PI * 4 * t) + 0.22 * Math.cos(2 * Math.PI * 9 * t);
      const tap = 1.65 * Math.exp(-(((t - 0.62) / 0.015) ** 2)) * Math.cos(2 * Math.PI * 28 * t);
      const noise = 0.08 * Math.sin(i * 17.3);
      return hum + tap + noise;
    }
    const whistle = 0.85 * Math.sin(2 * Math.PI * 11 * t) + 0.35 * Math.sin(2 * Math.PI * 22 * t);
    const click = 1.35 * Math.exp(-(((t - 0.34) / 0.014) ** 2));
    return whistle + click + 0.07 * Math.cos(i * 23.1);
  });
}

/**
 * 纯前端实时麦克风录音（1.2秒自动截取峰值片段）vs FFT / Haar 小波瞬态捕捉实验台
 * 无麦克风设备时也可一键切换“敲桌子+工频嗡嗡声 / 口哨+瞬态咔哒声”真实模拟信号
 */
export const LiveVoiceWaveletFftLab: React.FC = () => {
  const [samples, setSamples] = useState<number[]>(() => buildPresetAudio128('tap'));
  const [sourceLabel, setSourceLabel] = useState<string>('内置模拟：电机嗡嗡声 + 0.62s 敲桌裂纹冲击');
  const [recording, setRecording] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const [viewDomain, setViewDomain] = useState<'fft' | 'haar'>('haar');

  const analysis = useMemo(() => {
    const N = samples.length;
    const maxBin = Math.floor(N / 2);
    const fftMag = new Array<number>(maxBin + 1).fill(0);
    for (let k = 0; k <= maxBin; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const ang = (2 * Math.PI * k * n) / N;
        re += samples[n] * Math.cos(ang);
        im -= samples[n] * Math.sin(ang);
      }
      fftMag[k] = ((k === 0 ? 1 : 2) * Math.hypot(re, im)) / N;
    }

    const half = Math.floor(N / 2);
    const haarDetail = new Array<number>(half).fill(0);
    let peakDetailIdx = 0;
    for (let m = 0; m < half; m++) {
      haarDetail[m] = Math.abs(samples[2 * m] - samples[2 * m + 1]) / Math.SQRT2;
      if (haarDetail[m] > haarDetail[peakDetailIdx]) peakDetailIdx = m;
    }
    return { fftMag, haarDetail, peakTime: (2 * peakDetailIdx + 0.5) / N };
  }, [samples]);

  const recordMicSnippet = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicNote('当前浏览器环境不支持麦克风 API，已为你保留合成实测音频。');
      return;
    }
    try {
      setMicNote(null);
      setRecording(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const actx = new AudioCtx();
      const src = actx.createMediaStreamSource(stream);
      const analyser = actx.createAnalyser();
      analyser.fftSize = 2048;
      src.connect(analyser);

      // 连续监听约 1.1 秒，锁定能量峰值附近的一帧 128 点局部波形（最容易抓到拍手/敲桌/说话声门脉冲！）
      const buf = new Float32Array(analyser.fftSize);
      let bestFrame = new Float32Array(128);
      let bestPeak = -1;

      const start = performance.now();
      await new Promise<void>((resolve) => {
        const poll = () => {
          analyser.getFloatTimeDomainData(buf);
          // 4 倍降采样取 128 点窗口寻找峰值
          for (let offset = 0; offset + 512 <= buf.length; offset += 128) {
            let localMax = 0;
            for (let i = 0; i < 128; i++) {
              const v = Math.abs(buf[offset + i * 4]);
              if (v > localMax) localMax = v;
            }
            if (localMax > bestPeak) {
              bestPeak = localMax;
              for (let i = 0; i < 128; i++) bestFrame[i] = buf[offset + i * 4];
            }
          }
          if (performance.now() - start < 1100) {
            window.setTimeout(poll, 70);
          } else {
            resolve();
          }
        };
        window.setTimeout(poll, 80);
      });

      stream.getTracks().forEach((tr) => tr.stop());
      await actx.close();

      const norm = Math.max(0.02, bestPeak);
      setSamples(Array.from(bestFrame, (v) => (v / norm) * 1.4));
      setSourceLabel('🎙️ 来自你刚刚录下的真实环境声音（纯本地内存分析）');
    } catch {
      setMicNote('未授予麦克风权限或未检测到麦克风——可直接用右侧两个模拟声音体验！');
    } finally {
      setRecording(false);
    }
  };

  useEffect(() => {
    const c1 = waveRef.current;
    const c2 = specRef.current;
    if (!c1 || !c2) return;
    const wHalf = c1.parentElement?.clientWidth || Math.floor((width - 14) / 2);
    const h = 195;

    const ctx1 = setupHiDPICanvas(c1, wHalf, h);
    const r1 = makeRect(wHalf, h, { l: 40, r: 12, t: 28, b: 26 });
    const xs = samples.map((_, i) => i / samples.length);
    const maxAbs = Math.max(1.2, ...samples.map(Math.abs)) * 1.12;
    const mx1 = linearScale([0, 1], [r1.left, r1.right]);
    const my1 = linearScale([-maxAbs, maxAbs], [r1.bottom, r1.top]);
    drawGridAndAxes(ctx1, r1, mx1, my1, {
      xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1.0' }],
      yTicks: [{ value: -1, label: '-1' }, { value: 0, label: '0' }, { value: 1, label: '+1' }],
      yLabel: '采集到的真实时域波形（128 点窗口）',
    });
    drawCurve(ctx1, xs, samples, mx1, my1, COLORS.signal, { lineWidth: 1.7 });

    const ctx2 = setupHiDPICanvas(c2, wHalf, h);
    const r2 = makeRect(wHalf, h, { l: 40, r: 12, t: 28, b: 26 });
    if (viewDomain === 'fft') {
      const maxF = Math.max(0.25, ...analysis.fftMag) * 1.18;
      const mx2 = linearScale([0, analysis.fftMag.length - 1], [r2.left, r2.right]);
      const my2 = linearScale([0, maxF], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: 'DC' }, { value: 16, label: 'k=16' }, { value: 32, label: 'k=32' }, { value: 64, label: 'Nyquist' }],
        yTicks: [{ value: 0, label: '0' }],
        yLabel: '全局傅里叶幅度谱（能看主频，看不出冲击发生在哪一刻）',
      });
      const bw = Math.max(2.2, (r2.width / analysis.fftMag.length) * 0.72);
      analysis.fftMag.forEach((m, k) => {
        ctx2.fillStyle = COLORS.proj;
        ctx2.fillRect(mx2(k) - bw / 2, my2(m), bw, Math.max(1.5, r2.bottom - my2(m)));
      });
    } else {
      const maxD = Math.max(0.25, ...analysis.haarDetail) * 1.18;
      const mx2 = linearScale([0, 1], [r2.left, r2.right]);
      const my2 = linearScale([0, maxD], [r2.bottom, r2.top]);
      drawGridAndAxes(ctx2, r2, mx2, my2, {
        xTicks: [{ value: 0, label: '0' }, { value: 0.5, label: '0.5' }, { value: 1, label: '1.0' }],
        yTicks: [{ value: 0, label: '0' }],
        yLabel: `哈尔小波局部细节 |d_m|（精准钉死瞬态峰值 t ≈ ${analysis.peakTime.toFixed(2)}！）`,
      });
      const bw = Math.max(2.4, (r2.width / analysis.haarDetail.length) * 0.72);
      analysis.haarDetail.forEach((d, m) => {
        const t = (2 * m + 0.5) / samples.length;
        const isPeak = Math.abs(t - analysis.peakTime) < 0.035;
        ctx2.fillStyle = isPeak ? COLORS.error : COLORS.accent;
        ctx2.fillRect(mx2(t) - bw / 2, my2(d), bw, Math.max(1.5, r2.bottom - my2(d)));
      });
    }
  }, [samples, analysis, viewDomain, width]);

  return (
    <div className="lab-card" id="live-mic-wavelet-lab">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: '#0e7490' }}>真实声音实测</span>
          <h4 className="lab-title">对着麦克风敲一下桌子或吹声口哨：亲眼看你自己的声音在傅里叶 vs 小波下的样子！</h4>
        </div>
        <span className="meta-chip green">🔒 纯本地内存处理</span>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <button
            type="button"
            className={`lab-btn ${recording ? 'danger-active' : 'primary'}`}
            onClick={recordMicSnippet}
            disabled={recording}
          >
            <Mic size={14} /> {recording ? '正在聆听 1 秒（快拍手/敲桌/说话！）…' : '🎙️ 录 1 秒我的真实声音'}
          </button>
          <button
            type="button"
            className="lab-btn"
            onClick={() => {
              setSamples(buildPresetAudio128('tap'));
              setSourceLabel('内置模拟：电机嗡嗡声 + 0.62s 敲桌裂纹冲击');
            }}
          >
            <Volume2 size={13} /> 模拟敲桌瞬态
          </button>
          <button
            type="button"
            className="lab-btn"
            onClick={() => {
              setSamples(buildPresetAudio128('whistle'));
              setSourceLabel('内置模拟：双音口哨 + 0.34s 声门咔哒脉冲');
            }}
          >
            <Volume2 size={13} /> 模拟口哨+脉冲
          </button>
          <div className="seg-group" style={{ marginLeft: 'auto' }}>
            <button type="button" className={`seg-btn ${viewDomain === 'haar' ? 'active' : ''}`} onClick={() => setViewDomain('haar')}>
              小波细节抓瞬态
            </button>
            <button type="button" className={`seg-btn ${viewDomain === 'fft' ? 'active' : ''}`} onClick={() => setViewDomain('fft')}>
              全局 FFT 看频率
            </button>
          </div>
        </div>

        <div style={{ fontSize: 12.3, color: 'var(--text-secondary)', marginBottom: 8 }}>
          当前信号源：<strong>{sourceLabel}</strong>
          {micNote && <span style={{ color: '#b45309', marginLeft: 8 }}>（{micNote}）</span>}
        </div>

        <div className="grid-2">
          <div className="canvas-frame"><canvas ref={waveRef} /></div>
          <div className="canvas-frame"><canvas ref={specRef} /></div>
        </div>
      </div>
    </div>
  );
};
