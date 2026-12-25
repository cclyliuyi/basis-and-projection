import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { FLAT, MIRROR, PHOTO, SWAP_LEFT, fitPhoto, inspectWeights, mean, redistribute } from '../../math/discovery';
import { PREDICTIONS } from '../../state/discoveryProgress';
import { useStudyStore } from '../../state/studyStore';
import { Choices, Feedback, Prompt, Row, Tone, signed, sumLine, withCell } from './Elements';

export function PhotoComparison() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [grey, setGrey] = useState(4);
  const revealed = p.photo >= 0;
  const fit = fitPhoto(0, 1, grey);
  const test = redistribute(p.transferred);
  return (
    <>
      <Prompt title="缩成一格，哪张照片更亮？">
        相机只拍四格，数字越大就越亮。现在把每张图的四个数相加，再除以 4。收件人只能看见这个平均数。先猜一下，再看缩略图。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          {[PHOTO, MIRROR].map((pixels, i) => (
            <figure key={i}>
              <figcaption className="ds-cap"><span>照片{i ? '乙' : '甲'}</span><span>缩略图</span></figcaption>
              <div className="ds-strip">
                <Row values={pixels} />
                <ArrowRight size={18} aria-hidden />
                <div className="ds-row ds-photo"><Tone value={revealed ? mean(pixels) : undefined} /></div>
              </div>
            </figure>
          ))}
          <div className="ds-rule ds-small">
            {revealed ? <><div>甲　(2 + 4 + 6 + 8) ÷ 4 = 5</div><div>乙　(8 + 6 + 4 + 2) ÷ 4 = 5</div></> : '先看四格里的数字，心算一下两张缩略图的亮度。'}
          </div>
        </div>
        <div className="ds-side ds-stack">
          <h2>只看传来的那一格</h2>
          {!revealed && <p className="ds-small">只要会加减和求平均就能开始。先猜，允许猜错。选完再看实验怎样改变判断。</p>}
          <Choices label="缩略图哪张更亮" options={PREDICTIONS} value={p.photo} compact
            onChange={photo => updateDiscovery({ photo, firstPhoto: revealed ? p.firstPhoto : photo })} />
          {revealed && (
            <>
              <Feedback tone={p.photo === 1 ? 'good' : 'retry'}>
                {p.photo === 1 ? '你看出了相同点。' : '把同样的四个数倒过来加，总和会变吗？'}
                两张缩略图都是 5。可甲是右边亮，乙却是左边亮。<strong>只收到 5 的人，已经分不清这件事了。</strong>
              </Feedback>
              <div className="ds-rule ds-stack">
                <h3>能让警报响，平均数却不变吗？</h3>
                <p>再拍一张全灰的图。有一格达到 8 就会报警。亮度限定在 0 到 10。试把最左格的一些亮度移给最右格，找出刚好会报警的那一步。</p>
                <Row values={test.pixels} />
                <label className="ds-line" htmlFor="ds-move">向右移多少亮度 <b>{p.transferred}</b></label>
                <input id="ds-move" aria-label="向右移多少亮度" type="range" min="0" max="5" value={p.transferred}
                  onChange={e => updateDiscovery({ transferred: +e.target.value, alarmObserved: p.alarmObserved || +e.target.value >= 3 })} />
                <div className="ds-line" aria-live="polite"><strong>平均 {test.average}</strong>
                  <strong className={test.alarm ? 'ds-red' : 'ds-green'}>{test.alarm ? '已报警' : '未报警'}</strong>
                </div>
                {test.alarm && <p>同一个 5，可能安全，也可能报警。想知道最亮处有多亮，直接记最大值就够了。<strong>想区分哪一边更亮，又该记什么？</strong></p>}
              </div>
              {p.alarmObserved && <details>
                <summary>第一次自学，怎样知道自己真的会了？</summary>
                <p>先自己猜一次，写下一个数字，再用图检查。勾号只表示本页的操作已经完成。第一次可以看提示。想细看推导，点页尾的“进阶阅读”。</p>
                <p>有些步骤末尾会请你换题练习。等合上例子还能自己算，隔几天再去<a href="#/notebook">我的手记</a>打开全书换题册，做一次隐藏题名的抽查。给自己留一句话，什么新证据会让我改变主意？</p>
              </details>}
              <details>
                <summary>只准用一种灰，为什么选平均数？</summary>
                <p>看清两件事。亮度差为 −2，意思是比预想暗 2。它的平方就是 (−2) × (−2) = 4，跟亮过头 2 一样扣 4 分。</p>
                <p>拿一层灰盖住甲图。每格的偏差先平方再相加，得分越低越好。试着调到最低分。</p>
                <label className="ds-line" htmlFor="ds-grey">灰度 <b>{grey}</b></label>
                <input id="ds-grey" aria-label="灰度" type="range" min={0} max={10} value={grey} onChange={e => setGrey(+e.target.value)} />
                <Row values={fit.image} />
                <div className="ds-equation">{sumLine(fit.residual.map(v => v * v))} = {fit.error}</div>
                <p>{grey === 5 ? '最低分是 20。灰度从 5 偏离多少，得分就会增加这个偏差的平方乘 4。' : '试着往两边各挪一格，比较总分。'}</p>
              </details>
            </>
          )}
        </div>
      </div>
    </>
  );
}

