import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { MathTex } from '../../MathTex';
import { PHOTO, SIDES } from '../../../math/discovery';
import { EDGES } from '../../../math/act1Discovery';
import { cAbs } from '../../../math/common';
import {
  closes, DEVICES, impulseColumns, realShiftTrial, rotationSequence, RULES, runHarmonic, shiftPhoto, testDevice, wrap,
} from '../../../math/shiftDiscovery';
import { LAP_GUESSES, MIX_ANSWERS } from '../../../state/act2Progress';
import { Choices, Feedback, Row, signed, sumLine, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Collected, Dials, Lesson, Slider, useLesson, zText } from './Bench';

const history = [0, 1, 2, 3, 4].map(shiftPhoto);

function SignedTrials() {
  const [p, set] = useLesson();
  const trial = realShiftTrial(p.realPattern);
  function flip(i: number) {
    const realPattern = withCell(p.realPattern, i, -p.realPattern[i]);
    const { common } = realShiftTrial(realPattern);
    set({ realPattern, realFound: common ? withCell(p.realFound, common === 1 ? 0 : 1, true) : p.realFound });
  }
  return (
    <section className="ds-challenge ds-stack">
      <h2>能不能让整排只乘一个实数？</h2>
      <p>先用第一幕的加减号试。第一格固定为 +1，把整把尺子翻号算同一种。改动其余三格，让右移后四个位置需要的乘数完全相同。</p>
      <div className="ds-stage a2-stage">
        <div className="ds-stack">
          <div><div className="ds-cap">原模板 · 点后三格翻号</div>
            <div className="ds-signs">{p.realPattern.map((v, i) =>
              <button key={i} type="button" disabled={!i} aria-label={`模板第 ${i + 1} 格 ${signed(v)}`}
                onClick={() => flip(i)}>{signed(v)}</button>)}</div>
          </div>
          <div><div className="ds-cap">右移后的模板</div><Row values={trial.shifted} showSign tone="signal" /></div>
          <div><div className="ds-cap">新数 ÷ 原数 · 每格需要乘多少</div><Row values={trial.factors} showSign tone={trial.common ? 'result' : 'error'} /></div>
        </div>
        <div className="ds-side ds-stack">
          <Collected labels={['都乘 +1', '都乘 −1']} found={p.realFound} />
          {trial.common ? <Feedback tone="good">移一格等于整排乘 {signed(trial.common)}。{p.realFound.every(Boolean) ? '两种都找到了。' : '另一种符号能做到吗？'}</Feedback>
            : <Feedback>有的格要变号，另一些不用。先想想，如果一格都不变号，相邻两格应该是什么关系？</Feedback>}
          <details open={p.realFound.every(Boolean) || undefined}>
            <summary>换别的实数，能不能多找两种？</summary>
            <p>如果每次右移都乘同一个数，右移四次就得乘它四次。非零模板回到原样，这个数的四次方必须等于 1。实数中只有 +1 和 −1 符合。</p>
            <p>乘 +1 要求每格一样，乘 −1 要求相邻格相反。只靠这两种，第一格和第三格永远相同，拼不出 2、4、6、8。刚才的转动提醒我们，还可以试试带方向的数。</p>
          </details>
        </div>
      </div>
    </section>
  );
}

