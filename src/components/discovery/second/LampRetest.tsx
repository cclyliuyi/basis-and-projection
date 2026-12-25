import { useState } from 'react';
import { checkLampEvidence, checkLampPrediction, FIRST_LAMP, lampTest, RETEST } from '../../../math/act2Retest';
import { Choices, Feedback, Row, withCell } from '../Elements';
import { NumberPair } from '../ActOneElements';
import { useLesson } from './Bench';

export function LampRetest() {
  const [p, set] = useLesson();
  const [hint, show] = useState('');
  const data = lampTest(p.lampIndex);
  const checked = p.lampSeen.filter(Boolean).length;
  const clear = () => { show(''); set({ lampPassed: false }); };
  const predict = () => {
    const msg = checkLampPrediction(p.lampPrediction);
    set({ lampPredicted: !msg, firstLamp: p.firstLamp || `(${p.lampPrediction.join(', ')})` });
    show(msg);
  };
  const check = () => {
    const msg = checkLampEvidence(p.lampSeen, p.lampChoice, p.lampWitness, p.lampAmounts);
    show(msg); set({ lampPassed: !msg });
  };
  return (
    <details className="ds-retest a2-proof">
      <summary>隔几天独立复测 · 六路调光器，量几次才够？{p.lampPassed && ' ✓'}</summary>
      <p>{RETEST}</p>
      {!p.lampPredicted ? <form className="ds-stack a2-predict" onSubmit={e => { e.preventDefault(); predict(); }}>
        <div><div className="ds-cap">只给第 1 路输入 4 时，两台的输出</div><Row values={FIRST_LAMP} tone="signal" /></div>
        <div>
          <div className="ds-cap">只给第 6 路输入 4，你预测的六个输出</div>
          <div className="ds-counts">
            {p.lampPrediction.map((v, i) =>
              <label key={i}>第 {i + 1} 路
                <input type="number" step="any" required inputMode="decimal" value={v}
                  onChange={e => { show(''); set({ lampPrediction: withCell(p.lampPrediction, i, e.target.value) }); }} />
              </label>)}
          </div>
        </div>
        <button type="submit" className="ds-btn primary">先核对我的预测</button>
        {hint && <Feedback tone="retry">{hint}</Feedback>}
      </form> : <div className="ds-stage a2-stage">
        <div className="ds-bench ds-stack">
          <h3>哪一路单独输入 4？</h3>
          <Choices compact label="调光器测试位置" value={p.lampIndex}
            options={p.lampSeen.map((v, i) => (v ? '✓ ' : '') + (i + 1))}
            onChange={lampIndex => {
              show(''); set({ lampIndex, lampSeen: withCell(p.lampSeen, lampIndex, true) });
            }} />
          <div><div className="ds-cap">甲机的六个输出</div><Row values={data.a} tone="signal" /></div>
          <div><div className="ds-cap">乙机的六个输出</div><Row values={data.b} tone="signal" /></div>
          <p className="ds-small">你试过 {checked} 个不同的输入。已试位置会打勾。留意两个数的和相同，是否意味着各项也一样。</p>
        </div>
        <form className="ds-side ds-stack" onSubmit={e => { e.preventDefault(); check(); }}>
          <h3>哪台符合逐格平移规律？</h3>
          <Choices label="调光器结论" compact options={['只有甲', '只有乙', '两台都行']} value={p.lampChoice}
            onChange={lampChoice => { clear(); set({ lampChoice }); }} />
          <label className="ds-line">反例的输入编号
            <input type="number" min={1} max={6} step={1} inputMode="numeric" value={p.lampWitness} required
              onChange={e => { clear(); set({ lampWitness: e.target.value }); }} />
          </label>
          <NumberPair labels={['右移退几度', '交替项剩几倍']} value={p.lampAmounts} allowSign
            onChange={lampAmounts => { clear(); set({ lampAmounts }); }} />
          <button type="submit" className="ds-btn primary">核对证据和计算</button>
          {hint && <Feedback tone="retry">{hint}</Feedback>}
          {p.lampPassed && <Feedback tone="good">第 4 路让乙机输出 3、1，和移过来的 2、2 不同。甲机在六个独立输入上都符合规则。由于已知线性，任意输入都能由这六个输入拼出，所以可以推广到全部输入。右移退 60°，相邻正负偏差各取一半后乘数为 0。</Feedback>}
        </form>
      </div>}
      {p.lampPassed && <details>
        <summary>如果厂家撤回“已知线性”，这六次还够吗？</summary>
        <p>在甲机第一路输出里偷偷加上“第一路输入 × 第二路输入”。只点亮一路时乘积永远为 0，六次检查完全相同。一起点亮第一、二路再右移一格，额外的乘积会消失。它已经不与右移交换。</p>
      </details>}
    </details>
  );
}
