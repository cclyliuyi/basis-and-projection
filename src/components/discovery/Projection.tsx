import { useState } from 'react';
import { DETAIL, FLAT, PHOTO, SIDES, fitPhoto, measure } from '../../math/discovery';
import { useStudyStore } from '../../state/studyStore';
import { MathTex } from '../MathTex';
import { Choices, Feedback, Prompt, Row, sumLine, withCell } from './Elements';

export function Calibration() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [scale, setScale] = useState(1);
  const [copies, setCopies] = useState(p.copies);
  const [checked, setChecked] = useState(p.calibrated);
  const fit = fitPhoto(copies, scale);
  const optimal = fit.coefficient === copies;
  const change = (v: number) => { setCopies(v); setChecked(false); };
  const verify = () => {
    setChecked(true);
    updateDiscovery({
      firstCopies: p.firstCopies || String(copies),
      copies: scale === 1 && !p.calibrated ? copies : p.copies,
      calibrated: p.calibrated || (scale === 1 && optimal),
      doubleChecked: p.doubleChecked || (scale === 2 && optimal),
    });
  };
  const explain = copies * scale === 8
    ? `试拼结果超出了 0 到 10 的灰度范围。原图读到 ${fit.reading}，一份模板自己能贡献多少读数？`
    : copies * scale === 4
      ? '拼出的左右差是 8，原图左右平均只差 4。左减、右加，两边都在动。'
      : copies < fit.coefficient ? '两边的明暗还没拉开。再加一点，看总误差怎样变。' : '两边已经分得太开了，往回调一点试试。';

  return (
    <>
      <Prompt title={scale === 1 ? '读数是 8，就要加 8 份吗？' : '刻度加倍，份数也加倍吗？'}>
        照片甲是 (2, 4, 6, 8)，平均亮度为 5。右半和减左半和，读到 (6+8)−(2+4)=8。从四格都是 5 出发，每加一份模板，左边各减 {scale}，右边各加 {scale}。试着拼出最接近原图的结果。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <div><div className="ds-cap">原图</div><Row values={PHOTO} /></div>
          <div>
            <div className="ds-cap"><span className="ds-amber">一份模板</span>
              {p.calibrated && (p.doubleChecked || scale === 2 || !checked || !optimal) && <button type="button" className="ds-link" onClick={() => {
                setScale(scale === 1 ? 2 : 1);
                change(2);
              }}>{scale === 1 ? '试试两倍刻度' : '换回原刻度'}</button>}
            </div>
            <Row values={fit.template} tone="basis" showSign />
          </div>
          <div>
            <div className="ds-cap"><span className="ds-green">拼出的图</span>底色 5 + {copies} 份模板</div>
            <Row values={fit.image} />
          </div>
          <div>
            <label className="ds-line" htmlFor="ds-copies">模板份数 <b className="ds-green">{copies} 份</b></label>
            <input type="range" min={0} max={8 / scale} step={0.5} value={copies} id="ds-copies" aria-label="模板份数"
              onChange={e => change(+e.target.value)} />
            <Choices label="快速试拼" value={[8, 4, 2, 1].indexOf(copies * scale)} compact
              options={[8, 4, 2, 1].map(n => `${n / scale} 份`)} onChange={i => change([8, 4, 2, 1][i] / scale)} />
          </div>
          <div className="ds-rule">
            <div className="ds-line"><span>误差平方和</span><b className="ds-red">{fit.error}</b></div>
            <div className="ds-equation">{sumLine(fit.residual.map(n => n * n))} = {fit.error}</div>
            <details>
              <summary>逐格看这四个数怎样算出来</summary>
              <div className="ds-cap">原图减拼出的图</div>
              <Row values={fit.residual} tone="error" showSign />
              <p>第一格是 {PHOTO[0]} − ({fit.image[0]}) = {fit.residual[0]}，平方后得到 {fit.residual[0] ** 2}。其余三格也这样算，再相加。</p>
            </details>
          </div>
        </div>
        <div className="ds-side ds-stack">
          <h2>怎样才算接近？</h2>
          <p>若一格多了 1，另一格少了 1，直接相加会误以为正好。让每个差乘自己，1 × 1 和 (−1) × (−1) 都得 1，两格一共扣 2 分。这就是把误差平方再求和。</p>
          <details>
            <summary>再算一次，读数 {fit.reading} 是怎么来的？</summary>
            <p>原图乘模板，再把四格相加。</p>
            <div className="ds-equation">{sumLine(PHOTO.map((x, i) => x * fit.template[i]))} = {fit.reading}</div>
            <p>底色每格都一样，左边扣掉的量正好被右边加回来。底色对这个读数的贡献是 0。</p>
          </details>
          <button type="button" className="ds-btn primary" onClick={verify}>检验我的拼法</button>
          {checked && (
            <>
              <Feedback tone={optimal ? 'good' : 'retry'}>
                {optimal
                  ? scale === 1
                    ? '左边平均 3，右边平均 7。两边相差 4，从 5 出发各挪 2 就够了。'
                    : '模板加倍，读数变为 16，一份就够了。系数变了，拼出的四格还是 3、3、7、7。'
                  : explain}
              </Feedback>
              <div className="ds-evidence">
                <div>一份模板量自己 <strong>{fit.self}</strong></div>
                <span className="ds-equation">{sumLine(fit.template.map(v => v * v))} = {fit.self}</span>
                <p className="ds-small">用这排数字量它自己。第一格是 (−{scale}) × (−{scale}) = {scale ** 2}，四格相加得到 {fit.self}。每多放一份模板，机器就会多读到 {fit.self}。</p>
                {optimal && <div>最合适的份数 <strong>{fit.reading} ÷ {fit.self} = {fit.coefficient}</strong></div>}
              </div>
              {optimal
                ? <><p><strong>读数</strong>是你量到的数，<strong>系数</strong>是要放的份数，<strong>投影</strong>是拼出的图 (3, 3, 7, 7)。在左右各自同色的图里，它让误差平方和最小。</p>
                    <p>下一步再检查，剩余的误差能不能用这两把尺继续改小。</p></>
                : <p>一份带来 {fit.self} 的读数。要解释掉 {fit.reading}，一共需要几份？</p>}
              {optimal && scale === 1 && !p.doubleChecked &&
                <button className="ds-link" type="button" onClick={() => { setScale(2); change(2); }}>把模板乘 2，试着拼回同一张图 →</button>}
            </>
          )}
          <details>
            <summary>从这个例子写出投影公式</summary>
            <p>把记录记作 x，非零模板记作 u。要知道放几份，先用模板量原图，再除以一份模板量自己的读数。</p>
            <MathTex display tex="c=\frac{\langle x,u\rangle}{\langle u,u\rangle},\qquad p=cu" />
            <p>c 是份数，p 是这一个方向拼出的分量。只有模板长度为 1 时，才总能直接用读数当份数。底色模板是 (1, 1, 1, 1)，它的份数是 20 ÷ 4 = 5。</p>
            <p>两把模板彼此读数为 0，叫作正交，所以可以分开计算。把两部分加回来，得到 (5, 5, 5, 5) + (−2, −2, 2, 2) = (3, 3, 7, 7)。</p>
            <details>
              <summary>如果两种形状都在给右半边加亮呢？</summary>
              <p>保留底色，把第二个模板改成 (0, 0, 1, 1)。分开算会得到 5 份底色和 (6 + 8) ÷ 2 = 7 份新模板。拼出来却是 (5, 5, 12, 12)。右边的亮度被重复计算了。</p>
              <p>先让底色等于左边均值 3，右边只需补到 7。一起算的答案是 3 份底色和 4 份新模板。进阶实验把这种相互影响写进了 Gram 矩阵。</p>
            </details>
          </details>
        </div>
      </div>
    </>
  );
}

