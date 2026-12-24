import React, { Suspense, useEffect, useState } from 'react';
import { BookOpen, Brain, Check, Compass, Layers, Link2, Menu, Network, Search, X, Zap } from 'lucide-react';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { BasisCardsView } from './components/GlobalViews/BasisCardsView';
import { ChapterRoadmapPlaceholder } from './components/GlobalViews/ChapterRoadmapPlaceholder';
import { IsomorphismGraphView } from './components/GlobalViews/IsomorphismGraphView';
import { PlaybookView } from './components/GlobalViews/PlaybookView';
import { ACTS, CHAPTERS } from './data/curriculum';
import { formatHashRoute, parseHashRoute, useStudyStore, type ViewMode } from './state/studyStore';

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

const ACT_CAPSTONES: Record<number, { chapterId: string; anchorId: string; title: string }> = {
  1: { chapterId: 'U03', anchorId: 'act1-capstone', title: '第 1 幕综合实验：图像通信链路' },
  2: { chapterId: 'U07', anchorId: 'act2-capstone', title: '第 2 幕综合实验：音视频与 3D' },
  3: { chapterId: 'U10', anchorId: 'act3-capstone', title: '第 3 幕综合实验：声场与降噪' },
  4: { chapterId: 'U15', anchorId: 'act4-capstone', title: '第 4 幕综合实验：智驾与复原' },
  5: { chapterId: 'U20', anchorId: 'act5-capstone', title: '第 5 幕综合实验：修复打擂台' },
};

