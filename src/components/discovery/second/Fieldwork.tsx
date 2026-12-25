import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { ArrowRight } from 'lucide-react';
import { cAbs } from '../../../math/common';
import { measure } from '../../../math/discovery';
import {
  BASIS_NAMES, compareProbes, compressStrip, KILN, kilnReading, REAL_LABELS, RELAY_STATES,
  relayExperiment, SENSOR_NAMES, SENSOR_SIGNALS,
} from '../../../math/act2Transfer';
import { right, same, sameNumeric } from '../../../math/shiftDiscovery';
import { kilnSolved, KILN_WEIGHTS, probeDegrees, SYMMETRY_REVIEW } from '../../../state/act2Progress';
import { Choices, Feedback, Row, signed, withCell } from '../Elements';
import { fmt, NumberPair } from '../ActOneElements';
import { Cols, Lesson, Series, Slider, useLesson, zText } from './Bench';
import { LampRetest } from './LampRetest';

export function Compare() {
  const [p, set] = useLesson();
  const i = p.stripIndex, basis = p.stripChoices[i];
  const data = SENSOR_SIGNALS[i];
  const both = [compressStrip(i, 0), compressStrip(i, 1)];
  const best = +(both[1].error < both[0].error);
  const trial = both[basis];
  const done = same(p.stripChoices, [1, 0]);
  return (
    <Lesson title="八盏灯，只准送出三个数"
      intro="第二幕综合实验。你负责远程巡检。两条灯带都只装了八个亮度计，一条沿着直走廊，一条围成环。收发两端约定只传三个固定方向的读数，怎样让对方看到尽量接近原样的灯光？"
      bench={<>
        <Choices compact label="巡检哪条灯带" options={SENSOR_NAMES} value={i} onChange={stripIndex => set({ stripIndex })} />
        <div className="a2-tight"><div className="ds-cap">按位置记录的八个亮度</div><Row values={data} /></div>
        <Series x={[...data, data[0]]} y={trial ? [...trial.reconstruction, trial.reconstruction[0]] : undefined}
          legend={['原图 · 末尾试接首格', trial ? '重建' : undefined]} seam={8} limits={[0, 10]} />
        <div className="ds-line">首尾相接时，跨缝的变化<strong>{signed(data[0] - data[7])}</strong></div>
        {trial && <>
          <div><div className="ds-cap">选择的三个实坐标 · 都用单位长度的模板</div>
            <div className="ds-headings a2-three">{REAL_LABELS[basis].slice(0, 3).map(v => <span key={v}>{v}</span>)}</div>
            <Cols entries={trial.sent.map(v => fmt(v))} />
          </div>
          <div className="ds-evidence">
            <div className="ds-cap">同一条灯带<span>误差平方和</span></div>
            {both.map((b, j) => <div key={j}>{BASIS_NAMES[j]}<strong className={j === best ? 'ds-green' : ''}>{fmt(b.error)}</strong></div>)}
          </div>
        </>}
      </>}>
      <h2>先预测，再验收两条灯带</h2>
      <p>首尾相接方案保留底色和一圈的两个影子。镜像方案保留底色和前两支余弦。这里位置事先约好，不能看过数据再挑最大的项。</p>
      <Choices label="发送哪三个方向" options={BASIS_NAMES} value={basis}
        onChange={v => set({ stripChoices: withCell(p.stripChoices, i, v),
          firstStrip: p.firstStrip[i] < 0 ? withCell(p.firstStrip, i, v) : p.firstStrip,
          relayStrip: i, relayBasis: v })} />
      {trial && <>
        <Feedback tone={basis === best ? 'good' : 'retry'}>
          {i === 0 ? '直线数据每格只增加 1，首尾相接突然下降 7。镜像能把更多信息集中在前几支余弦里。' :
            '环上最后一盏到第一盏的变化和邻近几段相仿，亮度又接近一整圈的正弦。'}
          {basis === best ? ' 这组在三个名额下误差较小。' : ' 看看另一组能少丢多少，调整你的选择。'}
        </Feedback>
        {!done && <button type="button" className="ds-btn" onClick={() => set({ stripIndex: 1 - i })}>再验{SENSOR_NAMES[1 - i]}</button>}
      </>}
      {done && <Feedback tone="good">两个方案都验过了。下一步会带上你最后选的三个数。记下这里已有的误差，修好传输后再比较。</Feedback>}
      <details><summary>为什么第一个数大于最大亮度？</summary>
        <p>八格常数模板调到单位长度后，每格是 1/√8，所以第一项是总和除以 √8。重建时又乘一次 1/√8，每格刚好分到平均亮度。</p>
        <p>判断边界只能帮我们提出猜想。是不是更省，还要在同一预算、同一误差标准下重建检验。</p>
      </details>
    </Lesson>
  );
}

