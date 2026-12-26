import { useState } from 'react';
import { HALF_LEVELS, LENSES, probeLens, repeatLens, toHalves, toTone, weightedHalves } from '../../math/act1Discovery';
import { PHOTO } from '../../math/discovery';
import { validPair } from '../../state/act1Progress';
import { useStudyStore } from '../../state/studyStore';
import { MathTex } from '../MathTex';
import { Choices, Feedback, Prompt, Row, withCell } from './Elements';
import { fmt, HalfPhoto, NumberPair, pairText } from './ActOneElements';
import { DirectionFinder } from './DirectionFinder';

const basisNames = ['左、右', '底色、半差'];

function WhatChanged() {
  const [mode, setMode] = useState(0);
  const weighted = mode === 2;
  const fit = weightedHalves(weighted ? 3 : 1);
  return (
    <details>
      <summary>换基、改评分和舍弃信息，怎样区分？</summary>
      <Choices compact label="改变一个条件" options={['原记法', '换一组基', '加重两端', '只留底色']}
        value={mode} onChange={setMode} />
      <Row values={mode === 3 ? [5, 5, 5, 5] : fit.image} />
      <p>{[
        '左半填 3、右半填 7。四格的误差平方和是 4。',
        '底色 5，加 2 份左减右加。允许拼出的图和评分标准都不变，最佳图还是同一张。',
        '让第 1、4 格的错误代价变成三倍。左边改成 (3 × 2 + 4) ÷ 4 = 2.5，右边同理得到 7.5。',
        '只发底色，把能拼出来的图限制为单色。用原来的评分标准，误差平方和从 4 增到 20。',
      ][mode]}</p>
      {weighted && <p>按新标准，旧图得 {fit.oldError}，新图得 {fit.error}，分数越低越好。这一次改的是度量。</p>}
    </details>
  );
}

