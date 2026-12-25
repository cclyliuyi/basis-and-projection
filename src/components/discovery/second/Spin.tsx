import { useEffect, useRef, useState } from 'react';
import { MathTex } from '../../MathTex';
import { angularPattern, diskRadial, DISK_ROOTS, EXTRA_NODE, rotatedHarmonic, sphereProjections } from '../../../math/act2Geometry';
import { closes, phasor, rad } from '../../../math/shiftDiscovery';
import { degeneracySplitLevels } from '../../../math/u07';
import { Choices, Feedback, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Arrow, Collected, Lesson, Series, Slider, useLesson } from './Bench';

export function Circle() {
  const [p, set] = useLesson();
  const [resolution, change] = useState(1);
  const m = p.circleTurns, angle = p.ringSpin;
  const first = phasor(-m * angle);
  const last = phasor(m * (360 - angle));
  const n = [4, 12, 32][resolution];
  const fits = closes(360 * m, 1);
  const update = (circleTurns: number, ringSpin: number) => set({
    circleTurns, ringSpin, circlePassed: p.circlePassed || (circleTurns === 2 && ringSpin === 45),
  });
  return (
    <Lesson title="把四格越分越细，整圈的规则还在吗？"
      intro="想象沿着圆形走廊走一周，每经过一格，墙上的指针就转一点。现在把格子加密，直到任意角度都能看一眼。回到同一个位置，能看到两根方向不同的针吗？"
      bench={<>
        <Choices compact label="圆周取样密度" value={resolution} onChange={change} options={['4 格', '12 格', '32 格']} />
        <svg className="a2-ring" viewBox="-145 -124 290 248" role="img" aria-label={`指针沿圆环转 ${m} 圈，${fits ? '首尾相同' : '首尾不合'}`}>
          <circle r="99" fill="#f6f9fc" stroke="#b9c9dd" strokeWidth="1.5" />
          {Array.from({ length: n }, (_, i) => {
            const a = 360 * i / n;
            return <g key={i} transform={`translate(${99 * Math.cos(rad(a))} ${-99 * Math.sin(rad(a))}) scale(${resolution === 2 ? .31 : .52})`}>
              <circle r="5" fill="#667a9b" />
              <Arrow z={phasor(m * (a - angle))} />
            </g>;
          })}
          <text x="112" y="-24" fill="var(--ds-blue)">0°</text>
          <g transform="translate(-35 -8)"><circle r="27" stroke="#9aacc8" fill="white" /><Arrow z={first} /></g>
          <g transform="translate(35 -8)"><circle r="27" stroke="#9aacc8" fill="white" /><Arrow z={last} color={fits ? 'var(--ds-green)' : 'var(--ds-red)'} /></g>
          <g textAnchor="middle" fill="var(--ds-muted)"><text x="-35" y="39">出发</text><text x="35" y="39">归来</text></g>
        </svg>
        <Slider label="走一周，指针转几圈 m" min={-3} max={3} step={.5} value={m} onChange={v => update(v, angle)} />
        <div className="ds-line">每格转 {fmt(360 * m / n)}°<strong className={fits ? 'ds-green' : 'ds-red'}>{fits ? '起点重合' : '接不上'}</strong></div>
        {p.circleGuess >= 0 && <>
          <Slider label="整幅图逆时针转动" value={angle} valueText={`${angle}°`} max={360} step={15} onChange={v => update(m, v)} />
          <Series x={angularPattern(m, 0)} y={angularPattern(m, angle)} legend={['原来的横向影子', '转动后']} limits={[-1, 1]} />
          <div className="ds-line">0° 处的相位变化<strong>{fmt(-m * angle)}°</strong></div>
        </>}
      </>}>
      <h2>先找能无缝走完一周的圈数</h2>
      <p>试试 2.5 圈、2 圈和 −2 圈。再从 4 格换到 32 格。负号表示沿途指针反向转。接缝要比较整根针，不能只看一个影子。</p>
      {fits ? <Feedback tone="good">绕一圈回到原方向，m 必须是整数。格子数增加，每一步变小，整圈的条件却没变。</Feedback>
        : <Feedback>当前相差半圈。把 m 调到相邻的整数，看看起点会怎样。</Feedback>}
      <h2 className="ds-rule">图案转 45°，指针也只转 45° 吗？</h2>
      <p>固定 m = 2。和右移一格一样，站在原地看到的，是原来身后 45° 那个位置的针。</p>
      <Choices compact label="固定点相位怎样变" value={p.circleGuess} options={['退 45°', '退 90°', '进 90°']}
        onChange={circleGuess => set({ circleGuess, circleTurns: 2 })} />
      {p.circleGuess >= 0 && (p.circleGuess === 1 ?
        <Feedback tone="good">{p.circlePassed ? '你测到了 −90°。图转一圈，二阶指针会退两圈。' : '每走 1°，指针转 2°。把图案转到 45°，从 0° 那根针验一遍。'}</Feedback> :
        <Feedback tone="retry">原来 −45° 那一点现在来到面前。它的指针角度等于 2 × (−45°)。</Feedback>)}
      <details><summary>从有限个 k 走到无穷多个 m</summary>
        <p>连续圆周上，<MathTex tex="v_m(\phi)=e^{im\phi}" />。整幅图转 α 后，固定点取到的是 <MathTex tex="v_m(\phi-\alpha)=e^{-im\alpha}v_m(\phi)" />。这是同样的乘法规则。</p>
        <p>连续时，所有整数都能区分。只看 N 个等距点，m 和 m + N 却完全相同。留心这个区别，综合实验最后要用。</p>
      </details>
    </Lesson>
  );
}

