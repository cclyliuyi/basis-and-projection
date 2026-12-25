import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { ScaleExample } from '../course/Foundations';
import { PHOTO } from '../../../math/discovery';
import { close, extendHalf, foldedWave } from '../../../math/shiftDiscovery';
import { approximate, BASIS_NAMES, REAL_LABELS, SHORT_SIGNALS } from '../../../math/act2Transfer';
import { evenOddDecompose } from '../../../math/u06';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Cols, Lesson, Series, useLesson } from './Bench';

const continuations = ['从头再来', '反向折回', '补四个零'];
const pairs = [[...PHOTO, ...PHOTO], extendHalf(PHOTO), [...PHOTO, 0, 0, 0, 0]];
const parts = evenOddDecompose(PHOTO);

export function Seam() {
  const [p, set] = useLesson();
  const i = p.continuation;
  const view = pairs[Math.max(i, 0)];
  return (
    <Lesson title="照片的右边，真的连着左边吗？"
      intro="把 (2, 4, 6, 8) 接成环，8 后面就会突然出现 2。传输时补成环很方便，可如果我们只拍了一条渐亮走廊的中段，走廊里真的有这道暗边吗？"
      bench={<>
        <div><div className="ds-cap">只拍到了这四格</div><Row values={PHOTO} /></div>
        <Choices compact label="照片外面怎样接" options={continuations} value={i} onChange={continuation => set({ continuation })} />
        <div className="a2-tight">
          <div className="ds-cap">{i < 0 ? '先看首尾相接' : continuations[i]} · 后四格是我们的假设</div>
          <Row values={view} />
        </div>
        <Series x={view} seam={4} legend={['接成八格 · 虚线标出照片边缘']} limits={[0, 8]} />
        <div className="ds-evidence">
          <div>跨过右边缘<strong className={view[4] === 8 ? 'ds-green' : 'ds-red'}>{view[4]} − 8 = {fmt(view[4] - 8)}</strong></div>
          <div>绕回第一格<strong>2 − {view[7]} = {fmt(2 - view[7])}</strong></div>
        </div>
      </>}>
      <h2>让两道接缝都没有亮度跳变</h2>
      <p>第一道在第 4、5 格之间，第二道在第 8、1 格之间。换一种接法，观察接缝两边的数。</p>
      {i >= 0 && (i === 1 ?
        <Feedback tone="good">两处亮度差都归零了。不过变化量从 +2 经过 0 到 −2，斜率仍有转折。镜子能减少人为跳变，没法保证照片外面真的长这样。</Feedback> :
        <Feedback tone="retry">{i === 0 ? '原图相邻只差 2，接缝一下跳了 6。' : '补零让亮度从 8 落到 0，绕回来还要再跳一次。'} 试一试哪种接法让边缘两侧相等。</Feedback>)}
      {i === 1 && <>
        <h2 className="ds-rule">把整条八格带子左右翻转</h2>
        <Choices label="反射后八格的变化" options={['每格都变号', '只有亮度总和相同', '逐格都与原来相同']} value={p.seamGuess} onChange={seamGuess => set({ seamGuess })} />
        {p.seamGuess >= 0 && (p.seamGuess === 2
          ? <Feedback tone="good">它和镜像相同，叫偶对称。现在只需要寻找翻转后仍重合的波。</Feedback>
          : <Feedback tone="retry">把第 1、8 格放在一起比，再比第 2、7 格。折起来，看看哪一格对不上。</Feedback>)}
      </>}
      <details><summary>反射为什么只能先分成两类？</summary>
        <p>把左右翻转记作 J。翻两次回原样，所以若翻一次相当于乘一个数，这个数的平方就等于 1，只能是 +1 或 −1。</p>
        <p>拿原来四格，分别与倒序图求半和、半差。两行相加回到原图。</p>
        <p className="ds-small">偶部 · 翻转后不动</p><Row values={parts.even} tone="signal" />
        <p className="ds-small">奇部 · 翻转后变号</p><Row values={parts.odd} tone="basis" showSign />
        <p>这两类彼此正交，但每类里还有不少方向可选。把原图扩成八格保留了全部原图信息，和只取原来四格的偶部有区别。</p>
      </details>
    </Lesson>
  );
}

