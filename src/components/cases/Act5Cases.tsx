import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DAILY_DEVICE_XRAYS,
  evalFraudRbfScore,
  PHOTO_KERNELS,
  simulateCsMri1D,
  type FilterKernelName,
} from '../../math/everydayCases';
import {
  applyPhotoFilter96,
  compareSuperResPhoto,
  type RgbImage,
  type SceneName,
  type SuperResMode,
} from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { ImageCompareCurtain } from '../../viz/MediaCompare';
import { UserPhotoPicker } from '../../viz/UserMediaInputs';
import { useContainerWidth } from '../../viz/useContainerWidth';

/** U16：信用卡异地盗刷 RBF 核异常检测 */
export const U16CaseLab: React.FC = () => {
  const [tx, setTx] = useState<[number, number]>([0.75, 0.72]);
  const [gamma, setGamma] = useState<number>(2.5);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const res = useMemo(() => evalFraudRbfScore(tx[0], tx[1], gamma), [tx, gamma]);

  const moveTx = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = cRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const size = Math.min(rect.width - 40, rect.height), l = (rect.width - size) / 2;
    const x = -1.2 + ((e.clientX - rect.left - l) / Math.max(1, size)) * 2.4;
    const y = 1.2 - ((e.clientY - rect.top - 28) / Math.max(1, rect.height - 54)) * 2.4;
    setTx([Math.max(-1.1, Math.min(1.1, x)), Math.max(-1.1, Math.min(1.1, y))]);
  };

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 215;
    const ctx = setupHiDPICanvas(c, width, h);
    const size = Math.min(width - 40, h), l = (width - size) / 2;
    const r = makeRect(width, h, { l, r: l, t: 28, b: 26 });
    const N = 28, cw = r.width / N, ch = r.height / N;
    for (let iy = 0; iy < N; iy++) for (let ix = 0; ix < N; ix++) {
      const gx = -1.2 + (2.4 * (ix + 0.5)) / N;
      const gy = 1.2 - (2.4 * (iy + 0.5)) / N;
      const sc = evalFraudRbfScore(gx, gy, gamma).score;
      ctx.fillStyle = sc >= 0.22 ? `rgba(5,150,105,${0.12 + 0.35 * sc})` : 'rgba(220,38,38,0.10)';
      ctx.fillRect(r.left + ix * cw, r.top + iy * ch, cw + 0.5, ch + 0.5);
    }
    const mx = linearScale([-1.2, 1.2], [r.left, r.right]), my = linearScale([-1.2, 1.2], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: -1, label: '常住地' }, { value: 1, label: '异国' }],
      yTicks: [{ value: -1, label: '小额' }, { value: 1, label: '巨额' }],
      yLabel: `点击检测新消费：核相似度 ${res.score.toFixed(2)}`,
      grid: false, zeroLine: false,
    });
    res.normals.forEach(([nx, ny]) => { ctx.fillStyle = COLORS.proj; ctx.beginPath(); ctx.arc(mx(nx), my(ny), 4.5, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = res.isFraud ? COLORS.error : COLORS.signal;
    ctx.beginPath(); ctx.arc(mx(tx[0]), my(tx[1]), 6.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  }, [res, tx, gamma, width]);

  return (
    <div className="lab-card case-card" id="u16-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 支付风控</span>
          <h4 className="lab-title">信用卡盗刷预警：用 RBF 核圈出“平时消费安全区”，点击测试可疑交易！</h4>
        </div>
        <span className={`meta-chip ${res.isFraud ? 'red' : 'green'}`}>{res.isFraud ? '高危预警：疑似盗刷!' : '正常消费 ✓'}</span>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 230 }}><div className="slider-label"><span>核敏感度 γ</span><span className="slider-value">{gamma.toFixed(1)}</span></div><input type="range" className="styled-range" min={0.8} max={5.0} step={0.2} value={gamma} onChange={(e) => setGamma(parseFloat(e.target.value))} /></div>
          <span className="hint-text" style={{ marginTop: 0 }}>点击画布任意位置投放一笔新刷卡记录</span>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} style={{ cursor: 'crosshair' }} onClick={moveTx} /></div>
      </div>
    </div>
  );
};

