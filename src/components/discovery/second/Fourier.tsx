import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { PHOTO } from '../../../math/discovery';
import { fourierReading, prefixDemo, PREFIX_CHOICES, PRIOR, reassemble, right, same, sameNumeric } from '../../../math/shiftDiscovery';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { NumberPair } from '../ActOneElements';
import { Cols, Dials, Lesson, Slider, useLesson, zText } from './Bench';

export function Coefficients() {
  const [p, set] = useLesson();
  const [hint, show] = useState('');
  const k = p.coeffPassed ? p.dftK : 1;
  const { u, weights, products, reading, self, coefficient } = fourierReading(k);
  const sumOK = sameNumeric(p.complexSum, [-4, 4]);
  function check() {
    set({ firstSum: p.firstSum || `读数 (${p.complexSum.join(', ')})，份数 (${p.complexShare.join(', ')})。` });
    if (!sumOK) {
      show(sameNumeric(p.complexSum, [-4, -4]) ? '你把原模板直接乘上去了。量方向时先反转指针的角度。第 2 格应向下，第 4 格向上。'
        : sameNumeric(p.complexSum, [-1, 1]) ? '这是除过刻度的份数。先把四个乘积相加，把原始的读数写在上面。'
          : '横向只算第 1、3 格，纵向只算第 2、4 格。向左和向下都记负号。');
    } else if (!sameNumeric(p.complexShare, [-1, 1])) {
      show('读数对了。每根针长 1，模板量自己是 4。横向和纵向都要除以 4 才是拼图的份数。');
    } else { set({ coeffPassed: true, dftK: 1 }); show(''); }
  }
  return (
    <Lesson title="这张照片里，有几份转一圈的图案？"
      intro="沿用第一幕求份数的办法。先用模板量照片 (2, 4, 6, 8)，再用模板量自己，最后把前一个数除以后一个数。这一次，亮度仍是普通数字，模板却有方向。"
      bench={<>
        {p.coeffPassed && <Choices compact label="量另一个频率" options={['k = 0', 'k = 1', 'k = 2', 'k = 3']} value={k} onChange={dftK => set({ dftK })} />}
        <Dials caption={`模板 k = ${k} · 走四格转 ${k} 圈`} values={u} color="var(--ds-amber)" />
        <Dials caption="测量时 · 把每根针的角度反过来" values={weights} />
        <div><div className="ds-cap">甲图 · 每一格乘上面的针</div><Row values={PHOTO} /></div>
        <div><div className="ds-cap">四个乘积 · 先分开看横向和纵向</div><Cols entries={products.map(z => zText(z))} /></div>
        <div className="a2-formula"><div className="ds-cap">模板量自己 · 每根针反转角度后再乘原针</div>
          <span>1 + 1 + 1 + 1 = <strong>{self}</strong></span></div>
        {p.coeffPassed && <div className="ds-evidence">
          <div>四项相加，得到读数<strong>{zText(reading)}</strong></div>
          <div>再除以 4，得到份数<strong className="ds-green">{zText(coefficient)}</strong></div>
        </div>}
      </>} below={<details className="ds-retest a2-proof">
        <summary>推导 · 四种图案凭什么能拼出每一张照片？</summary>
        <div className="ds-stack">
          <p>用第 k 种针去量第 j 种针。反向转回 k 的角度后，每格只剩两种针的角度差。</p>
          <MathTex display tex="\sum_{n=0}^{N-1} \overline{v_k[n]}v_j[n]=\sum_{n=0}^{N-1} e^{\,i2\pi(j-k)n/N}." />
          <p>同一个 k 时，每根都指向右，和为 N。不同 k 时，四格中要么正反交替，要么四个方向各一次，总和为 0。一般 N 格可以用等比数列求和，公比 q 不等于 1，且 <MathTex tex="q^N=1" />。</p>
          <p>N 个互相正交的非零方向正好填满 N 维复空间。测量一项，其他项都抵消。这样就同时得到了离散傅里叶变换（DFT）与重建式。</p>
          <MathTex display tex="X_k=\sum_{n=0}^{N-1} x[n]e^{-i2\pi kn/N}." />
          <p>再把读数换成份数 <MathTex tex="c_k=X_k/N" />，就能拼回每一格。</p>
          <MathTex display tex="x[n]=\sum_{k=0}^{N-1}c_k e^{i2\pi kn/N}." />
          <p>本页 DFT 的输出 X 是读数，c 是份数。把两边都改成除以 √N，也可以让模板的自测变为 1。快速傅里叶变换（FFT）是加快同一笔计算的算法。</p>
        </div>
      </details>}>
      <h2>为什么把角度反过来？</h2>
      <p>用一根朝上的针量自己，想读到 +1。直接相乘会得到 i × i = −1。先把其中一根转回去，就有 (−i) × i = 1。把四根针 (1, i, −1, −i) 各自直接平方再加，竟得 1 − 1 + 1 − 1 = 0。改成各自先用反角去量，每格都读到 1，总数是 4。这个反转角度的操作叫<strong>取共轭</strong>。</p>
      {!p.coeffPassed ?
        <form className="ds-stack ds-rule" onSubmit={e => { e.preventDefault(); check(); }}>
          <p>形如 a + bi 的数，横向填 a，纵向填 b。向左、向下为负。</p>
          <NumberPair labels={['读数 · 横向', '读数 · 纵向']} value={p.complexSum} allowSign onChange={complexSum => { show(''); set({ complexSum }); }} />
          <NumberPair labels={['份数 · 横向', '份数 · 纵向']} value={p.complexShare} allowSign onChange={complexShare => { show(''); set({ complexShare }); }} />
          <button type="submit" className="ds-btn primary">核对这次投影</button>
          {hint && <Feedback tone="retry">{hint}</Feedback>}
        </form> :
        <>
          <Feedback tone="good">转一圈的图案读到 (2 − 6) + (−4 + 8)i = −4 + 4i。刻度是 4，所以用 −1 + i 份。</Feedback>
          <p>换 k 看其他三次测量。k = 0 的份数正是平均亮度 5。k = 1 和 3 的横向相同，纵向恰好相反。</p>
          <button type="button" className="ds-link" onClick={() => set({ coeffPassed: false, dftK: 1, complexSum: ['', ''], complexShare: ['', ''] })}>遮住答案再算一次</button>
        </>}
    </Lesson>
  );
}

