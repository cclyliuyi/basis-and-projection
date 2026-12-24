import React, { useEffect, useMemo, useRef, useState } from 'react';
import { simulateAct4RadarImage, simulateAct5Arena, simulateImpactDenoise, type ArenaMethod } from '../../math/mediaLab';
import { COLORS, drawCurve, drawGridAndAxes, linearScale, makeRect, setupHiDPICanvas } from '../../viz/canvas2d';
import { drawRgbImageToCanvas, ImageCompareCurtain } from '../../viz/MediaCompare';
import { useContainerWidth } from '../../viz/useContainerWidth';

/**
 * 第四幕综合大实验（U11–U15）：智能车感知与影像复原控制台
 */
export const Act4CapstoneLab: React.FC = () => {
  const [tab, setTab] = useState<'radar' | 'deblur' | 'impact'>('deblur');
  const [windowType, setWindowType] = useState<'uniform' | 'hann' | 'blackman'>('hann');
  const [bwMHz, setBwMHz] = useState<number>(360);
  const [lambdaLog, setLambdaLog] = useState<number>(-1.6); // 10^-1.6 ≈ 0.025
  const wienerLambda = Math.pow(10, lambdaLog);

  const sim = useMemo(
    () => simulateAct4RadarImage({ windowType, bandwidthMHz: bwMHz, wienerLambda, seed: 202613 }),
    [windowType, bwMHz, wienerLambda],
  );
  const impact = useMemo(() => simulateImpactDenoise(2026150), []);

  const radarRef = useRef<HTMLCanvasElement>(null);
  const impRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  useEffect(() => {
    if (tab !== 'radar' || !radarRef.current) return;
    const c = radarRef.current;
    const h = 232;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 50, r: 22, t: 30, b: 30 });
    drawRgbImageToCanvas(ctx, sim.radarMap, r.left, r.top, r.width, r.height, true);
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(r.left, r.top, r.width, r.height);
    ctx.fillStyle = COLORS.textDark;
    ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`2D 距离-角度雷达热图（带宽 ${bwMHz} MHz → ΔR = ${sim.rangeResM.toFixed(2)} m，窗：${windowType}）`, width / 2, 18);
    ctx.font = '10.5px sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText('-40°', r.left, h - 10);
    ctx.fillText('0° (正前方)', r.left + r.width / 2, h - 10);
    ctx.fillText('+40°', r.right, h - 10);
    ctx.textAlign = 'right';
    ctx.fillText('42 m', r.left - 6, r.top + 10);
    ctx.fillText('12 m', r.left - 6, r.bottom - 2);
  }, [tab, sim.radarMap, sim.rangeResM, bwMHz, windowType, width]);

  useEffect(() => {
    if (tab !== 'impact' || !impRef.current) return;
    const c = impRef.current;
    const h = 210;
    const ctx = setupHiDPICanvas(c, width, h);
    const r = makeRect(width, h, { l: 44, r: 16, t: 30, b: 26 });
    const xs = impact.clean.map((_, i) => i);
    const mx = linearScale([0, 127], [r.left, r.right]);
    const my = linearScale([-0.6, 1.9], [r.bottom, r.top]);
    drawGridAndAxes(ctx, r, mx, my, {
      xTicks: [{ value: 0, label: '0' }, { value: 64, label: '颠簸冲击瞬态' }, { value: 127, label: '127' }],
      yTicks: [{ value: 0, label: '0' }, { value: 1.5, label: '1.5' }],
      yLabel: `傅里叶低通仅保 ${impact.fourierPeakPct.toFixed(0)}% 峰高(橙) vs Haar 小波保 ${impact.waveletPeakPct.toFixed(0)}%(绿 ✓)`,
    });
    drawCurve(ctx, xs, impact.clean, mx, my, COLORS.signal, { lineWidth: 1.5, dashed: true });
    drawCurve(ctx, xs, impact.fourierOut, mx, my, '#d97706', { lineWidth: 2.0 });
    drawCurve(ctx, xs, impact.waveletOut, mx, my, COLORS.proj, { lineWidth: 2.3 });
  }, [tab, impact, width]);

  return (
    <div className="lab-card capstone-card" id="act4-capstone">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">第四幕综合实验 · U11–U15</span>
          <h4 className="lab-title">智能车感知控制台：行车路标维纳复原 · 雷达距离-角度热图 · 颠簸瞬态去噪</h4>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${tab === 'deblur' ? 'active' : ''}`} onClick={() => setTab('deblur')}>路标去模糊 (U13)</button>
          <button type="button" className={`seg-btn ${tab === 'radar' ? 'active' : ''}`} onClick={() => setTab('radar')}>雷达热图 (U11+U14)</button>
          <button type="button" className={`seg-btn ${tab === 'impact' ? 'active' : ''}`} onClick={() => setTab('impact')}>瞬态去噪 (U15)</button>
        </div>
      </div>
      <div className="lab-body" ref={wrapRef}>
        {tab === 'deblur' && (
          <>
            <div className="lab-controls">
              <div className="slider-control" style={{ minWidth: 250 }}>
                <div className="slider-label"><span>Tikhonov 正则化阻尼 λ</span><span className="slider-value">{wienerLambda.toFixed(4)}</span></div>
                <input type="range" className="styled-range" min={-3.7} max={-0.3} step={0.1} value={lambdaLog} onChange={(e) => setLambdaLog(parseFloat(e.target.value))} />
              </div>
              <div className="seg-group">
                <button type="button" className="seg-btn" onClick={() => setLambdaLog(-3.7)}>过小 λ（噪点爆炸）</button>
                <button type="button" className="seg-btn" onClick={() => setLambdaLog(-1.6)}>最佳 λ（清晰路标）</button>
                <button type="button" className="seg-btn" onClick={() => setLambdaLog(-0.3)}>过大 λ（过度发糊）</button>
              </div>
            </div>
            <ImageCompareCurtain
              before={sim.blurred}
              after={sim.restored}
              beforeLabel={`运动模糊原图 (${sim.blurPsnr.toFixed(1)} dB)`}
              afterLabel={`维纳复原 λ=${wienerLambda.toFixed(3)} (${sim.restoredPsnr.toFixed(1)} dB)`}
              height={252}
              diffGain={4}
              caption="先点「过小 λ」看逆算子放大噪声的恐怖雪花，再点「最佳 λ」看红圈里的两条竖杠清晰分开！"
            />
          </>
        )}

        {tab === 'radar' && (
          <>
            <div className="lab-controls">
              <div className="seg-group">
                <button type="button" className={`seg-btn ${windowType === 'uniform' ? 'active' : ''}`} onClick={() => setWindowType('uniform')}>均匀窗（假目标多）</button>
                <button type="button" className={`seg-btn ${windowType === 'hann' ? 'active' : ''}`} onClick={() => setWindowType('hann')}>汉宁窗</button>
                <button type="button" className={`seg-btn ${windowType === 'blackman' ? 'active' : ''}`} onClick={() => setWindowType('blackman')}>Blackman（极净）</button>
              </div>
              <div className="slider-control" style={{ minWidth: 220 }}>
                <div className="slider-label"><span>FMCW 扫频带宽 B</span><span className="slider-value">{bwMHz} MHz</span></div>
                <input type="range" className="styled-range" min={80} max={600} step={20} value={bwMHz} onChange={(e) => setBwMHz(parseInt(e.target.value, 10))} />
              </div>
            </div>
            <div className="canvas-frame"><canvas ref={radarRef} /></div>
            <div className="status-banner ok" style={{ marginTop: 10 }}>
              <strong>物理天花板亲眼见：</strong>把带宽拉到 <strong>100 MHz</strong>，22 m 与 24.4 m 的两辆近车立刻糊成一团；切到 <strong>均匀窗</strong>，34 m 大车两侧冒出一串横向假目标旁瓣！
            </div>
          </>
        )}

        {tab === 'impact' && (
          <>
            <div className="canvas-frame"><canvas ref={impRef} /></div>
            <div className="status-banner ok" style={{ marginTop: 10 }}>
              <strong>全局基 vs 局部基（U15）：</strong>傅里叶低通一刀切掉所有高频，顺手把车辆压过减速带的尖峰削掉一大截（仅剩 <strong>{impact.fourierPeakPct.toFixed(0)}%</strong>）；Haar 小波在局部尺度和位置上做阈值，干净去掉噪声同时保住 <strong>{impact.waveletPeakPct.toFixed(0)}%</strong> 峰值！
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/**
 * 第五幕综合大实验（U16–U20）：受损彩色照片四派基函数同台修复赛
 */
export const Act5CapstoneLab: React.FC<{ onNavigateChapter: (id: string) => void }> = ({ onNavigateChapter }) => {
  const [method, setMethod] = useState<ArenaMethod>('fourierSr');
  const [sampleRatio, setSampleRatio] = useState<number>(0.45);
  const [compareOrig, setCompareOrig] = useState<boolean>(true);

  const arena = useMemo(() => simulateAct5Arena(method, sampleRatio, 2026190), [method, sampleRatio]);

  const METHODS: { id: ArenaMethod; label: string; ch: string }[] = [
    { id: 'bilinear', label: '① 普通双线性插值', ch: 'U17' },
    { id: 'cnnSharpen', label: '② 3×3 卷积锐化', ch: 'U18' },
    { id: 'fourierSr', label: '③ 傅里叶特征 AI 超分', ch: 'U17' },
    { id: 'csTv', label: '④ 压缩感知 L¹ 全变分', ch: 'U19' },
  ];

  return (
    <div className="lab-card capstone-card" id="act5-capstone">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">第五幕综合实验 · U16–U20</span>
          <h4 className="lab-title">终局打擂台：同一张受损彩色城市照，四派基函数谁修得最清晰？</h4>
        </div>
        <button type="button" className="lab-btn" onClick={() => setCompareOrig((v) => !v)}>
          {compareOrig ? '改与受损输入图比' : '改与真实原图比'}
        </button>
      </div>
      <div className="lab-body">
        <div className="lab-controls">
          <div className="seg-group">
            {METHODS.map((m) => (
              <button key={m.id} type="button" className={`seg-btn ${method === m.id ? 'active' : ''}`} onClick={() => setMethod(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
          {method === 'csTv' && (
            <div className="slider-control" style={{ minWidth: 190 }}>
              <div className="slider-label"><span>k 空间采样比例</span><span className="slider-value">{Math.round(sampleRatio * 100)}%</span></div>
              <input type="range" className="styled-range" min={0.25} max={0.85} step={0.05} value={sampleRatio} onChange={(e) => setSampleRatio(parseFloat(e.target.value))} />
            </div>
          )}
        </div>

        <ImageCompareCurtain
          before={compareOrig ? arena.orig : arena.degraded}
          after={arena.out}
          beforeLabel={compareOrig ? '真实 64×64 原图' : `受损输入 (${arena.degradedPsnr.toFixed(1)} dB)`}
          afterLabel={`修复后 (${arena.psnrDb.toFixed(1)} dB)`}
          height={252}
          diffGain={4}
          caption={arena.desc}
        />

        <div className="status-banner ok" style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <strong>当前得分：{arena.psnrDb.toFixed(1)} dB</strong>（受损输入 {arena.degradedPsnr.toFixed(1)} dB，净提升{' '}
            <strong>{arena.psnrDb >= arena.degradedPsnr ? '+' : ''}{(arena.psnrDb - arena.degradedPsnr).toFixed(1)} dB</strong>）
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(['U16', 'U17', 'U18', 'U19'] as const).map((id) => (
              <button key={id} type="button" className="lab-btn" style={{ padding: '4px 9px', fontSize: 12 }} onClick={() => onNavigateChapter(id)}>
                回看 {id}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