/** U17：96×96 彩色图像 4× 超分辨率对比（卷帘看清模糊 vs 清晰纹理 + 支持上传自有照片） */
export const U17CaseLab: React.FC = () => {
  const [scene, setScene] = useState<SceneName>('citySunset');
  const [customPhoto, setCustomPhoto] = useState<RgbImage | null>(null);
  const [srMode, setSrMode] = useState<SuperResMode>('bilinear');
  const sr = useMemo(() => compareSuperResPhoto(customPhoto ?? scene, srMode, 96), [customPhoto, scene, srMode]);

  const modeLabel: Record<SuperResMode, string> = {
    nearest: '最近邻马赛克',
    bilinear: '双线性插值（发糊）',
    fourierAi: '傅里叶特征 AI 超分',
  };

  return (
    <div className="lab-card case-card" id="u17-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · AI 超分</span>
          <h4 className="lab-title">模糊旧照片 4× 高清放大：马赛克、发糊插值 vs 傅里叶特征 AI 超分！</h4>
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
        <div className="lab-controls" style={{ marginBottom: 10 }}>
          <div className="seg-group">
            {(['nearest', 'bilinear', 'fourierAi'] as const).map((m) => (
              <button key={m} type="button" className={`seg-btn ${srMode === m ? 'active' : ''}`} onClick={() => setSrMode(m)}>
                {modeLabel[m]}
              </button>
            ))}
          </div>
          <div className="metric-card" style={{ padding: '5px 12px' }}>
            <span className="metric-label">纹理保真度：</span>
            <strong style={{ color: srMode === 'fourierAi' ? COLORS.proj : COLORS.error }}>
              {(sr.fidelity * 100).toFixed(0)}% · {sr.psnrDb.toFixed(1)} dB
            </strong>
          </div>
        </div>
        <ImageCompareCurtain
          before={sr.orig}
          after={sr.out}
          beforeLabel="真实 96×96 原图"
          afterLabel={`${modeLabel[srMode]} (${sr.psnrDb.toFixed(1)} dB)`}
          height={252}
          diffGain={4}
          caption="先从 24×24 低清图放大 4 倍：对比楼宇亮窗格、霓虹斜条纹与同心圆，高频特征 AI 超分立见分晓！"
        />
      </div>
    </div>
  );
};

/** U18：手机相册 96×96 全彩 3×3 CNN 卷积滤镜（支持上传自有照片） */
export const U18CaseLab: React.FC = () => {
  const [scene, setScene] = useState<SceneName>('citySunset');
  const [customPhoto, setCustomPhoto] = useState<RgbImage | null>(null);
  const [kernel, setKernel] = useState<FilterKernelName>('edge');
  const res = useMemo(() => applyPhotoFilter96(customPhoto ?? scene, kernel, 96), [customPhoto, scene, kernel]);

  return (
    <div className="lab-card case-card" id="u18-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 手机修图</span>
          <h4 className="lab-title">美颜、锐化、浮雕和边缘提取：全是同一套 3×3 平移等变卷积核！</h4>
        </div>
        <div className="seg-group">
          {(Object.keys(PHOTO_KERNELS) as FilterKernelName[]).map((k) => (
            <button key={k} type="button" className={`seg-btn ${kernel === k ? 'active' : ''}`} onClick={() => setKernel(k)}>
              {PHOTO_KERNELS[k].label}
            </button>
          ))}
        </div>
      </div>
      <div className="lab-body">
        <div className="lab-controls" style={{ marginBottom: 10 }}>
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
          <div className="hint-text" style={{ margin: 0, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 12 }}>
            卷积核：[{res.kernel.map((row) => row.map((v) => (Number.isInteger(v) ? String(v) : v.toFixed(2))).join(',')).join(' | ')}]
          </div>
        </div>
        <ImageCompareCurtain
          before={res.orig}
          after={res.out}
          beforeLabel="原始 96×96 照片"
          afterLabel={`滤镜：${PHOTO_KERNELS[kernel].label}`}
          height={252}
          diffGain={3.5}
          caption="拉动卷帘扫过楼房边缘与霓虹招牌，一眼看清锐化提边、边缘提取、柔化磨皮和浮雕凹凸的变化！"
        />
      </div>
    </div>
  );
};