function ClosestPoint() {
  const [copies, setCopies] = useState(1);
  const fit = fitPhoto(copies);
  const dx = 2 * (copies - fit.coefficient);
  const px = 144 + dx * 30;
  return (
    <details className="ds-geometry">
      <summary>拖一拖，为什么垂直就是最近？</summary>
      <p>固定底色为 5，横线上的点代表用不同份数拼出的图。移动绿点，让它离蓝点最近。</p>
      <svg viewBox="0 0 288 128" role="img" aria-label={`原图到两份模板处的距离为 2，当前横移 ${Math.abs(dx)}`}>
        <path d="M6 91H282" stroke="currentColor" />
        <path d="M144 31V91m0 -9h9v9" stroke="var(--math-error)" fill="none" strokeWidth={2} />
        <text x={144} y={17} textAnchor="middle" fill="var(--math-signal)">原图</text>
        <text x={dx < 0 ? 155 : 124} y={63} fill="var(--math-error)">2</text>
        {dx !== 0 && <path d={`M144 31L${px} 91H144`} fill="none" stroke="var(--math-proj)" strokeWidth={2.5} />}
        {[0, 1, 2, 3, 4].map(n => (
          <g transform={`translate(${24 + n * 60},91)`} key={n}>
            <path d="M0 0v5" stroke="currentColor" />
            <text y={23} fill="currentColor" textAnchor="middle">{n} 份</text>
          </g>
        ))}
        <circle cx={144} cy={31} r={5} fill="var(--math-signal)" />
        <circle cx={px} cy={91} r={5} fill="var(--math-proj)" />
      </svg>
      <label className="ds-line" htmlFor="ds-geometry">左右模板份数 <b>{copies}</b></label>
      <input id="ds-geometry" aria-label="左右模板份数" type="range" min={0} max={4} step={0.5} value={copies} onChange={e => setCopies(+e.target.value)} />
      <Row values={fit.image} />
      <div className="ds-equation" aria-live="polite">误差平方和 = 2² + {Math.abs(dx)}² = {fit.error}</div>
      <p>最近处的残差平方和是 4，距离为 2。每改变 1 份，四格各动 1，横向移动的距离也是 2。</p>
      <p>残差与两把旧尺子都正交，也就垂直于它们能拼出的任何改动。由勾股定理，即使连底色一起调，误差平方和也只会在 4 上加一个非负数。</p>
    </details>
  );
}