export function Translate() {
  const [p, set] = useLesson();
  const [animate, animateStep] = useState(false);
  const { lapNow: t, lapMax: far } = p;
  const { pixels, readings } = history[t];
  const choose = (n: number) => {
    animateStep(n === t + 1);
    set({ lapNow: n, lapMax: Math.max(far, n) });
  };
  const moved = far > 0;
  const run = () => choose(t === 4 ? 0 : t + 1);
  const control = <button type="button" className="ds-btn primary" onClick={run}>
    {t === 4 ? <><RotateCcw size={16} /> 回看起点</> : <>右移一格 <ArrowRight size={17} /></>}
  </button>;
  return (
    <Lesson title="照片挪一格，左右读数 8 去了哪里？"
      intro={<>把第一幕的四格照片 (2, 4, 6, 8) 围成一个环。原来右两格之和减左两格之和，读到 8。每格向右挪一位，最右的那格从左边回来。尺子钉在桌面上，始终不动。</>}
      bench={<>
        <div>
          <div className="ds-cap"><span>甲图 · 已移 {t} 格</span><span>平均亮度 5</span></div>
          <svg className="a2-wrap" viewBox="0 0 400 43" aria-hidden="true">
            <path d="M350 40V26Q350 11 335 11H65Q50 11 50 26V36" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M44 32L50 42L56 32" fill="currentColor" />
            {[0, 1, 2].map(i => <path key={i} transform={`translate(${100 * (i + 1)},32)`} d="M-17 0H17M10 -5L17 0L10 5" stroke="currentColor" strokeWidth="2" fill="none" />)}
          </svg>
          <div key={t} className={animate ? 'a2-motion' : undefined}>
            <Row values={pixels} />
            {animate && <span className="a2-tail" aria-hidden="true" data-pixel={pixels[0]}
              style={{ background: `hsl(215 5% ${5 + pixels[0] * 9}%)`, color: pixels[0] >= 5 ? '#0a1015' : 'white' }} />}
          </div>
        </div>
        <div>
          <div className="ds-cap ds-amber">量左右 · 右半边的和减左半边的和</div>
          <Row values={SIDES} tone="basis" showSign />
          <div className="ds-line a2-sum">{sumLine(pixels.map((v, i) => v * SIDES[i]))} = <b className="ds-blue">{readings[0]}</b></div>
        </div>
        {moved && <>
          <div className="ds-line ds-rule">
            <button type="button" className="ds-link" onClick={() => choose(0)}><RotateCcw size={15} /> 原图</button>
            {control}
          </div>
          <div className="a2-log">
            <div><span>右移</span><span>左右</span><span>两端</span><span>条纹</span><span>总和</span></div>
            {history.slice(0, far + 1).map((h, i) =>
              <button type="button" key={i} aria-pressed={t === i} onClick={() => choose(i)}>
                <span>{i} 格</span>{h.readings.map((v, j) => <b key={j}>{fmt(v)}</b>)}
              </button>)}
          </div>
          <details><summary>两端和条纹怎样量？</summary>
            <p>两端相加，减去中间。当前读数是 {sumLine(pixels.map((v, i) => v * EDGES[i]))} = {readings[1]}。</p>
            <p>条纹从左到右交替减、加、减、加，当前为 {readings[2]}。每把尺子的自测值都是 4，表里列的是读数。</p>
          </details>
        </>}
      </>} below={far === 4 && <SignedTrials />}>
      {!moved ? <>
        <h2>先猜一次，再动手</h2>
        <p>像素一个都没丢。向右移一格后，用这把左右尺量，读数会怎样？</p>
        <Choices label="预测左右读数" value={p.lapGuess} options={LAP_GUESSES} onChange={lapGuess => set({ lapGuess })} />
        {p.lapGuess >= 0 && control}
      </> : <>
        <Feedback tone={p.lapGuess === 1 ? 'good' : 'info'}>你先猜“{LAP_GUESSES[p.lapGuess]}”。第一步，左边 8 + 2，右边 4 + 6，两边一样多。照片却远没有变成一片灰。</Feedback>
        <h2>第一步，哪把尺子接住了 8？</h2>
        <Choices compact label="追踪读数" options={['条纹', '两端', '总和']} value={p.lapWhere} onChange={lapWhere => set({ lapWhere })} />
        {p.lapWhere >= 0 && p.lapWhere !== 1 && <Feedback tone="retry">{p.lapWhere === 0 ? '隔一格量亮暗，4 只换了符号。' : '总和一直是 20。'} 找第一行里为 0，下一行变成 8 的那一列。</Feedback>}
        {p.lapWhere === 1 && <Feedback tone="good">8 + 6 − 2 − 4 = 8。原来左右的差，现在藏在两端和中间的差里。</Feedback>}
        {far < 4 ? <p>继续按“右移一格”，走满四步。看看哪两列一直在交换角色。</p> :
          <div className="ds-rule ds-stack"><h2>把两列看成一对</h2>
            <p>只看左右这一列，8 → 0 → −8。第一步得乘 0，可第二步无论乘什么，0 都变不回 −8。</p>
            <p>把左右读数当横坐标，两端读数当纵坐标，再读前三行，(8, 0) → (0, 8) → (−8, 0)。点表格的任一行。每次把箭头逆时针转四分之一圈就够了。</p>
            <div className="a2-one-dial"><Dials values={[{ re: readings[0] / 8, im: readings[1] / 8 }]} labels={[`(${readings[0]}, ${readings[1]})`]} caption="每次右移，这对读数转过 90°" /></div>
            <p>总和保持原样，条纹只变号。它们分别乘了 +1 和 −1。下面试着再造两把这样省事的尺子。</p>
          </div>}
      </>}
    </Lesson>
  );
}