function Matrix({ values }: { values: number[][] }) {
  return (
    <div className="a2-matrix" aria-label="频域通道矩阵各项的大小">
      <small>收＼发</small>{values.map((_, i) => <small key={i}>k{i}</small>)}
      {values.map((row, j) => <div key={j}>
        <small>k{j}</small>
        {row.map((v, i) => <b key={i} style={{ backgroundColor: `rgba(${i === j ? '10,127,92' : '196,62,36'},${v < 1e-7 ? .03 : .16 + .68 * Math.min(1, v)})`,
          color: v > .65 ? 'white' : i === j ? '#08553f' : v < 1e-7 ? '#7c8592' : '#752808' }}>{fmt(v, 2)}</b>)}
      </div>)}
    </div>
  );
}

const records = ['普通回声', '记录乙', '记录丙'];
const actions = ['再补一格前缀', '校准收发频率', '把底色改送 k0'];

export function Relay() {
  const [p, set] = useLesson();
  const [checked, report] = useState(false);
  const { relayMode: mode, relayLength: cp, relayFix: fix } = p;
  const r = relayExperiment(p.relayStrip, p.relayBasis, cp, mode, fix);
  const switchMode = (relayMode: number) => {
    set({ relayMode, relayFix: -1, relayLength: relayMode ? 2 : 0 });
    report(false);
  };
  const minimum = mode === 2 ? 1 : 2;
  const ok = r.matches && (mode !== 0 || cp === minimum);
  const done = p.relayDone.every(Boolean);
  const next = p.relayDone.indexOf(false);
  return (
    <Lesson title="三个数过了回声通道，为什么还原不出来？"
      intro="把压缩后的三个实数分别放到三个载波上，第四个留作备用。先在普通回声中找到最短前缀，再处理另外两种故障。验收标准是收回原封不动的三个数。"
      bench={<>
        <Choices compact label="选择传输条件" value={mode} options={RELAY_STATES.map((s, k) => p.relayDone[k] ? '✓ ' + s : records[k])} onChange={switchMode} />
        <details>
          <summary>{SENSOR_NAMES[p.relayStrip]} · {BASIS_NAMES[p.relayBasis]}，可换</summary>
          <Choices compact label="待传灯带" options={SENSOR_NAMES} value={p.relayStrip} onChange={relayStrip => { report(false); set({ relayStrip }); }} />
          <Choices compact label="发送时的基" options={BASIS_NAMES} value={p.relayBasis} onChange={relayBasis => { report(false); set({ relayBasis }); }} />
          <p>这三项是要发送的数据。即使它们来自余弦压缩，传输时仍可以分别放在傅里叶载波上。</p>
        </details>
        <div>
          <div className="ds-cap">发出 · 底色放在 k{r.carriers[0]}</div>
          <Cols entries={r.source.sent.map(v => fmt(v))} />
        </div>
        <div>
          <div className="ds-cap">按各自乘数相除后 · 顺序同上</div>
          <Cols entries={r.recovered.map(v => v ? zText(v, 3) : '无法相除')} tone={r.matches ? 'green' : 'red'} />
        </div>
        <Slider label="循环前缀长度" value={cp} max={3} onChange={relayLength => { report(false); set({ relayLength }); }} />
        <div>
          <div className="ds-cap">每列只发一个 1，哪几行收到？<span>串扰能量 {fmt(100 * r.leakage, 2)}%</span></div>
          <Matrix values={r.matrix} />
          <p className="ds-small">绿格是本路，红格是串到别路的量。{r.previous ? '上一块还会干扰开头，表中没有计入这部分。' : '上一块已隔开。'}</p>
        </div>
        <details><summary>展开这一次收发的计算</summary>
          <p>发到载波 {r.carriers.join('、')}，其余填零。用四格逆 DFT 得到复数样本，复制末尾 {cp} 格，加在前面。</p>
          <p className="ds-equation">{r.samples.map(v => zText(v, 3)).join('，')}</p>
          <p>回声权重为 {mode === 2 ? '(½, ½)' : '(½, ¼, ¼)'}。{mode === 1 && fix !== 1 && '另有四分之一个载波间隔的频偏。'}丢掉前缀再做 DFT，四个读数是</p>
          <p className="ds-equation">{r.freq.map(v => zText(v, 3)).join('，')}</p>
          <p>根据回声单独计算的四个乘数为 {r.gains.map(v => zText(v)).join('，')}。k2 的乘数大小是 {fmt(cAbs(r.gains[2]))}。</p>
          <Series x={r.source.reconstruction} y={r.image} legend={['发送前的近似图', '实际接收图']} />
          <p>仅为显示，丢失项填 0，收到复数时只画实部。验收会核对实部与虚部。矩阵显示各项的模，串扰比例是非对角项平方和占全部平方和的比例。</p>
        </details>
      </>}>
      <h2>{['让前缀尽可能短', '记录乙中，一个数去了几路？', '记录丙中，四条路都有回应吗？'][mode]}</h2>
      <p>{[
        '普通回声会迟到一格、两格。先只看表里的一列。假设那一路发 1，其他路静音，哪一行应该收到？改变前缀，看红格能否消失。',
        '先别动修法。和普通回声一样，上一块已隔开时，沿着一列往下看。还有几行读到非零的数？做一次只改变前缀的试验，再决定修哪里。',
        '同样只发一个 1。逐列找，有没有哪一路发 1 和发 0 的结果完全一样？先说出你凭什么知道，再选修法。',
      ][mode]}</p>
      {mode !== 0 && <details key={mode}><summary>看不出故障时，再读这条线索</summary>
        <p>{mode === 1 ? '收发双方相差了四分之一个载波间隔。现在一把尺能同时量到几路？' : '当前格和上一格各占一半。试着把交替的 +1、−1 送进去。'}</p>
      </details>}
      {mode !== 0 && <Choices label="选择修法" value={fix} options={actions} onChange={v => {
        report(false); set({ relayFix: v, relayLength: v === 0 ? Math.min(3, cp + 1) : cp });
      }} />}
      <div className="ds-evidence">
        <div>发送前的近似误差<strong>{fmt(r.source.error)}</strong></div>
        <div>收到的图与发送前近似图之差<strong>{fmt(r.deliveryError)}</strong></div>
        <div>收到的图与八盏灯原图之差<strong>{fmt(r.error)}</strong></div>
        <p className="ds-small">三项都用逐格误差的平方和。</p>
      </div>
      <button type="button" className="ds-btn primary" onClick={() => {
        report(true); if (ok) set({ relayDone: withCell(p.relayDone, mode, true) });
      }}>验收三个数</button>
      {checked && <Feedback tone={ok ? 'good' : 'retry'}>
        {ok ? ['刚好隔开上一块，三个数分开了。', '频率对齐，载波又彼此正交。', '抹掉的仍是 k2。改用 k0 重新发送后，底色找回来了。'][mode]
          : r.previous ? '前缀还没有挡住上一块的尾巴。'
            : r.lost ? 'k2 收到 0，与当初发的数无关。找一条空着且乘数不为零的路重新发。'
              : !r.matches ? '红格仍然存在。加长前缀只能隔开回声，无法对准两个不同的频率。'
                : '三个数对了。再少传一格，检查是否仍能对上。'}
      </Feedback>}
      {checked && ok && next >= 0 && <button type="button" className="ds-btn" onClick={() => switchMode(next)}>去试{records[next]} <ArrowRight size={16} /></button>}
      {done && <>
        <h2 className="ds-rule">为什么传对了，原图还有误差？</h2>
        <Choices label="诊断剩余误差" options={['前缀总是不够长', '发送前只保留了三个方向', '傅里叶变换本身会丢掉细节']} value={p.relayDiagnosis} onChange={relayDiagnosis => set({ relayDiagnosis })} />
        {p.relayDiagnosis >= 0 && <Feedback tone={p.relayDiagnosis === 1 ? 'good' : 'retry'}>{p.relayDiagnosis === 1 ?
          '压缩负责决定留下什么，传输负责把留下的数送到。两步的目的不同，可以各选各的基。' :
          '如果三个数都对上，传输这一步已经完成任务。回到第一步，查看只传三项时的误差。'}</Feedback>}
      </>}
    </Lesson>
  );
}