const rulers = [FLAT, SIDES, DETAIL];
const names = ['底色　全加', '左右明暗　左减右加', '隔格起伏　减、加、减、加'];
export function Residual() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [selected, select] = useState(p.measured.lastIndexOf(true));
  const { image, residual } = fitPhoto(2);
  const all = p.measured.every(Boolean);
  const template = rulers[selected];
  const labels = names.map((name, i) => p.measured[i] ? `${name}　→ ${measure(residual, rulers[i]).reading}` : name);
  return (
    <>
      <Prompt title="没拼上的部分，还有规律吗？">
        用甲图减去重建图。剩下的四个数叫作残差。先猜一猜，用底色和左右明暗这两把旧尺子，能量到这份残差吗？
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <div><div className="ds-cap">甲图</div><Row values={PHOTO} /></div>
          <div><div className="ds-cap ds-green">重建 · 5 份底色加 2 份左右明暗</div><Row values={image} /></div>
          <div><div className="ds-cap ds-red">残差 · 甲图减重建图</div><Row values={residual} tone="error" showSign /></div>
          {template && (
            <>
              <div><div className="ds-cap ds-amber">拿这把尺子量残差</div><Row values={template} tone="basis" showSign /></div>
              <div className="ds-line ds-rule"><span className="ds-equation">{sumLine(residual.map((n, i) => n * template[i]))} =</span>
                <b>{measure(residual, template).reading}</b></div>
            </>
          )}
        </div>
        <div className="ds-side ds-stack">
          <h2>三把尺子各量一次</h2>
          {p.doubleChecked && <p className="ds-small">这里回到原刻度。两份 (−1, −1, 1, 1) 和刚才一份 (−2, −2, 2, 2) 拼出相同的亮度。</p>}
          <Choices label="测量残差的模板" options={labels} value={selected} onChange={i => {
            select(i); updateDiscovery({ measured: withCell(p.measured, i, true) });
          }} />
          {selected >= 0 && (
            <Feedback tone={all ? 'good' : 'info'}>
              {all
                ? '两把旧尺子都读到 0，四格残差却都不为 0。它们量不到的隔格起伏，第三把尺子恰好能量到。'
                : selected === 2 ? '隔格起伏读到 4。再拿旧尺子对照一下。'
                  : '正负刚好抵消。读数为 0，说明残差和这把尺子正交。再试试另一把。'}
            </Feedback>
          )}
          {all && (
            <div className="ds-stack">
              <p>剩下的误差和两把旧尺的点积都是 0，叫作<strong>正交</strong>。再多加一份左右模板，本来四格各差 1，会变成两格差 0、两格差 2。扣分从 4 增到 8。这样得到的最近图叫<strong>正交投影</strong>。</p>
              <p>第三把尺子量自己也得 4。补回 1 份，刚好拼回甲图。</p>
              <Row values={image.map((v, i) => v + DETAIL[i])} />
              <p>底色和左右明暗正好能拼出所有“左边同色、右边也同色”的图，而且每张都只有一种拼法。我们说它们是这类图的<strong>一组基</strong>。</p>
              <p>假如你负责检查印刷，最在意的恰好是刚才没拼进去的条纹呢？下一步把每对里的两格交换，看看旧读数能不能发现。</p>
            </div>
          )}
          <ClosestPoint />
          <details>
            <summary>这三把尺子能拼出所有四格图吗？</summary>
            <p>补进第三个方向能还原甲图，仍不能还原任意四格图。试试 (1, −1, −1, 1)，三把尺子量它都得 0。</p>
          </details>
        </div>
      </div>
    </>
  );
}