export function RecodePhoto() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [tried, setTried] = useState(false);
  const [m, d] = p.tone;
  const levels = toHalves([m, d]);
  const correct = levels[0] === HALF_LEVELS[0] && levels[1] === HALF_LEVELS[1];
  return (
    <>
      <Prompt title="让整张图变亮，非得动两次吗？">
        四格照片 (2, 4, 6, 8) 的左半平均为 3，右半平均为 7。用这两个数拼成缩略图 (3, 3, 7, 7)。现在让两个旋钮分别控制左半和右半。要让整张图一起亮一点，两个旋钮都得动。能不能换两个旋钮，让这件事只需动一个？
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <HalfPhoto label="旧记法 · 左边 3，右边 7" pair={HALF_LEVELS} />
          <div className="ds-rule">
            <div className="ds-cap">新记法 · 试着调出同一张图</div>
            <Row values={[levels[0], levels[0], levels[1], levels[1]]} />
          </div>
          {['底色 · 两半一起变', '半差 · 左边减，右边加'].map((title, i) => (
            <div key={title}>
              <label className="ds-line" htmlFor={`a1-knob-${i}`}>{title}<b className="ds-blue">{p.tone[i]}</b></label>
              <input id={`a1-knob-${i}`} aria-label={title} type="range" min={i ? -5 : 0} max={i ? 5 : 10}
                value={p.tone[i]} onChange={e => {
                  setTried(false); updateDiscovery({ tone: withCell(p.tone, i, +e.target.value), tonePassed: false });
                }} />
            </div>
          ))}
          <div className="ds-evidence" aria-live="polite">
            <div>左半　{m} − ({d}) <strong>{levels[0]}</strong></div>
            <div>右半　{m} + ({d}) <strong>{levels[1]}</strong></div>
          </div>
          {levels.some(x => x < 0 || x > 10) && <p className="ds-small">数字是计算值。超出 0 到 10 的部分只显示最暗或最亮的灰色。</p>}
          <button type="button" className="ds-btn primary" onClick={() => {
            setTried(true); updateDiscovery({ tonePassed: correct });
          }}>比较两张图</button>
          {tried && !correct && <Feedback tone="retry">
            {m !== 5 ? '先把两半的平均值对齐。左右分别为 3 和 7，平均是多少？' : '底色对了。半差加 1，右边和左边的距离会增加 2。要让它们相差 4，半差应该是多少？'}
          </Feedback>}
        </div>
        <div className="ds-side ds-stack">
          {!p.tonePassed ? (
            <>
              <h2>换一个能单独调亮度的旋钮</h2>
              <p>先试“底色”。左边加多少，右边也加多少。再试“半差”。它是右半减左半后的一半，改变它时，两边往相反方向走。</p>
              <p>先把新图调到与旧图一样，看看两种记法需要保存哪两个数。</p>
            </>
          ) : (
            <>
              <Feedback tone="good">
                (3, 7) 和 (5, 2) 写的是同一张图。前者按左右两块拼，后者按底色和左右明暗拼。两组数都能完整换回去，这就叫<strong>换基</strong>。
              </Feedback>
              <div className="ds-evidence">
                <div>底色　(3 + 7) ÷ 2 <strong>5</strong></div>
                <div>半差　(7 − 3) ÷ 2 <strong>2</strong></div>
              </div>
              <h2>哪组旋钮只动一个就够？</h2>
              {['左右各加亮 1', '只给右半加亮 2'].map((label, i) => (
                <div key={label}>
                  <h3>{label}</h3>
                  <Choices compact label={label} options={basisNames} value={p.editChoices[i]}
                    onChange={n => updateDiscovery({ editChoices: withCell(p.editChoices, i, n) })} />
                  {p.editChoices[i] >= 0 &&
                    <Feedback tone={p.editChoices[i] === 1 - i ? 'good' : 'retry'}>
                      {i === 0 ? '左、右要从 (3, 7) 改成 (4, 8)。底色、半差只需从 (5, 2) 改成 (6, 2)。'
                        : '左、右从 (3, 7) 改成 (3, 9)。若记底色、半差，就得把 (5, 2) 都改掉，变成 (6, 3)。'}
                    </Feedback>}
                </div>
              ))}
              {p.editChoices[0] === 1 && p.editChoices[1] === 0 &&
                <p><strong>哪组基方便，取决于常做的操作。</strong>如果换成一台自动处理照片的机器，怎样替它选基？</p>}
            </>
          )}
          <details>
            <summary>四格为什么变成了两个数？</summary>
            <Row values={PHOTO} />
            <p>从原始四格取两边的均值，已经丢掉了每对内部的条纹。这一步叫投影。接下来只讨论每半边同色的图，它们能用两个数精确表示。</p>
            <p>按左右两块拼，模板是 (1, 1, 0, 0) 和 (0, 0, 1, 1)。按底色和半差拼，模板是 (1, 1, 1, 1) 和 (−1, −1, 1, 1)。</p>
          </details>
          <WhatChanged />
        </div>
      </div>
    </>
  );
}

const stepNames = ['一次', '两次', '三次', '四次'];

function Trace({ shade }: { shade: boolean }) {
  const [index, setIndex] = useState(0);
  const model = LENSES[Number(shade)];
  const { levels, tone } = repeatLens(model, HALF_LEVELS, index + 1);
  return (
    <div className="ds-challenge ds-stack">
      <h2>多做几次，检查你的算法</h2>
      <Choices compact label="重复操作次数" options={stepNames} value={index} onChange={setIndex} />
      <HalfPhoto label="起点" pair={HALF_LEVELS} />
      <HalfPhoto label={`经过${stepNames[index]}${shade ? '遮光' : '混光'}`} pair={levels} />
      <div className="ds-evidence" aria-live="polite">
        <div>左、右 <strong>{pairText(levels)}</strong></div>
        <div>底色、半差 <strong>{pairText(tone)}</strong></div>
      </div>
      <p>{shade ? '每做一次，左边不变，右边减半。改用底色和半差，两个数都跟着动。' :
        '每做一次，底色不变，半差减半。只要算 2 连续除以几次 2，最后再用底色加减，就能还原两边。'}</p>
    </div>
  );
}

const knobs = [['左半', '右半'], ['底色', '半差']];

