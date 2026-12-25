import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { behavior, envelopeSamples, LOOP_FACTORS, stringAt, timeFactor, transientPath } from '../../../math/modeDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { BURST_GUESSES } from '../../../state/act3Progress';
import { Choices, Feedback, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Cols, Lesson, Slider, useLesson, zText } from '../second/Bench';
import { amber, blue, green, History, Profile, Question, red, TryNumbers, tuple } from './Tools';

export function Echo() {
  const [p, set] = useLesson();
  const [step, seek] = useState(1);
  const index = p.loopIndex, factor = p.loopPassed ? LOOP_FACTORS[index] : -.5;
  const seq = envelopeSamples(factor);
  const choice = (loopIndex: number) => { set({ loopIndex, loopRead: withCell(p.loopRead, loopIndex, true) }); seek(2); };
  const check = () => {
    if (!sameNumeric([p.loopAmounts[0]], [-.5])) return '把 −4 除以 8。若只写正数，就解释不了为什么下一张照片上下翻了面。';
    if (!sameNumeric([p.loopAmounts[1]], [-1])) return '乘数对了。第 2 拍是 +2，乘上这个带符号的数才得到第 3 拍。';
    set({ loopPassed: true, loopIndex: 0, loopRead: [true, false, false] });
    seek(3);
    return '';
  };
  const visible = p.loopPassed ? seq : seq.slice(0, 3);
  const at = Math.min(step, visible.length - 1);
  const amount = seq[at];
  return (
    <Lesson title="每拍都翻面，振动是在变强吗？"
      intro="让一根弦只按一种形状振动。两个测点一个升、一个降，模板记作 (1, −1)。从 8 份开始，隔半个振动周期拍一张。每次用模板去量，读数除以模板量自己的结果 2。这里用一个简化的反馈装置，让每拍的份数乘同一个数。"
      bench={<>
        <Profile name={`第 ${at} 拍，左点 ${fmt(amount)}，右点 ${fmt(-amount)}`}
          wave={stringAt(0, [0, amount]).y} max={1.25 * Math.max(...visible.map(Math.abs))}
          guide={stringAt(0, [0, seq[0]]).y} ends="fixed" valid legend={['这一拍', '最初一拍']}
          marks={[{ u: 1 / 3, label: fmt(amount) }, { u: 2 / 3, label: fmt(-amount) }]} />
        <div className="ds-line">份数 = ({fmt(amount)} − ({fmt(-amount)})) ÷ 2<strong className="ds-blue">{fmt(amount)}</strong></div>
        <div>
          <div className="ds-cap">按拍查看图形 · 数字是有正负的份数</div>
          <div className="a3-film">
            {seq.map((a, i) => <button type="button" key={i} disabled={i >= visible.length}
              aria-pressed={at === i} onClick={() => seek(i)}>
              <small>第 {i} 拍</small><b>{i < visible.length ? fmt(a, 2) : '?'}</b>
            </button>)}
          </div>
        </div>
        {p.loopPassed && <>
          <Choices compact label="换一个每拍乘数" options={LOOP_FACTORS.map(x => `乘 ${fmt(x)}`)} value={index} onChange={choice} />
          <History curves={[seq, seq.map(Math.abs)]} names={['份数', '大小 · 取绝对值']} selected={at} />
          <div className="ds-line">每拍长度乘 {Math.abs(factor)}<strong>{behavior(factor)}</strong></div>
        </>}
      </>}>
      {!p.loopPassed ? <>
        <h2>只看相邻两拍，预测下一拍</h2>
        <p>第 0 拍到第 1 拍乘了几？第 1 拍到第 2 拍还能用同一个乘数吗？把你的猜想延长一拍。</p>
        <TryNumbers labels={['每拍的乘数', '第 3 拍的份数']} values={p.loopAmounts} allowSign
          edit={loopAmounts => set({ loopAmounts })} submit={check} text="揭开后两拍" />
      </> : <>
        <Feedback tone="good">第一组记录里，−4 ÷ 8 = 2 ÷ (−4) = −0.5。按这个规律，下一拍是 −1。现在换两个乘数，盯住表示大小的绿线。</Feedback>
        <p>已比较 {p.loopRead.filter(Boolean).length} / 3 组。蓝线与绿线重合时，份数正好为正。</p>
        {p.loopRead.every(Boolean) && <Question title="三个乘数都是负数，为什么结果不同？" label="判断振幅趋势"
          options={['取负就一定在损耗', '变号次数越多，幅度越大', '正负管翻面，绝对值与 1 比才管大小']}
          value={p.loopRule} choose={loopRule => set({ loopRule })} answer={2} responses={[
            '换成 −1.25，起初 8 份，下一次有多大？', '三组都每拍翻一次面。只看翻面就分不出来。', '每拍乘 z，过 n 拍，大小乘 |z|ⁿ。小于 1 就逐渐消失，等于 1 就等幅，大于 1 就不断放大。这个结论先只说一个没有外加输入的模式。',
          ]} />}
        <details><summary>总是只取峰值，错过了什么？</summary><p>每拍翻面只说明相邻照片相差半圈或再多几整圈。要是从过零点开始，每半圈都可能拍到零。下一页改拍摄间隔，跟踪一整根旋转指针。</p></details>
      </>}
    </Lesson>
  );
}