export function Cosine() {
  const [p, set] = useLesson();
  const { foldIndex: k, foldHalf: h, foldType: kind } = p;
  const [message, tell] = useState('');
  const wave = foldedWave(k, 4, !!h, !kind);
  const correct = !!h && !kind && k === 1;
  const special = k === 4 && !!h && !kind;
  function inspect() {
    if (special && p.folded) {
      set({ silentFound: true });
      tell('每个采样点都是零。它没有长度，不能当尺子。');
    } else if (correct) {
      set({ folded: true });
      tell('八格折起，四对全部贴合。每个样本离最近的镜面都是半整数格。');
    } else if (wave.silent) tell('全零也能重合，却量不出东西。先把圈数调到 1。');
    else if (k !== 1) tell('先用一圈波试出取样规则，再把它推广到别的圈数。');
    else if (!h) tell('峰放在第一格中心时，镜面却在两格之间。把取样点和镜面错开半格试试。');
    else tell('镜面两边正好变号。正弦在相反角度符号相反，换一种起始形状。');
  }
  const choose = (foldIndex: number, foldHalf: number, foldType: number) => {
    set({ foldIndex, foldHalf, foldType }); tell('');
  };
  return (
    <Lesson title="把八格圆环对折，哪种波能贴合？"
      intro="把刚才镜像延拓的八格放回环上。沿两条接缝对折，第 1 格要贴住第 8 格，第 2 格贴住第 7 格。去傅里叶的波里面找同样对称的模板。"
      bench={<>
        <div className="a2-tight"><div className="ds-cap">镜面在第 4、5 格之间，也在第 8、1 格之间</div><Row values={extendHalf(PHOTO)} /></div>
        <Choices compact label="波的起点" value={kind} options={['余弦 · 从峰起', '正弦 · 从零起']} onChange={v => choose(k, h, v)} />
        <Choices compact label="第一个取样点" value={h} options={['从 0 格取样', '从半格取样']} onChange={v => choose(k, v, kind)} />
        <Choices compact label="八格转几圈" value={k} options={['0 圈', '1 圈', '2 圈', '3 圈', '4 圈']} onChange={v => choose(v, h, kind)} />
        <Series x={wave.wave.slice(0, 4)} y={wave.folded} legend={['前四格', '后四格倒过来']} limits={[-1, 1]} />
        <Cols entries={wave.wave.slice(0, 4).map(v => fmt(v, 2))} />
        <Cols entries={wave.folded.map(v => fmt(v, 2))} tone="green" />
        <div className="ds-line"><span>{wave.silent ? '全是零' : wave.matches ? '四对重合' : '还有错位'}</span>
          <button className="ds-btn primary" type="button" onClick={inspect}>检查这把尺</button></div>
        {message && <Feedback tone={correct || (special && p.folded) ? 'good' : 'retry'}>{message}</Feedback>}
      </>}>
      <h2>先让一圈波对得上</h2>
      <p>沿环走，指针在横轴上的影子叫余弦，在纵轴上的影子叫正弦。先固定 1 圈，试试起点放在哪里、量哪个影子，折起来才能重合。</p>
      <details><summary>半格从哪里来？</summary>
        <p>照片每格有宽度，数值记在格子中心。从第 1 格左边的镜面出发，中心依次在 0.5、1.5、2.5、3.5 格处。向另一侧走同样的距离，横向影子相同。</p>
      </details>
      {p.folded && <>
        <h2 className="ds-rule">沿用这个规则，试第 4 圈</h2>
        <p>用余弦，从半格取样。0、1、2、3 圈都能留下非零图案。第 4 圈还能当尺子吗？</p>
        {p.silentFound && <Feedback tone="good">第 4 圈每步转 180°，第一针就朝上。所有横向影子都是零。留下的四种图案就是四格的离散余弦基（DCT-II），只差把长度调成 1。</Feedback>}
      </>}
      <details><summary>推导 · 从八格傅里叶基到 DCT-II</summary>
        <p>一般地，把 N 格镜像接成 2N 格。每一步走 <MathTex tex="\pi k/N" />，离镜面半格起采。留下偶对称的横向投影，得到</p>
        <MathTex display tex="u_k[n]=a_k\cos\!\left(\frac{\pi k}{N}(n+\tfrac12)\right)." />
        <p>k 从 0 到 N−1。常数项取 <MathTex tex="a_0=1/\sqrt N" />，其余取 <MathTex tex="a_k=\sqrt{2/N}" />。整环上的余弦互相正交，两半贡献一样，折半后仍正交。</p>
        <p>反射本身只分奇偶。这里还用了等距网格、周期加倍和半格镜面。换镜面位置或边界条件，合适的基也可能改变。</p>
      </details>
    </Lesson>
  );
}

const names = ['渐亮的甲图', '明暗交替图'];