export function Rebuild() {
  const [p, set] = useLesson();
  const t = p.phaseSteps;
  const { image, layers, coefficients } = reassemble(t, p.layerOn);
  const toggle = (index: number) => {
    const layerOn = withCell(p.layerOn, index, !p.layerOn[index]);
    set({ layerOn, rebuilt: p.rebuilt || layerOn.every(Boolean) });
  };
  const target = right(PHOTO, t);
  return (
    <Lesson title="不搬像素，能把照片向右挪吗？"
      intro="先把四个频率拼回照片。k = 1 和 3 每一格的虚部正好抵消，可以合成一层。点亮或关掉某一层，看看少了它会丢掉什么。"
      bench={<>
        <div className="a2-layers">
          {['底色 · k = 0', '一对旋转 · k = 1 和 3', '交替 · k = 2'].map((s, i) =>
            <button type="button" key={s} aria-pressed={p.layerOn[i]} onClick={() => toggle(i)}>
              <div className="ds-cap">{s}<span>{p.layerOn[i] ? '已加上' : '点此加上'}</span></div>
              <Row values={layers[i]} tone="signal" showSign />
            </button>)}
        </div>
        <div className="ds-rule"><div className="ds-cap">逐格相加 · {same(image, target) ? '和目标完全吻合' : '还缺一部分'}</div><Row values={image} /></div>
        <div><div className="ds-cap">目标 · 甲图右移 {t} 格</div><Row values={target} /></div>
        {p.rebuilt && p.phaseGuess >= 0 && <>
          <Slider label="只转份数，右移几格" value={t} max={4}
            onChange={phaseSteps => set({ phaseSteps, phaseChecked: p.phaseChecked || phaseSteps === 1 })} />
          <Dials caption="k = 1 的份数 · 左边是原来的，右边是现在的"
            values={[{ re: -Math.SQRT1_2, im: Math.SQRT1_2 }, { re: coefficients[1].re / Math.SQRT2, im: coefficients[1].im / Math.SQRT2 }]}
            labels={['−1+i', zText(coefficients[1])]} />
        </>}
      </>}>
      <h2>每一层怎么算出来？</h2>
      <p>把模板的每格乘上它的份数。比如甲图第一格，k = 1 给出 −1 + i，k = 3 给出 −1 − i，合在一起就是 −2。</p>
      <details><summary>看当前四个频率的份数</summary>
        <Cols entries={coefficients.map(z => zText(z))} />
        <p>从左到右是 k = 0、1、2、3。k = 2 的模板以 +1 开头，恰好和第一幕条纹尺相反，所以原图份数是 −1。</p>
      </details>
      {!p.rebuilt ? <Feedback>先把三层都加上，逐格对照原图。再试试只关掉交替那层，看看第一幕的近似图还在不在。</Feedback> :
        <>
          <h2 className="ds-rule">右移一格，−1 + i 会转到哪里？</h2>
          <p>模板右移会乘 −i。现在模板固定，把同一个乘数交给它的份数。可以不展开乘法，先画一根针。顺时针转 90° 时，向上的部分变成向右，向左的部分会变成什么？</p>
          <Choices compact label="预测份数" options={['−1−i', '−1+i', '1+i']} value={p.phaseGuess} onChange={phaseGuess => set({ phaseGuess })} />
          {p.phaseGuess >= 0 && (p.phaseGuess !== 2
            ? <Feedback tone="retry">从左上方顺时针转 90°。用乘法验算一下，(−1 + i) × (−i) 的两项分别是什么？</Feedback>
            : <Feedback tone="good">横向、纵向都变成 +1。把滑杆调到右移 1 格，再和目标比一遍。</Feedback>)}
          {p.phaseChecked && <p>四种份数的<strong>长度</strong>都没变，指向却变了。只存幅度，连这四张位置不同的照片都分不清。指向的角度叫相位。</p>}
          <details><summary>为什么开头那对读数朝另一个方向转？</summary>
            <p>“左右、两端”按那个轴序记，右移时从 (8, 0) 到 (0, 8)。这里用带负号的指数测量 k = 1，份数顺时针转。两套坐标的轴向不同，描述的是同一对明暗变化。把 k = 1 换成 3，转向也会反过来。</p>
          </details>
        </>}
    </Lesson>
  );
}

