import React from 'react';
import { ArrowLeft, ArrowRight, FlaskConical, Layers, ShieldAlert } from 'lucide-react';
import { BASIS_CARDS } from '../../data/basisCards';
import { ACTS, CHAPTERS, type ChapterMeta } from '../../data/curriculum';

interface ChapterRoadmapPlaceholderProps {
  chapter: ChapterMeta;
  onNavigateChapter: (id: string) => void;
  onOpenBasisCards: () => void;
}

export const ChapterRoadmapPlaceholder: React.FC<ChapterRoadmapPlaceholderProps> = ({
  chapter,
  onNavigateChapter,
  onOpenBasisCards,
}) => {
  const act = ACTS.find((a) => a.id === chapter.act);
  const idx = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prevChapter = idx > 0 ? CHAPTERS[idx - 1] : null;
  const nextChapter = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
  const unlockedCards = BASIS_CARDS.filter((c) => chapter.unlocksBasisIds.includes(c.id));

  return (
    <article className="chapter-container">
      <header className="chapter-hero">
        <div className="hero-meta-row">
          <span className="meta-chip blue">
            {chapter.id} · {act?.title.split('·')[0].trim()}
          </span>
          <span className="meta-chip purple">{chapter.playbookStep}</span>
          {chapter.isAddedChapter && <span className="meta-chip orange">重塑补全单元</span>}
          <span className="meta-chip">规划蓝图 · 待逐章迁移精雕</span>
        </div>
        <h1 className="chapter-title">{chapter.title}</h1>
        <p className="chapter-subtitle">{chapter.subtitle}</p>
      </header>

      <div className="status-banner info" style={{ maxWidth: 740, margin: '0 auto 24px' }}>
        本章将严格按照 <strong>U01《函数也是向量》黄金样板</strong> 的五段式标准（碰壁钩子 → 无跳步核心证明与联动实验 → 跨域深剖 → 失效实验室 → 身份证入库与问题阶梯）逐章精雕建设。
      </div>

      <div className="lab-card" style={{ maxWidth: 740 }}>
        <div className="lab-header">
          <h4 className="lab-title">本章设计蓝图</h4>
          <button
            type="button"
            className="lab-btn primary"
            onClick={() => onNavigateChapter('U01')}
          >
            先体验已建成的 U01 样板章 <ArrowRight size={14} />
          </button>
        </div>
        <div className="lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div className="metric-label">核心无跳步证明闭环</div>
            <p style={{ margin: '4px 0 0', fontSize: 15, fontWeight: 600 }}>{chapter.coreProof}</p>
          </div>

          <div>
            <div className="metric-label">
              <FlaskConical size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
              计划嵌入式交互实验
            </div>
            <ul style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 14.5 }}>
              {chapter.plannedLabs.map((lab) => (
                <li key={lab}>{lab}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="metric-label" style={{ color: 'var(--math-error)' }}>
              <ShieldAlert size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
              失效实验室设计
            </div>
            <p style={{ margin: '4px 0 0', fontSize: 14.5 }}>{chapter.failureExperiment}</p>
          </div>

          <div>
            <div className="metric-label">跨域深剖同构</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              {chapter.isomorphisms.map((iso) => (
                <span key={iso} className="meta-chip blue">
                  {iso}
                </span>
              ))}
            </div>
          </div>

          {unlockedCards.length > 0 && (
            <div>
              <div className="metric-label">
                <Layers size={13} style={{ verticalAlign: -2, marginRight: 4 }} />
                本章将解锁的基函数身份证
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                {unlockedCards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="lab-btn"
                    onClick={onOpenBasisCards}
                  >
                    {c.id} · {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="metric-label">跨章节关联</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {chapter.crossLinks.map((cid) => (
                <button
                  key={cid}
                  type="button"
                  className="lab-btn"
                  style={{ padding: '3px 10px', fontSize: 12 }}
                  onClick={() => onNavigateChapter(cid)}
                >
                  {cid}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="chapter-footer-nav">
        {prevChapter ? (
          <button type="button" className="lab-btn" onClick={() => onNavigateChapter(prevChapter.id)}>
            <ArrowLeft size={14} /> {prevChapter.id} {prevChapter.title}
          </button>
        ) : (
          <span />
        )}
        {nextChapter ? (
          <button type="button" className="lab-btn" onClick={() => onNavigateChapter(nextChapter.id)}>
            {nextChapter.id} {nextChapter.title} <ArrowRight size={14} />
          </button>
        ) : (
          <span />
        )}
      </footer>
    </article>
  );
};
