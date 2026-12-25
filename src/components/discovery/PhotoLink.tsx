import { useState } from 'react';
import { vecDot } from '../../math/common';
import { DETAIL, PHOTO, SIDES } from '../../math/discovery';
import { validPair } from '../../state/act1Progress';
import { projectPair, RULERS } from '../../math/act1Discovery';
import {
  CHECK_PHOTO, checkEdges, checkPair, checkPeak, checkTank, LINK_MODES, PILOT, PILOT_SCAN, SEND_GOALS, sendPhoto,
} from '../../math/act1Link';
import { useStudyStore } from '../../state/studyStore';
import { Choices, Feedback, Prompt, Row, signed, sumLine, withCell } from './Elements';
import { fmt, NumberPair, pairText, ScanStrip, SignEditor } from './ActOneElements';

function PairResult({ first, second }: { first: number; second: number }) {
  const plan = projectPair(first, second);
  return (
    <div className="ds-challenge ds-stack">
      <div className="ds-cap">拼回的照片 · {plan.a} 份{RULERS[first].name}，{plan.b} 份{RULERS[second].name}</div>
      <Row values={plan.image} />
      <div className="ds-cap">原图减去拼图</div>
      <Row values={plan.residual} tone="error" showSign />
      <div className="ds-evidence">
        <div>误差平方和 <strong>{plan.error}</strong></div>
        <div>条纹读数 · 原图为 4 <strong>{vecDot(plan.image, DETAIL)}</strong></div>
      </div>
      <details>
        <summary>检查这两个结果怎么算</summary>
        <p>平方后相加　{sumLine(plan.residual.map(v => v * v))} = {plan.error}。</p>
        <p>用隔格的模板量拼图　{sumLine(plan.image.map((v, i) => v * DETAIL[i]))} = {vecDot(plan.image, DETAIL)}。</p>
      </details>
    </div>
  );
}