const edits = ['原图', '每格加 1', '左两格互换', '换成乙图'];
export function DesignMeasurement() {
  const { state: { discovery: p }, updateDiscovery } = useStudyStore();
  const [edit, setEdit] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const w = p.signs;
  const [checked, setChecked] = useState(p.designed);
  const images = [PHOTO, PHOTO.map(v => v + 1), SWAP_LEFT, MIRROR];
  const terms = images[edit].map((v, i) => v * w[i]);
  const result = inspectWeights(w);
  const problem = result.shift !== 0
    ? `每格加 1，读数就变化 ${signed(result.shift)}。怎样才能让多出来的 1 互相抵消？`
    : !result.grouped
      ? '你消掉了整体亮度。可是同一半里的两格换个位置，权重就不匹配了。试着让同一半的格子待遇相同。'
      : '已经能区分两边了。可甲图右边亮，读数却为负。怎样让方向反过来？';

  function change(values: number[]) {
    setChecked(false);
    updateDiscovery({ signs: values, designed: false });
  }

  return (
    <>
      <Prompt title="怎样记住哪边亮？">
        你来定一套加减规则。右边平均更亮时，读数要为正。每格一起变亮，或只在同一半里交换位置，读数都应该不变。
      </Prompt>
      <div className="ds-stage">
        <div className="ds-bench ds-stack">
          <Choices compact label="检验不同变化" value={edit} options={edits} onChange={setEdit} />
          <div>
            <div className="ds-cap">{edit === 3 ? '照片乙' : '照片甲'}　{edit > 0 && edit < 3 && edits[edit]}</div>
            <Row values={images[edit]} />
          </div>
          <div>
            <div className="ds-cap"><span className="ds-amber">点一下，换这一格的加减号</span>
              <button type="button" className="ds-link" onClick={() => change([...FLAT])}><RotateCcw size={13} /> 重置</button>
            </div>
            <div className="ds-signs">
              {w.map((v, i) => (
                <button key={i} type="button" aria-label={`第 ${i + 1} 格权重 ${signed(v)}，点击变号`}
                  aria-pressed={v < 0} onClick={() => change(withCell(w, i, -v))}>{signed(v)}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="ds-cap">上下相乘</div>
            <Row values={terms} tone="signal" showSign />
          </div>
          <div className="ds-line ds-rule" aria-live="polite"><span className="ds-equation">{sumLine(terms)} =</span>
            <b className="ds-blue">{terms.reduce((s, n) => s + n, 0)}</b>
          </div>
        </div>
        <div className="ds-side ds-stack">
          <h2>怎样知道规则管用？</h2>
          <p>先改加减号，再换几张图试一试。想想原图里哪两格应该相加，哪两格应该扣掉。</p>
          <button type="button" className="ds-btn primary" onClick={() => {
            setChecked(true);
            if (result.valid) updateDiscovery({ designed: true });
          }}>检验我的规则</button>
          {checked && (
            <>
              <div className="ds-evidence">
                <div>甲图与乙图 <strong>{result.reading} 与 {result.mirror}</strong></div>
                <div>甲图每格加 1 <strong>{result.reading + result.shift}</strong></div>
                <div>甲图左两格互换 <strong>{result.swap}</strong></div>
              </div>
              <Feedback tone={result.valid ? 'good' : 'retry'}>
                {result.valid ? <>甲读到 8，乙读到 −8。你设计的这排数字就是<strong>模板</strong>。把两排数字逐格相乘再相加，叫作<strong>点积</strong>。它把共同增加的亮度抵消了。</> : problem}
              </Feedback>
            </>
          )}
          {(!checked || !result.valid) && (
            <button type="button" className="ds-link" onClick={() => setShowHint(!showHint)}>{showHint ? '收起提示' : '给我一个提示'}</button>
          )}
          {showHint && !result.valid && <p className="ds-small">先让左边两格都取 −1。每格一起加 1，怎样让右边的变化恰好补上左边的变化？</p>}
          {checked && result.valid && <p>下一步，把甲图的读数 8 传给另一端。对方该往底色上加几份模板？</p>}
        </div>
      </div>
    </>
  );
}