function KilnDiagram({ values = KILN }: { values?: number[] }) {
  return (
    <svg className="a2-ring a2-kiln" viewBox="-150 -130 300 260" role="img" aria-label="八个测温点从正右方起每隔 45 度逆时针排开">
      <circle r="92" fill="none" stroke="#f7e8d3" strokeWidth="26" />
      <circle r="92" fill="none" stroke="#cca25d" strokeDasharray="4 4" />
      {values.map((v, i) => {
        const a = i * Math.PI / 4;
        return <g key={i} textAnchor="middle" transform={`translate(${92 * Math.cos(a)},${-92 * Math.sin(a)})`}>
          <circle r="14" fill={v === 8 ? '#9b4a09' : v === 4 ? '#2352b2' : '#586a81'} />
          <text y="5" fill="white" fontWeight={700}>{v}</text>
          <text x={31 * Math.cos(a)} y={4 - 26 * Math.sin(a)} fill="var(--ds-muted)">{i * 45}°</text>
        </g>;
      })}
      <circle r="41" fill="#f6f8fc" />
      <text textAnchor="middle" y="5" fill="var(--ds-muted)">环形窑</text>
    </svg>
  );
}

// 展开圆周，先看全部八个采样点，再放大相邻点之间的空白。
function ProbeCurve({ order, angle, zoom }: { order: number; angle: number; zoom: boolean }) {
  const end = zoom ? 45 : 360;
  const X = (a: number) => 24 + a / end * 344;
  const Y = (v: number) => 16 + (8 - v) * 23;
  const ticks = zoom ? [0, 11.25, 22.5, 33.75, 45] : [0, 90, 180, 270, 360];
  const curve = (m: number) => Array.from({ length: 361 }, (_, i) => {
    const a = i * end / 360;
    return `${X(a)},${Y(kilnReading(m, a))}`;
  }).join(' ');
  return (
    <figure className="a2-series">
      <figcaption className="ds-legend">
        <span className="ds-blue">两圈</span><span className="ds-green">{order} 圈</span>
        <b>{zoom ? '竖线是新探头' : '圆点是原测量'}</b>
      </figcaption>
      <svg viewBox="0 0 391 143" role="img" aria-label={zoom ? `放大前 45 度，新增探头位于 ${angle} 度` : `两圈和 ${order} 圈的连续曲线与原来八个测温点`}>
        {[4, 6, 8].map(v => <g key={v}><path d={`M24 ${Y(v)} H368`} stroke="#c9d7ea" />
          <text x="5" y={Y(v) + 4} fill="#54657c">{v}</text></g>)}
        {ticks.map(a => <text key={a} x={X(a)} y="132" textAnchor="middle" fill="#54657c">{a}°</text>)}
        <polyline points={curve(2)} fill="none" stroke="var(--ds-blue)" strokeWidth={3} />
        <polyline points={curve(order)} fill="none" stroke="var(--ds-green)" strokeWidth={2.3} strokeDasharray={zoom ? '6 3' : '4 1.5'} />
        {Array.from({ length: end / 45 + 1 }, (_, i) => <circle key={i}
          cx={X(i * 45)} cy={Y(KILN[i % 8])} r="4.5" fill="white" stroke="var(--ds-blue)" strokeWidth="2" />)}
        {zoom && <>
          <path d={`M${X(angle)} 5 V116`} stroke="var(--ds-amber)" strokeWidth="2" />
          {[2, order].map((m, i) => <circle key={m} cx={X(angle)} cy={Y(kilnReading(m, angle))}
            r={i ? 4 : 6} fill={i ? 'var(--ds-green)' : 'var(--ds-blue)'} stroke="white" />)}
        </>}
      </svg>
    </figure>
  );
}

