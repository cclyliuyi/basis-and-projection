import React, { Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Box, Brain, Check, ChevronRight, CircleHelp, Compass, Layers, Link2, Menu, Network, NotebookPen, Search, X, Zap } from 'lucide-react';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { BasisCardsView } from './components/GlobalViews/BasisCardsView';
import { ChapterRoadmapPlaceholder } from './components/GlobalViews/ChapterRoadmapPlaceholder';
import { IsomorphismGraphView } from './components/GlobalViews/IsomorphismGraphView';
import { PlaybookView } from './components/GlobalViews/PlaybookView';
import type { StepId } from './data/discoveryPath';
import { ACT_LABS, ACTS, CHAPTERS, PREFACE_TITLE } from './data/curriculum';
import { QUESTION_GUIDES, STEP_BY_ID, isGuideStep } from './data/questionGuides';
import { chapterRoute, formatHashRoute, guideIndex, parseHashRoute, stepRoute, type StudyRoute, type ToolMode } from './state/routes';
import { useStudyStore } from './state/studyStore';

const QuestionIndex = React.lazy(() => import('./components/discovery/QuestionIndex'));

const DiscoveryReader = React.lazy(() => import('./components/discovery/DiscoveryReader'));
const U00PrefaceChapter = React.lazy(() => import('./chapters/U00PrefaceChapter').then((m) => ({ default: m.U00PrefaceChapter })));
const U01Chapter = React.lazy(() => import('./chapters/U01Chapter').then((m) => ({ default: m.U01Chapter })));
const U02Chapter = React.lazy(() => import('./chapters/U02Chapter').then((m) => ({ default: m.U02Chapter })));
const U03Chapter = React.lazy(() => import('./chapters/U03Chapter').then((m) => ({ default: m.U03Chapter })));
const U04Chapter = React.lazy(() => import('./chapters/U04Chapter').then((m) => ({ default: m.U04Chapter })));
const U05Chapter = React.lazy(() => import('./chapters/U05Chapter').then((m) => ({ default: m.U05Chapter })));
const U06Chapter = React.lazy(() => import('./chapters/U06Chapter').then((m) => ({ default: m.U06Chapter })));
const U07Chapter = React.lazy(() => import('./chapters/U07Chapter').then((m) => ({ default: m.U07Chapter })));
const U08Chapter = React.lazy(() => import('./chapters/U08Chapter').then((m) => ({ default: m.U08Chapter })));
const U09Chapter = React.lazy(() => import('./chapters/U09Chapter').then((m) => ({ default: m.U09Chapter })));
const U10Chapter = React.lazy(() => import('./chapters/U10Chapter').then((m) => ({ default: m.U10Chapter })));
const U11Chapter = React.lazy(() => import('./chapters/U11Chapter').then((m) => ({ default: m.U11Chapter })));
const U12Chapter = React.lazy(() => import('./chapters/U12Chapter').then((m) => ({ default: m.U12Chapter })));
const U13Chapter = React.lazy(() => import('./chapters/U13Chapter').then((m) => ({ default: m.U13Chapter })));
const U14Chapter = React.lazy(() => import('./chapters/U14Chapter').then((m) => ({ default: m.U14Chapter })));
const U15Chapter = React.lazy(() => import('./chapters/U15Chapter').then((m) => ({ default: m.U15Chapter })));
const U16Chapter = React.lazy(() => import('./chapters/U16Chapter').then((m) => ({ default: m.U16Chapter })));
const U17Chapter = React.lazy(() => import('./chapters/U17Chapter').then((m) => ({ default: m.U17Chapter })));
const U18Chapter = React.lazy(() => import('./chapters/U18Chapter').then((m) => ({ default: m.U18Chapter })));
const U19Chapter = React.lazy(() => import('./chapters/U19Chapter').then((m) => ({ default: m.U19Chapter })));
const U20Chapter = React.lazy(() => import('./chapters/U20Chapter').then((m) => ({ default: m.U20Chapter })));
const CrossDomainTheaterView = React.lazy(() =>
  import('./components/GlobalViews/CrossDomainTheaterView').then((m) => ({ default: m.CrossDomainTheaterView })),
);
const AiGeometrySuperLabView = React.lazy(() =>
  import('./components/GlobalViews/AiGeometrySuperLabView').then((m) => ({ default: m.AiGeometrySuperLabView })),
);
const SpatialLab3DView = React.lazy(() =>
  import('./components/GlobalViews/SpatialLab3DView').then((m) => ({ default: m.SpatialLab3DView })),
);