function Contributions() {
  const [index, setIndex] = useState(0);
  const { pattern, columns, result } = impulseColumns(PHOTO);
  return (
    <details className="ds-retest">
      <summary>只测一盏灯，就能预报整张图吗？</summary>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <div><div className="ds-cap">第一格亮 1，其他全灭，机器给出</div><Row values={pattern} tone="basis" /></div>
          <Choices compact label="换一盏灯" options={PHOTO.map((_, i) => `第 ${i + 1} 格`)} value={index} onChange={setIndex} />
          <div><div className="ds-cap">把响应右移 {index} 格，再乘亮度 {PHOTO[index]}</div><Row values={columns[index]} tone="signal" /></div>
          <div><div className="ds-cap">四盏灯的贡献相加</div><Row values={result} tone="result" /></div>
        </div>
        <div className="ds-side ds-stack">
          <p>孤立的一点叫单位冲激。机器对它的输出，叫冲激响应。</p>
          <p>平移对称告诉我们，换哪盏灯，只要把这行响应一起挪走。线性告诉我们，可以按亮度放大，再把四行相加。</p>
          <p>四格到四格的线性机器，通常要量四次，记 16 个数。现在只需记第一行响应的 4 个数。这个移位、加权、相加的过程就叫循环卷积。</p>
        </div>
      </div>
    </details>
  );
}