export function SendPair() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [tried, setTried] = useState(false);
  const [first, second] = p.sendRulers;
  const goal = p.sendGoal;
  const plan = first >= 0 && second >= 0 && first !== second ? projectPair(first, second) : null;
  const feedback = checkPair(p.sendRulers, p.sendAnswers, goal);
  const show = tried || (p.sent[goal] && !feedback);
  const choose = (i: number) => {
    setTried(false);
    const slot = p.sendRulers.includes(i) ? p.sendRulers.indexOf(i) : first < 0 ? 0 : 1;
    updateDiscovery({
      sendRulers: withCell(p.sendRulers, slot, p.sendRulers[slot] === i ? -1 : i),
      sendAnswers: withCell(p.sendAnswers, slot, ''),
    });
  };
  const changeGoal = (g: number) => {
    if (g === goal) return;
    setTried(false);
    const saved = projectPair(0, g + 1);
    updateDiscovery({
      sendGoal: g, sendRulers: p.sent[g] ? [0, g + 1] : [...p.sendRulers],
      sendAnswers: p.sent[g] ? [String(saved.a), String(saved.b)] : [...p.sendAnswers],
      ...(p.sent[g] ? { lastSent: g } : {}),
    });
  };
  const complete = p.sent.every(Boolean);
  return (
    <>
      <Prompt title="同一张照片，只准发两个数">
        接收方和你事先约好两张模板，各发一个系数。第一次，对方想看最接近原图的缩略图。第二次，对方要检查条纹。两次都得保住平均亮度，你会发同一对数吗？
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <div className="ds-cap">发送端 · 甲图</div>
          <Row values={PHOTO} />
          <Choices compact label="接收方的任务" options={SEND_GOALS.map((n, i) => n + (p.sent[i] ? ' ✓' : ''))}
            value={goal} onChange={changeGoal} />
          <p><strong>{goal ? '让隔格相减的读数保持为 4。' : '让四格误差的平方和最小。'}</strong>
            {goal ? '只要保住平均和条纹，允许别的细节改变。' : '四格同等重要，先不管条纹能否看清。'}</p>
          <div className="a1-rulers" role="group" aria-label="选两种模板">
            {RULERS.map(({ name, values }, i) => {
              const index = p.sendRulers.indexOf(i);
              return (
                <button type="button" key={name} onClick={() => choose(i)} aria-pressed={index >= 0}>
                  <span>{name}{index >= 0 && <small>第 {index + 1} 把</small>}</span>
                  <span>{values.map((v, j) => <b key={j}>{signed(v)}</b>)}</span>
                </button>
              );
            })}
          </div>
          <p className="ds-small">点已选的模板可取消。选满后点新模板，会替换第二把。</p>
          <form className="ds-stack" onSubmit={e => {
            e.preventDefault(); setTried(true);
            if (!feedback) updateDiscovery({ sent: withCell(p.sent, goal, true), lastSent: goal });
          }}>
            <NumberPair labels={p.sendRulers.map((id, i) => (RULERS[id]?.name ?? '第 ' + (i + 1) + ' 把') + '的份数')}
              value={p.sendAnswers} onChange={v => { setTried(false); updateDiscovery({ sendAnswers: v }); }} />
            <button className="ds-btn primary" type="submit">发送并检查</button>
          </form>
          {show && feedback && <Feedback tone="retry">{feedback}</Feedback>}
          {show && !feedback && <Feedback tone="good">
            {goal ? '条纹保住了，左右半边的平均亮度却变得一样。' : '这是这四把尺子中，误差平方和最小的两把。可接收方还能看见条纹吗？'}
            {!complete && <button className="ds-link" type="button" onClick={() => changeGoal(1 - goal)}>改试“{SEND_GOALS[1 - goal]}” →</button>}
          </Feedback>}
        </div>
        <div className="ds-side ds-stack">
          <h2>接收方能看到什么？</h2>
          {show && plan && p.sendAnswers.every((v, i) => v.trim() && +v === (i ? plan.b : plan.a)) ?
            <PairResult first={first} second={second} /> :
            <p>用两张约好的模板，各乘收到的份数，再逐格相加。选好模板后，先自己算出份数，发送后核对。</p>}
          {complete && (
            <>
              <h2>两次都只发了两个数</h2>
              {SEND_GOALS.map((name, i) => {
                const candidate = projectPair(0, i + 1);
                return <div key={name}>
                  <div className="ds-cap">{name} · {pairText([candidate.a, candidate.b])}</div>
                  <Row values={candidate.image} />
                  <p className="ds-small">误差平方和 {candidate.error}，条纹读数 {vecDot(candidate.image, DETAIL)}。</p>
                </div>;
              })}
              <p>两个数的预算没变。你改了第二把尺子，能保住的细节就变了。这里选的是<strong>留下哪两个方向</strong>，和刚才给同一张缩略图换个记法是两件事。</p>
            </>
          )}
          <details>
            <summary>提示 · 读数如何换成份数？</summary>
            <p>每格乘上对应的正负号再相加。每张模板量自己都得到 4，所以用读数除以 4。四张模板互相量都读到 0，份数可以分别计算。</p>
          </details>
          {complete && <details>
            <summary>为什么第一种方案保证最接近？</summary>
            <p>原图沿四个方向分别有 5、2、1、0 份。每个方向单独贡献的平方和是 4 乘以份数的平方，依次为 100、16、4、0。</p>
            <p>这四个方向两两正交，舍掉几个方向，误差就是它们各自贡献的和。因此在约好的四张模板里，留下贡献最大的两项，损失最小。</p>
          </details>}
        </div>
      </div>
    </>
  );
}

const faults = [
  '先让接收端准确拿到两个数。比较原图和拼图，还缺了什么？',
  '设备只能写入偶数。把每个系数改为最近的偶数，距离相同时向上取。',
  '线路多叠上了 1 份第二种波形。哪一个读数会受影响？',
  '接收端晚看了一格。另有一条标记带与数据同时开始，试用它找回起点。',
];

