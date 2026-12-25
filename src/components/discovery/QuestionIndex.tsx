import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, CircleHelp } from 'lucide-react';
import { QUESTION_GUIDES, STEP_BY_ID, guideHash, stepHash, type QuestionGuide } from '../../data/questionGuides';
import { MIRROR, PHOTO } from '../../math/discovery';
import { guideProgress } from '../../state/guideProgress';
import { useStudyStore } from '../../state/studyStore';
import { Tone } from './Elements';
import './questions.css';

function Example({ act }: { act: number }) {
  if (act <= 2) {
    const next = act === 1 ? MIRROR : [PHOTO[3], ...PHOTO.slice(0, 3)];
    return <div className="qi-strips">
      {[PHOTO, next].map((row, i) => <div key={i}>
        <span>{act === 1 ? ['甲', '乙'][i] : ['原图', '右移'][i]}</span>
        {row.map(v => <Tone key={v} value={v} />)}
      </div>)}
    </div>;
  }
  if (act === 3) return <svg viewBox="0 0 232 110" role="img" aria-label="同样的鼓面，右图在鼓面中间多固定了一圈">
    {[53, 179].map((x, i) => <g key={x} transform={`translate(${x} 44)`}>
      <circle r="39" fill="#dcecea" stroke="currentColor" strokeWidth="3" />
      <circle r="29" fill="#eaf5f4" />
      <circle r="17" fill="#fff" />
      {i > 0 && <circle r="21" fill="none" stroke="#a4560d" strokeWidth="3" />}
      <text y="64" textAnchor="middle">{i ? '再固定一圈' : '只固定鼓边'}</text>
    </g>)}
    <path d="M104 44h24m-7-6 7 6-7 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>;
  if (act === 4) return <svg viewBox="0 0 232 110" role="img" aria-label="两条起伏不同的曲线经过相同的三个测点">
    <path d="M16 46H216" stroke="#bbc2c5" strokeDasharray="3 3" />
    <path d="M16 46q50-76 100 0t100 0" fill="none" stroke="currentColor" strokeWidth="2.5" />
    <path d="M16 46q25 61 50 0t50 0t50 0t50 0" fill="none" stroke="#a4560d" strokeWidth="2.5" />
    {[16, 116, 216].map(x => <circle key={x} cx={x} cy="46" r="5" fill="#152c3d" />)}
    <text x="116" y="106" textAnchor="middle">三个测点，两种可能</text>
  </svg>;
  return <div className="qi-pairs">
    {[[2, 8], [5, 5], [8, 2]].map(([a, b]) => <div key={a}>
      <Tone value={a} /><Tone value={b} />
      <span>{a === b ? '正常' : '报警'}</span>
    </div>)}
  </div>;
}

export default function QuestionIndex({ guide }: { guide: QuestionGuide }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [guide]);
  const { state: { discovery } } = useStudyStore();
  const completed = guideProgress(discovery);
  const steps = guide.questions.flatMap(q => q.steps).filter(id => id !== 'sine');
  const done = steps.filter(id => completed[id]).length;
  const resume = steps.find(id => !completed[id]);
  const index = QUESTION_GUIDES.indexOf(guide);
  const prev = QUESTION_GUIDES[index - 1];
  const next = QUESTION_GUIDES[index + 1];

  return <article className="chapter-container question-index">
    <header className="qi-header">
      <div>
        <div className="qi-act"><CircleHelp size={17} />{guide.name} · 问题导学</div>
        <h1 ref={heading} tabIndex={-1}>
          {guide.title.split(/(?<=，)/).map(part => <span key={part}>{part}</span>)}
        </h1>
        <p>{guide.lead}</p>
      </div>
      <div className="qi-example"><Example act={guide.id} /></div>
    </header>
    <div className="qi-intro">
      <h2>本幕 {guide.questions.length} 问</h2>
      {done > 0 && (resume
        ? <a href={stepHash(resume)}>接着做 · {STEP_BY_ID[resume].label} <ArrowRight size={15} /></a>
        : <span><Check size={16} /> 本幕操作已完成</span>)}
    </div>
    <nav aria-label={guide.name + '问题列表'} className="qi-list">
      {guide.questions.map(({ topic, ask, steps: ids }, i) => {
        const required = ids.filter(id => id !== 'sine');
        const count = required.filter(id => completed[id]).length;
        return <a key={topic} className="qi-question" href={stepHash(ids[0])}>
          <span className="qi-number">{String(i + 1).padStart(2, '0')}</span>
          <strong>{topic}</strong>
          <span className="qi-ask">{ask}</span>
          <span className="qi-status">
            {count === required.length ? <Check size={17} aria-label="本问操作已完成" />
              : count > 0 && <span aria-label={`已做 ${count} 步，共 ${required.length} 步`}>{count}/{required.length}</span>}
            <ChevronRight size={19} />
          </span>
        </a>;
      })}
    </nav>
    <p className="qi-help">点一个问题，跟着实验往下做。想直接读推导和原版实验，点目录里的 U 编号章节。</p>
    <footer className="qi-footer">
      {prev && <a href={guideHash(prev)}><ArrowLeft size={15} /> {prev.name} · {prev.subject}</a>}
      {next ? <a href={guideHash(next)}>{next.name} · {next.subject} <ArrowRight size={15} /></a>
        : <a href="#/notebook">整理五幕 · 我的手记 <ArrowRight size={15} /></a>}
    </footer>
  </article>;
}