export function Prefix() {
  const [p, set] = useLesson();
  const [attempted, tried] = useState(false);
  const n = p.cpLength;
  const trial = prefixDemo(n, p.cpRule);
  const passed = trial.matches && n === 2;
  const submit = () => {
    tried(true);
    set({ cpTrial: p.cpTrial || `${PREFIX_CHOICES[p.cpRule]}，补了 ${n} 格。`, cpPassed: p.cpPassed || passed });
  };
  const j = trial.output.findIndex((v, i) => v !== trial.target[i]);
  return (
    <Lesson title="直线上传来的数据，怎样才能像一个环？"
      intro="回声会带回前两格的值。每个输出取当前的一半、前一格的四分之一、前两格的四分之一。现在甲图跟在另一张照片后面，开头听到的是谁？"
      bench={<>
        <div className="a2-stream">
          <div style={{ flex: 2 }}><small>上张末尾</small><Row values={PRIOR.slice(-2)} tone="error" /></div>
          {n > 0 && <div style={{ flex: n }}><small>补入</small><Row values={trial.prefix} tone="basis" /></div>}
          <div style={{ flex: 4 }}><small>甲图</small><Row values={PHOTO} /></div>
        </div>
        <div className="a2-formula">
          <div className="ds-cap">保留的第一格 · 从 2 往前看两格</div>
          <span>2 ÷ 2 + {trial.stream[n + 1]} ÷ 4 + {trial.stream[n]} ÷ 4 = <strong>{trial.output[0]}</strong></span>
        </div>
        <div><div className="ds-cap">实际输出 · 跳过补入的部分</div><Row values={trial.output} tone={trial.matches ? 'result' : 'signal'} /></div>
        <div><div className="ds-cap">目标 · 在环上听回声</div><Row values={trial.target} tone="result" /></div>
        <Choices compact label="前缀怎么补" options={PREFIX_CHOICES} value={p.cpRule} onChange={cpRule => { tried(false); set({ cpRule }); }} />
        <Slider label="在前面多传几格" value={n} max={3} onChange={cpLength => { tried(false); set({ cpLength }); }} />
        <button type="button" className="ds-btn primary" onClick={submit}>验收最短方案</button>
        {attempted && <Feedback tone={passed ? 'good' : 'retry'}>
          {passed ? '四格全部对上。去掉其中一格，最迟的回声就会碰到上一张。' : trial.matches
            ? '完全吻合。还能少传一格吗？' : `第 ${j + 1} 格不合。环上 2 前面紧挨着 8，再往前是 6。检查这两格的来源和顺序。`}
        </Feedback>}
      </>}>
      <h2>找能对上四格的最短方案</h2>
      <p>甲图在环上时，2 前面是 8 和 6，输出应为 2 ÷ 2 + 8 ÷ 4 + 6 ÷ 4 = 4.5。直线上的上一张图以 9、1 结束。</p>
      <p>只能在甲图前多传几格。收件人会丢掉这几格，只拿后四格和环上的结果比。</p>
      {p.cpPassed && passed && <Feedback tone="good">你造出了<strong>循环前缀</strong>（CP）。把尾巴 6、8 复制到开头，所有迟到的项就都取自本块。原来的直线卷积，在保留的窗口里等同于循环卷积。</Feedback>}
      {p.cpPassed && !passed && <button className="ds-link" type="button" onClick={() => { tried(false); set({ cpRule: 2, cpLength: 2 }); }}>回看已通过的最短方案</button>}
      <details open={p.cpPassed || undefined}><summary>从一张照片到无线通信</summary>
        <p>现在反过来用。把要发的数字放进不同频率，用逆 DFT 拼成一块，加前缀传出去。接收时去掉前缀再做 DFT，每个频率只需处理自己的乘数。这就是 OFDM 的基本做法。</p>
        <p>前提是前缀够长、窗口对准、频率同步、信道在一块内近似线性且不变。乘数如果为零，就算没有串扰，也不能靠除法找回那个数。第二幕综合实验会让你亲手排查。</p>
      </details>
      <p className="ds-small">再想一步。传输时可以人工补成环。对照片本身，首尾相接一定自然吗？</p>
    </Lesson>
  );
}