export function Transmission() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [carrier, setCarrier] = useState(0);
  const goal = p.lastSent < 0 ? 0 : p.lastSent;
  const mode = p.linkMode;
  const result = sendPhoto(goal, mode, p.aligned);
  const names = ['底色', RULERS[goal + 1].name];
  const lost = goal ? '左右明暗差' : '隔格条纹';
  const ruler = carrier ? DETAIL : SIDES;
  const products = result.packet.map((x, i) => x * ruler[i]);
  const verdicts = ['换成更精确的数字格式', '改选发送的两个方向', '把接收窗口再向前移'];
  return (
    <>
      <Prompt title="照片在哪一步变了？">
        照片先变成两个数，线路再把两个数变成四拍。收件人倒过来做，先从四拍取回两个数，再用它们拼图。下面先保证线路无误，查一查原图的差异在哪一步消失了。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <div className="ds-cap">{p.lastSent < 0 ? '示例方案' : '你发出的方案'} · {SEND_GOALS[goal]}</div>
          {p.sent.every(Boolean) &&
            <Choices compact label="切换已发送的方案" options={SEND_GOALS} value={goal}
              onChange={i => updateDiscovery({ lastSent: i })} />}
          <div className="a1-flow"><span>按约定先发{names[0]}，再发{names[1]}</span><strong>{pairText(result.exact)}</strong></div>
          <Choices compact label="一次只改一个条件" options={LINK_MODES} value={mode}
            onChange={i => updateDiscovery({
              linkMode: i, linkTrials: withCell(p.linkTrials, i, true),
            })} />
          <p>{mode === 3 && p.aligned ? '已用标记找回数据的起点。再错开一格，比较两个读数。' : faults[mode]}</p>
          <div className="a1-modulate">
            {[SIDES, DETAIL].map((u, i) => (
              <div key={i}>
                <span>{names[i]} <b>{result.encoded[i]} ×</b></span>
                <Row values={u} tone="basis" showSign />
              </div>
            ))}
            <div><span>逐格相加</span><Row values={result.pulses} tone="signal" showSign /></div>
          </div>
          <p className="ds-small">留意底色。在照片里它配的是四个 +1，在线路上却借用 (−1, −1, 1, 1) 传递。线路里的负号表示信号方向，不能直接当成亮度。前后各补两拍 0。</p>
          {mode === 3 && (
            <div className="ds-challenge ds-stack">
              <ScanStrip label="标记带 · 滑动模板找起点" pixels={PILOT} voltage
                weights={DETAIL} start={result.start} />
              <div className="ds-cap">从第 1 格起，逐格向右得到的读数</div>
              <Row values={PILOT_SCAN.scores} tone="result" showSign />
              <p>最高读数 {PILOT_SCAN.peak} 在第 {PILOT_SCAN.start + 1} 格。当前从第 {result.start + 1} 格接收。</p>
              <button className="ds-btn" type="button" onClick={() => updateDiscovery({ aligned: !p.aligned })}>
                {p.aligned ? '再错开一格' : '按标记的最高分对齐'}
              </button>
              {p.aligned && <Feedback tone="good">起点从第 4 格回到了第 3 格。两个数恢复了吗？再看拼出的照片。</Feedback>}
            </div>
          )}
          <ScanStrip label="数据带 · 框内四格参与计算" pixels={result.wave} voltage start={result.start} weights={ruler} />
          <Choices compact label="选择用哪种波形测量" options={names.map(n => '取回' + n)}
            value={carrier} onChange={setCarrier} />
          <div className="ds-evidence" aria-live="polite">
            <div>乘加　{sumLine(products)} <strong>{vecDot(result.packet, ruler)}</strong></div>
            <div>读数 ÷ 4 <strong>{fmt(result.recovered[carrier])}</strong></div>
          </div>
          <details>
            <summary>为什么两个数叠起来还能分开？</summary>
            <p>每条波形量自己得到 4，量另一条得到 0。对准起点时，第一把尺子只能读到第一个数的 4 倍，第二把同理。错开时，框里的波形变了，这个保证也就失效了。</p>
            <p>这里用四格实数演示正交复用。进阶彩色实验换成每个符号同时带两个分量的 16-QAM。</p>
          </details>
        </div>
        <div className="ds-side ds-stack">
          <h2>跟着同一张照片查误差</h2>
          <div><div className="ds-cap">原图</div><Row values={PHOTO} /></div>
          <div><div className="ds-cap">只保留两个方向 · {pairText(result.exact)}</div><Row values={result.plan.image} /></div>
          <div><div className="ds-cap">接收后 · {pairText(result.recovered)}</div><Row values={result.image} /></div>
          {result.image.some(x => x < 0 || x > 10) && <p className="ds-small">超过 0 到 10 的计算值仍用原数算误差，灰度只显示到边界。</p>}
          <div className="ds-evidence" aria-live="polite">
            <div>选两个方向时舍掉的平方和 <strong>{result.sourceError}</strong></div>
            <div>从发送到接收新增的平方和 <strong>{result.linkError}</strong></div>
            <div>原图和接收图的误差平方和 <strong>{result.totalError}</strong></div>
          </div>
          <details>
            <summary>这两笔误差为什么刚好能相加？</summary>
            <p>原图减去两数拼图，得到的残差在所选的两把尺子上都读到 0。线路只改这两个系数，所以新误差和残差正交。把总误差平方展开，交叉项就为零。</p>
            <Row values={result.plan.residual} tone="error" showSign />
            <p>上面是原先的残差。下面是两数拼图减接收图。</p>
            <Row values={result.plan.image.map((x, i) => x - result.image[i])} tone="signal" showSign />
            <p>对应相乘再相加，得到 {vecDot(result.plan.residual, result.plan.image.map((x, i) => x - result.image[i]))}。换一种截断或非线性处理就要重新检查。</p>
          </details>
          <div className="ds-challenge ds-stack">
            <h2>故障排查 · 已试 {p.linkTrials.filter(Boolean).length} / 4</h2>
            <p>{!p.linkTrials.every(Boolean) ? '依次试过原样、取整、受干扰、错一格，并用标记对齐。' :
              !p.aligned ? '回到“错一格”，用标记带找回正确起点。' : '接收窗口已校准。看看原样传送时还少了什么。'}</p>
            <p>如果线路完全准确，想找回{lost}，仍然只许发两个数，该改哪里？</p>
            <Choices label="怎样找回发送前就舍弃的方向" options={verdicts} value={p.linkVerdict}
              onChange={n => updateDiscovery({ linkVerdict: n })} />
            {p.linkVerdict >= 0 && <Feedback tone={p.linkVerdict === 1 ? 'good' : 'retry'}>
              {p.linkVerdict === 1 ? '对。那一项从没装上线路。要找回它，就得用一个发送名额换回来。' :
                '试一次“原样”。两个数已准确恢复，再对比原图和两数拼图，差异出现在哪一步？'}
            </Feedback>}
          </div>
        </div>
      </div>
    </>
  );
}