export function Machines() {
  const [p, set] = useLesson();
  const i = p.device;
  const data = testDevice(i);
  const actual = data.commutes ? data.scales ? 0 : 1 : 2;
  const guess = p.deviceGuesses[i];
  const done = p.deviceGuesses.every(x => x >= 0);
  const next = p.deviceGuesses.indexOf(-1);
  return (
    <Lesson title="先挪照片，还是先过镜头？"
      intro="同一张照片走两条路。第一条先右移一格，再送进机器。第二条先送进机器，再把结果右移一格。如果任意输入走两条路结果都相同，就说机器具有平移对称性。"
      bench={<>
        <Choices compact label="选择机器" options={DEVICES.map((s, j) => (p.deviceGuesses[j] >= 0 ? '已测 · ' : '') + s)} value={i} onChange={device => set({ device })} />
        <p>{RULES[i]}</p>
        <div><div className="ds-cap">输入 · 甲图</div><Row values={PHOTO} /></div>
        {guess >= 0 && <>
          <div className="ds-rule"><div className="ds-cap">先移 → 后做</div><Row values={data.before} tone="signal" /></div>
          <div><div className="ds-cap">先做 → 后移</div><Row values={data.after} tone={data.commutes ? 'result' : 'error'} /></div>
          <div className="ds-rule"><div className="ds-cap">先把输入加倍 → 后做</div><Row values={data.doubleIn} tone="signal" /></div>
          <div><div className="ds-cap">先做 → 后把输出加倍</div><Row values={data.doubleOut} tone={data.scales ? 'result' : 'error'} /></div>
        </>}
      </>} below={<Contributions />}>
      {guess < 0 ? <>
        <h2>猜猜它能通过哪项测试</h2>
        <p>除了交换平移顺序，再做一次加倍测试。输入的数全部翻倍，输出会恰好翻倍吗？</p>
        <Choices label="预测机器测试" options={MIX_ANSWERS} value={guess} onChange={g => set({ deviceGuesses: withCell(p.deviceGuesses, i, g) })} />
      </> : <>
        <Feedback tone={actual === guess ? 'good' : 'info'}>你猜“{MIX_ANSWERS[guess]}”。实测<strong>{MIX_ANSWERS[actual]}</strong>。{[
          '每个位置都按同一个比例混合左邻，输入翻倍，两项都翻倍。',
          '遮光片没跟着动。比较前两格，变暗的像素换了。',
          '每格都遵守同一规则，位置不重要。可是 2 变 4 时，平方从 4 变成 16。',
        ][i]}</Feedback>
        {!done && <button className="ds-btn primary" type="button" onClick={() => set({ device: next })}>再试{DEVICES[next]} <ArrowRight size={15} /></button>}
        {done && <>
          <h2>想把照片拆开处理再相加，选哪台？</h2>
          <p>我们还要求它在哪一格都按同样的规则工作。</p>
          <Choices label="符合两个条件的机器" options={DEVICES} value={p.deviceAnswer} onChange={deviceAnswer => set({ deviceAnswer })} />
          {p.deviceAnswer >= 0 && (p.deviceAnswer === 0
            ? <Feedback tone="good">每格都是固定的加权和，所以缩放、相加都成立，每个位置还用了同一条规则。我们要找的基，要能让这样的机器分路计算。</Feedback>
            : <Feedback tone="retry">{p.deviceAnswer === 1 ? '遮挡允许叠加，但第一格有特权。' : '平方与平移交换，但 (1 + 2)² = 9，1² + 2² = 5。'}</Feedback>)}
        </>}
      </>}
      <details><summary>通过一次加倍测试就算线性吗？</summary>
        <p>一次失败足够推翻猜想。一次成功还要看规则。线性要求任意两个输入和任意倍数都满足</p>
        <MathTex display tex="A(ax+by)=aA(x)+bA(y)." />
        <p>连同平移交换条件 <MathTex tex="AS=SA" />，就得到这里的线性移不变系统。S 代表循环右移。</p>
      </details>
    </Lesson>
  );
}