function ProbeBench({ shade }: { shade: boolean }) {
  const [basis, setBasis] = useState(shade ? 1 : 0);
  const [active, setActive] = useState(0);
  const { first, second } = probeLens(LENSES[Number(shade)], basis === 1);
  const probe = active ? second : first;
  const other = probe.output[1 - active];
  return (
    <div className="ds-stack">
      <h2>只拧一个旋钮，另一个会动吗？</h2>
      <p>在同一张图上做两次实验，一次保持原样，一次只动一个旋钮。下面只看两次结果相差多少。负号表示变暗。</p>
      <Choices compact label="用哪组旋钮做实验" options={basisNames} value={basis} onChange={setBasis} />
      <Choices compact label="只改变一个输入" options={knobs[basis].map(n => n + ' 加 1')} value={active} onChange={setActive} />
      <div className="a1-probe" aria-live="polite">
        <div className="ds-cap">两半亮度的变化量</div>
        <div className="a1-flow">
          <span>{pairText(probe.input)}</span><small>经{shade ? '遮光' : '混光'} →</small><strong>{pairText(probe.levels)}</strong>
        </div>
        <div className="ds-cap">用刚才的旋钮读回变化量</div>
        {knobs[basis].map((name, i) => {
          const v = probe.output[i];
          return (
            <div key={name} className="a1-dial">
              <span>{name}</span>
              <div aria-hidden="true">
                <i style={{ left: (50 + 50 * Math.min(0, v)) + '%', width: (50 * Math.abs(v)) + '%' }} />
              </div>
              <b>{v > 0 && '+'}{fmt(v)}</b>
            </div>
          );
        })}
      </div>
      <p>{other === 0 ? `另一个读数保持不变。再单独试试“${knobs[basis][1 - active]}”。` :
        `输入时没碰“${knobs[basis][1 - active]}”，输出里它却变了 ${fmt(other)}。试试换一组旋钮。`}</p>
      <details>
        <summary>核对刚才这一次的计算</summary>
        <p>{shade ? '左边照旧，右边乘 0.5。' : '两边都取本侧变化量的 0.75 倍，加上对侧变化量的 0.25 倍。'}
          所以 {pairText(probe.input)} 变成 {pairText(probe.levels)}。</p>
        <p>{basis ? '把左右变化量相加再除以 2，得到底色变化。用右减左再除以 2，得到半差变化。' : '用左右记录，直接读这两个数。'}
          最后得到 {pairText(probe.output)}。</p>
      </details>
    </div>
  );
}