export function IndependentCheck() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [error, setError] = useState('');
  const [swapError, setSwapError] = useState('');
  const [peakError, setPeakError] = useState('');
  const reset = { edgePassed: false, swapPassed: false, peakPassed: false, extraPeak: -1 };
  const stage = !p.edgePassed ? 0 : !p.swapPassed ? 1 : 2;
  return (
    <>
      <Prompt title="换成展柜照明，你会怎样验收？">
        四盏灯排成一行，仪表只存两个数。馆员想知道整体亮不亮，还想知道两端是否比中间亮。调光师会把两端和中间的灯光对调。保管员担心任意一盏达到 8。两份记录够用吗？
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <h2>1　替馆员设计测量</h2>
          <div className="ds-cap">试验记录 · 亮度范围 0 到 10</div>
          <Row values={CHECK_PHOTO} />
          <p>第一张模板是四个 +1。设计第二张模板，让两端比中间亮时读到正数。整体一起变亮时，第二个读数要保持不变。</p>
          <SignEditor value={p.edgeSigns} onChange={v => {
            setError(''); setSwapError(''); setPeakError(''); updateDiscovery({ ...reset, edgeSigns: v });
          }} />
          <form className="ds-stack" onSubmit={e => {
            e.preventDefault();
            const msg = checkEdges(p.edgeSigns, p.edgeAnswers);
            setError(msg ?? '');
            if (!msg) updateDiscovery({ edgePassed: true });
          }}>
            <NumberPair labels={['第一张的份数', '第二张的份数']} value={p.edgeAnswers}
              onChange={v => { setError(''); setSwapError(''); setPeakError(''); updateDiscovery({ ...reset, edgeAnswers: v }); }} />
            <button type="submit" className="ds-btn primary">核验两份记录</button>
          </form>
          {error && <Feedback tone="retry">{error}</Feedback>}
          {p.edgePassed && (
            <>
              <Feedback tone="good">四格相加得 20，按你的符号相加得 8。分别除以 4，底色是 5，两端比中间亮出的差值的一半是 2。</Feedback>
              <h2>2　替调光师选基</h2>
              <p>把两端和中间的亮度对调，变成下面的排列。哪组坐标能让两个数各乘一个固定倍数，就完成任意两组亮度的对调？</p>
              <Row values={[3, 7, 7, 3]} />
              <Choices label="对调时的基" options={['两端均值、中间均值', '底色、两端减中间的半差']}
                value={p.swapBasis} onChange={n => {
                  setSwapError(''); setPeakError('');
                  updateDiscovery({ swapBasis: n, swapPassed: false, peakPassed: false, extraPeak: -1 });
                }} />
              <form className="ds-stack" onSubmit={e => {
                e.preventDefault();
                const msg = p.swapBasis !== 1 ? '如果只给两端加 1，对调后这个变化会跑到哪一组？试着找让变化留在自己方向的基。' :
                  !validPair(p.swapAnswers, 5, -2) ? '平均亮度变了吗？对调之后，半差的符号应该怎样变？' : '';
                setSwapError(msg);
                if (!msg) updateDiscovery({ swapPassed: true });
              }}>
                <NumberPair allowSign labels={['对调后第一个数', '对调后第二个数']} value={p.swapAnswers}
                  onChange={v => { setSwapError(''); setPeakError(''); updateDiscovery({
                    swapAnswers: v, swapPassed: false, peakPassed: false, extraPeak: -1,
                  }); }} />
                <button type="submit" className="ds-btn primary">检查对调结果</button>
              </form>
              {swapError && <Feedback tone="retry">{swapError}</Feedback>}
              {p.swapPassed && <Feedback tone="good">底色乘 1，半差乘 −1。负的特征值意味着这个方向会反向。连续对调两次，两个数又回到了原值。</Feedback>}
            </>
          )}
        </div>
        <div className="ds-side ds-stack">
          {stage < 2 ? (
            <>
              <h2>三位委托人，三个问题</h2>
              <ol className="a1-jobs">
                <li aria-current={stage === 0 ? 'step' : undefined}>馆员要分辨哪一种明暗变化？</li>
                <li aria-current={stage === 1 ? 'step' : undefined}>调光师最常做的操作是什么？</li>
                <li>保管员能凭记录排除单灯过亮吗？</li>
              </ol>
              <p>先交给馆员一组能核验的数字，再处理下一位的要求。前面的实验都可以回看。</p>
            </>
          ) : (
            <>
              <h2>3　审查保管员收到的结论</h2>
              <blockquote>“记录为 5 和 2，拼回去最亮只有 7，所以没有灯达到 8。”</blockquote>
              <p>试着推翻这句话。填入另一排 0 到 10 的整数，让仪表<strong>同样存下 5 和 2</strong>，却至少有一盏达到 8。</p>
              <form className="ds-stack" onSubmit={e => {
                e.preventDefault();
                const msg = checkPeak(p.peakRow);
                setPeakError(msg ?? '');
                updateDiscovery({ peakPassed: !msg, firstPeak: p.firstPeak || '(' + p.peakRow.join(', ') + ')' });
              }}>
                <div className="a1-four">
                  {p.peakRow.map((v, i) => (
                    <label key={i}>第 {i + 1} 盏
                      <input required type="number" min="0" max="10" inputMode="numeric" value={v} onChange={e => {
                        setPeakError(''); updateDiscovery({ peakRow: withCell(p.peakRow, i, e.target.value), peakPassed: false, extraPeak: -1 });
                      }} />
                    </label>
                  ))}
                </div>
                <button className="ds-btn primary" type="submit">用我的记录反驳</button>
              </form>
              {peakError && <Feedback tone="retry">{peakError}</Feedback>}
              {p.peakPassed && (
                <>
                  <Row values={p.peakRow.map(Number)} />
                  <Feedback tone="good">两排灯都得到相同的记录，最高亮度却从 7 变成了 {Math.max(...p.peakRow.map(Number))}。凭这两个数，不能保证单灯不过亮。</Feedback>
                  <h3>保管员只问有没有达到 8。最少再记什么？</h3>
                  <Choices label="最少再记什么" options={['把底色多记两位小数', '一个“达到过 8 吗”的是非标记', '每盏灯的完整读数']}
                    value={p.extraPeak} onChange={i => updateDiscovery({ extraPeak: i })} />
                  {p.extraPeak >= 0 && <Feedback tone={p.extraPeak === 1 ? 'good' : 'retry'}>
                    {['两组底色精确相同。多写几位也无法把它们分开。', '一个是非标记就够。如果明天要查哪一盏，还得多留信息。这种阈值判断本身也不是线性投影。', '这样当然能回答。若只关心是或否，还能再省吗？'][p.extraPeak]}
                  </Feedback>}
                </>
              )}
            </>
          )}
          {p.extraPeak === 1 && (
            <div className="ds-challenge ds-stack">
              <h2>留一段给下次的自己</h2>
              <label htmlFor="a1-reflection">下次拿到一组陌生数据，你先问什么，怎样选尺子，又会用什么反例检查它？</label>
              <textarea id="a1-reflection" rows={4} maxLength={1000} value={p.actReflection} onChange={e => updateDiscovery({ actReflection: e.target.value })} />
              <details>
                <summary>写完再对照 · 四次不同的决定</summary>
                <ol className="ds-notes">
                  <li>两种情况差在哪？要找条纹，就沿相差的方向量，保留正负号。</li>
                  <li>数据同样可靠吗？给不稳的格子降权，别忘了也用同一把尺子标定一份。</li>
                  <li>什么操作一做再做？把每个方向单独送进去，看能否各算各的。</li>
                  <li>少存几个数后，哪些问题答不了？试造一对记录相同、结论相反的原始数据。</li>
                </ol>
              </details>
              <p className="ds-small">随输入保存在本机，可在“我的手记”里查看和导出。</p>
            </div>
          )}
        </div>
      </div>
      <TankCheck />
    </>
  );
}

