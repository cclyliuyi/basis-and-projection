import { NoiseCheck } from './course/Foundations';
import { useState } from 'react';
import { DETAIL, PHOTO, SIDES } from '../../math/discovery';
import { compareNoise, REVERSED_PAIRS, stripeTest, TEST_STRIPS, TRUST, TRUST_LABELS } from '../../math/act1Discovery';
import { blankPeak, passesThreshold, signalPeak } from '../../state/act1Progress';
import { useStudyStore } from '../../state/studyStore';
import { MathTex } from '../MathTex';
import { Choices, Feedback, Prompt, Row, signed, sumLine, withCell } from './Elements';
import { fmt, ScanStrip, SignEditor } from './ActOneElements';

export function NoisyPixel() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [stage, setStage] = useState(p.noiseGuesses[0] === 0 ? 1 : 0);
  const [trial, setTrial] = useState(9);
  const [weight, setWeight] = useState(Math.max(0, p.noiseGuesses[stage]));
  const lastError = stage ? 3 : 1;
  const models = TRUST.map(q => compareNoise(lastError, q));
  const model = models[weight];
  const row = model.trials[trial];
  const answered = p.noiseGuesses[stage] !== -1;
  const bestIndex = stage ? 2 : 0;
  const passed = p.noiseGuesses[stage] === bestIndex;
  const comparing = answered && p.noiseGuesses[stage] !== weight;
  const switchStage = (i: number) => {
    setStage(i); setWeight(Math.max(0, p.noiseGuesses[i]));
  };

  return (
    <>
      <Prompt title="第 4 格常常读错，还该信它吗？">
        先用一张已知答案的校准片。底色是 5，上面刚好印了 1 份条纹。相机每次读数都可能偏高或偏低。你的任务是让测出的份数长期尽量接近 1。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <Choices compact label="传感器状态" value={stage} options={['四格一样准', '第 4 格误差变大']} onChange={switchStage} />
          <div><div className="ds-cap">真实亮度 · 底色 5 加 1 份条纹</div><Row values={model.signal} /></div>
          <div><div className="ds-cap">这一次的读数偏差</div><Row values={row.noise} tone="error" showSign /></div>
          <div><div className="ds-cap">相机实际读到</div><Row values={row.sample} /></div>
          <div className="ds-rule">
            <label className="ds-line" htmlFor="a1-trial">看看另一次测量 <strong>{trial + 1} / 16</strong></label>
            <input id="a1-trial" aria-label="看看另一次测量" type="range" min="0" max="15" value={trial} onChange={e => setTrial(+e.target.value)} />
            <div className="ds-line" aria-live="polite">
              <span>第 4 格{TRUST_LABELS[weight]}，估计有</span><b className="ds-blue">{fmt(row.estimate)} 份</b>
            </div>
          </div>
          <details>
            <summary>这一次怎样算出 {fmt(row.estimate)} 份？</summary>
            <p>先把已知的底色 5 扣掉，然后照常乘条纹模板。第 4 项只计入你选的比例。</p>
            <Row values={row.sample.map(x => x - 5)} tone="signal" showSign />
            <div><div className="ds-cap">原条纹模板</div><Row values={DETAIL} tone="basis" showSign /></div>
            <div><div className="ds-cap">扣底色、乘模板、按票数计入</div>
              <div className="ds-equation">{sumLine(row.terms.map(v => +v.toFixed(3)))} ≈ {fmt(row.reading)}</div>
            </div>
            <p>这次的加权读数约为 {fmt(row.reading)}。计分时，前三格各算 1 票，第 4 格算 {['1', '1/3', '1/9', '0'][weight]} 票。一份完整条纹按同一规则量自己，得到 {fmt(model.self)}。</p>
            <div className="ds-equation">{fmt(row.reading)} ÷ {fmt(model.self)} ≈ {fmt(row.estimate)}</div>
            <p className="ds-small">显示值经过舍入。权重只用一次，分母是原模板各项的平方乘各自权重再相加。</p>
          </details>
        </div>
        <div className="ds-side ds-stack">
          <h2>{stage ? '只让第 4 格变得更吵' : '先看同样可靠的四格'}</h2>
          <p>前三格各自可能多读 1 或少读 1，最后一格可能多读 {lastError} 或少读 {lastError}。每一格都像各抛一次硬币，猜中前一格的正负，也不能预知后一格。两格有 2 × 2 种组合，四格就有 2 × 2 × 2 × 2 = 16 种，每种机会一样。</p>
          <h3>其余各算一票。给第 4 格多少分量？</h3>
          <Choices compact label="第 4 格的权重" value={weight} options={TRUST_LABELS} onChange={setWeight} />
          <p className="ds-small">每次把估计份数减 1，再平方。16 次取平均，越小越好。</p>
          <button className="ds-btn primary" type="button" onClick={() => updateDiscovery({
            noiseGuesses: withCell(p.noiseGuesses, stage, weight),
            noiseFirst: p.noiseFirst[stage] === -1 ? withCell(p.noiseFirst, stage, weight) : p.noiseFirst,
          })}>{answered ? '用这个权重再比一次' : '选好后比较 16 种情况'}</button>
          {answered && (
            <>
              <div className="a1-bars" aria-label="四种选法的平均平方误差">
                <p className="ds-small">平均平方误差 · 蓝色为上次提交</p>
                {models.map((m, i) => (
                  <div key={i} className={i === p.noiseGuesses[stage] ? 'chosen' : ''}>
                    <span>{TRUST_LABELS[i]}</span>
                    <span className="a1-track"><span style={{ width: `${m.mse * 100}%` }} /></span>
                    <strong>{m.mse.toFixed(4)}</strong>
                  </div>
                ))}
              </div>
              <Feedback tone={comparing ? 'info' : passed ? 'good' : 'retry'}>
                {comparing ? `你现在选了“${TRUST_LABELS[weight]}”。单次估计已更新，点“再比一次”提交新选择。` : passed ? stage
                  ? '误差幅度变成 3 倍，平方后是 9 倍。把它的权重降为 1/9，仍能利用这一格。完全放弃它，平均误差反而稍大。'
                  : '一样可靠时，四格都算一整票。这样既能收集条纹信号，也能让各格的随机偏差部分抵消。'
                  : '蓝色标出你上次的选择。先比较它和完全忽略第 4 格的情况。多用一份有误差的证据，什么时候反而有帮助？'}
              </Feedback>
              {passed && p.noiseGuesses[1 - stage] !== (stage ? 0 : 2) && (
                <button type="button" className="ds-link" onClick={() => switchStage(1 - stage)}>
                  {stage ? '对照四格一样准时的结果' : '让第 4 格的误差增大到三倍'} →
                </button>
              )}
              {p.noiseGuesses[0] === 0 && p.noiseGuesses[1] === 2 &&
                <><NoiseCheck /><p>这里改的是每格的可信程度，估计会跟着变。下一步只把同一张图换一种记法，试试看图本身会不会变。</p></>}
              <details>
                <summary>逐次核对这 16 个结果</summary>
                <p>用当前选择的“{TRUST_LABELS[weight]}”计算。点任意一行可回到对应的相机读数。</p>
                <div className="a1-trials">
                  <div><span>各格偏差</span><span>估计份数</span><span>平方误差</span></div>
                  {model.trials.map((entry, i) => (
                    <button key={i} type="button" aria-pressed={i === trial} onClick={() => setTrial(i)}>
                      <span>{entry.noise.map(signed).join(' ')}</span><span>{fmt(entry.estimate)}</span><span>{fmt(entry.error)}</span>
                    </button>
                  ))}
                </div>
                <p>最后一列合计除以 16，得到 {model.mse.toFixed(4)}。每行显示值做了舍入。</p>
              </details>
              <details>
                <summary>为什么按误差的平方来定权重？</summary>
                <p>若第 4 格的误差幅度为 a，权重为 q，读数里前三项各有 1 份方差，最后一项贡献 a²q²。独立且均值为零，方差相加。再除以票数的平方。</p>
                <MathTex display tex="\mathrm{MSE}(q)=\frac{3+a^2q^2}{(3+q)^2}" />
                <p>对 q 求导，符号由 a²q − 1 决定，所以最小值在 q = 1/a²。若读数误差之间有关联，还要考虑协方差。进阶实验会处理这个情形。</p>
              </details>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function FindStripes() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [checked, setChecked] = useState(p.stripesPassed);
  const [hint, setHint] = useState(false);
  const [showOld, setShowOld] = useState(false);
  const result = stripeTest(p.stripeSigns);
  const current = p.stripeSigns;
  const need = result.left || result.right
    ? `如果只把${result.left ? '左' : '右'}半边两格都加亮 1，你的读数就会变化 ${signed(result.left || result.right)}。同一对里，加减号怎样配才能抵消？`
    : result.a === result.b
      ? '每一对都能抵消底色了。可两对的明暗变化也互相抵消了。试着让它们朝同一方向计分。'
      : '已经能分清两张图，但方向反了。怎样让每对里的第二格越亮，读数就越大？';
  return (
    <>
      <Prompt title="条纹反了，相机能看出来吗？">
        照片甲是 (2, 4, 6, 8)。把左两格、右两格各自交换一次，得到照片丙。现在要检查印刷方向，分清每一对里是先暗后亮，还是先亮后暗。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          {[PHOTO, REVERSED_PAIRS].map((pixels, i) => (
            <div key={i}>
              <div className="ds-cap"><span>照片{i ? '丙' : '甲'}</span>{p.stripeGuess !== -1 && <span>平均 5　左右读数 8</span>}</div>
              <Row values={pixels} />
            </div>
          ))}
          {p.stripeGuess < 0 ? (
            <div className="ds-rule">
              <div className="ds-cap ds-amber">左右模板 · 右两格的和减去左两格的和</div>
              <Row values={SIDES} tone="basis" showSign />
            </div>
          ) : (
            <>
              <SignEditor value={current} onChange={stripeSigns => {
                setChecked(false); updateDiscovery({ stripeSigns, stripesPassed: false });
              }} />
              <div className="ds-evidence" aria-live="polite">
                {[PHOTO, REVERSED_PAIRS].map((pixels, i) => (
                  <div key={i}>
                    <span>{i ? '丙' : '甲'}　{sumLine(pixels.map((v, j) => v * current[j]))}</span>
                    <strong className="ds-blue">{i ? result.b : result.a}</strong>
                  </div>
                ))}
              </div>
              <button type="button" className="ds-btn primary" onClick={() => {
                setChecked(true); updateDiscovery({ stripesPassed: result.valid });
              }}>检验这把尺子</button>
              {checked && !p.stripesPassed && <Feedback tone="retry">{need}</Feedback>}
            </>
          )}
        </div>
        <div className="ds-side ds-stack">
          {p.stripeGuess < 0 ? (
            <>
              <h2>先用旧尺子心算一次</h2>
              <p>两张图的平均数都是 5。再比一比，哪张图的左右读数大？</p>
              <Choices label="比较旧尺子的读数" options={['甲更大', '一样大', '丙更大']} value={-1}
                onChange={stripeGuess => updateDiscovery({ stripeGuess })} />
            </>
          ) : (
            <>
              <Feedback tone={p.stripeGuess === 1 ? 'good' : 'info'}>
                {p.stripeGuess === 1 ? '你发现了盲点。' : '两对数字各自交换，和都没有变。'}
                两次都是 14 − 6 = 8。接收端都拼成了 3、3、7、7。
              </Feedback>
              <h2>换成你设计的尺子</h2>
              <p>改动图下的加减号。希望甲读正数，丙读负数。只要同一对里的两格一起变亮，读数就不该变。</p>
              {p.stripesPassed ? (
                <>
                  <Feedback tone="good">
                    甲读到 4，丙读到 −4。你把两对里的“第二格减第一格”加在了一起。用底色和左右模板没拼回去的那排残差，今天正好是你要找的形状。
                  </Feedback>
                  <div><div className="ds-cap">把两图相减 · 甲减丙</div><Row values={PHOTO.map((v, i) => v - REVERSED_PAIRS[i])} tone="error" showSign /></div>
                  <p><strong>想分清两种情况，先看它们差在哪里。</strong>把这排差值除以 2，就是刚才的模板。下一步，试着在长纸带上找到它。</p>
                </>
              ) : (
                <>
                  <button type="button" className="ds-link" onClick={() => setHint(!hint)}>{hint ? '收起提示' : '卡住了，给我一点线索'}</button>
                  {hint && <p>第一对里，甲的第二格比第一格亮 2，丙却暗 2。要读出这个差，该给哪一格负号？再把同样的办法用到第二对。</p>}
                </>
              )}
              <button type="button" className="ds-link" aria-expanded={showOld} onClick={() => setShowOld(!showOld)}>
                {showOld ? '收起旧尺子' : '回看旧尺子'}
              </button>
              {showOld && (
                <div className="ds-stack">
                  <Row values={SIDES} tone="basis" showSign />
                  <div className="ds-evidence">
                    <div>甲　−2 − 4 + 6 + 8 <strong>8</strong></div>
                    <div>丙　−4 − 2 + 8 + 6 <strong>8</strong></div>
                  </div>
                  <p>交换同一对里的两格，加减号完全一样。两格怎样交换都不会改变总分。</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function SlidingMark() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [blank, setBlank] = useState(false);
  const [tried, setTried] = useState(false);
  const [gateTried, setGateTried] = useState(p.thresholdPassed);
  const strip = TEST_STRIPS[blank ? 1 : 0];
  const scan = blank ? blankPeak : signalPeak;
  const start = p.scanStart;
  const score = scan.scores[start];
  const move = (i: number) => { setTried(false); updateDiscovery({ scanStart: i }); };

  return (
    <>
      <Prompt title="标记从第几格开始？">
        印刷机用“暗、亮、暗、亮”标记起点。向右移动四格尺子，每次只看框内的数。哪里读到的正数最大？
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          {p.peakFound && <Choices compact label="切换校准纸带" options={['印过标记', '没印标记']} value={Number(blank)}
            onChange={i => setBlank(Boolean(i))} />}
          <ScanStrip pixels={strip} start={start} weights={DETAIL} label="纸带上的格号与亮度" />
          <div>
            <label className="ds-line" htmlFor="a1-start">从第 {start + 1} 格开始 <b className="ds-blue">读数 {score}</b></label>
            <input id="a1-start" aria-label="纸带上的起始格" type="range" min="0" max={scan.scores.length - 1} value={start}
              onChange={e => move(+e.target.value)} />
            <div className="ds-equation" aria-live="polite">{sumLine(DETAIL.map((v, i) => v * strip[start + i]))} = {score}</div>
          </div>
          <div className="ds-rule">
            <div className="ds-cap">点格号也能移动尺子</div>
            <div className="a1-scores">
              {scan.scores.map((v, i) => (
                <button type="button" key={i} aria-pressed={start === i} onClick={() => move(i)}
                  aria-label={`从第 ${i + 1} 格开始测量`}>
                  <small>{i + 1}</small>
                  <b>{p.peakFound || tried || start === i ? v : '·'}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="ds-side ds-stack">
          {!p.peakFound ? (
            <>
              <h2>把窗框对到哪里？</h2>
              <p>两对都先暗后亮，两个差会同向相加。往两边各试一格，看看哪一次最强。</p>
              <button className="ds-btn primary" type="button" onClick={() => {
                setTried(true);
                updateDiscovery({ firstStart: p.firstStart < 0 ? start : p.firstStart, peakFound: score === scan.peak });
              }}>我选第 {start + 1} 格</button>
              {tried && <Feedback tone="retry">
                {score < 0 ? '负号大，说明条纹的方向反了。' : '还有一个位置能让两对差值加出更大的正数。'}看七个起点的读数，重新选一次。
              </Feedback>}
            </>
          ) : (
            <>
              <Feedback tone="good">有标记的纸带从第 4 格起，−3 + 7 − 3 + 7 = 8。一次次移动并做点积，得到的这一排读数叫<strong>滑动相关</strong>。</Feedback>
              <h2>没印标记，也会有最高分吗？</h2>
              <p>第二条是只带有底纹的纸带。切过去看一眼。把报警线调到一个数，让第一条报警，第二条保持安静。</p>
              <label htmlFor="a1-threshold" className="ds-line">读数达到多少就报警 <b>{p.threshold}</b></label>
              <input id="a1-threshold" aria-label="读数达到多少就报警" type="range" min="1" max="10" value={p.threshold} onChange={e => {
                setGateTried(false); updateDiscovery({ threshold: +e.target.value, thresholdPassed: false });
              }} />
              <div className="ds-evidence" aria-live="polite">
                {[signalPeak, blankPeak].map((s, i) => (
                  <div key={i}>{i ? '没印标记' : '印过标记'} · 峰值 {s.peak}
                    <strong className={(s.peak >= p.threshold) === (i === 0) ? 'ds-green' : 'ds-red'}>{s.peak >= p.threshold ? '报警' : '安静'}</strong>
                  </div>
                ))}
              </div>
              <button type="button" className="ds-btn primary" onClick={() => {
                setGateTried(true); updateDiscovery({ thresholdPassed: passesThreshold(p.threshold) });
              }}>检验报警线</button>
              {gateTried && <Feedback tone={p.thresholdPassed ? 'good' : 'retry'}>
                {p.thresholdPassed
                  ? '这两条样带分开了。峰值告诉你哪里最像，报警线决定是否报告。换一批底纹，还得检查误报和漏报。'
                  : p.threshold <= blankPeak.peak ? '底纹也触发了报警。把线调高一点。' : '连真正的标记也错过了。试着降低一点。'}
              </Feedback>}
            </>
          )}
        </div>
      </div>
    </>
  );
}
