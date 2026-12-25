import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Circle, Lightbulb, Scale, Search } from 'lucide-react';
import { CHAPTER_GUIDES } from '../data/chapterGuides';
import { FAILURE_RESOLUTIONS } from '../data/failureResolutions';
import { useStudyStore } from '../state/studyStore';
import { MathTex } from './MathTex';
import { AiEraChapterSuite } from './AiNativeBlocks';
import { ChapterGlossaryBar, PredictBetCard } from './PedagogyBlocks';

interface RibbonProps {
  chapterId: string;
  onNavigateChapter: (id: string) => void;
}

/** 承前启后 · 跨域关联导读条（紧接章节 Hero 之下） */
export const ChapterContextRibbon: React.FC<RibbonProps> = ({ chapterId, onNavigateChapter }) => {
  const guide = CHAPTER_GUIDES[chapterId];
  if (!guide) return null;
  const { from, iso, next } = guide.bridge;

  return (
    <>
      <nav className="context-ribbon" aria-label="章节知识关联">
        <div className="context-col">
          <div className="context-label from"><ArrowLeft size={12} /> 承接前情</div>
          <div className="context-text">{from.text}</div>
          {from.chapterId && (
            <button type="button" className="context-jump-btn" onClick={() => onNavigateChapter(from.chapterId!)}>
              回看 {from.chapterId}
            </button>
          )}
        </div>
        <div className="context-col iso-col">
          <div className="context-label iso">⇄ 跨域共基</div>
          <div className="context-text">{iso}</div>
        </div>
        <div className="context-col">
          <div className="context-label next">下一站伏笔 <ArrowRight size={12} /></div>
          <div className="context-text">{next.text}</div>
          {next.chapterId && (
            <button type="button" className="context-jump-btn next-btn" onClick={() => onNavigateChapter(next.chapterId!)}>
              预告 {next.chapterId}
            </button>
          )}
        </div>
      </nav>
      <ChapterGlossaryBar chapterId={chapterId} />
    </>
  );
};