function TryPair({ data, basis }: { data: readonly number[]; basis: number }) {
  const best = approximate(data, basis);
  const [pair, choose] = useState<readonly number[]>(best.kept);
  const trial = approximate(data, basis, pair);
  return (
    <div className="ds-bench ds-stack">
      <h3>{BASIS_NAMES[basis]}</h3>
      <div className="a1-rulers">
        {trial.coords.map((v, i) =>
          <button key={i} type="button" aria-pressed={pair.includes(i)}
            onClick={() => choose(pair.includes(i) ? pair.filter(k => k !== i) : [...pair.slice(-1), i])}>
            <span>{REAL_LABELS[basis][i]}<b>{fmt(v, 2)}</b></span>
          </button>)}
      </div>
      <Series x={data} y={trial.reconstruction} legend={['原图', '重建']} />
      <div className="ds-line">选了 {pair.length} 项，误差平方和 <b className="ds-blue">{fmt(trial.error)}</b></div>
      {pair.length === 2 && close(trial.error, best.error) ? <p className="ds-small">这组已达到两项能得到的最小误差。</p> :
        <button type="button" className="ds-link" onClick={() => choose(best.kept)}>恢复绝对值最大的两项</button>}
    </div>
  );
}

export function Budget() {
  const [p, set] = useLesson();
  const i = p.smallPhoto;
  const data = SHORT_SIGNALS[i];
  const guess = p.savings[i];
  const errors = [0, 1].map(b => approximate(data, b).error);
  const better = errors[1] < errors[0] ? 1 : 0;
  const done = p.savings[0] === 1 && p.savings[1] === 0;
  return (
    <Lesson title="只能记两个实数，你还会选镜子吗？"
      intro="先猜哪组尺子更省。两组都把尺子调到单位长度，各自保留绝对值最大的两项。比一比重建图和原图逐格相减、平方再相加的结果。"
      bench={<>
        <Choices compact label="选择四格照片" options={names} value={i} onChange={smallPhoto => set({ smallPhoto })} />
        <Row values={data} />
        <Series x={[...data, ...data]} y={extendHalf(data)} seam={4}
          legend={['直接重复', '镜像延拓']} limits={[0, 9]} />
        {guess >= 0 && <div className="ds-evidence">
          <div className="ds-cap">各留两个实数<span>最小误差平方和</span></div>
          {errors.map((v, j) => <div key={j}>{BASIS_NAMES[j]}<strong className={better === j ? 'ds-green' : ''}>{fmt(v)}</strong></div>)}
        </div>}
      </>}
      below={guess >= 0 && <details className="ds-retest a2-proof">
        <summary>我想自己挑两项，看看四格是怎么拼回来的</summary>
        <p>蓝色表示留下。点已选项可以撤掉，选第三项会替换最早选的一项。误差用未舍入的系数计算。</p>
        <div className="ds-stage a2-stage">
          {[0, 1].map(b => <TryPair key={`${i}-${b}`} data={data} basis={b} />)}
        </div>
      </details>}>
      <h2>哪一边能让误差更小？</h2>
      <Choices label="哪组基更省" value={guess} options={BASIS_NAMES} onChange={v => set({
        savings: withCell(p.savings, i, v),
        firstSavings: p.firstSavings[i] < 0 ? withCell(p.firstSavings, i, v) : p.firstSavings,
      })} />
      {guess >= 0 && <>
        <Feedback tone={guess === better ? 'good' : 'retry'}>{i === 0 ?
          '甲图接回开头会突然变暗。镜像后，底色和第一支余弦就能解释几乎全部变化。' :
          '4、6、4、6 正好是底色 5 加上交替的 −1、+1。首尾继续交替，只用两项就能原样拼回。'}
          {guess !== better && ' 请按误差重新选一次。'}</Feedback>
        {!done && <button className="ds-btn" type="button" onClick={() => set({ smallPhoto: 1 - i })}>换成{names[1 - i]}</button>}
      </>}
      {done && <p className="ds-rule"><strong>选基前先说清任务。</strong> 处理环形混光时，想让各项分开算。只存两项时，想让大部分变化集中到少数坐标。两种标准可能选出不同的尺子。</p>}
      <ScaleExample />
      <details><summary>同样只留两项，第一幕误差是 4，这里怎么会是 12？</summary>
        <p>对甲图，第一幕的第二把尺直接取左右差。一项就把 (−2, −2, 2, 2) 拼出来，还缺四个大小为 1 的差，平方和 4。</p>
        <p>首尾相接这组实尺把同一排拆成 (−2, 0, 2, 0) 与 (0, −2, 0, 2)。两排互相垂直，也都与交替项垂直。留底色以后只有一个名额，另一排的 4 + 4 也要算进损失，合计 12。</p>
        <p>上一步的两个转动频率合起来算一层，这里按独立的实数逐个计费。比较前先问按什么计费、允许选哪些尺。</p>
      </details>
      <details><summary>复数也算一个名额吗？</summary>
        <p>这里数的是独立实数。对实照片，k = 1 和 3 互为共轭，合起来换成余弦、正弦两把实尺子。再加底色和交替，一共四个实方向。</p>
        <p>每组内部正交且长度为 1，丢掉各项的平方和恰好就是重建误差。因而按绝对值挑最大的两项就足够。这里只比近似误差，没计算位置索引、量化和文件头占用的字节。</p>
      </details>
    </Lesson>
  );
}