function Probe() {
  const [p, set] = useLesson();
  const [checked, report] = useState(false);
  const [zoom, magnify] = useState(true);
  const angle = probeDegrees(p.probeTick);
  const trial = compareProbes(p.aliasM, angle);
  return (
    <section className="ds-challenge ds-stack">
      <h2>审查一份 AI 报告</h2>
      <blockquote>“八个测温点精确符合两圈的余弦，所以整座窑只有两个热峰。”</blockquote>
      <p>先试着推翻它。保留底色 6、振幅 2，另造一条 <MathTex tex="6 + 2\cos(m\phi)" />。能不能让 m 比 2 大，八个测温点仍然逐个吻合？</p>
      <div className="ds-stage a2-stage">
        <div className="ds-bench ds-stack">
          <Slider label="你造的圈数 m" min={3} max={18} value={p.aliasM} onChange={aliasM => {
            report(false); set({ aliasM, probePassed: false });
          }} />
          <div className="a2-tight">
            <div className="ds-cap">原来八点 · 两圈的预测</div><Row values={KILN} tone="signal" />
            <div className="ds-cap ds-rule">同样的位置 · {p.aliasM} 圈的预测</div>
            <Row values={trial.data.map(v => +v.toFixed(1))} tone={trial.aliases ? 'result' : 'error'} />
          </div>
          <ProbeCurve order={p.aliasM} angle={angle} zoom={trial.aliases && zoom} />
          {trial.aliases ? <>
            <Choices label="查看补测范围" compact options={['展开一整圈', '只看前 45°']} value={+zoom} onChange={v => magnify(Boolean(v))} />
            <Feedback tone="good">找到了！原来的八点无法区分 2 圈与 {p.aliasM} 圈。这种现象叫混叠。现在只准再测一个位置。</Feedback>
            <Slider label="新增测温点" max={8} value={p.probeTick} valueText={`${angle}°`} onChange={probeTick => {
              magnify(true); report(false); set({ probeTick, probePassed: false });
            }} />
            <div className="ds-line"><span>2 圈预测 <strong>{fmt(trial.old)}</strong></span><span>{p.aliasM} 圈预测 <strong>{fmt(trial.extra)}</strong></span></div>
            <button type="button" className="ds-btn primary" onClick={() => {
              report(true); set({ probePassed: trial.separates });
            }}>验收布点</button>
          </> : <p className="ds-small">红色一行按一位小数显示。试着让第 2 个点落回 6，同时让第 3 个点落回 4。</p>}
        </div>
        <div className="ds-side ds-stack">
          <h3>让两个预测尽量拉开</h3>
          <p>新探头放在 0° 到 45° 之间。选定一个位置，先比较两个预测，再验收。真实测量还要看差距能不能盖过测量误差。</p>
          <details><summary>怎么有把握地造出反例？</summary>
            <p>八个旧角度都是 45° 的整数倍。给圈数增加 8，每个点都恰好多转整数圈，余弦不会变。余弦还分不清正角和负角。</p>
          </details>
          {(checked || p.probePassed) && <Feedback tone={p.probePassed ? 'good' : 'retry'}>
            {p.probePassed ? `在 ${angle}°，两个预测相差 ${fmt(Math.abs(trial.old - trial.extra))}。这个点能区分你的两个模型。要排除所有更细的热峰，还需要更多采样或对最高圈数的可靠限制。` :
              '两个模型在这个位置也碰巧相同。再把探头挪开一点。'}
          </Feedback>}
          {p.probePassed && <>
            <h3 className="ds-rule">把做法留给下一次</h3>
            <label>下次拿到一组数据，你会怎样验证所选的基？
              <textarea rows={5} maxLength={1800} value={p.symmetryNote} placeholder="我会先试着移动或翻转……如果有两种解释都符合现有测量，我会……"
                onChange={e => set({ symmetryNote: e.target.value })} />
            </label>
            <p className="ds-small">测量、反例、补测和这段话会保存在“我的手记”里。</p>
            <details><summary>写完以后，再和这四个问题对照</summary>
              <ol className="ds-notes">{SYMMETRY_REVIEW.map(q => <li key={q}>{q}</li>)}</ol>
            </details>
          </>}
        </div>
      </div>
    </section>
  );
}