type FieldProps = { disk: number; amplitude?: number } | { l: number; m: number; spin: number; tilt: number };

// 显示实际场值的正负和相对大小，圆膜径向值预采样以便在拖动时平滑更新。
export function Field(props: FieldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const disk = 'disk' in props ? props.disk : 0;
  const amplitude = 'disk' in props ? props.amplitude ?? 1 : 1;
  const { l, m, spin, tilt } = 'l' in props ? props : { l: 0, m: 0, spin: 0, tilt: 0 };
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const size = 352;
    const field = ctx.createImageData(size, size);
    const radial = disk ? Array.from({ length: 601 }, (_, j) => diskRadial(disk, j / 600)) : [];
    const scale = disk ? .49 : Math.sqrt((2 * l + 1) / (4 * Math.PI));
    const sphere = rotatedHarmonic(l, m, spin, tilt);
    for (let i = 0; i < size * size; i++) {
      const x = (i % size + .5) * 2 / size - 1;
      const y = 1 - (Math.floor(i / size) + .5) * 2 / size;
      const r = Math.hypot(x, y);
      if (r > 1) continue;
      const phi = Math.atan2(y, x);
      const value = disk ? amplitude * radial[Math.round(r * 600)] * Math.cos(2 * phi) : sphere(Math.sqrt(1 - r * r), phi);
      const color = value < 0 ? [30, 81, 181] : [190, 86, 17];
      const strength = Math.min(1, Math.abs(value) / scale);
      for (let c = 0; c < 3; c++) field.data[i * 4 + c] = 249 + (color[c] - 249) * strength;
      field.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(field, 0, 0);
  }, [l, m, spin, tilt, disk, amplitude]);
  return (
    <figure className="a2-field">
      <canvas width={352} height={352} ref={canvas} role="img" aria-label={disk ?
        `角向两圈的圆膜，径向尺度 ${fmt(disk)}，形状乘 ${fmt(amplitude)}，内部有 ${DISK_ROOTS.filter(a => a < disk - .01).length} 条节圆` :
        `从北极上方看球谐图，阶数 ${l}，编号 ${m}，倾斜 ${tilt} 度，绕极轴转 ${spin} 度`} />
      <figcaption><span className="ds-blue">负</span><i />零<i /><span className="ds-amber">正</span></figcaption>
    </figure>
  );
}