function LensTask({ shade }: { shade: boolean }) {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [tried, setTried] = useState(shade && p.shadeFirst !== -1);
  const guess = shade ? p.shadeGuess : p.blurGuess;
  const answers = shade ? p.shadeAnswers : p.blurAnswers;
  const passed = shade ? p.shadePassed : p.blurPassed;
  const model = LENSES[Number(shade)];
  const best = Number(!shade);
  const result = repeatLens(model, HALF_LEVELS, 1);
  const rule = shade ? '左半保持原样，右半的亮度减半。' : '左半留自己的四分之三，混入右半的四分之一。右半也照此办理。';
  const chosen = probeLens(model, guess === 1);
  const revealBench = p.shadeFirst >= 0 || (tried && guess >= 0) || passed;
  const feedback = guess < 0 ? '先选出一组记法。'
    : !chosen.independent ? `试着只把“${knobs[guess][0]}”增加 1。处理后两个读数的变化是 ${pairText(chosen.first.output)}，另一个也跟着动了。`
    : !validPair(answers, ...result.levels) ? (shade
      ? '旋钮选对了。右边的 7 减半后是多少？可以填小数。'
      : '旋钮选对了。底色保持 5，半差从 2 减到 1。最后还要换回左右亮度。') : null;
  return (
    <>
      <Prompt title={shade ? '换一台机器，刚才那组基还方便吗？' : '照片越混越模糊，什么留了下来？'}>
        {shade ? '这次把混光镜头换成半边遮光片。' : '这台镜头把两半的光混在一起。'}{rule}
        {shade ? '先独立选一组记法，算完再看实验。' : '如果同一张图要连续处理很多次，哪组读数能各算各的？'}
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <HalfPhoto label={`输入 · 左右 ${pairText(HALF_LEVELS)}，底色与半差 ${pairText(toTone(HALF_LEVELS))}`} pair={HALF_LEVELS} />
          {!shade && <DirectionFinder />}
          {!shade && <details>
            <summary>换成两组现成的旋钮，逐个验证</summary>
            <ProbeBench shade={false} />
          </details>}
          {shade && revealBench && <ProbeBench shade />}
          {shade && !revealBench && (
            <div className="ds-challenge ds-stack">
              <h2>先在纸上试一试</h2>
              <p>挑一组基，只把第一个读数加 1，另一个不动。想想经过遮光以后，第二个读数会不会也改变。然后交换两者再试。</p>
              <p>两次都互不影响，你就找到了能分开计算的基。</p>
            </div>
          )}
        </div>
        <div className="ds-side ds-stack">
          <h2>哪组只需要各乘一个数？</h2>
          <Choices compact label="选出可以分开计算的基" options={basisNames} value={guess} onChange={i => {
            setTried(false); updateDiscovery(shade ? { shadeGuess: i, shadePassed: false } : { blurGuess: i, blurPassed: false });
          }} />
          <form className="ds-stack" onSubmit={event => {
            event.preventDefault(); setTried(true);
            updateDiscovery(shade
              ? { shadePassed: !feedback, shadeFirst: p.shadeFirst < 0 ? guess : p.shadeFirst }
              : { blurPassed: !feedback });
          }}>
            <div>实际处理这张图一次，最后两半各有多亮？</div>
            <NumberPair labels={['左半亮度', '右半亮度']} value={answers} onChange={v => {
              setTried(false); updateDiscovery(shade
                ? { shadeAnswers: v, shadePassed: false } : { blurAnswers: v, blurPassed: false });
            }} />
            <button className="ds-btn primary" type="submit">检验我的算法</button>
          </form>
          {tried && feedback && <Feedback tone="retry">{feedback}</Feedback>}
          {passed && (
            <>
              <Feedback tone="good">
                {shade ? '左半 3 不变，右半 7 乘 0.5 得 3.5。反过来看，底色从 5 变为 3.25，半差从 2 变为 0.25，两个数都变了。'
                  : '按左右算，左边是 (3 × 3 + 7) ÷ 4 = 4，右边是 (7 × 3 + 3) ÷ 4 = 6。换基后只需把 (5, 2) 变为 (5, 1)，再用 5 减 1 和 5 加 1。'}
              </Feedback>
              {!shade && !p.axes[2] &&
                <Feedback>亮度已经算对。再去“自己找两种能分开算的变化”，记下两条不同的方向，就能验证这组坐标为什么管用。</Feedback>}
              <Trace shade={shade} />
              <p><strong>{shade ? '操作换了，能独立变化的方向也换了。' : '把每个方向单独送进去，找出只会按比例变化的方向。'}</strong>
                这次是{basisNames[best]}。两个方向按 1 和 0.5 缩放，分别是这台机器的两个<strong>特征向量</strong>，缩放倍数叫<strong>特征值</strong>。</p>
              <details>
                <summary>这和矩阵对角化有什么关系？</summary>
                <p>把{shade ? ' (1, 0)、(0, 1)' : ' (1, 1)、(−1, 1)'} 排成矩阵 T 的两列。先用 T 拼成左右亮度，做操作 A，再用逆矩阵读回坐标。</p>
                <MathTex display tex="T^{-1}AT=\begin{pmatrix}1&0\\0&1/2\end{pmatrix}" />
                <p>两个零就来自刚才的实验。只动一个输入，另一个输出没有变化。因为这里是线性操作，任意输入都可以分成这两种实验的叠加。</p>
                <p>若操作不具备一整组独立的特征向量，就不能这样拆开。进阶实验里的剪切正好可以检验这个边界。</p>
              </details>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function MixingLens() { return <LensTask shade={false} />; }
export function ShadeLens() { return <LensTask shade />; }