export function Independent() {
  const [p, set] = useLesson();
  const [hint, show] = useState('');
  const [turned, turn] = useState(p.rotatedKiln >= 0);
  const attempt = () => {
    set({ firstKiln: p.firstKiln || `${p.kilnOrder} 圈，权重 (${p.kilnWeights.join(', ')})，读数与振幅 (${p.kilnAmounts.join(', ')})。` });
    if (kilnSolved(p)) { set({ kilnPassed: true }); show(''); return; }
    if (Number(p.kilnOrder) !== 2) { show('把底色 6 扣掉，沿一整圈数一数，从最高降到最低再回到最高，这样的完整变化有几次？'); return; }
    if (!same(p.kilnWeights, KILN_WEIGHTS)) {
      if (!p.kilnWeights.some(Boolean)) show('零尺子量自己也是零。先点第一格，让它对最高处给出正响应。');
      else if (p.kilnWeights.reduce((s, w) => s + w, 0)) show('给八个点一起加 1，你的读数还会变。请让权重加起来为 0。');
      else show('检查零度的峰、90° 的谷和 45° 的过渡点，分别该给什么权重？另一半按同样方式排。');
    } else if (!sameNumeric([p.kilnAmounts[0]], [8])) show('模板对了。把八项逐格相乘再相加。这个数还没有除以自测。');
    else show('读数已经对了。用尺子量自己，只有非零格的平方有贡献。再用读数除以自测。');
  };
  const display = turned ? right(KILN) : KILN;
  return (
    <Lesson title="只测八个点，能断定窑里有几个热峰吗？"
      intro="独立验收。环形窑每隔 45° 装一支探头，从正右方起，逆时针记录温度指数。先找一条最简单的余弦曲线解释数据，再检查它是否是唯一的解释。"
      bench={<>
        <KilnDiagram values={display} />
        <div className="a2-tight"><div className="ds-cap">{turned ? '图案逆时针转 45° 后' : '原记录 · 从 0° 读到 315°'}</div>
          <Row values={display} tone="signal" />
        </div>
        <div>
          <div className="ds-cap">你的权重 · {p.kilnPassed ? '已保存' : '点击循环切换 0、+1、−1'}</div>
          <div className="a2-picks">
            {p.kilnWeights.map((w, i) => <button key={i} type="button" disabled={p.kilnPassed} aria-label={`${i * 45} 度权重 ${signed(w)}`}
              onClick={() => { show(''); set({ kilnWeights: withCell(p.kilnWeights, i, w === 1 ? -1 : w + 1) }); }}>{signed(w)}</button>)}
          </div>
        </div>
        {p.kilnPassed && <>
          <div className="ds-line">原尺的读数<strong>{measure(display, p.kilnWeights).reading}</strong>
            <button type="button" className="ds-btn" onClick={() => turn(!turned)}>{turned ? '回到原记录' : '让热斑转 45°'}</button>
          </div>
          <button type="button" className="ds-link" onClick={() => {
            turn(false); set({ kilnPassed: false, rotatedKiln: -1, probePassed: false, kilnAmounts: ['', ''], kilnOrder: '', kilnWeights: KILN.map(() => 0) });
          }}>清空这次作答，重新设计</button>
        </>}
      </>} below={<>
        {p.kilnPassed && p.rotatedKiln === 1 && <Probe />}
        <LampRetest />
      </>}>
      {!p.kilnPassed ? <>
        <h2>造一把不受整体升温影响的尺</h2>
        <p>从 0° 的峰起步，让第一格权重为 +1。设计一份振幅为 1 的余弦模板，可以用 −1、0、+1。找出最少需要几圈，再算原记录的读数和单边振幅。</p>
        <form className="ds-stack" onSubmit={e => { e.preventDefault(); attempt(); }}>
          <label className="ds-line">最少圈数 m
            <input required type="number" step={1} min={1} inputMode="numeric" value={p.kilnOrder}
              onChange={e => { show(''); set({ kilnOrder: e.target.value }); }} />
          </label>
          <NumberPair value={p.kilnAmounts} labels={['投影读数', '单边振幅']} onChange={kilnAmounts => { show(''); set({ kilnAmounts }); }} />
          <div className="ds-line">
            <button className="ds-btn primary" type="submit">核对我的测量</button>
            {p.kilnHints < 3 && <button type="button" className="ds-link" onClick={() => set({ kilnHints: p.kilnHints + 1 })}>给一点提示</button>}
          </div>
          {hint && <Feedback tone="retry">{hint}</Feedback>}
          {p.kilnHints > 0 && <p className="ds-small">{['扣掉平均数。回到正右方之前，图案已经完整重复了几次？', '把每格偏离平均数的量，除以最大的正偏差，得到一根单位振幅的模板。', '原记录乘权重再加总得到读数。除以所有权重的平方和，才是模板的份数。'][p.kilnHints - 1]}</p>}
        </form>
      </> : <>
        <Feedback tone="good">你找到了两圈的余弦尺。8 − 4 + 8 − 4 = 8，自测 4，振幅 2。加回底色 6，八点都对得上。</Feedback>
        <h2>把热斑逆时针转 45°</h2>
        {turned || p.rotatedKiln >= 0 ? <>
          <p>看转动后的原尺读数。要找回同样的振幅，还需要量什么？</p>
          <Choices label="转动后怎么测" options={['只量底色', '再量同频的正弦影子', '读到 0 就说明热斑消失了']} value={p.rotatedKiln}
            onChange={rotatedKiln => { turn(true); set({ rotatedKiln, probePassed: rotatedKiln === 1 && p.probePassed }); }} />
        </> : <p>探头和你设计的尺子都不动。先猜这次能量到多少，再按“让热斑转 45°”核对。</p>}
        {p.rotatedKiln >= 0 && (p.rotatedKiln === 1 ?
          <Feedback tone="good">转 45° 让两圈的相位退 90°，余弦变成正弦。用 (0, 1, 0, −1, 0, 1, 0, −1) 量它，读数又是 8。和甲图的第一步一样，换位置也会让单个读数归零。</Feedback>
          : <Feedback tone="retry">转动后仍然有 8 和 4。角向两圈的图案每转 45°，相位就改变四分之一圈。找与原模板垂直的那一把尺。</Feedback>)}
      </>}
    </Lesson>
  );
}