export default function App() {
  const initialRoute = typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { mode: 'reader' as ViewMode, chapterId: 'U00', anchorId: null };
  const [mode, setMode] = useState<ViewMode>(initialRoute.mode);
  const [activeChapterId, setActiveChapterId] = useState<string>(initialRoute.chapterId);
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(initialRoute.anchorId);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const { state: studyState, markChapterVisited, unlockedCardIds, exploredUnitCount } = useStudyStore();

  const activeChapter = CHAPTERS.find((c) => c.id === activeChapterId) ?? CHAPTERS[0];

  // 记录已访问章节并自动解锁对应基函数身份证
  useEffect(() => {
    if (mode === 'reader') {
      markChapterVisited(activeChapterId);
    }
  }, [mode, activeChapterId, markChapterVisited]);

  // 同步 URL Hash，刷新页面与浏览器前进/后退不丢位置
  useEffect(() => {
    const targetHash = formatHashRoute(mode, activeChapterId, pendingAnchor);
    if (window.location.hash !== targetHash && !pendingAnchor) {
      window.history.replaceState(null, '', targetHash);
    }
  }, [mode, activeChapterId, pendingAnchor]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      setMode(parsed.mode);
      if (parsed.mode === 'reader') {
        setActiveChapterId(parsed.chapterId);
        setPendingAnchor(parsed.anchorId);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [mode, activeChapterId]);

  const navigateChapter = (id: string) => {
    setPendingAnchor(null);
    setActiveChapterId(id);
    setMode('reader');
    setSidebarOpen(false);
    window.history.pushState(null, '', formatHashRoute('reader', id, null));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToAnchor = (chapterId: string, anchorId: string) => {
    setActiveChapterId(chapterId);
    setMode('reader');
    setSidebarOpen(false);
    setPendingAnchor(anchorId);
    window.history.pushState(null, '', formatHashRoute('reader', chapterId, anchorId));
  };

  const copyShareUrl = () => {
    const url = `${window.location.origin}${window.location.pathname}${formatHashRoute(mode, activeChapterId, null)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  useEffect(() => {
    if (!pendingAnchor || mode !== 'reader') return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts++;
      const el = document.getElementById(pendingAnchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setPendingAnchor(null);
        window.clearInterval(timer);
      } else if (attempts >= 40) {
        setPendingAnchor(null);
        window.clearInterval(timer);
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [pendingAnchor, activeChapterId, mode]);

  const switchMode = (next: ViewMode) => {
    setMode(next);
    setSidebarOpen(false);
    window.history.pushState(null, '', formatHashRoute(next, activeChapterId, null));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
        return <U03Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U04':
        return <U04Chapter onNavigateChapter={navigateChapter} />;
      case 'U05':
        return <U05Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U06':
        return <U06Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U07':
        return <U07Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U08':
        return <U08Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U09':
        return <U09Chapter onNavigateChapter={navigateChapter} />;
      case 'U10':
        return <U10Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U11':
        return <U11Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U12':
        return <U12Chapter onNavigateChapter={navigateChapter} />;
      case 'U13':
        return <U13Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U14':
        return <U14Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
      case 'U15':
        return <U15Chapter onNavigateChapter={navigateChapter} onOpenBasisCards={openCards} />;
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

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="教材导航">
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
                  已探索 <strong>{exploredUnitCount}</strong>/20 讲 · 集卡 <strong>{unlockedCardIds.size}</strong>/16
                </span>
                <button
                  type="button"
                  className="share-mini-btn"
                  onClick={copyShareUrl}
                  title="复制当前章节或实验台的 GitHub Pages 直达链接"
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
            className={`mode-btn ${mode === 'reader' ? 'active' : ''}`}
            onClick={() => switchMode('reader')}
          >
            <BookOpen size={14} /> 教材正文
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'cards' ? 'active' : ''}`}
            onClick={() => switchMode('cards')}
          >
            <Layers size={14} /> 基函数身份证
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'playbook' ? 'active' : ''}`}
            onClick={() => switchMode('playbook')}
          >
            <Compass size={14} /> 五步方法论
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'graph' ? 'active' : ''}`}
            onClick={() => switchMode('graph')}
          >
            <Network size={14} /> 同构图谱
          </button>
          <button
            type="button"
            className={`mode-btn theater-mode-btn ${mode === 'theater' ? 'active' : ''}`}
            onClick={() => switchMode('theater')}
          >
            <Zap size={14} /> 跨学科共基震撼馆（6 组同屏）
          </button>
          <button
            type="button"
            className={`mode-btn ai-mode-btn ${mode === 'ai-lab' ? 'active' : ''}`}
            onClick={() => switchMode('ai-lab')}
          >
            <Brain size={14} /> AI 架构几何透视（CNN·GNN·TF）
          </button>
        </div>

        <nav className="sidebar-scroll">
          <div className="act-group">
            <div className="act-label">序言 · 全书总纲</div>
            <button
              type="button"
              className={`chapter-nav-item preface-nav-item ${mode === 'reader' && activeChapterId === 'U00' ? 'active' : ''}`}
              onClick={() => navigateChapter('U00')}
            >
              <span className="nav-code" style={{ color: '#4f46e5' }}>U00</span>
              <span className="nav-title">序言与全书导论</span>
              <span className="nav-pill new">导读</span>
            </button>
          </div>
          {ACTS.map((act) => (
            <div className="act-group" key={act.id}>
              <div className="act-label">{act.title}</div>
              {CHAPTERS.filter((c) => c.act === act.id).map((chapter) => {
                const isActive = mode === 'reader' && activeChapterId === chapter.id;
                const isVisited = studyState.visitedChapters.includes(chapter.id);
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    className={`chapter-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => navigateChapter(chapter.id)}
                  >
                    <span className="nav-code">{chapter.id}</span>
                    <span className="nav-title">{chapter.title}</span>
                    {isVisited && <span className="visited-dot" title="已探索本讲" aria-label="已探索" />}
                  </button>
                );
              })}
              {ACT_CAPSTONES[act.id] && (
                <button
                  type="button"
                  className="chapter-nav-item capstone-nav-item"
                  onClick={() => navigateToAnchor(ACT_CAPSTONES[act.id].chapterId, ACT_CAPSTONES[act.id].anchorId)}
                >
                  <span className="nav-code" style={{ color: '#4f46e5', minWidth: 16 }}>★</span>
                  <span className="nav-title">{ACT_CAPSTONES[act.id].title}</span>
                </button>
              )}
            </div>
          ))}
        </nav>
      </aside>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header className="mobile-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="打开目录"
          >
            <Menu size={18} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 15 }}>
            基与投影 ·{' '}
            {mode === 'reader'
              ? activeChapterId === 'U00'
                ? '第〇章 序言与全书导论'
                : `${activeChapter.id} ${activeChapter.title}`
              : mode === 'cards'
                ? '基函数身份证'
                : mode === 'playbook'
                  ? '五步方法论'
                  : mode === 'theater'
                    ? '跨学科共基震撼馆'
                    : mode === 'ai-lab'
                      ? 'AI 架构几何透视'
                      : '同构图谱'}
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
          onSelectTarget={(target) => {
            if (target.mode !== 'reader') {
              switchMode(target.mode);
            } else if (target.chapterId && target.anchorId) {
              navigateToAnchor(target.chapterId, target.anchorId);
            } else if (target.chapterId) {
              navigateChapter(target.chapterId);
            }
          }}
        />

        <main className="main-area">
          {mode === 'reader' ? (
            <Suspense
              fallback={
                <div className="prose" style={{ padding: '48px 0', color: 'var(--text-muted)' }}>
                  正在加载章节与交互实验…
                </div>
              }
            >
              {renderChapter()}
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
          ) : (
            <IsomorphismGraphView onNavigateChapter={navigateChapter} onOpenTheater={() => switchMode('theater')} />
          )}
        </main>
      </div>
    </div>
  );
}
