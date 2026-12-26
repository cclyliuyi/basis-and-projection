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
          <span className="lab-badge capstone-badge">第四幕进阶实验 · U11–U15</span>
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
                <input type="range" className="styled-range" aria-label="Tikhonov 正则化阻尼 λ" min={-3.7} max={-0.3} step={0.1} value={lambdaLog} onChange={(e) => setLambdaLog(parseFloat(e.target.value))} />
              </div>
              <div className="seg-group">
                <button type="button" className="seg-btn" onClick={() => setLambdaLog(-3.7)}>小阻尼</button>
                <button type="button" className="seg-btn" onClick={() => setLambdaLog(-1.6)}>中等阻尼</button>
                <button type="button" className="seg-btn" onClick={() => setLambdaLog(-0.3)}>大阻尼</button>
              </div>
            </div>
            <ImageCompareCurtain
              before={sim.blurred}
              after={sim.restored}
              beforeLabel={`运动模糊原图 (${sim.blurPsnr.toFixed(1)} dB)`}
              afterLabel={`维纳复原 λ=${wienerLambda.toFixed(3)} (${sim.restoredPsnr.toFixed(1)} dB)`}
              height={252}
              diffGain={4}
              caption="先比较三档的 PSNR，再看两条竖杠能否分开。这里有清晰参考图才算得出 PSNR，分数高也不能替代对关键细节的核查。这台镜头模拟横跨 7 格的运动模糊。"
            />
          </>
        )}

        {tab === 'radar' && (
          <>
            <div className="lab-controls">
              <div className="seg-group">
                <button type="button" className={`seg-btn ${windowType === 'uniform' ? 'active' : ''}`} onClick={() => setWindowType('uniform')}>均匀窗</button>
                <button type="button" className={`seg-btn ${windowType === 'hann' ? 'active' : ''}`} onClick={() => setWindowType('hann')}>汉宁窗</button>
                <button type="button" className={`seg-btn ${windowType === 'blackman' ? 'active' : ''}`} onClick={() => setWindowType('blackman')}>Blackman 窗</button>
              </div>
              <div className="slider-control" style={{ minWidth: 220 }}>
                <div className="slider-label"><span>FMCW 扫频带宽 B</span><span className="slider-value">{bwMHz} MHz</span></div>
                <input type="range" className="styled-range" aria-label="FMCW 扫频带宽 B" min={80} max={600} step={20} value={bwMHz} onChange={(e) => setBwMHz(parseInt(e.target.value, 10))} />
              </div>
            </div>
            <div className="canvas-frame"><canvas ref={radarRef} /></div>
            <div className="status-banner ok" style={{ marginTop: 10 }}>
              <strong>先改带宽，再换角度窗。</strong>当前距离尺度约 {sim.rangeResM.toFixed(2)} m。22 m 和 24.4 m 两个靶还相差 8°。试着把带宽调到 100 MHz，观察竖向展宽，再比较 34 m 的靶在不同窗下的横向主瓣与旁瓣。这里按幅度叠加作示意，不能照搬第四幕导学中同角度双靶的功率判据。
            </div>
          </>
        )}

        {tab === 'impact' && (
          <>
            <div className="canvas-frame"><canvas ref={impRef} /></div>
            <div className="status-banner ok" style={{ marginTop: 10 }}>
              <strong>把峰高当成一项检查。</strong>同一段记录，傅里叶低通保留峰高的 <strong>{impact.fourierPeakPct.toFixed(1)}%</strong>，阈值 0.42 的 Haar 保留 <strong>{impact.waveletPeakPct.toFixed(1)}%</strong>。虚线是模拟的干净参考。回到第四幕问题导学的“保住颠簸”，错开一拍再检查均方根误差。
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/**
 * 第五幕进阶实验。分开比较块均值放大、频域缺行和原图泄漏对照。
 */
export const Act5CapstoneLab: React.FC<{ onNavigateChapter: (id: string) => void }> = ({ onNavigateChapter }) => {
  const [method, setMethod] = useState<ArenaMethod>('fourierSr');
  const [sampleRatio, setSampleRatio] = useState<number>(0.45);
  const [compareOrig, setCompareOrig] = useState<boolean>(true);

  const arena = useMemo(() => simulateAct5Arena(method, sampleRatio, 2026190), [method, sampleRatio]);

  const METHODS: { id: ArenaMethod; label: string; ch: string }[] = [
    { id: 'bilinear', label: '① 普通双线性插值', ch: 'U17' },
    { id: 'cnnSharpen', label: '② 3×3 卷积锐化', ch: 'U18' },
    { id: 'fourierSr', label: '③ 学习图块细节', ch: 'U17' },
    { id: 'csTv', label: '另测 · 频域缺行与平滑', ch: 'U19' },
    { id: 'oracle', label: '泄漏对照 · 使用原图', ch: 'U20' },
  ];

  return (
    <div className="lab-card capstone-card" id="act5-capstone">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge capstone-badge">第五幕进阶实验 · U16–U20</span>
          <h4 className="lab-title">同一张城市照，哪些修复成绩能直接比较？</h4>
        </div>
        <button type="button" className="lab-btn" onClick={() => setCompareOrig((v) => !v)}>
          {compareOrig ? '改与基准图比' : '改与真实原图比'}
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
              <input type="range" aria-label="频域采样比例" className="styled-range" min={0.25} max={0.85} step={0.05} value={sampleRatio} onChange={(e) => setSampleRatio(parseFloat(e.target.value))} />
            </div>
          )}
        </div>

        <p className={method === 'oracle' ? 'status-banner warn' : 'hint-text'}>
          {method === 'oracle' ? '本项看过封存的原图，分数只能揭示泄漏。' : method === 'csTv' ?
            '另一项任务。按列变换后只留下部分频率。比较缺行填零和反复平滑回填，不能和块均值放大直接排名。' :
            '前三项共用 16×16 个块均值，放大到 64×64。先选一扇窗，记下你关心的细节，再对照整图得分。'}
        </p>
        <ImageCompareCurtain
          before={compareOrig ? arena.orig : arena.degraded}
          after={arena.out}
          beforeLabel={compareOrig ? '真实 64×64 原图' : `${method === 'csTv' ? '缺行填零' : '双线性基准'} (${arena.degradedPsnr.toFixed(1)} dB)`}
          afterLabel={`${method === 'oracle' ? '已泄漏' : '修复后'} (${arena.psnrDb.toFixed(1)} dB)`}
          height={252}
          diffGain={4}
          caption={arena.desc}
        />

        <div className={method === 'oracle' ? 'status-banner warn' : 'status-banner ok'} style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <strong>{method === 'oracle' ? '泄漏分数' : '整图 PSNR'}　{arena.psnrDb.toFixed(1)} dB</strong>（基准 {arena.degradedPsnr.toFixed(1)} dB，相差{' '}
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