function Maps({ rate, turns, dt }: { rate: number; turns: number; dt: number }) {
  const v = timeFactor(rate, turns, dt);
  const color = rate === 0 ? amber : rate < 0 ? green : red;
  const x = 85 + v.sigma * 73, y = 119 - v.omega * 6.5;
  const tx = v.re * 33, ty = -v.im * 33;
  return (
    <figure className="a3-chart">
      <svg viewBox="0 0 370 207" role="img" aria-label={`连续坐标 ${zText({ re: v.sigma, im: v.omega })}，采样乘数 ${zText(v, 3)}，长度 ${fmt(v.radius)}`}>
        <g textAnchor="middle" fontWeight="600">
          <text x="85" y="18" fill={blue}>每秒的规律 s</text><text x="282" y="18" fill={blue}>每拍的乘数 z</text>
        </g>
        <path d="M14 32H85V182H14Z" fill="#e3f3ed" />
        <path d="M85 32H156V182H85Z" fill="#fff0eb" />
        <path d="M14 119H158M85 31V182" stroke="#8398ad" strokeWidth="1.4" />
        <path d={`M85 ${y}H${x}V119`} stroke={color} strokeDasharray="3 3" fill="none" />
        <circle cx={x} cy={y} r="5.4" fill={color} stroke="white" />
        <g fill="#526480" fontSize="12">
          <text x="17" y="47">转速 ↑</text><text x="101" y="138">实部 →</text>
          <text x="22" y="172" fill={green}>衰减</text><text x="115" y="172" fill={red}>增长</text>
          <text x="177" y="112" textAnchor="middle">→</text>
        </g>
        <g transform="translate(282 107)">
          <circle r="72" fill="#fff0eb" />
          <circle r="33" fill="#e3f3ed" stroke="#607895" strokeWidth="1.3" strokeDasharray="3 2" />
          <path d="M-77 0H77M0 -77V77" stroke="#91a4b9" />
          <text x="37" y="14" fill="#516078">1</text><text x="-14" y="-35" fill="#516078">i</text>
          <path d={`M0 0L${tx} ${ty}`} stroke={color} strokeWidth="3" />
          <circle cx={tx} cy={ty} r="5.4" fill={color} stroke="white" />
        </g>
        <g textAnchor="middle" fill="#516078" fontSize="12">
          <text x="85" y="201">分界是竖轴</text><text x="282" y="201">虚线圈的半径是 1</text>
        </g>
      </svg>
    </figure>
  );
}

