import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ACTS, CHAPTERS, META_IDEAS, type MetaIdeaId } from '../../data/curriculum';
import { GRAPH_EDGES, GRAPH_NODES, type GraphEdge } from '../../data/isomorphismGraph';

interface IsomorphismGraphViewProps {
  onNavigateChapter: (id: string) => void;
  onOpenTheater?: () => void;
}

export const IsomorphismGraphView: React.FC<IsomorphismGraphViewProps> = ({
  onNavigateChapter,
  onOpenTheater,
}) => {
  const [filterIdea, setFilterIdea] = useState<MetaIdeaId | 'ALL'>('ALL');
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const [hoverEdge, setHoverEdge] = useState<GraphEdge | null>(null);

  const ideaColor = (id: MetaIdeaId) => META_IDEAS.find((m) => m.id === id)?.color ?? '#64748b';
  const nodeMap = useMemo(() => new Map(GRAPH_NODES.map((n) => [n.id, n])), []);

  const relatedEdges = useMemo(() => {
    if (!hoverNodeId) return [];
    return GRAPH_EDGES.filter((e) => e.source === hoverNodeId || e.target === hoverNodeId);
  }, [hoverNodeId]);

  const hoveredChapter = hoverNodeId ? CHAPTERS.find((c) => c.id === hoverNodeId) : null;

  return (
    <div className="chapter-container">
      <header className="global-header">
        <div className="hero-meta-row">
          <span className="meta-chip blue">全书总控地图</span>
          <span className="meta-chip purple">五幕 20 讲 · {GRAPH_EDGES.length} 条核心同构边</span>
        </div>
        <h1>全书跨域同构知识图谱</h1>
        <p>
          点击下方 M1–M7 标签按元思想高亮对应连边；悬停节点或连边查看跨章节同构解释；点击任意节点直接跳转到对应章节。
        </p>
        {onOpenTheater && (
          <div style={{ marginTop: 10 }}>
            <button type="button" className="lab-btn primary" onClick={onOpenTheater}>
              ⚡ 打开「跨学科共基震撼馆」实时同屏实验（12 组）
            </button>
          </div>
        )}
      </header>

      <div className="lab-controls">
        <button
          type="button"
          className={`lab-btn ${filterIdea === 'ALL' ? 'primary' : ''}`}
          onClick={() => setFilterIdea('ALL')}
        >
          全部元思想
        </button>
        {META_IDEAS.map((m) => {
          const active = filterIdea === m.id;
          return (
            <button
              key={m.id}
              type="button"
              className="lab-btn"
              style={
                active
                  ? { background: m.color, borderColor: m.color, color: '#fff' }
                  : { borderColor: `${m.color}55`, color: m.color }
              }
              onClick={() => setFilterIdea(active ? 'ALL' : m.id)}
            >
              {m.id} {m.name}
            </button>
          );
        })}
      </div>

      <div className="lab-card" style={{ marginTop: 10 }}>
        <div className="lab-body" style={{ padding: 14 }}>
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox="0 0 1000 570" style={{ width: '100%', minWidth: 620, display: 'block' }}>
              {/* 五幕背景列标 */}
              {[95, 295, 500, 700, 900].map((cx, i) => (
                <g key={ACTS[i].id}>
                  <rect
                    x={cx - 86}
                    y={14}
                    width={172}
                    height={540}
                    rx={12}
                    fill={i % 2 === 0 ? '#faf9f6' : '#f4f2ec'}
                    stroke="#e5e2dc"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={cx}
                    y={36}
                    textAnchor="middle"
                    fontSize={11.5}
                    fontWeight={700}
                    fill="#64748b"
                  >
                    第{['一', '二', '三', '四', '五'][i]}幕
                  </text>
                </g>
              ))}

              {/* 同构连边 */}
              {GRAPH_EDGES.map((edge, idx) => {
                const s = nodeMap.get(edge.source);
                const t = nodeMap.get(edge.target);
                if (!s || !t) return null;
                const matchesFilter = filterIdea === 'ALL' || edge.idea === filterIdea;
                const matchesHover =
                  !hoverNodeId || edge.source === hoverNodeId || edge.target === hoverNodeId;
                const isDirectEdgeHover = hoverEdge === edge;
                const opacity = isDirectEdgeHover
                  ? 1
                  : matchesFilter && matchesHover
                    ? hoverNodeId || filterIdea !== 'ALL'
                      ? 0.9
                      : 0.45
                    : 0.08;

                const midX = (s.x + t.x) / 2;
                const curveOffset = s.act === t.act ? 52 : (idx % 2 === 0 ? -18 : 18);
                const d =
                  s.act === t.act
                    ? `M ${s.x} ${s.y} Q ${s.x + curveOffset} ${(s.y + t.y) / 2} ${t.x} ${t.y}`
                    : `M ${s.x} ${s.y} Q ${midX} ${(s.y + t.y) / 2 + curveOffset} ${t.x} ${t.y}`;

                return (
                  <path
                    key={`${edge.source}-${edge.target}-${idx}`}
                    d={d}
                    fill="none"
                    stroke={ideaColor(edge.idea)}
                    strokeWidth={isDirectEdgeHover ? 3.5 : matchesFilter && (hoverNodeId || filterIdea !== 'ALL') ? 2.4 : 1.6}
                    strokeOpacity={opacity}
                    style={{ cursor: 'pointer', transition: 'stroke-opacity 150ms ease' }}
                    onMouseEnter={() => setHoverEdge(edge)}
                    onMouseLeave={() => setHoverEdge(null)}
                  />
                );
              })}

              {/* 节点 */}
              {GRAPH_NODES.map((node) => {
                const chapter = CHAPTERS.find((c) => c.id === node.id);
                const isPub = chapter?.status === 'published';
                const isHovered = hoverNodeId === node.id;
                const connected =
                  !hoverNodeId ||
                  isHovered ||
                  relatedEdges.some((e) => e.source === node.id || e.target === node.id);
                const matchesIdea =
                  filterIdea === 'ALL' ||
                  node.primaryIdea === filterIdea ||
                  GRAPH_EDGES.some(
                    (e) =>
                      e.idea === filterIdea && (e.source === node.id || e.target === node.id),
                  );
                const dim = !(connected && matchesIdea);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    style={{ cursor: 'pointer', opacity: dim ? 0.25 : 1, transition: 'opacity 150ms ease' }}
                    onMouseEnter={() => setHoverNodeId(node.id)}
                    onMouseLeave={() => setHoverNodeId(null)}
                    onClick={() => onNavigateChapter(node.id)}
                  >
                    <rect
                      x={-72}
                      y={-22}
                      width={144}
                      height={44}
                      rx={10}
                      fill={isPub ? '#ecfdf5' : '#ffffff'}
                      stroke={isHovered ? '#7c3aed' : isPub ? '#059669' : ideaColor(node.primaryIdea)}
                      strokeWidth={isHovered ? 2.6 : isPub ? 2.2 : 1.5}
                    />
                    <text
                      x={0}
                      y={-5}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                      fill={isPub ? '#059669' : ideaColor(node.primaryIdea)}
                    >
                      {node.id} {isPub ? '· 已发布' : chapter?.isAddedChapter ? '· 补全' : ''}
                    </text>
                    <text
                      x={0}
                      y={12}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={600}
                      fill="#1a1d24"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* 动态检查栏 */}
      <div className="lab-card" style={{ marginTop: 12 }}>
        <div className="lab-body" style={{ padding: '14px 20px' }}>
          {hoverEdge ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                className="meta-chip"
                style={{ background: `${ideaColor(hoverEdge.idea)}1a`, color: ideaColor(hoverEdge.idea) }}
              >
                {hoverEdge.idea}
              </span>
              <strong>
                {hoverEdge.source} ⇄ {hoverEdge.target}：
              </strong>
              <span>{hoverEdge.relation}</span>
            </div>
          ) : hoveredChapter ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {hoveredChapter.id}《{hoveredChapter.title}》
                  <span className="meta-chip" style={{ marginLeft: 8 }}>
                    {hoveredChapter.playbookStep}
                  </span>
                </div>
                <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {hoveredChapter.subtitle}
                </div>
              </div>
              <button
                type="button"
                className="lab-btn primary"
                onClick={() => onNavigateChapter(hoveredChapter.id)}
              >
                进入章节 <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <div className="hint-text" style={{ margin: 0 }}>
              提示：将鼠标移至任意节点或彩色连线上查看同构说明；绿色边框节点（
              <strong>
                {CHAPTERS.filter((c) => c.status === 'published')
                  .map((c) => c.id)
                  .join('、')}
              </strong>
              ）已按通俗精讲 + 国标公式标准完整建成，点击即可阅读与实验。
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
