import type { DiscoveryProgress } from '../../../state/discoveryProgress';
import { groupedPathNotes } from '../../../state/discoveryProgress';
import { SYMMETRY_REVIEW } from '../../../state/act2Progress';
import { MODE_REVIEW } from '../../../state/act3Progress';
import { EVIDENCE_REVIEW } from '../../../state/act4Progress';
import { QUESTION_GUIDES, stepHash } from '../../../data/questionGuides';

export function archives(p: DiscoveryProgress) {
  const notes = groupedPathNotes(p);
  return [
    { test: '两个水箱', passed: p.tankPassed, href: stepHash('verify') },
    { test: '六路调光器', passed: p.lampPassed, href: stepHash('independent'), review: SYMMETRY_REVIEW },
    { test: '两台装置', passed: p.boxPassed, href: stepHash('commission'), review: MODE_REVIEW },
    { test: '鸟鸣记录器', passed: p.birdPassed, href: stepHash('lamps'), review: EVIDENCE_REVIEW },
    { test: '两只储料箱', passed: p.binPassed, href: stepHash('signoff') },
  ].map((row, i) => {
    const guide = QUESTION_GUIDES[i];
    return { ...row, name: guide.name + '　' + guide.subject, lines: notes[i] };
  });
}

export function CourseNotes({ progress }: { progress: DiscoveryProgress }) {
  const groups = archives(progress);
  return <>
    <h2>我的实验记录与隔日复测</h2>
    <p className="ds-small">按幕查找。先合上记录，到对应实验的页末另做一题，再看自己曾在哪一步改过主意。</p>
    {groups.map(({ name, lines, test, passed, href, review }) =>
      <div key={name} className="bp-log">
        <details>
          <summary>{name}　{lines.length} 条</summary>
          {lines.length ? <ol className="ds-notes">{lines.map((item, i) => <li key={i}>{item}</li>)}</ol> : <p>还没有留下操作记录。</p>}
          {review && !!lines.length && <details><summary>下次我会怎么检查？</summary>
            <ol className="ds-notes">{review.map(q => <li key={q}>{q}</li>)}</ol>
          </details>}
        </details>
        <a href={href}>{passed ? '✓ 已复测' : '去复测'} · {test} →</a>
      </div>)}
  </>;
}