export function Poles() {
  const [p, set] = useLesson();
  const [message, show] = useState('');
  const rate = p.rateTick / 2, turns = p.turnTick / 4, dt = p.sampleTick / 2;
  const v = timeFactor(rate, turns, dt);
  const samples = Array.from({ length: 5 }, (_, i) => timeFactor(rate, turns, i * dt));
  function observe() {
    if (p.rateTick !== -2) { show('先只看长度。一秒后要缩到一半，试着让每秒的长度倍率变成 0.5。'); return; }
    if (p.turnTick !== 2) {
      show(p.turnTick === 6 ? '一秒一次的照片确实一样。这里还知道它每秒只转半圈，多转了一整圈就没有跟上原运动。' : '一整秒里，指针要从向右转到向左，且不多绕圈。'); return;
    }
    show('');
    set({ poleTargets: withCell(p.poleTargets, dt === 1 ? 0 : 1, true) });
  }
  return (
    <Lesson title="把时钟拨快一倍，衰减会变成增长吗？"
      intro="把刚才的半周期定为 1 秒。想象第二幕的旋转指针，一秒逆时针转半圈，同时长度缩到一半。先每秒拍一次，再改成每半秒拍一次。请用同一套运动规律，做出两组记录。"
      bench={<>
        <Maps rate={rate} turns={turns} dt={dt} />
        <Slider label="一秒后的长度倍率" min={-2} max={2} value={p.rateTick} valueText={fmt(2 ** rate)}
          onChange={rateTick => { show(''); set({ rateTick }); }} />
        <Slider label="每秒逆时针转几圈" max={6} value={p.turnTick} valueText={fmt(turns)}
          onChange={turnTick => { show(''); set({ turnTick }); }} />
        <Choices compact label="拍照间隔" options={['每秒一次', '每半秒一次']} value={2 - p.sampleTick}
          onChange={i => { show(''); set({ sampleTick: 2 - i }); }} />
        <div className="ds-evidence">
          <div>每拍的乘数 z<strong className="ds-blue">{zText(v, 3)}</strong></div>
          <div>指针长度每拍乘<strong>{fmt(v.radius)} · {behavior(v.radius)}</strong></div>
        </div>
        <div><div className="ds-cap">从 1 出发 · 看前五拍</div><Cols entries={samples.map(s => zText(s, 2))} /></div>
        <div className="ds-line">
          <button type="button" className="ds-btn primary" onClick={observe}>记录这一组</button>
          <span className="ds-small">{p.poleTargets[0] ? '✓ 整秒' : '待记整秒'}　{p.poleTargets[1] ? '✓ 半秒' : '待记半秒'}</span>
        </div>
        {message && <Feedback tone="retry">{message}</Feedback>}
      </>}>
      <h2>先读右图，找回上页的 −0.5</h2>
      <p>指针从 1 出发。右图的小点表示下一拍的去处。朝左就是负数，朝上记成 i。在虚线圈内，下一拍的长度小于 1。</p>
      <p>先只调转速。右图的小点能仅靠转动越出虚线圈吗？再只改拍照间隔。想一想，一秒转半圈，半秒转多远？</p>
      <div className="a2-formula">
        <p>左图记的是每秒的规律。横坐标把倍率换成增长率，用 ln 这把刻度，乘 1 记 0，缩短在左，变长在右。纵坐标记转速，一圈写成 2π 弧度。</p>
        <div>左图横坐标 σ = ln({fmt(2 ** rate, 4)}) ≈ {fmt(v.sigma)}</div>
        <div>左图纵坐标 ω = {fmt(2 * turns)}π 弧度/秒</div>
        <div>每拍转 {fmt(v.angle * 180 / Math.PI)}°，间隔 {dt} 秒</div>
      </div>
      {p.poleTargets.every(Boolean) && <Question title="整秒乘 −0.5，半秒约乘 0.707i。怎么核对？" label="整步和半步"
        options={['把两个半步相加', '把两个半步相乘', '看到 i 就说明不会衰减']}
        value={p.timeRule} choose={timeRule => set({ timeRule })} answer={1}
        responses={['第二次要在第一次得到的指针上继续转和缩。', <>两个四分之一圈接成半圈。长度上要找一个正数，让它乘自己得到 0.5。试算 0.707 × 0.707 ≈ 0.5。合起来就是<MathTex tex="(i/\sqrt{2})^2=-1/2" />。改变间隔，坐标变了，衰减这件事没变。下一页把两个状态接起来，看短时间会发生什么。</>, '这里 i 管转角，前面的 0.707 仍让指针每拍变短。']} />}
      <details><summary>为什么一边看竖轴，一边看单位圆？</summary>
        <p>用指数记录长度，一秒乘 <MathTex tex="e^\sigma" />，t 秒乘 <MathTex tex="e^{\sigma t}" />。把转动也写进来，一个模式的复坐标是 <MathTex tex="a(0)e^{st}" />，其中 <MathTex tex="s=\sigma+i\omega" />。</p>
        <MathTex display tex="z=e^{s\Delta t},\quad |z|=e^{\sigma\Delta t}." />
        <p>采样间隔为正。σ 小于、等于、大于零，分别对应模长小于、等于、大于 1。改变转速可能让照片看起来一样，采样不能保证找回真实转速。</p>
        <p>s 是连续演化的特征值，z 是精确采样得到的离散特征值。某个输入能激发、输出能看到的单独模式，会在对应传递函数中留下极点。隐藏的状态可能不出现在那条通道里。</p>
      </details>
    </Lesson>
  );
}