/** 带着问题拉滑块：3 步对照实验导览 + 核心概念 A vs B 对比研究表 */
export const GuidedContrastCard: React.FC<{ chapterId: string; showPrediction?: boolean }> = ({ chapterId, showPrediction = true }) => {
  const guide = CHAPTER_GUIDES[chapterId];
  const { state: studyState, toggleContrastTask } = useStudyStore();
  const [tab, setTab] = useState<'tasks' | 'compare'>('tasks');
  const [revealed, setRevealed] = useState<boolean[]>([false, false, false]);

  if (!guide) return null;
  const done = studyState.contrastTasksDone[chapterId] ?? [false, false, false];
  const doneCount = done.filter(Boolean).length;
  const allRevealed = revealed.every(Boolean);

  const toggleDone = (idx: number) => toggleContrastTask(chapterId, idx);
  const toggleReveal = (idx: number) =>
    setRevealed((prev) => prev.map((v, i) => (i === idx ? !v : v)));

  return (
    <>
      {showPrediction && <PredictBetCard chapterId={chapterId} />}
      <div className="guided-contrast-card">
      <div className="guided-contrast-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="guided-badge"><Lightbulb size={12} /> 边玩边对比</span>
          <strong style={{ fontSize: 14 }}>不知道该怎么拉滑块？按这 3 步做对照实验：</strong>
        </div>
        <div className="seg-group">
          <button type="button" className={`seg-btn ${tab === 'tasks' ? 'active' : ''}`} onClick={() => setTab('tasks')}>
            3 步实验导览 ({doneCount}/3)
          </button>
          <button type="button" className={`seg-btn ${tab === 'compare' ? 'active' : ''}`} onClick={() => setTab('compare')}>
            <Scale size={12} style={{ verticalAlign: -2, marginRight: 3 }} />A vs B 对比研究
          </button>
        </div>
      </div>

      {tab === 'tasks' ? (
        <div className="guided-contrast-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
            <span className="hint-text" style={{ margin: 0 }}>勾选已亲手做完的步骤，点右侧「揭晓规律」对照你想的对不对：</span>
            <button
              type="button"
              className="lab-btn"
              style={{ padding: '3px 10px', fontSize: 12 }}
              onClick={() => setRevealed(allRevealed ? [false, false, false] : [true, true, true])}
            >
              {allRevealed ? '收起全部结论' : '展开全部结论'}
            </button>
          </div>
          <div className="contrast-task-list">
            {guide.contrastTasks.map((t, idx) => (
              <div className={`contrast-task-item ${done[idx] ? 'is-done' : ''}`} key={t.step}>
                <div className="contrast-task-top">
                  <button
                    type="button"
                    className="contrast-check-btn"
                    onClick={() => toggleDone(idx)}
                    aria-label={`标记完成 ${t.step}`}
                  >
                    {done[idx] ? <CheckCircle2 size={17} color="#059669" /> : <Circle size={17} color="#94a3b8" />}
                  </button>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span className="contrast-step-tag">{t.step}</span>
                    <span className="contrast-action">{t.action}</span>
                  </div>
                  <button
                    type="button"
                    className="lab-btn"
                    style={{ padding: '3px 9px', fontSize: 11.5, whiteSpace: 'nowrap', flexShrink: 0 }}
                    onClick={() => toggleReveal(idx)}
                  >
                    {revealed[idx] ? '收起规律' : '揭晓规律'}
                  </button>
                </div>
                {revealed[idx] && (
                  <div className="contrast-reveal">
                    <strong>观察结论：</strong>{t.reveal}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="guided-contrast-body">
          <div className="comparison-table-wrap" style={{ margin: 0 }}>
            <table className="comparison-table" style={{ fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ width: 120 }}>对比维度</th>
                  <th>{guide.contrastTable.colA}</th>
                  <th>{guide.contrastTable.colB}</th>
                </tr>
              </thead>
              <tbody>
                {guide.contrastTable.rows.map((row) => (
                  <tr key={row.dim}>
                    <td><strong>{row.dim}</strong></td>
                    <td>{row.a}</td>
                    <td>{row.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

/** 关键细节与常见误区戳破（置于第 04 节失效实验前） */
export const KeyDetailsDeck: React.FC<{ chapterId: string }> = ({ chapterId }) => {
  const guide = CHAPTER_GUIDES[chapterId];
  if (!guide) return null;

  return (
    <section className="key-details-wrap" aria-label="关键细节与常见误区">
      <div className="key-details-head">
        <Search size={15} color="#b45309" />
        <span>关键细节与常见误区（进入失效实验前，先避开这 3 个坑）</span>
      </div>
      <div className="key-details-deck">
        {guide.keyDetails.map((item, idx) => (
          <div className="key-detail-card" key={idx}>
            <div className="kd-myth"><strong>✗ 误区：</strong>{item.myth}</div>
            <div className="kd-truth"><strong>✓ 真相：</strong>{item.truth}</div>
            {item.formulaTex && (
              <div className="kd-formula">
                <MathTex tex={item.formulaTex} />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

/** 失效实验室后的“还没说完 · 破局算例与平滑过渡”可折叠抽屉（消除戛然而止） */
export const FailureResolutionDrawer: React.FC<{
  chapterId: string;
  onNavigateChapter: (id: string) => void;
}> = ({ chapterId, onNavigateChapter }) => {
  const res = FAILURE_RESOLUTIONS[chapterId];
  const [open, setOpen] = useState(false);
  if (!res) return null;

  return (
    <>
      <div className="resolution-drawer" id={`${chapterId.toLowerCase()}-resolution`}>
      <button
        type="button"
        className="resolution-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', textAlign: 'left', flex: 1, minWidth: 0 }}>
          <span className="resolution-badge">还没说完 · 破局算例</span>
          <span className="resolution-title">{res.teaseTitle}</span>
        </div>
        <span className="resolution-action">
          {open ? '收起' : '展开算例与过渡'}
          {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </span>
      </button>

      {open && (
        <div className="resolution-body">
          <div className="resolution-step">
            <strong>① 为什么会卡在这里？</strong>
            {res.whyStuck}
          </div>
          <div className="resolution-step">
            <strong>② {res.workedExampleTitle}</strong>
            <ol className="resolution-step-list">
              {res.workedSteps.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
            <div className="resolution-formula">
              <MathTex display tex={res.formulaTex} />
            </div>
          </div>
          <div className="resolution-bridge">
            <span>
              <strong>③ 平滑衔接下文：</strong>
              {res.smoothBridge}
            </span>
            {res.targetChapterId && (
              <button
                type="button"
                className="lab-btn primary"
                style={{ padding: '4px 11px', fontSize: 12, whiteSpace: 'nowrap', flexShrink: 0 }}
                onClick={() => onNavigateChapter(res.targetChapterId!)}
              >
                {res.targetLabel ?? `前往 ${res.targetChapterId}`} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
    <AiEraChapterSuite chapterId={chapterId} />
    </>
  );
};