export function Disk() {
  const [p, set] = useLesson();
  const [hint, tell] = useState('');
  const a = p.diskScale;
  const done = p.diskFound.every(Boolean);
  const nearest = DISK_ROOTS.findIndex(v => Math.abs(a - v) <= .025);
  const match = nearest !== -1;
  const scale = match ? DISK_ROOTS[nearest] : a;
  const samples = Array.from({ length: 81 }, (_, i) => diskRadial(scale, i / 80));
  const rim = samples[80];
  const change = (diskScale: number) => { set({ diskScale }); tell(''); };
  function test() {
    if (!match) { tell('在蓝线上看最右端，调到它落在中间的零线上。越过零线时，鼓边的颜色会反过来。'); return; }
    set({ diskFound: withCell(p.diskFound, nearest, true) });
    tell(nearest ? '鼓边不动，里面还有一条白色的圆。它两侧朝相反方向振动。' : '鼓边不动。沿正右方从圆心往外，途中一次也没有变号。');
  }
  return (
    <Lesson title="绕一圈数出两次起伏，就能认出鼓声吗？"
      intro="从圆周走进鼓面。想象按下暂停，橙色的地方鼓起，蓝色的地方凹下。固定角向为两圈，只改变从圆心到边缘的起伏，看看还能有多少种可能。"
      bench={<>
        <Field disk={scale} />
        <Series x={samples} limits={[-.5, .5]} legend={['沿正右方 · 从圆心到鼓边的高度']} />
        <Slider label="径向尺度 a" value={a} min={4} max={9} step={.01} valueText={fmt(scale, 3)} onChange={change} />
        <div className="ds-line">鼓边高度<strong className={match ? 'ds-green' : 'ds-red'}>{fmt(rim, 4)}</strong>
          <button type="button" className="ds-btn primary" onClick={test}>检查并记下</button>
        </div>
        <Collected labels={DISK_ROOTS.map(r => `a ≈ ${fmt(r)}`)} found={p.diskFound} />
        {hint && <Feedback tone={match ? 'good' : 'retry'}>{hint}</Feedback>}
      </>}>
      <h2>让鼓边钉在高度 0</h2>
      <p>滑杆上的 a 管的是半径里能挤下多少起伏。拉大 a，盯住蓝线最右端。它从零线上方跑到下方，中间一定经过一次 0。找出两处，靠近时滑杆会自动对准。</p>
      <details><summary>滑杆太细，给我两个搜索范围</summary>
        <p>先在 5 和 6 之间找，再去 8 和 9 之间找。点加减号可以微调。</p>
        <div className="ds-line">
          <button type="button" className="ds-btn" onClick={() => change(5.10)}>从 5.10 试</button>
          <button type="button" className="ds-btn" onClick={() => change(8.38)}>从 8.38 试</button>
        </div>
      </details>
      {done && <>
        <h2 className="ds-rule">想分辨它们，接下来测哪里？</h2>
        <div className="ds-line">{DISK_ROOTS.map((v, i) => <button type="button" className="ds-link" key={i} onClick={() => change(+v.toFixed(2))}>回看 {fmt(v)}</button>)}</div>
        <Choices label="分辨两种圆膜振动" value={p.diskGuess} onChange={diskGuess => set({ diskGuess })}
          options={['再量一次最外圈', '再数一次角向起伏', '从圆心向右，检查中途有没有不动的圆']} />
        {p.diskGuess >= 0 && (p.diskGuess === 2 ?
          <Feedback tone="good">第二种在半径约 {fmt(EXTRA_NODE * 100, 1)}% 处多一条不动的圆，叫节圆。旋转对称帮我们分出角向，径向还要由波动规律和固定边界决定。</Feedback> :
          <Feedback tone="retry">两者的外圈都固定，角向都是两圈。比较蓝线从中心到边缘穿过零线几次。</Feedback>)}
      </>}
      <details><summary>推导 · 贝塞尔函数从哪里来？</summary>
        <p>半径取 1。把圆膜的空间方程 <MathTex tex="\nabla^2u+a^2u=0" /> 写成极坐标，代入 <MathTex tex="u=R(r)\cos(2\phi)" />，角向二阶导数带来 −4，剩下</p>
        <MathTex display tex="r^2 R''+rR'+(a^2r^2-4)R=0." />
        <p>圆心有界的非零解是 <MathTex tex="J_2(ar)" /> 的倍数。固定边缘要求 <MathTex tex="J_2(a)=0" />。这里选前两个正根，频率与 a 成正比。圆周上的圈数相同，振动频率仍可不同。</p>
      </details>
    </Lesson>
  );
}