export function Turns() {
  const [p, set] = useLesson();
  const [message, tell] = useState('');
  const a = p.turnDeg;
  const fits = closes(a, 4);
  const k = wrap(a / 90, 4);
  const done = p.turnsFound.every(Boolean);
  function test() {
    if (!fits) {
      tell(`右移一格时，第 2、3、4 格要转 ${wrap(-a, 360)}°，第 1 格却要转 ${wrap(3 * a, 360)}°。走四步共 ${4 * a}°，还差 ${360 - wrap(4 * a, 360)}° 才能转满下一圈。`);
      return;
    }
    tell(a === 360 ? '每格转一整圈和不转，四根针分毫不差，是同一种。'
      : p.turnsFound[k] ? '这种已经记下了。试试让第一步落在另一个方向。'
        : `走完四步转了 ${k} 圈。记下每格 ${a}° 的模板。`);
    set({ turnsFound: withCell(p.turnsFound, k, true) });
  }
  return (
    <Lesson title="给每格装一根指针"
      intro="刚才两列数能合画成一根针。现在反过来，每格都放一根针。怎样安排它们，才能让整排右移一格的效果，和所有针在原地转同一个角度完全一样？"
      bench={<>
        <div className="ds-cap"><span>从朝右出发，向左转为正</span><span>虚线是起点方向</span></div>
        <Dials caption="前四根放进格子，第五根绕回第一格"
          values={rotationSequence(a, 5)}
          ghosts={rotationSequence(0, 5)}
          labels={[0, 1, 2, 3, 4].map(i => `${wrap(a * i, 360)}°`)}
          last={fits ? 'var(--ds-green)' : 'var(--ds-red)'} />
        <Slider label="相邻两格转多少" value={a} valueText={`${a}°`} max={360} step={15}
          onChange={turnDeg => { set({ turnDeg }); tell(''); }} />
        <div className="ds-line">
          <span className="ds-equation">4 × {a}° = {4 * a}°</span>
          <button type="button" className="ds-btn primary" onClick={test}>检查并记下</button>
        </div>
        {message && <Feedback tone={fits ? 'good' : 'retry'}>{message}</Feedback>}
        <div className="ds-rule"><div className="ds-cap">已找到 {p.turnsFound.filter(Boolean).length} 种不同走法</div>
          <Collected found={p.turnsFound} labels={['0°', '90°', '180°', '270°']} />
        </div>
      </>}>
      <h2>先解决最后一道接缝</h2>
      <p>右移时，每格收到左邻的指针。要让每一格的变化相同，相邻指针就得相差同样的角度。前面三步好办，第四步会不会接不上？</p>
      <p>调角度，让第五根和第一根重合。试着找全不同的走法。转 360° 和转 0° 算同一种。</p>
      <details><summary>为什么要让数字长出方向？</summary>
        <p>如果只许乘一个实数，移四次就等于乘它四次。要回到原图，非零图案只允许乘 +1 或 −1。我们只能得到全相同与正负交替两种。</p>
        <p>两种还拼不出任意四格图。想起刚才一起转动的两个读数了吗？用一根有横、纵两个分量的针，还能表示四分之一圈的转动。</p>
      </details>
      {done && <Feedback tone="good">四步转整圈，每步可转 0°、90°、180° 或 270°。给四种模板编上号 k = 0、1、2、3。k 记一圈格子走完时指针累计绕了几圈。</Feedback>}
      <details open={done || undefined}><summary>把方向写在纸上</summary>
        <p>向右记作 1，向上记作 i。从右转到上是逆时针 90°。把这个动作记成“乘 i”。连做两次朝左，所以 i² = −1。</p>
        <p>每步转 90° 的四格依次写成 (1, i, −1, −i)。一个复数 a + bi，就是横向 a、纵向 b 的指针。</p>
        <p>拿 (2, 1) 试试。向右的两格转成向上两格，向上的一格转成向左一格。结果是 (−1, 2)，也就是 (2 + i) × i = −1 + 2i。</p>
      </details>
    </Lesson>
  );
}

function SymmetryProof() {
  return (
    <details className="ds-retest a2-proof">
      <summary>推导 · 为什么试一次平移，就能预言一整类机器？</summary>
      <div className="ds-stack">
        <p><strong>第一步，找平移自己的方向。</strong> 把格子编号为 n = 0 到 N−1。S 右移一格。若非零模板 v 右移后相当于乘 λ，每个新位置满足</p>
        <MathTex display tex="v[n-1]=\lambda v[n],\qquad \lambda^N=1." />
        <p>第二个等式来自移满 N 格回到原图。确定了 λ 和起始针，递推就锁死了每一格。取起始针为 1，得到</p>
        <MathTex display tex="v_k[n]=e^{\,i2\pi kn/N},\quad \lambda_k=e^{-i2\pi k/N}." />
        <p>这里 <MathTex tex="e^{i\theta}=\cos\theta+i\sin\theta" /> 是长度 1、方向 θ 的针。模板沿格子向前转，右移取的是前一格，所以两处指数符号相反。</p>
        <p><strong>第二步，让机器作用在这个方向上。</strong> 若机器 A 线性，且与 S 交换，把两种顺序写在同一行。</p>
        <MathTex display tex="S(Av_k)=A(Sv_k)=A(\lambda_k v_k)=\lambda_k Av_k." />
        <p>从左到右，第一步用交换，第二步代入平移倍数，最后一步用线性。实机器对横、纵分量分别按同样的线性规则操作，就能处理复指针。</p>
        <p><strong>第三步，检查还有几种可能。</strong> 右移的每个 λ 只允许一种形状。于是 <MathTex tex="Av_k=H_k v_k" />，包括 <MathTex tex="H_k=0" />。这就是对角化。换成有重数的对称操作，同一个 λ 可能容纳好几个方向，交换只保证留在同一组里。</p>
        <p>如果把环放大成无限长的线，绕回起点的限制消失。匀速转动的波仍然有用，角频率不再只取有限几个格点。进阶阅读会用卷积把这一点算出来。</p>
      </div>
    </details>
  );
}