export function Surge() {
  const [p, set] = useLesson();
  const [trial, switchTrial] = useState(0);
  const path = transientPath(trial === 1 ? 0 : 2, trial === 2 ? [1, 0] : [0, 1]);
  const revealed = p.burstPassed && p.burstGuess >= 0;
  const n = revealed ? p.burstStep : p.burstPassed ? 1 : 0;
  const jump = (burstStep: number) => set({ burstStep, burstLate: p.burstLate || (trial === 0 && burstStep === 12) });
  return (
    <Lesson title="两个读数各自都会减半，合起来也只会变小吗？"
      intro="两路反馈接上了线。每拍先把两路旧读数各减半，同时把旧的乙乘 2 补给甲。没有外来的输入。给乙一个单位的扰动，看看过一拍和过很多拍，答案是否一致。"
      bench={<>
        {revealed && <Choices compact label="耦合与初值" options={['接线 · 从乙开始', '断线 · 从乙开始', '接线 · 从甲开始']}
          value={trial} onChange={switchTrial} />}
        <svg viewBox="0 0 350 138" className="a3-flow" role="img" aria-label={trial === 1 ? '两路分别乘 0.5' : '两路分别乘 0.5，乙另乘 2 送入甲'}>
          {[0, 1].map(i => <g key={i} transform={`translate(0 ${i * 84})`}>
            <rect x="4" y="6" width="94" height="40" rx="7" fill="#e8f0ff" />
            <rect x="236" y="6" width="110" height="40" rx="7" fill="#def3ea" />
            <path d="M99 26H232m-8 -5l8 5 -8 5" stroke="#7188a9" fill="none" strokeWidth="2" />
            <text x="164" y="19" textAnchor="middle" fill="#53647d">× 0.5</text>
            <text x="51" y="32" textAnchor="middle" fill={blue}>旧{['甲', '乙'][i]} {fmt(path[Math.max(0, n - 1)].pair[i])}</text>
            <text x="291" y="32" textAnchor="middle" fill={green}>新{['甲', '乙'][i]} {p.burstPassed ? fmt(path[Math.max(1, n)].pair[i]) : '?'}</text>
          </g>)}
          {trial !== 1 && <>
            <path d="M67 89L246 47m-9 -3l9 3 -7 7" stroke={amber} strokeWidth="2.5" fill="none" />
            <text x="171" y="83" fill={amber}>另加 2 倍</text>
          </>}
        </svg>
        <div className="ds-line">第 {n} 拍 · (甲, 乙)<strong>{tuple(path[n].pair, 5)}</strong></div>
        <div className="ds-line">两数平方和再开根号<b className="ds-blue">{fmt(path[n].length, 5)}</b></div>
        {revealed && <>
          <History curves={[path.map(v => v.length), path.map((_, i) => .5 ** i)]}
            names={['当前试验的长度', '只减半的参照']} selected={n} bound={2.25} />
          <Slider label="查看第几拍" max={12} value={n} onChange={jump} />
          <div className="ds-line">
            <button className="ds-link" type="button" onClick={() => jump(1)}>看第 1 拍</button>
            <button className="ds-btn" type="button" onClick={() => { switchTrial(0); set({ burstStep: 12, burstLate: true }); }}>原接线走到第 12 拍</button>
          </div>
        </>}
      </>}>
      {!p.burstPassed ? <>
        <h2>两条线都取上拍的旧数</h2>
        <p>初始是 (0, 1)。先算甲得到多少，再算乙剩下多少。两个读数已换成相同的刻度。</p>
        <TryNumbers labels={['第 1 拍的甲', '第 1 拍的乙']} values={p.burstAmounts} edit={burstAmounts => set({ burstAmounts })}
          submit={() => {
            if (!sameNumeric(p.burstAmounts, [2, .5])) return '给甲的是旧乙的 2 倍。先给乙减半再把它送进甲，就改变了装置。';
            set({ burstPassed: true, burstStep: 1 }); return '';
          }} text="核对一步" />
      </> : <>
        <h2>第一步，长度从 1 变成约 2.062</h2>
        <p>为什么不用两数相加？(3, −4) 只会加出 −1，明明两路都很强。把两数当直角三角形的两条边，斜边的平方是 3² + 4² = 25，所以长 √25 = 5。</p>
        <p>这次长 √(2² + 0.5²) = √4.25。固定这套接线，从乙开始。你预计很久以后会怎样？</p>
        {p.burstGuess < 0 ? <Choices label="长期预测" options={BURST_GUESSES} value={-1} onChange={burstGuess => set({ burstGuess })} />
          : <p className="a2-formula">我原先猜　{BURST_GUESSES[p.burstGuess]}。再看第 12 拍，和断线时比较。</p>}
        {p.burstLate && <Question title="第一步变大，为什么后来还是衰减了？" label="瞬态放大"
          options={['图画错了，衰减要求每一步都下降', '乙不断减半，给甲的补充也越来越少', '只要第 12 拍小，就证明任何系统都稳定']}
          value={p.burstReason} choose={burstReason => set({ burstReason })} answer={1}
          responses={['断开横线，长度才会每拍减半。接上线后，先看乙第一拍给了甲多少。', '两路单独的倍数都是 0.5，单向耦合仍能带来短暂放大。长期趋近零，也可能先变强。若初始长度固定为 1，朝哪个方向推，一步后最强？', '有限张照片只能提供证据。这里还可以从每拍的规则证明以后会怎样。']} />}
      </>}
      <details><summary>从 12 拍推到任意拍，怎样证明？</summary>
        <p>乙第 n 拍是 <MathTex tex="2^{-n}y_0" />。甲从乙得到 n 笔补充，每笔都是 <MathTex tex="2(1/2)^{n-1}y_0" />。早送来的本来多，但在甲那边也多减半几次。</p>
        <MathTex display tex="(x_n,y_n)=2^{-n}(x_0+4ny_0,\ y_0)." />
        <p>n 的增长赶不上 2 的 n 次方。两项都趋零。一步矩阵是上三角，两个特征值都是 0.5，却只有一条独立特征方向。短期放大要查整个矩阵怎样作用。</p>
      </details>
    </Lesson>
  );
}