/** U19：医院核磁共振 CS-MRI 欠采样加速 */
export const U19CaseLab: React.FC = () => {
  const [ratio, setRatio] = useState<number>(0.35);
  const wrapRef = useRef<HTMLDivElement>(null);
  const cRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);
  const mri = useMemo(() => simulateCsMri1D(ratio, 202619), [ratio]);

  useEffect(() => {
    const c = cRef.current;
    if (!c) return;
    const h = 190;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 28, b: 26 });
    const xs = mri.clean.map((_, i) => i);
    const mx = linearScale([0, 47], [r.left, r.right]);
    const my = linearScale([-0.25, 1.25], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 24, label: '组织截面' }, { value: 47, label: '47' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1, label: '1' }],
      yLabel: `省下 ${mri.timeSavedPct}% 扫描时间 · 填零误差=${(mri.zeroErr * 100).toFixed(1)}% vs CS=${(mri.csErr * 100).toFixed(1)}%`,
    });
    drawCurve(ctx, xs, mri.clean, mx, my, COLORS.signal, { lineWidth: 1.7, dashed: true });
    drawCurve(ctx, xs, mri.zeroFill, mx, my, COLORS.error, { lineWidth: 1.6, alpha: 0.75 });
    drawCurve(ctx, xs, mri.csRec, mx, my, COLORS.proj, { lineWidth: 2.4 });
  }, [mri, width]);

  return (
    <div className="lab-card case-card" id="u19-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · 医疗影像</span>
          <h4 className="lab-title">医院做核磁共振（MRI）从 40 分钟缩到 10 分钟：压缩感知去重影！</h4>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        <div className="lab-controls">
          <div className="slider-control" style={{ minWidth: 240 }}><div className="slider-label"><span>k 空间采样比例</span><span className="slider-value">{Math.round(ratio * 100)}%（省时 {mri.timeSavedPct}%）</span></div><input type="range" className="styled-range" min={0.25} max={0.95} step={0.05} value={ratio} onChange={(e) => setRatio(parseFloat(e.target.value))} /></div>
        </div>
        <div className="canvas-frame"><canvas ref={cRef} /></div>
      </div>
    </div>
  );
};

/** U20：日常超级设备「基函数 X 光扫描仪」 */
export const U20CaseLab: React.FC<{ onNavigateChapter: (id: string) => void }> = ({ onNavigateChapter }) => {
  const [devId, setDevId] = useState<string>('phone');
  const dev = DAILY_DEVICE_XRAYS.find((d) => d.id === devId) ?? DAILY_DEVICE_XRAYS[0];

  return (
    <div className="lab-card case-card" id="u20-case">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge case-badge">每日实用 · X 光扫描</span>
          <h4 className="lab-title">把每天摸得到的 4 台超级设备拍张 X 光：里面全是本教材的基函数！</h4>
        </div>
        <div className="seg-group">
          {DAILY_DEVICE_XRAYS.map((d) => (
            <button key={d.id} type="button" className={`seg-btn ${devId === d.id ? 'active' : ''}`} onClick={() => setDevId(d.id)}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
      <div className="lab-body">
        <div className="status-banner ok" style={{ marginTop: 0, marginBottom: 12 }}>
          <strong>{dev.name}：</strong>{dev.tagline}
        </div>
        <div className="comparison-table-wrap" style={{ margin: 0 }}>
          <table className="comparison-table">
            <thead><tr><th style={{ width: 200 }}>核心功能模块</th><th>背后真正干活的基函数</th><th style={{ width: 110 }}>直达章节</th></tr></thead>
            <tbody>
              {dev.parts.map((pt) => (
                <tr key={pt.module}>
                  <td><strong>{pt.module}</strong></td>
                  <td>{pt.basis}</td>
                  <td>
                    <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => onNavigateChapter(pt.chapterId)}>
                      去 {pt.chapterId}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
