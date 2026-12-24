import React, { useEffect, useMemo, useRef, useState } from 'react';
import { type MagPhaseMode, synthesizeMagPhaseMix } from '../../math/contrastLabs';
import type { RgbImage } from '../../math/mediaLab';
import { COLORS, setupHiDPICanvas } from '../../viz/canvas2d';
import { UserPhotoPicker } from '../../viz/UserMediaInputs';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';

const SIZE = 32;

function drawGrayGrid(canvas: HTMLCanvasElement, data: number[], size: number, title: string, accent: string) {
  const w = canvas.parentElement?.clientWidth || 240;
  const h = 210;
  const ctx = setupHiDPICanvas(canvas, w, h);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 11.5px "Inter", "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(title, w / 2, 7);

  const imgBox = Math.min(w - 22, h - 38);
  const ox = Math.floor((w - imgBox) / 2);
  const oy = Math.floor(28 + (h - 34 - imgBox) / 2);
  const cell = imgBox / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(1, data[y * size + x]));
      const g = Math.round(v * 255);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 1, oy - 1, imgBox + 2, imgBox + 2);
}

export const PhaseVsMagLab: React.FC = () => {
  const [mode, setMode] = useState<MagPhaseMode>('swapAB');
  const [phaseNoiseDeg, setPhaseNoiseDeg] = useState<number>(0);
  const [magFlatten, setMagFlatten] = useState<number>(0);
  const [customGrayA, setCustomGrayA] = useState<number[] | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const aRef = useRef<HTMLCanvasElement>(null);
  const bRef = useRef<HTMLCanvasElement>(null);
  const rRef = useRef<HTMLCanvasElement>(null);
  const width = useContainerWidth(wrapRef, 860);

  const handleCustomPhoto = (img: RgbImage) => {
    const gray = new Array<number>(SIZE * SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) {
      gray[i] = 0.299 * img.data[i * 3] + 0.587 * img.data[i * 3 + 1] + 0.114 * img.data[i * 3 + 2];
    }
    setCustomGrayA(gray);
  };

  const mix = useMemo(
    () => synthesizeMagPhaseMix(mode, phaseNoiseDeg, magFlatten, SIZE, customGrayA ?? undefined),
    [mode, phaseNoiseDeg, magFlatten, customGrayA],
  );

  useEffect(() => {
    if (aRef.current) drawGrayGrid(aRef.current, mix.imgA, mix.size, customGrayA ? '原图 A（你的自选照片）' : '原图 A（房子轮廓）', '#3b82f6');
    if (bRef.current) drawGrayGrid(bRef.current, mix.imgB, mix.size, '参考图 B（十字靶）', '#f59e0b');
    if (rRef.current) {
      const label =
        mode === 'swapAB'
          ? '重建：A幅度 + B相位'
          : mode === 'phaseOnlyA'
            ? '重建：仅保留 A 相位'
            : mode === 'magOnlyA'
              ? '重建：仅保留 A 幅度'
              : '重建：原图 A';
      drawGrayGrid(rRef.current, mix.recon, mix.size, label, '#10b981');
    }
  }, [mix, mode, width]);

  const phaseDominatesB = mix.corrB > mix.corrA + 0.1;
  const scrambled = phaseNoiseDeg >= 90 || mode === 'magOnlyA';

  return (
    <div className="lab-card" id="u04-phase-mag">
      <div className="lab-header">
        <div className="lab-title-group">
          <span className="lab-badge" style={{ background: COLORS.accent }}>新增对比实验</span>
          <h4 className="lab-title">2D 傅里叶幅度 vs 相位交换：谁决定画里“是什么东西”？</h4>
        </div>
      </div>

      <div className="lab-body" ref={wrapRef}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setMode('origA'); setPhaseNoiseDeg(0); setMagFlatten(0); }}>
            正常原图 A (房子)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setMode('swapAB'); setPhaseNoiseDeg(0); setMagFlatten(0); }}>
            A幅度 + B相位 (瞬间变十字！)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setMode('phaseOnlyA'); setPhaseNoiseDeg(0); setMagFlatten(0); }}>
            仅保留相位 (轮廓清晰可见！)
          </button>
          <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => { setMode('origA'); setPhaseNoiseDeg(120); setMagFlatten(0); }}>
            打乱相位 120° (画面秒变雪花 ⚠)
          </button>
          <UserPhotoPicker
            targetSize={SIZE}
            hasCustom={customGrayA !== null}
            onSelectImage={handleCustomPhoto}
            onReset={() => setCustomGrayA(null)}
            label="传你的自拍当图 A！"
          />
        </div>

        <div className="formula-bar">
          <MathTex tex="F(u,v) = |F(u,v)|\,\mathrm{e}^{\mathrm{j}\phi(u,v)}" />
          <span style={{ color: 'var(--text-muted)', margin: '0 6px' }}>·</span>
          <span style={{ fontSize: 13 }}>幅度管“能量强弱与对比度”，相位管“边缘往哪对齐”</span>
        </div>

        <div className="lab-controls">
          <div className="seg-group">
            {([
              ['origA', '原图 A'],
              ['swapAB', 'A幅+B相'],
              ['phaseOnlyA', '仅 A 相位'],
              ['magOnlyA', '仅 A 幅度'],
            ] as const).map(([k, lbl]) => (
              <button key={k} type="button" className={`seg-btn ${mode === k ? 'active' : ''}`} onClick={() => setMode(k)}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>相位扰动角度</span><span className="slider-value">±{phaseNoiseDeg}°</span></div>
            <input type="range" className="styled-range" min={0} max={180} step={5} value={phaseNoiseDeg} onChange={(e) => setPhaseNoiseDeg(parseInt(e.target.value, 10))} />
          </div>
          <div className="slider-control" style={{ minWidth: 185 }}>
            <div className="slider-label"><span>幅度拉平比例</span><span className="slider-value">{Math.round(magFlatten * 100)}%</span></div>
            <input type="range" className="styled-range" min={0} max={1} step={0.05} value={magFlatten} onChange={(e) => setMagFlatten(parseFloat(e.target.value))} />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: width < 640 ? 'minmax(0, 1fr)' : 'repeat(3, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          <div className="canvas-frame"><canvas ref={aRef} /></div>
          <div className="canvas-frame"><canvas ref={bRef} /></div>
          <div className="canvas-frame"><canvas ref={rRef} /></div>
        </div>

        <div className="metrics-row">
          <div className="metric-card">
            <div className="metric-label">重建图与原图 A (房子) 相关度</div>
            <div className={`metric-val ${mix.corrA > 0.35 ? 'blue' : ''}`}>{mix.corrA.toFixed(3)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">重建图与参考图 B (十字) 相关度</div>
            <div className={`metric-val ${mix.corrB > 0.35 ? 'orange' : ''}`}>{mix.corrB.toFixed(3)}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">主导因素判断</div>
            <div className={`metric-val ${scrambled ? 'red' : phaseDominatesB ? 'orange' : 'green'}`} style={{ fontSize: 14.5 }}>
              {mode === 'magOnlyA'
                ? '相位归零 → 结构崩塌'
                : phaseNoiseDeg >= 90
                  ? '相位被打乱 → 变雪花'
                  : phaseDominatesB
                    ? '跟随 B 的相位（十字！）'
                    : '跟随 A 的相位（房子！）'}
            </div>
          </div>
        </div>

        <div className={`live-narrator-bar${scrambled ? ' warn' : ''}`}>
          {mode === 'swapAB' ? (
            <>
              <strong>实时解说（相位夺舍 ✓）：</strong>重建图虽然借用了房子 A 的全部能量幅度，但一旦换上十字 B 的相位，
              画面立刻变成<strong>十字靶</strong>（与 B 相关度 <code>{mix.corrB.toFixed(3)}</code> 远超 A 的 <code>{mix.corrA.toFixed(3)}</code>）！
              因为“边缘和物体在哪里”全靠各频正弦波在空间中的相位对齐。
            </>
          ) : mode === 'phaseOnlyA' ? (
            <>
              <strong>实时解说（只留相位仍认得出！）：</strong>把所有频率的幅度彻底拉成同一常数，房子 A 的屋顶、墙体和门洞轮廓依然清晰可辨
              （相关度 <code>{mix.corrA.toFixed(3)}</code>）！人眼识别结构对相位远比对幅度敏感。
            </>
          ) : mode === 'magOnlyA' ? (
            <>
              <strong>实时解说（只留幅度丢失结构 ⚠）：</strong>把相位全部清零后，所有正弦波只能堆在角落/中心对称叠加，
              房子的形状荡然无存——幅度谱只管“多少能量”，不管“画在哪”。
            </>
          ) : phaseNoiseDeg >= 90 ? (
            <>
              <strong>实时解说（相位扰动摧毁画面 ⚠）：</strong>仅仅把相位随机打乱 ±<strong>{phaseNoiseDeg}°</strong>，
              哪怕幅度谱一丁点没改，相关度也骤降到 <code>{mix.corrA.toFixed(3)}</code>，整幅画立刻退化成噪点雪花！
            </>
          ) : (
            <>
              <strong>实时解说：</strong>拖动上方「幅度拉平」和「相位扰动」对比敏感度——即使幅度拉平 100%，轮廓依然健在；
              但只要相位稍微乱掉几十度，几何边缘马上糊散。
            </>
          )}
        </div>
      </div>
    </div>
  );
};
