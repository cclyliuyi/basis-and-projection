import { useRef, useState } from 'react';
import { ClockTrace } from './course/Foundations';
import { GRID_SIZES, squareToSine } from '../../math/discovery';
import { useStudyStore } from '../../state/studyStore';
import { useContainerWidth } from '../../viz/useContainerWidth';
import { MathTex } from '../MathTex';
import { Choices, Feedback, Prompt } from './Elements';

function Waves({ model, self }: { model: ReturnType<typeof squareToSine>; self: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(ref, 440);
  const left = 20;
  const span = width - 2 * left;
  const curve = (fn: (x: number) => number) => Array.from({ length: 257 }, (_, i) =>
    `${i ? 'L' : 'M'}${left + span * i / 256} ${fn(Math.PI * (i / 128 - 1))}`).join(' ');
  const wave = (scale: number) => curve(x => 75 - 44 * Math.sin(x) * scale);
  const { scale, amplitude } = model;
  const product = curve(x => 245 - 55 * Math.abs(Math.sin(x) * scale) ** (self ? 2 : 1));
  const heights = self ? model.heights.map(v => v * v) : model.heights;
  const stroke = self ? 'var(--math-basis)' : 'var(--math-proj)';
  const fill = self ? 'var(--math-basis-soft)' : 'var(--math-proj-soft)';
  return (
    <div ref={ref}>
      <svg viewBox={`0 0 ${width} 255`} role="img" aria-label={`方波与正弦模板的投影，重建波幅度为 ${amplitude.toFixed(4)}。下图为${self ? '模板量自己' : '模板量方波'}的面积。`}>
        <path d={`M20 75h${span} M${width / 2} 3V145 M20 245h${span}`} stroke="var(--border-strong)" />
        <g fill="none" strokeWidth={2.3}>
          <path d={`M20 119H${width / 2}V31H${width - left}`} stroke="var(--math-signal)" />
          <path d={wave(amplitude)} stroke="var(--math-proj)" />
          <path d={wave(scale)} stroke="var(--math-basis)" strokeDasharray="6 4" />
        </g>
        {['−π', '0', 'π'].map((label, i) => (
          <text x={left + span * i / 2} y={164} key={label} textAnchor="middle" fill="currentColor">{label}</text>
        ))}
        <text x={3} y={124} fill="var(--ds-blue)">−1</text>
        <text x={width - 1} y={35} textAnchor="end" fill="var(--ds-blue)">+1</text>
        {heights.map((v, i) => (
          <g key={i}>
            <rect x={left + i * span / heights.length} y={245 - 55 * v}
              width={span / heights.length} height={55 * v} fill={fill} stroke={stroke} strokeWidth={0.65} />
            {heights.length <= 16 && <circle cx={left + (i + 0.5) * span / heights.length} cy={245 - 55 * v} r={3} fill={stroke} />}
          </g>
        ))}
        <path d={product} stroke={stroke} strokeWidth={2} fill={heights.length ? 'none' : fill} />
      </svg>
    </div>
  );
}

export function SineBridge() {
  const { updateDiscovery } = useStudyStore();
  const [unit, setUnit] = useState(false);
  const [grid, setGrid] = useState(0);
  const [self, setSelf] = useState(false);
  const count = GRID_SIZES[grid];
  const model = squareToSine(count, unit);
  const other = squareToSine(count, !unit);
  return (
    <>
      <Prompt title="曲线也能这样量吗？">
        把四格的左右模板连成台阶，左半高 −1，右半高 +1。蓝线就是这条方波。现在只给你一条橙色的圆滑曲线。要用几份，才能拼得最接近蓝线？
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <ClockTrace />
          <Choices compact options={['原刻度　sin x', '单位化　sin x / √π']} label="正弦模板的刻度" value={Number(unit)}
            onChange={i => {
              if (Boolean(i) !== unit) updateDiscovery({ sineCompared: true });
              setUnit(Boolean(i));
            }} />
          <div className="ds-line"><span>{count ? '当前估算的份数' : '积分得到的份数'}</span>
            <b className="ds-green">{model.coefficient.toFixed(4)}</b></div>
          <div className="ds-legend"><span className="ds-blue">目标方波</span><span className="ds-amber">一份模板</span><span className="ds-green">重建的正弦</span></div>
          <Waves model={model} self={self} />
          <Choices compact label="下半图画哪一个面积" options={['量方波', '量模板自己']} value={Number(self)}
            onChange={i => setSelf(Boolean(i))} />
          <Choices compact label="中点求积的格数" options={GRID_SIZES.map(n => n ? `${n} 格` : '积分')} value={grid} onChange={setGrid} />
          <p className="ds-small">{count === 4
            ? `下半图的点表示${self ? '模板在中点的值乘自己' : '方波和模板在中点的值相乘'}。每块高约 ${(model.heights[0] ** (self ? 2 : 1)).toFixed(4)}，宽 π/2。四块面积相加约为 ${(self ? model.self : model.reading).toFixed(4)}。`
            : count ? `每格宽 2π/${count}。格子越细，这些矩形的面积之和越接近下半图曲线覆盖的面积。`
              : self ? '下半图是正弦模板的平方。橙色面积就是一份模板量自己的读数。' : '下半图为方波乘模板的曲线。两者同号，乘积非负，绿色面积就是这次测量的读数。'}</p>
        </div>
        <div className="ds-stack ds-side">
          <h2>量方波，量一份，再相除</h2>
          <p>先保留原刻度、4 格。第一格里，蓝线是 −1，橙线约 −0.707。相乘得到 +0.707。四格的乘积刚好一样，和约为 2.828。模板量自己，每格约 0.5，和约为 2。</p>
          <p>点“量模板自己”，怎么表里两个数都比刚算的大？因为每格还要乘同一个宽度。读数与自测一起变大，相除仍约为 1.414 份。</p>
          <p>改成 8 格再到 64 格。把两条线每一小段的乘积乘上段宽，再加到一起。格子无限变细时得到的面积，就是这里的积分。</p>
          <div className="ds-evidence" aria-live="polite">
            <div>方波乘模板的面积 <strong className="ds-green">{model.reading.toFixed(4)}</strong></div>
            <div>模板乘自己的面积 <strong className="ds-amber">{model.self.toFixed(4)}</strong></div>
            <div>相除得到系数 <strong className="ds-green">{model.coefficient.toFixed(4)}</strong></div>
          </div>
          <p>最后再试单位化。把模板除以 √π（约 1.77），它在连续情形下量自己恰好得到 1。逐点相乘再积分就是这里的<strong>内积</strong>。用来拼曲线的正弦，就是这个一维空间的<strong>基函数</strong>。</p>
          <h3>固定格数，切换刻度。绿线会动吗？</h3>
          <Feedback>
            {count ? <>这次估算换个刻度会得到 {other.coefficient.toFixed(4)} 份。分别乘回各自的模板，两次拼出的都是约 {model.amplitude.toFixed(4)} × sin x。</>
              : <><MathTex tex="\frac{4}{\pi}\sin x=\frac{4}{\sqrt{\pi}}\frac{\sin x}{\sqrt{\pi}}" display />
                右边的一份模板缩短了，份数就从 1.2732 增到 2.2568。两种写法表示同一条波。</>}
          </Feedback>
          <details>
            <summary>什么时候开始叫作基函数？</summary>
            <p>给四个格子编号，每个编号对应一个数，这已经是一个函数。把位置变成连续的，用 sin x 指定每个位置的数，仍能像刚才那样缩放、相加。</p>
            <p>只允许拼出 sin x 的倍数时，一个方向就够了。想让重建更接近方波，就要增加新的方向。进阶实验里可以再加上 sin 3x、sin 5x 和 sin 7x。</p>
          </details>
          <details>
            <summary>两个面积如何算？下标为什么不同？</summary>
            <p>两半的乘积合起来是 |sin x|。两个半波的面积之和等于 4。正弦平方在一周的平均值是 1/2，乘区间长度 2π 得到 π。</p>
            <MathTex display tex="b_1=\frac{\int_{-\pi}^{\pi}|\sin x|\,\mathrm{d}x}{\int_{-\pi}^{\pi}\sin^2 x\,\mathrm{d}x}=\frac{4}{\pi}" />
            <p>手调实验按频率标记 b₁。三联图从第 0 项依次排常数、余弦、正弦，所以同频率的单位正弦系数标为 c₂。</p>
          </details>
        </div>
      </div>
    </>
  );
}