const TOOL_TITLES: Record<ToolMode, string> = {
  cards: '基函数身份证', playbook: '五步方法论', theater: '跨学科共基震撼馆',
  'ai-lab': 'AI 架构几何透视', 'lab-3d': '3D 空间几何实验室', graph: '同构图谱', notebook: '我的手记',
};

function currentLocation(): { route: StudyRoute; fromStep: StepId | null } {
  const route = parseHashRoute(typeof window === 'undefined' ? '' : window.location.hash);
  const from: unknown = typeof window !== 'undefined' && window.history.state?.fromStep;
  return { route, fromStep: typeof from === 'string' && (from === 'notebook' || isGuideStep(from)) ? from : null };
}

export default function App() {
  const [{ route, fromStep }, setLocation] = useState(currentLocation);
  const { mode, anchorId: anchor } = route;
  const activeChapterId = route.mode === 'reader' ? route.chapterId : '';
  const guide = route.mode === 'guide' ? route.guide : null;
  const activeLab = ACT_LABS.find(lab => lab.chapterId === activeChapterId && lab.anchorId === anchor);
  const sidebarNav = useRef<HTMLElement>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const { state: studyState, markChapterVisited, unlockedCardIds, exploredUnitCount } = useStudyStore();

  const activeChapter = CHAPTERS.find((c) => c.id === activeChapterId) ?? CHAPTERS[0];
  const pageTitle = route.mode === 'guide'
    ? route.guide.name + ' · 问题导学' + (route.anchorId ? ' · ' + STEP_BY_ID[route.anchorId].label : '')
    : route.mode === 'reader'
      ? activeLab ? '进阶实验 · ' + activeLab.short
        : activeChapterId === 'U00' ? 'U00 ' + PREFACE_TITLE : activeChapterId + ' ' + activeChapter.title
      : TOOL_TITLES[route.mode];

  useEffect(() => {
    document.title = pageTitle + ' · 基与投影';
  }, [pageTitle]);

  useEffect(() => {
    if (activeChapterId) markChapterVisited(activeChapterId);
  }, [activeChapterId, markChapterVisited]);

  useEffect(() => {
    const hash = formatHashRoute(route);
    if (window.location.hash !== hash) window.history.replaceState(window.history.state, '', hash);
  }, [route]);

  useEffect(() => {
    const sync = () => {
      setLocation(currentLocation());
      setSidebarOpen(false);
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  // 从搜索、书签和跨幕翻页进入时，也让当前入口在目录自己的滚动区内可见。
  useEffect(() => {
    const nav = sidebarNav.current;
    const selected = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !selected) return;
    const box = nav.scrollHeight > nav.clientHeight ? nav : nav.parentElement!;
    const bounds = box.getBoundingClientRect();
    const top = bounds.top + (box === nav ? 0 : box.querySelector('.sidebar-brand')!.clientHeight);
    const rect = selected.getBoundingClientRect();
    if (rect.top < top || rect.bottom > bounds.bottom) {
      box.scrollTop += rect.top - top - Math.min(55, bounds.height / 3);
    }
  }, [route, sidebarOpen]);

  // 全局快捷键 Ctrl+K / Cmd+K 呼出秒搜
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScrollPct(max > 0 ? Math.min(100, Math.max(0, (doc.scrollTop / max) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    observer?.observe(document.body);
    onScroll();
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [mode, activeChapterId]);

  const navigate = (target: StudyRoute, origin?: StepId) => {
    const hash = formatHashRoute(target);
    const state = origin ? { fromStep: origin } : null;
    if (hash !== window.location.hash) window.history.pushState(state, '', hash);
    else window.history.replaceState(state, '', hash);
    setLocation({ route: target, fromStep: origin ?? null });
    setSidebarOpen(false);
  };

  const navigateToAnchor = (chapter: string, target: string | null) => navigate(chapterRoute(chapter, target));
  const navigateChapter = (id: string) => navigate(chapterRoute(id));

  const copyShareUrl = async () => {
    const url = new URL(window.location.href);
    url.hash = formatHashRoute(route);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      window.prompt('请复制当前阅读位置', url.href);
    }
  };

  useEffect(() => {
    if (mode !== 'reader' || !anchor) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    // 锚点必须保留在地址栏中，以便刷新、前进/后退和分享原实验。
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts++;
      const el = document.getElementById(anchor);
      if (el) {
        el.scrollIntoView({ behavior: 'instant', block: 'start' });
        window.clearInterval(timer);
      } else if (attempts >= 40) {
        window.clearInterval(timer);
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [anchor, mode, route]);

  const switchMode = (next: ToolMode) => navigate({ mode: next });

  const openCards = () => switchMode('cards');

  const renderChapter = () => {
    if (activeChapterId === 'U00') {
      return (
        <U00PrefaceChapter
          onNavigateChapter={navigateChapter}
          onNavigateAnchor={navigateToAnchor}
          onSwitchMode={switchMode}
        />
      );
    }
    switch (activeChapter.id) {
      case 'U01':
        return (
          <U01Chapter
            onNavigateChapter={navigateChapter}
            onOpenBasisCards={openCards}
            onOpenTheater={() => switchMode('theater')}
            onOpenAiLab={() => switchMode('ai-lab')}
            onNavigateAnchor={navigateToAnchor}
          />
        );
      case 'U02':
        return <U02Chapter onNavigateChapter={navigateChapter} />;
      case 'U03':
        return <U03Chapter onNavigateChapter={navigateChapter} onNavigateAnchor={navigateToAnchor} onOpenBasisCards={openCards} />;
      case 'U04':
        return <U04Chapter onNavigateChapter={navigateChapter} />;
      case 'U05':
        return <U05Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U06':
        return <U06Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U07':
        return <U07Chapter onNavigateChapter={navigateChapter} onNavigateAnchor={navigateToAnchor} onOpenBasisCards={openCards} />;
      case 'U08':
        return <U08Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U09':
        return <U09Chapter onNavigateChapter={navigateChapter} />;
      case 'U10':
        return <U10Chapter onNavigateChapter={navigateChapter} onNavigateAnchor={navigateToAnchor} onOpenBasisCards={openCards} />;
      case 'U11':
        return <U11Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U12':
        return <U12Chapter onNavigateChapter={navigateChapter} />;
      case 'U13':
        return <U13Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U14':
        return <U14Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U15':
        return <U15Chapter onNavigateChapter={navigateChapter} onNavigateAnchor={navigateToAnchor} onOpenBasisCards={openCards} />;
      case 'U16':
        return <U16Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U17':
        return <U17Chapter onNavigateChapter={navigateChapter} onOpenAiLab={() => switchMode('ai-lab')} />;
      case 'U18':
        return <U18Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} onOpenAiLab={() => switchMode('ai-lab')} />;
      case 'U19':
        return <U19Chapter onNavigateChapter={navigateChapter} />;
      case 'U20':
        return <U20Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      default:
        return (
          <ChapterRoadmapPlaceholder
            chapter={activeChapter}
            onNavigateChapter={navigateChapter}
            onOpenBasisCards={openCards}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <div className="reading-progress" aria-hidden="true">
        <div className="reading-progress-bar" style={{ width: `${scrollPct}%` }} />
      </div>

      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside id="book-menu" className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="教材导航"
        onKeyDown={e => { if (e.key === 'Escape') setSidebarOpen(false); }}>
        <div className="sidebar-brand">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="brand-eyebrow">Explorable Textbook</div>
              <h1 className="brand-title">基与投影</h1>
              <p className="brand-sub">从基函数出发的跨学科方法论 · 五幕 20 讲</p>
            </div>
            <button
              type="button"
              className="mobile-menu-btn"
              style={{ display: sidebarOpen ? 'inline-flex' : 'none' }}
              onClick={() => setSidebarOpen(false)}
              aria-label="关闭目录"
            >
              <X size={16} />
            </button>
          </div>

          <div className="sidebar-quick-actions">
            <button
              type="button"
              className="sidebar-search-trigger"
              onClick={() => setSearchOpen(true)}
              title="按 Ctrl+K 随时检索全书概念、黑话与实验台"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Search size={13.5} /> 搜索概念 / 症状 / 实验
              </span>
              <kbd className="search-kbd">Ctrl K</kbd>
            </button>

            <div className="sidebar-progress-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                  正文 <strong>{exploredUnitCount}</strong>/20 讲 · 集卡 <strong>{unlockedCardIds.size}</strong>/16
                </span>
                <button
                  type="button"
                  className="share-mini-btn"
                  onClick={copyShareUrl}
                  title="复制当前学习步骤或实验的链接"
                >
                  {copiedLink ? <><Check size={11} /> 已复制</> : <><Link2 size={11} /> 分享链接</>}
                </button>
              </div>
              <div className="sidebar-progress-track">
                <div
                  className="sidebar-progress-fill"
                  style={{ width: `${Math.min(100, (exploredUnitCount / 20) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="sidebar-modes">
          <button
            type="button"
            className={`mode-btn ${mode === 'notebook' ? 'active' : ''}`}
            aria-current={mode === 'notebook' ? 'page' : undefined}
            onClick={() => switchMode('notebook')}
          >
            <NotebookPen size={14} /> 我的手记
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'cards' ? 'active' : ''}`}
            aria-current={mode === 'cards' ? 'page' : undefined}
            onClick={() => switchMode('cards')}
          >
            <Layers size={14} /> 基函数身份证
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'playbook' ? 'active' : ''}`}
            aria-current={mode === 'playbook' ? 'page' : undefined}
            onClick={() => switchMode('playbook')}
          >
            <Compass size={14} /> 五步方法论
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'graph' ? 'active' : ''}`}
            aria-current={mode === 'graph' ? 'page' : undefined}
            onClick={() => switchMode('graph')}
          >
            <Network size={14} /> 同构图谱
          </button>
          <button
            type="button"
            className={`mode-btn theater-mode-btn ${mode === 'theater' ? 'active' : ''}`}
            aria-current={mode === 'theater' ? 'page' : undefined}
            onClick={() => switchMode('theater')}
          >
            <Zap size={14} /> 跨学科共基震撼馆（12 组同屏）
          </button>
          <button
            type="button"
            className={`mode-btn ai-mode-btn ${mode === 'ai-lab' ? 'active' : ''}`}
            aria-current={mode === 'ai-lab' ? 'page' : undefined}
            onClick={() => switchMode('ai-lab')}
          >
            <Brain size={14} /> AI 架构几何透视（CNN·GNN·TF）
          </button>
          <button
            type="button"
            className={`mode-btn lab3d-mode-btn ${mode === 'lab-3d' ? 'active' : ''}`}
            aria-current={mode === 'lab-3d' ? 'page' : undefined}
            onClick={() => switchMode('lab-3d')}
          >
            <Box size={14} /> 3D 空间几何实验室（12 组可旋转）
          </button>
        </div>

        <nav className="sidebar-scroll" ref={sidebarNav} aria-label="五幕导学与正文目录">
          <div className="act-group">
            <div className="act-label">序言 · 全书总纲</div>
            <button
              type="button"
              className={`chapter-nav-item preface-nav-item ${mode === 'reader' && activeChapterId === 'U00' ? 'active' : ''}`}
              aria-current={activeChapterId === 'U00' ? 'page' : undefined}
              onClick={() => navigateChapter('U00')}
            >
              <span className="nav-code" style={{ color: '#4f46e5' }}>U00</span>
              <span className="nav-title">{PREFACE_TITLE}</span>
            </button>
          </div>
          {ACTS.map((act) => {
            const questions = QUESTION_GUIDES.find(g => g.id === act.id)!;
            const lab = ACT_LABS.find(l => l.act === act.id)!;
            const selected = guide === questions;
            return <div className="act-group" key={act.id}>
              <div className="act-label">{act.title}</div>
              <button
                type="button"
                className={`guide-nav-item ${selected ? 'active' : ''}`}
                aria-current={selected ? 'page' : undefined}
                aria-label={questions.name + '问题导学 · ' + questions.subject}
                onClick={() => navigate(guideIndex(questions))}
              >
                <CircleHelp size={15} /><strong>问题导学</strong>
                <span>{questions.subject}</span><ChevronRight size={14} />
              </button>
              {CHAPTERS.filter((c) => c.act === act.id).map((chapter) => {
                const isActive = activeChapterId === chapter.id && !activeLab;
                const isVisited = studyState.visitedChapters.includes(chapter.id);
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    className={`chapter-nav-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => navigateChapter(chapter.id)}
                  >
                    <span className="nav-code">{chapter.id}</span>
                    <span className="nav-title">{chapter.title}</span>
                    {isVisited && <span className="visited-dot" title="已探索本讲" aria-label="已探索" />}
                  </button>
                );
              })}
              <button
                type="button"
                className={`chapter-nav-item capstone-nav-item ${activeLab === lab ? 'active' : ''}`}
                aria-current={activeLab === lab ? 'page' : undefined}
                onClick={() => navigateToAnchor(lab.chapterId, lab.anchorId)}
              >
                <span className="nav-code" style={{ color: '#4f46e5', minWidth: 16 }}>★</span>
                <span className="nav-title">进阶实验 · {lab.short}</span>
              </button>
            </div>;
          })}
        </nav>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header className="mobile-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="打开目录" aria-expanded={sidebarOpen} aria-controls="book-menu"
          >
            <Menu size={18} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 15 }}>
            {route.mode === 'guide' && route.anchorId
              ? route.guide.name + '导学 · ' + STEP_BY_ID[route.anchorId].label
              : route.mode === 'reader' ? pageTitle : '基与投影 · ' + pageTitle}
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSearchOpen(true)}
              aria-label="全局搜索"
              title="搜索 (Ctrl+K)"
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={copyShareUrl}
              aria-label="复制分享链接"
              title="复制直达链接"
            >
              {copiedLink ? <Check size={16} color="#059669" /> : <Link2 size={16} />}
            </button>
          </div>
        </header>

        <GlobalSearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelectTarget={navigate}
        />

        <main className="main-area">
          {route.mode === 'reader' || route.mode === 'guide' || route.mode === 'notebook' ? (
            <Suspense
              fallback={
                <div className="prose" style={{ padding: '48px 0', color: 'var(--text-muted)' }}>
                  正在加载章节与交互实验…
                </div>
              }
            >
              {route.mode === 'guide' && !route.anchorId ? (
                <QuestionIndex guide={route.guide} />
              ) : route.mode !== 'reader' ? (
                <DiscoveryReader
                  key={route.anchorId ?? 'notebook'}
                  id={route.anchorId ?? 'notebook'}
                  open={id => navigate(stepRoute(id))}
                  onRead={(chapter, target) => navigate(chapterRoute(chapter, target), route.anchorId ?? 'notebook')}
                />
              ) : (
                <>
                  {fromStep && (
                    <div className="chapter-container advanced-banner">
                      <button className="lab-btn" type="button" onClick={() => navigate(stepRoute(fromStep))}>
                        <ArrowLeft size={15} /> {fromStep === 'notebook' ? '回到我的手记' : '回到问题导学 · ' + STEP_BY_ID[fromStep].label}
                      </button>
                      <span>{activeLab ? pageTitle : '进阶阅读 · ' + pageTitle}</span>
                    </div>
                  )}
                  {renderChapter()}
                </>
              )}
            </Suspense>
          ) : mode === 'cards' ? (
            <BasisCardsView onNavigateChapter={navigateChapter} />
          ) : mode === 'playbook' ? (
            <PlaybookView onNavigateChapter={navigateChapter} />
          ) : mode === 'theater' ? (
            <Suspense fallback={<div className="prose" style={{ padding: '48px 0', color: 'var(--text-muted)' }}>正在打开跨学科共基震撼馆…</div>}>
              <CrossDomainTheaterView onNavigateChapter={navigateChapter} onNavigateAnchor={navigateToAnchor} />
            </Suspense>
          ) : mode === 'ai-lab' ? (
            <Suspense fallback={<div className="prose" style={{ padding: '48px 0', color: 'var(--text-muted)' }}>正在打开 AI 架构几何透视实验室…</div>}>
              <AiGeometrySuperLabView onNavigateChapter={navigateChapter} />
            </Suspense>
          ) : mode === 'lab-3d' ? (
            <Suspense fallback={<div className="prose" style={{ padding: '48px 0', color: 'var(--text-muted)' }}>正在打开 3D 空间几何实验室…</div>}>
              <SpatialLab3DView onNavigateChapter={navigateChapter} />
            </Suspense>
          ) : (
            <IsomorphismGraphView onNavigateChapter={navigateChapter} onOpenTheater={() => switchMode('theater')} />
          )}
        </main>
      </div>
    </div>
  );
}