export function Sphere() {
  const [p, set] = useLesson();
  const { sphereL: l, sphereM: m, sphereSpin: spin, sphereTilt: tilt } = p;
  const coords = sphereProjections(l, m, spin, tilt);
  const total = coords.reduce((sum, v) => sum + v * v, 0);
  const count = coords.filter(v => Math.abs(v) > 1e-8).length;
  const levels = degeneracySplitLevels(l, l * (l + 1), p.split / 100);
  return (
    <Lesson title="转动一颗球，什么会一起留下？"
      intro="沿着圆只能绕一个轴转。拿起一颗球，还能把北极转到赤道。试想球面上的一块亮斑，换个朝向，它的空间起伏有理由突然变得更细吗？"
      bench={<>
        <Choices compact label="选择球谐阶数" options={['ℓ = 1', 'ℓ = 2', 'ℓ = 3']} value={l - 1} onChange={i => set({ sphereL: i + 1, sphereM: 0 })} />
        <div>
          <div className="ds-cap">同一阶的实球谐 · 选编号 m<span>{2 * l + 1} 个方向</span></div>
          <Choices compact label="球谐编号" options={levels.map(v => fmt(v.m))} value={m + l} onChange={i => set({ sphereM: i - l })} />
        </div>
        <Field l={l} m={m} spin={spin} tilt={tilt} />
        <p className="ds-small">从北极上方看北半球，圆周是赤道。先让图案的北极向右倾，再绕原来的极轴转。</p>
        <Slider label="把北极向右倾" max={90} step={15} value={tilt} valueText={`${tilt}°`} onChange={sphereTilt => set({ sphereTilt })} />
        <Slider label="图案绕极轴转动" max={180} step={15} value={spin} valueText={`${spin}°`} onChange={sphereSpin => set({ sphereSpin })} />
        <div className="a2-formula">
          <div className="ds-cap">转完后，用同阶的老尺子量<span>平方和 {fmt(total, 5)}</span></div>
          <div className="a2-sphere-coords">
            {coords.map((v, i) => <div key={i}><small>{fmt(i - l)}</small>
              <div><i style={{ width: `${Math.abs(v) * 48}%`, left: `${50 + Math.min(v, 0) * 48}%` }} /></div>
              <b>{fmt(v, 3)}</b></div>)}
          </div>
          <p className="ds-small">共有 {count} 项非零。显示取三位小数，平方和用原值计算。</p>
          <button type="button" className="ds-link" onClick={() => set({ sphereTilt: 0, sphereSpin: 0 })}>撤去转动，比较份数</button>
        </div>
        <div className="ds-rule">
          <div className="ds-cap">另一项实验 · 原来各编号的响应值</div>
          <div className="a2-levels">
            {levels.map(v => <div key={v.m} className={v.m === m ? 'active' : ''}>
              <i style={{ bottom: `${50 + 45 * (v.energy - l * (l + 1))}%` }} />
              <small>{fmt(v.energy, 2)}</small>
            </div>)}
          </div>
        </div>
        <Slider label="加入方向偏好" max={100} step={5} value={p.split} valueText={p.split ? `${p.split}%` : '无'}
          onChange={split => set({ split, splitSeen: p.splitSeen || split > 0 })} />
      </>}>
      <h2>一份图案转过去，要用几份拼回来？</h2>
      <p>先把“阶 ℓ”当作花纹粗细的分组，“编号 m”是在这一组里挑尺子。一阶有三把尺，分别沿南北和两个横向渐变。先看一阶的 0 号，它沿南北方向渐变。把北极向右倾 45°，再绕原来的极轴转 30°。看看原来只有 1 项的读数，现在有多少项。</p>
      <div className="ds-line">
        <button className="ds-btn" type="button" onClick={() => set({ sphereL: 1, sphereM: 0, sphereSpin: 0, sphereTilt: 0, split: 0 })}>从一阶 0 号开始</button>
        <button className="ds-btn" type="button" onClick={() => set({ sphereL: 1, sphereM: 0, sphereSpin: 30, sphereTilt: 45 })}>试 45° 和 30°</button>
      </div>
      <p>为什么看平方和？每把尺已调到自测为 1，彼此也量不到对方。原图总能量是 1。转动后只拿同阶的尺来量，如果份数平方和已占满 1，就没有能量漏给别的阶。</p>
      <h2 className="ds-rule">再给系统加上方向偏好</h2>
      <p>想象给每个方向的花纹都做同一种处理。先把方向偏好调到零，横线的高度代表每幅图被放大多少倍。再加一点偏好，原来一样高的线会怎样？</p>
      {p.splitSeen && <>
        <h2 className="ds-rule">对称性到底帮我们确定了什么？</h2>
        <Choices label="球面对称的结论" options={['每张图转动后都原样不动', '同阶图案可互相混合，完整旋转对称下这一组共享响应', '有几个花瓣就有几个独立方向']} value={p.sphereGuess} onChange={sphereGuess => set({ sphereGuess })} />
        {p.sphereGuess >= 0 && (p.sphereGuess === 1 ?
          <Feedback tone="good">四格的循环平移能锁定一条条复方向。球面上，一般旋转会把同阶的方向混在一起。对称性先给出一组方向，组内怎样选坐标还有自由。</Feedback> :
          <Feedback tone="retry">{p.sphereGuess === 0 ? '选 m = 1 转动，图案会跟着走。注意保持的是规律。' : '看 ℓ = 2 的不同编号。花纹可以变，但 m 从 −2 到 2，一直有五个独立方向。'}</Feedback>)}
      </>}
      <details><summary>为什么是 2ℓ + 1？什么叫简并？</summary>
        <p>零偏好时，这里用负球面拉普拉斯算子测起伏，同阶花纹都乘 ℓ(ℓ + 1)。滑杆额外引入依赖编号的响应，模拟方向偏好。</p>
        <p>在单位球面上分离经度和纬度。沿经线与极点处的光滑性要求非负整数阶 ℓ，同一阶允许整数 m 从 −ℓ 到 ℓ，共 2ℓ + 1 个球谐函数。</p>
        <MathTex display tex="-\Delta_{S^2}Y_\ell^m=\ell(\ell+1)Y_\ell^m." />
        <p>同一个特征值对应多个独立方向叫简并。实球谐里，正、负编号分别选余弦和正弦组合。这里的分裂是假定在所示实基中加入不同强度的扰动，示意一种可能，真实系统也可能只部分分裂。</p>
        <p>单个标量球面上，每一阶是一个不可约旋转空间，且只出现一次。与全部旋转交换的线性算子在这一阶上是同一个倍数。仅与某一根轴的旋转交换，条件就弱得多。</p>
      </details>
    </Lesson>
  );
}
