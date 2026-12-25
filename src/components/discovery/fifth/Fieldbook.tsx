import { LAST_RETEST } from '../../../math/act5Transfer';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { METHOD } from '../../../data/throughline';
import { REVIEW_FIVE, STUDY_LABELS } from '../../../state/act5Progress';
import { Choices, Feedback, withCell } from '../Elements';
import { useLesson } from '../second/Bench';
import { TryNumbers } from '../third/Tools';

export function BinRetest() {
  const [p, set] = useLesson();
  return <details className="a5-retest"><summary>隔一天再来 · 两只储料箱</summary>
    <div className="ds-stack">
      <p>{LAST_RETEST}</p>
      <h3>没有补测时，你会怎样回复助手？</h3>
      <Choices label="两箱复测" options={['第一箱可能加 6，也可能加 0', '已知至多一箱增加，助手必然正确', '一定两箱各加 3']} value={p.binRule}
        onChange={binRule => set({ binRule, binPassed: false })} />
      <p>拿到差值后，第一箱最多增加多少？</p>
      <TryNumbers labels={['保留单箱假设', '撤掉单箱假设']} values={p.binNumbers} edit={binNumbers => set({ binNumbers, binPassed: false })}
        text="核对复测" submit={() => {
          if (p.binRule !== 0) return '只知道总数和“至多一箱”时，把两箱位置交换，原来的观测有没有变？';
          if (!sameNumeric(p.binNumbers, [0, .15])) return '先比较两个端点的差是否落在允许区间。撤去假设之后，用总量加差值的最大可能，再除以二。';
          set({ binPassed: true });
          return '';
        }} />
      {p.binPassed && <Feedback tone="good">差值在 [−6.1, −5.7]，两个端点中只能是 (0,6)。放开单箱假设，第一箱最多 (6 − 5.7)/2 = 0.15。仪器没有变，保证的强弱却变了。</Feedback>}
    </div>
  </details>;
}

const placeholders = [
  '写一个真实决定、门槛和误判代价。别急着写模型名。',
  '画一个最小例子。写出原始量怎样变成手上的几个数。',
  '挪一下、放大、翻转，结论怎样跟着变？哪种表示让这件事简单？',
  '留一个能手算的数字。试造同读数、不同结论的两份记录。',
  '哪一次检查最能分开它们？最后一份数据何时才会打开？',
  '区分实测、假设、学习所得和待核验。缺什么证据就先保留什么结论。',
];

export const auditRequest = '请复核下列方案。逐项标出实测、假设和推断，按原测量公式重算一个可检验的数。尝试给出两份符合约束和误差、却会导致相反决定的记录，并列出代回的读数。若找不到，请说清已检查的范围，不要把一次搜索当成证明。最后指出一次能区分候选的独立测量和最可能的数据泄漏点。不要编造观测值。';

export function fieldbookText(study: string[]) {
  return [
    '## 五幕之后 · 独立检查', ...REVIEW_FIVE.map((v, i) => `${i + 1}. ${v}`),
    '## 我的下一次实验', ...STUDY_LABELS.flatMap((label, i) => [`### ${i + 1}　${label}`, study[i].trim() || '待设计']),
    '## 请 AI 当复核人', auditRequest,
    '只提供适合分享的题设和自己的方案。先封存真实结果。复算反例后，再打开独立数据检验。',
    '## 第五幕选做复测 · 两只储料箱', LAST_RETEST, '在第五幕综合实验“星点验收”通过后，于页末核对答案。',
  ];
}

export function Fieldbook() {
  const [p, set] = useLesson();
  const n = p.myStudy.filter(v => v.trim()).length;
  return <div className="ds-stage a5-fieldbook">
    <div className="ds-bench ds-stack">
      <h2>把五幕带到一件新事里</h2>
      <p>找一个课堂外的决定。比如只能在教室放两只温度计，你敢保证靠窗的座位不过热吗？先画三四个位置，亲手写出一次读数。</p>
      <details><summary>想不出第一步时，再看五问</summary>
        <ol className="ds-notes">{REVIEW_FIVE.map(s => <li key={s}>{s}</li>)}</ol>
      </details>
      <details><summary>写完第一版后，再请 AI 挑错</summary>
        <p>{auditRequest}</p>
        <p className="ds-small">只给可分享的题设，保留最后一份检验记录。教材不会代你发送文字。下载手记后可以取用这段话。</p>
      </details>
      <details><summary>拿到回复，如何亲手复核？</summary>
        <p>遮住结论，把两个候选代回自己写的测量式。核对单位、约束和误差，再看是否会做出相反决定。留下最能使两份预报分开的检查，先记预报，再揭晓实测。</p>
        <p>如果只有一个分数，追问它在谁的数据上算、有没有参与选模、在最怕出错的那类样本上表现怎样。得不到证据的地方，写明“暂不能判断”。</p>
      </details>
    </div>
    <div className="ds-side ds-stack a5-notes">
      <h2>我自己的实验　已写 {n} / 6 项</h2>
      <p className="ds-small">前五项按五问来写，最后一项留给自己签字。这里只数填了几项。</p>
      {STUDY_LABELS.map((s, i) => <label key={s}>{i < METHOD.length ? METHOD[i].name : '最后的判断'}　{s}
        <textarea rows={3} maxLength={1000} placeholder={placeholders[i]} value={p.myStudy[i]}
          onChange={e => set({ myStudy: withCell(p.myStudy, i, e.target.value) })} />
      </label>)}
    </div>
  </div>;
}
