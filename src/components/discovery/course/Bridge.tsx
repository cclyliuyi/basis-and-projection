import { useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { blankSheet, METHOD_LINE } from '../../../data/throughline';
import { downloadMarkdown } from './download';
import printableSheet from '../../../../output/pdf/基与投影-五问练习单.pdf?url';
import { vecDot } from '../../../math/common';
import { SIDES } from '../../../math/discovery';
import { CHECK_PHOTO } from '../../../math/act1Link';
import { EDGES } from '../../../math/act1Discovery';
import { courseEvidence } from '../../../state/courseEvidence';
import type { StepId } from '../../../data/discoveryPath';
import { useLesson } from '../second/Bench';
import { Row } from '../Elements';

function ShiftPair() {
  const [p] = useLesson();
  const [turned, turn] = useState(false);
  const [another, change] = useState(false);
  const example = p.peakPassed && !another ? p.peakRow.map(Number) : [8, 4, 2, 6];
  const side = vecDot(example, SIDES);
  return <>
    <p>沿用展柜的两把尺。甲乙两排都记成底色 5、两端模板 2 份。把灯围成环，末格从左边绕回来。明天同时右移一格，两端的读数还一定相同吗？</p>
    <div className="bp-two">
      {[CHECK_PHOTO, example].map((x, i) => {
        const row = turned ? [x[3], x[0], x[1], x[2]] : x;
        return <div key={i}><Row values={row} /><span>{i ? '乙' : '甲'}　两端读数 {vecDot(row, EDGES)}，{vecDot(row, EDGES) / 4} 份</span></div>;
      })}
    </div>
    <button className="bp-outline" type="button" onClick={() => turn(!turned)}>{turned ? '退回原位' : '两排都右移一格'}</button>
    {turned && (side === 0 ? <>
      <p>你的乙图碰巧和甲图一起读到 0。两张图恰好一致，能保证每一张都这样吗？</p>
      <button className="bp-outline" type="button" onClick={() => { change(true); turn(false); }}>把乙换成另一张同样记作 5、2 的图</button>
    </> : <p>右移后，乙的两端读数是 {example[3]} + {example[2]} − {example[0]} − {example[1]} = {side}。这正是它<strong>原来的左右读数</strong>。昨天只记底色和两端，没法推知今天的两端。换回开头的照片，看看两把尺怎样交换角色。</p>)}
  </>;
}

function MoveProbe() {
  const [here, choose] = useState(-1);
  const a = [0, 1, 2, 1, 0], b = [0, 1, 0, -1, 0];
  return <>
    <p>两条软带各按一种固定形状上下振动。表里是振幅最大时的高度，之后每条整排一起缩放。试选一个位置装固定夹，使乙还能照原样振，甲却不能。</p>
    <div className="bp-probes" role="group" aria-label="选择固定夹位置">
      {a.map((n, j) => <button type="button" key={j} aria-pressed={j === here} onClick={() => choose(j)}>
        <b>{j + 1} 号</b><span>甲 {n}</span><span>乙 {b[j]}</span>
      </button>)}
    </div>
    {here >= 0 && <p role="status">{here === 2 ? '乙这一格始终为零，甲却要经过高度 2。窑炉补测只用来分辨，夹子还改变了允许出现的形状。换成鼓面，夹子会变成一整圈。' :
      a[here] === 0 ? '两条在这里一直都是零。夹上以后它们都能留下。' : '两条在这里都需要上下动。把它钉在零，乙也无法照旧振动。'}</p>}
  </>;
}

function ThirdMode() {
  const [trade, move] = useState(false);
  return <>
    <p>刚才那根声管，先只看第 0 拍。新允许的第三种形状有 2.5 段半波。把第一种的一份让给它，旧仪器看得出来吗？</p>
    <div className="bp-mini-matrix">
      <table><thead><tr><th>位置</th><th>一</th><th>二</th><th>三</th><th>读数</th></tr></thead>
        <tbody>
          <tr><th>份数</th><td>{trade ? 3 : 4}</td><td>−1</td><td>{trade ? 1 : 0}</td><td>—</td></tr>
          <tr><th>封口</th><td>1</td><td>−1</td><td>1</td><td>5</td></tr>
          <tr><th>⅓ 处</th><td>0.5</td><td>1</td><td>0.5</td><td>1</td></tr>
          {trade && <tr><th>⅔ 处</th><td>0.866</td><td>0</td><td>−0.866</td><td>1.732</td></tr>}
        </tbody>
      </table>
    </div>
    <button className="bp-outline" type="button" onClick={() => move(!trade)}>{trade ? '还给第一种' : '换走一份，试加一支探头'}</button>
    {trade && <p>前两支探头上，第一和第三列一样。新探头上两列符号相反，读数从约 3.464 降到 1.732。要紧的是能区分这两列。回到礼堂，试着自己找这个位置。</p>}
  </>;
}

function SwapLamps() {
  const [p] = useLesson();
  const [reversed, flip] = useState(false);
  const [a, b] = p.lampConfirmed ? p.flashWitness.slice(2).map(Number) : [9, 1];
  const [x, y] = reversed ? [b, a] : [a, b];
  return <>
    <p>{p.lampConfirmed ? '先拿你当时用来反驳助手的一对数试试。它是旧表允许的候选，并不代表复测后的真值。' :
      '先试一对平均为 5 的候选。两轮对调，会改变有没有亮到 8 吗？'}</p>
    <div className="bp-two"><Row values={[x, y]} />
      <div>半差　({x} − {y}) ÷ 2 = {(x - y) / 2}<br />最亮　{Math.max(x, y)}</div>
    </div>
    <button className="bp-outline" type="button" onClick={() => flip(!reversed)}>对调这两轮</button>
    {reversed && <p>半差换了符号，峰值没变。设计报警器时，既要留住起伏，又要能忽略先后。</p>}
  </>;
}

const bridges = {
  translate: [0, '今天记下的两个数，能预报明天吗？', ShiftPair],
  brace: [1, '从选一个测点，到选一个固定点', MoveProbe],
  thirdmic: [2, '验管时，若还允许第三种振动呢？', ThirdMode],
  alarm: [3, '从验一次灯，到造一台报警器', SwapLamps],
} as const;

export function ActBridge({ id }: { id: StepId }) {
  const [p] = useLesson();
  if (!(id in bridges)) return null;
  const [i, title, Demo] = bridges[id as keyof typeof bridges];
  const prior = courseEvidence(p)[i];
  return <aside className="bp-bridge">
    <details>
      <summary><span>{prior.act} <ArrowRight size={13} /> 第{['二', '三', '四', '五'][i]}幕</span>{title}</summary>
      <div className="bp-fold">
        {prior.story && <p className="bp-evidence">{prior.story}</p>}
        <Demo />
        <a href={prior.link}>回看{prior.act}的{prior.experiment}实验</a>
      </div>
    </details>
  </aside>;
}

export function FiveQuestions() {
  const [p] = useLesson();
  const evidence = courseEvidence(p);
  const [n, select] = useState(0);
  const row = evidence[n];
  return <section className="bp-arc" aria-label="五幕中的证据">
    <div className="bp-overline">回到开头　同一张四格照片</div>
    <h2>五个问题，把做过的实验连起来</h2>
    <p>{METHOD_LINE}</p>
    <div className="bp-steps" role="group" aria-label="用五问回看全书">
      {evidence.map((e, i) => <button key={e.act} type="button" onClick={() => select(i)} aria-pressed={i === n}>
        <span>{i + 1}</span>{e.method.name}
      </button>)}
    </div>
    <div className="bp-replay">
      <div>
        <h3>{row.method.question}</h3>
        <p>{row.method.photo}</p>
      </div>
      <div className="bp-evidence">
        <strong>{row.story ? '我的证据' : '还可以试一试'} · {row.act}</strong>
        <p>{row.story || row.method.action}</p>
        <a href={row.link}>去看{row.experiment}实验</a>
      </div>
    </div>
    <p className="bp-promptline">{row.method.prompt}</p>
    <div className="bp-actions">
      <button className="ds-link" type="button" onClick={() => downloadMarkdown('基与投影-空白五问单.md', blankSheet())}>
        <Download size={16} /> 下载空白五问单
      </button>
      <a className="ds-link" href={printableSheet} download="基与投影-五问练习单.pdf">
        <Download size={16} /> 下载 A4 打印版（PDF）
      </a>
    </div>
    <p className="ds-small">前一份可用文本编辑器填写，后一份留给纸笔。两份都不含个人记录。</p>
  </section>;
}