function TankCheck() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [error, setError] = useState('');
  const change = (values: string[]) => {
    setError(''); updateDiscovery({ tank: values, tankPassed: false });
  };
  return (
    <details className="ds-retest ds-rule">
      <summary>隔几天独立复测 · 两个水箱，能照搬底色和半差吗？{p.tankPassed && ' ✓'}</summary>
      <p>两只水箱之间有两根管子。每一轮，左箱把自己水量的四分之一送给右箱，右箱把自己水量的一半送给左箱。两边都按这一轮开始时的水量算，同时交换。</p>
      <form className="ds-stage" onSubmit={e => {
        e.preventDefault();
        const msg = checkTank(p.tank);
        setError(msg ?? '');
        updateDiscovery({
          tankPassed: !msg, firstTank: p.firstTank ||
            `平衡水量 (${p.tank[0]}, ${p.tank[1]})，偏差乘 ${p.tank[2]}，两轮后 (${p.tank[3]}, ${p.tank[4]})。`,
        });
      }}>
        <div className="ds-bench ds-stack">
          <h2>先找不变的分配</h2>
          <p>随便挑一对正整数水量，让两箱交换之后水量都不变。单位是升。</p>
          <NumberPair labels={['平衡时左箱', '平衡时右箱']} value={p.tank.slice(0, 2)}
            onChange={v => change([...v, ...p.tank.slice(2)])} />
          <p>在平衡水量上，左箱少放 1 升，右箱多放 1 升。一轮后，这份偏差变成了原来的几倍？</p>
          <label className="ds-line">用小数写出倍数
            <input type="number" step="any" inputMode="decimal" required value={p.tank[2]}
              onChange={e => change(withCell(p.tank, 2, e.target.value))} />
          </label>
        </div>
        <div className="ds-side ds-stack">
          <h2>再作预测</h2>
          <p>现在从左 16 升、右 32 升开始。两轮之后，两边各有多少升？</p>
          <NumberPair labels={['两轮后左箱', '两轮后右箱']} value={p.tank.slice(3)}
            onChange={v => change([...p.tank.slice(0, 3), ...v])} />
          <button className="ds-btn primary" type="submit">检验水箱预测</button>
          {error && <Feedback tone="retry">{error}</Feedback>}
          {p.tankPassed && (
            <>
              <Feedback tone="good">左右按 2 比 1 分配才平衡。总量 48 升时，平衡点是 (32, 16)，初始偏差是 (−16, 16)。两次各乘 0.25，剩 (−1, 1)。加回去得到 (31, 17)。</Feedback>
              <div className="ds-evidence">
                <div>直接算第一轮 <strong>(28, 20)</strong></div>
                <div>直接算第二轮 <strong>(31, 17)</strong></div>
              </div>
              <p>若照搬照片里的 (1, 1)，一轮就变成 (1.25, 0.75)。所以这次用 (2, 1) 和 (−1, 1) 更好算。两条方向的点积为 −1，并不垂直。</p>
              <p>这时不能直接用两次点积分别除以自测值。可以先用总量确定平衡部分，再相减得到偏差。两部分分开算，任意多轮都能预测。</p>
            </>
          )}
        </div>
      </form>
    </details>
  );
}