export function Modes() {
  const [p, set] = useLesson();
  const ready = p.moveGuess === 1;
  const k = ready ? p.modeK : 1;
  const weight = ready ? p.mixPercent : 25;
  const { pattern, shifted, filtered, factor } = runHarmonic(k, weight / 100);
  const change = (modeK: number, mixPercent: number) => set({
    modeK, mixPercent, erased: p.erased || (modeK === 2 && mixPercent === 50),
  });
  const nullHere = cAbs(factor) < 1e-9;
  return (
    <Lesson title="镜头会把一种图案变成另一种吗？"
      intro="先看 k = 1。沿着四格往前读，指针每步逆时针转 90°。现在把整排右移一格。请盯住第一格，它接到的是哪根针？"
      bench={<>
        {ready && <Choices compact label="选择平移模板" options={['k = 0', 'k = 1', 'k = 2', 'k = 3']} value={k} onChange={n => change(n, weight)} />}
        <Dials caption="原模板" values={pattern} />
        {ready && <>
          <Dials caption={`右移一格 · 每根都乘 ${zText(shifted[0])}`} values={shifted} ghosts={pattern} color="var(--ds-amber)" />
          <Slider label="混入左邻的比例" valueText={`${weight}%`} max={100} step={5} value={weight} onChange={w => change(k, w)} />
          <Dials caption="混光后 · 灰色虚线是原模板" values={filtered} ghosts={pattern} color="var(--ds-green)" />
          <div className="a2-formula">
            <div className="ds-cap">用第一格就能算出整排共同乘的数</div>
            <span>{fmt(1 - weight / 100)} × 1 + {fmt(weight / 100)} × ({zText(shifted[0])}) = <strong>{zText(factor)}</strong></span>
          </div>
          {nullHere && <Feedback tone="good">邻居恰好反向，各取一半，全被抵消。整排乘 0 也是一种可能。</Feedback>}
        </>}
      </>} below={<SymmetryProof />}>
      {!ready ? <>
        <h2>右移后，每根针相对原来怎么转？</h2>
        <Choices label="右移后的方向" options={['逆时针转 90°', '顺时针转 90°', '掉头 180°']} value={p.moveGuess} onChange={moveGuess => set({ moveGuess })} />
        {p.moveGuess >= 0 && <Feedback tone="retry">第一格原本向右。末格的 −i 向下，移过来后，向右要怎样转才能朝下？</Feedback>}
      </> : <>
        <h2>四根针，共用一个乘数</h2>
        <p>沿着模板向前读，与把整排右移，方向恰好相反。比如 k = 1 时，末格向下的针会移到第一格，等于乘 −i。</p>
        <p>现在选的是 k = {k}。右移给每格乘 {zText(shifted[0])}。原图留 {100 - weight}%，右移图占 {weight}%，合起来整排都乘 <strong>{zText(factor)}</strong>。</p>
        <p>换几个 k，改变混光比例。找一种设置，让四根针一起消失。</p>
        {!p.erased ? <details><summary>什么方向能互相抵消？</summary><p>找一排邻居总是相反的针，再让两边各占一半。</p></details> :
          <>
            <h2 className="ds-rule">换一种线性、平移对称的机器呢？</h2>
            <Choices label="判断共同规律" value={p.modeReason} onChange={modeReason => set({ modeReason })} options={['每个 k 都原样留下', '只要能平移，平方也会保留每个 k', '每个 k 各乘一个数，可能是零']} />
            {p.modeReason >= 0 && (p.modeReason === 2
              ? <Feedback tone="good">让机器先做，再移一格，仍会得到同一个平移倍数。每个倍数只对应一种形状，输出只能缩放、转向或归零。这四种形状合在一起，正是四格的<strong>傅里叶基</strong>。</Feedback>
              : <Feedback tone="retry">{p.modeReason === 0 ? '刚刚有一整排被抹掉。' : '逐格平方不线性。把 (1, −1, 1, −1) 平方，得到的全是 1，频率已经变了。'}</Feedback>)}
          </>}
      </>}
    </Lesson>
  );
}
