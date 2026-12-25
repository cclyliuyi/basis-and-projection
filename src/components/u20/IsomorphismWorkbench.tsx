import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { METHOD } from '../../data/throughline';
import { META_IDEAS, type MetaIdeaId } from '../../data/curriculum';
import { useStudyStore } from '../../state/studyStore';
import {
  addGraphEdge,
  addGraphNode,
  BLIND_CASE_KEYS, BLIND_TEST_CASES,
  createInitialEditableGraph,
  deserializeGraph,
  exportBlindTestMarkdown,
  removeGraphNode,
  serializeGraph,
  validateGraph,
  type EditableGraph,
} from '../../math/u20';

interface IsomorphismWorkbenchProps {
  onNavigateChapter: (id: string) => void;
}

const IDEA_COLOR: Record<MetaIdeaId, string> = Object.fromEntries(
  META_IDEAS.map((m) => [m.id, m.color]),
) as Record<MetaIdeaId, string>;

const DIAGNOSTIC_QUIZ = [
  {
    prompt: '某高速列车上的无线通信多普勒频偏极大，原本好用的 OFDM 频域矩阵到处“漏水”串扰，最先亮起红灯的是哪一步？',
    options: ['M1 忘记做内积', 'M3 平移/循环对称性被时变多普勒破坏', 'M6 违反了能量守恒'],
    answer: 1,
    explain: '正解：高速多普勒引入时变相位旋转，直接打破了循环移位对称性（U05 失效），需要切换抗多普勒的时延-多普勒基（OTFS）或频偏补偿！',
  },
  {
    prompt: '你接手一台工业电机振动监测项目，平时全是平滑低频噪声，偶尔出现 1ms 的轴承裂纹“咔哒”尖峰，应该立刻换什么基？',
    options: ['全局傅里叶基', '多尺度小波 / Gabor 基', '固定 3 阶多项式基'],
    answer: 1,
    explain: '正解：孤立瞬态尖峰在全局傅里叶下会被摊平淹没，只有多尺度小波能同时锁住高频瞬态时刻与低频共振频带（U15）。',
  },
  {
    prompt: '面对一张 10 万参数的医学 MRI 欠采样扫描，只有 25% 的 k 空间数据，但影像在小波基下极度稀疏，应该采用？',
    options: ['最小 L² 伪逆补全', 'L¹ 稀疏恢复（压缩感知）', '强行提高多项式阶数'],
    answer: 1,
    explain: '正解：L² 会把缺失能量摊平产生混叠伪影；L¹ 菱形尖角精准挑出少数活跃小波系数，实现高质量恢复（U19）。',
  },
  {
    prompt: '一个新系统完全找不到任何几何对称性，但它是线性矩阵且明显低秩（前 5 个奇异值占了 99% 能量），首选哪一招？',
    options: ['直接对算子/数据做 SVD / PCA', '硬套球谐函数', '直接用全局平均池化 GAP'],
    answer: 0,
    explain: '正解：没有几何对称性时的万能退路就是对算子/数据本身做 SVD（U10），直接榨出最优正交低秩基！',
  },
];

export const IsomorphismWorkbench: React.FC<IsomorphismWorkbenchProps> = ({ onNavigateChapter }) => {
  const { state: studyState, updateDiscovery, saveU20GraphJson, saveU20CustomBlind } = useStudyStore();
  const { caseDrafts } = studyState.discovery;
  const [graph, setGraph] = useState<EditableGraph>(() => {
    if (studyState.u20GraphJson) {
      const parsed = deserializeGraph(studyState.u20GraphJson);
      if (parsed.ok) return parsed.graph;
    }
    return createInitialEditableGraph();
  });
  const [filterIdea, setFilterIdea] = useState<MetaIdeaId | 'ALL'>('ALL');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('U20');
  const [hoverEdge, setHoverEdge] = useState<string | null>(null);
  const draggingNode = useRef<string | null>(null);

  // 编辑表单
  const [newNodeId, setNewNodeId] = useState('X01');
  const [newNodeLabel, setNewNodeLabel] = useState('扩散去噪');
  const [newNodeIdea, setNewNodeIdea] = useState<MetaIdeaId>('M7');
  const [edgeFrom, setEdgeFrom] = useState('U15');
  const [edgeTo, setEdgeTo] = useState('U17');
  const [edgeIdea, setEdgeIdea] = useState<MetaIdeaId>('M7');
  const [edgeRel, setEdgeRel] = useState('多尺度特征涌现');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // 盲测 & 诊断测试
  const [activeCaseId, setActiveCaseId] = useState<string>('lora');
  const [customTitle, setCustomTitle] = useState(
    studyState.u20CustomBlind?.title ?? '我的新课题（如：气象预报/声呐成像）',
  );
  const [customSteps, setCustomSteps] = useState({
    step1Space: studyState.u20CustomBlind?.step1Space ?? '',
    step2Symmetry: studyState.u20CustomBlind?.step2Symmetry ?? '',
    step3Boundary: studyState.u20CustomBlind?.step3Boundary ?? '',
    step4Dof: studyState.u20CustomBlind?.step4Dof ?? '',
    step5Switch: studyState.u20CustomBlind?.step5Switch ?? '',
  });

  useEffect(() => {
    saveU20GraphJson(serializeGraph(graph));
  }, [graph, saveU20GraphJson]);

  useEffect(() => {
    saveU20CustomBlind({ title: customTitle, ...customSteps });
  }, [customTitle, customSteps, saveU20CustomBlind]);
  const [exportedMd, setExportedMd] = useState<string>('');
  const [quizChoice, setQuizChoice] = useState<Record<number, number>>({});
  const svgRef = useRef<SVGSVGElement>(null);

  const check = useMemo(() => validateGraph(graph), [graph]);
  const selectedNode = graph.nodes.find((n) => n.id === selectedNodeId) ?? null;
  const visibleEdges = useMemo(
    () => (filterIdea === 'ALL' ? graph.edges : graph.edges.filter((e) => e.idea === filterIdea)),
    [graph.edges, filterIdea],
  );
  const activeCase = BLIND_TEST_CASES.find((c) => c.id === activeCaseId) ?? null;

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const id = draggingNode.current;
    const svg = svgRef.current;
    if (!id || !svg) return;
    const rect = svg.getBoundingClientRect();
    const x = Math.max(60, Math.min(940, ((e.clientX - rect.left) / rect.width) * 1000));
    const y = Math.max(24, Math.min(536, ((e.clientY - rect.top) / rect.height) * 560));
    setGraph((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, x, y } : n)),
    }));
  };

  const handleAddNode = () => {
    const id = newNodeId.trim();
    if (!id || graph.nodes.some((n) => n.id === id)) { setStatusMsg(`无法添加：节点编号 "${id}" 为空或已存在。`); return; }
    const next = addGraphNode(graph, { id, label: newNodeLabel, x: 160 + ((graph.nodes.length * 137) % 680), y: 65 + ((graph.nodes.length * 91) % 410), primaryIdea: newNodeIdea, act: 5 });
    setGraph(next); setSelectedNodeId(id); setNewNodeId(`X0${graph.nodes.length - 18}`); setStatusMsg(`已添加节点 ${id}（可直接在图谱上拖动排版！）。`);
  };

  const handleAddEdge = () => {
    const next = addGraphEdge(graph, { source: edgeFrom, target: edgeTo, idea: edgeIdea, relation: edgeRel });
    if (next.edges.length === graph.edges.length) { setStatusMsg('无法添加：起点/终点相同、不存在或该连边已存在。'); return; }
    setGraph(next); setStatusMsg(`已添加连边 ${edgeFrom} → ${edgeTo}。`);
  };

  const handleDeleteSelected = () => {
    if (!selectedNode) return;
    const next = removeGraphNode(graph, selectedNode.id);
    setGraph(next); setSelectedNodeId(next.nodes[0]?.id ?? ''); setStatusMsg(`已删除节点 ${selectedNode.id} 及其关联连边。`);
  };

  const handleExportJson = () => {
    const blob = new Blob([serializeGraph(graph)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'basis-isomorphism-graph.json'; a.click(); URL.revokeObjectURL(url);
    setStatusMsg('已导出 JSON 图谱文件。');
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = deserializeGraph(String(reader.result ?? ''));
      if (res.ok) { setGraph(res.graph); setStatusMsg(`导入成功：${res.graph.nodes.length} 节点，${res.graph.edges.length} 连边。`); }
      else setStatusMsg(`导入失败：${res.error}`);
    };
    reader.readAsText(file);
  };

  const handleExportPng = () => {
    const svg = svgRef.current; if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 560;
      const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#faf9f6'; ctx.fillRect(0, 0, 1000, 560); ctx.drawImage(img, 0, 0, 1000, 560);
      URL.revokeObjectURL(url);
      const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = 'basis-isomorphism-graph.png'; a.click();
      setStatusMsg('已导出 PNG 图谱快照。');
    };
    img.src = url;
  };

  return (
    <div className="u20-workbench">
      {/* 第一部分：可拖拽可编辑全书同构图谱 */}
      <div className="lab-card" id="u20-graph-lab">
        <div className="lab-header">
          <div className="lab-title-group">
            <span className="lab-badge">收官总控台</span>
            <h4 className="lab-title">全书 20 讲可拖拽同构图谱（拖节点排版 / 悬停连边读关系 / 导出）</h4>
          </div>
          <span className="meta-chip green">{check.valid ? `校验通过 · ${graph.nodes.length} 节点 / ${graph.edges.length} 边` : '校验异常'}</span>
        </div>

        <div className="lab-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>一键对比预设：</span>
            <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setFilterIdea('M3')}>
              高亮对称性家族 M3
            </button>
            <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setFilterIdea('M5')}>
              高亮尺度局部性 M5
            </button>
            <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setFilterIdea('M7')}>
              高亮数据与学习基 M7
            </button>
            <button type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setFilterIdea('ALL')}>
              恢复全景 20 讲
            </button>
          </div>
          <div className="lab-controls">
            <button type="button" className={`lab-btn ${filterIdea === 'ALL' ? 'primary' : ''}`} onClick={() => setFilterIdea('ALL')}>全部元思想</button>
            {META_IDEAS.map((m) => (
              <button key={m.id} type="button" className={`lab-btn ${filterIdea === m.id ? 'active' : ''}`} style={{ borderColor: filterIdea === m.id ? m.color : undefined }} onClick={() => setFilterIdea(m.id)}>
                {m.id} {m.name}
              </button>
            ))}
          </div>

          <div className="canvas-frame" style={{ background: '#faf9f6', overflowX: 'auto' }}
            role="region" tabIndex={0} aria-label="章节图谱，可以左右滚动查看或拖动节点">
            <svg
              ref={svgRef}
              viewBox="0 0 1000 560"
              style={{ width: '100%', minWidth: 760, display: 'block' }}
              onPointerMove={handleSvgPointerMove}
              onPointerCancel={() => { draggingNode.current = null; }}
              onPointerUp={() => { draggingNode.current = null; }}
              onPointerLeave={() => { draggingNode.current = null; }}
            >
              {visibleEdges.map((edge, idx) => {
                const s = graph.nodes.find((n) => n.id === edge.source);
                const t = graph.nodes.find((n) => n.id === edge.target);
                if (!s || !t) return null;
                const hi = edge.source === selectedNodeId || edge.target === selectedNodeId;
                return (
                  <g key={`${edge.source}-${edge.target}-${edge.idea}-${idx}`} onMouseEnter={() => setHoverEdge(`${edge.source} → ${edge.target}（${edge.idea}）：${edge.relation}`)} onMouseLeave={() => setHoverEdge(null)}>
                    <line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="transparent" strokeWidth={12} style={{ cursor: 'help' }} />
                    <line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke={IDEA_COLOR[edge.idea]} strokeWidth={hi ? 2.6 : 1.4} strokeOpacity={hi ? 0.92 : 0.35} />
                  </g>
                );
              })}

              {graph.nodes.map((node) => {
                const active = node.id === selectedNodeId;
                return (
                  <g
                    key={node.id}
                    style={{ cursor: 'grab', touchAction: 'none' }}
                    onPointerDown={(e) => { draggingNode.current = node.id; setSelectedNodeId(node.id); e.currentTarget.setPointerCapture?.(e.pointerId); }}
                    onClick={() => setSelectedNodeId(node.id)}
                  >
                    <rect x={node.x - 56} y={node.y - 18} width={112} height={36} rx={9} fill={active ? IDEA_COLOR[node.primaryIdea] : '#ffffff'} stroke={IDEA_COLOR[node.primaryIdea]} strokeWidth={active ? 2.5 : 1.6} />
                    <text x={node.x} y={node.y - 2} textAnchor="middle" fontSize="10" fontWeight="700" fill={active ? '#ffffff' : IDEA_COLOR[node.primaryIdea]}>{node.id}</text>
                    <text x={node.x} y={node.y + 11} textAnchor="middle" fontSize="9.5" fill={active ? '#ffffff' : '#1a1d24'}>{node.label.slice(0, 7)}</text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="status-banner info" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              {hoverEdge
                ? <><strong>连边同构关系：</strong>{hoverEdge}</>
                : selectedNode
                  ? <><strong>选中：{selectedNode.id} · {selectedNode.label}</strong>（按住节点可直接拖拽排版！主导 {selectedNode.primaryIdea}）</>
                  : '悬停任意连边查看跨域同构说明，或按住节点拖拽排版。'}
            </div>
            {selectedNode && (
              <div style={{ display: 'flex', gap: 8 }}>
                {/^U\d{2}$/.test(selectedNode.id) && (
                  <button type="button" className="lab-btn" onClick={() => onNavigateChapter(selectedNode.id)}>跳转该讲</button>
                )}
                <button type="button" className="lab-btn" onClick={handleDeleteSelected}><Trash2 size={13} /> 删除节点</button>
              </div>
            )}
          </div>

          <div className="live-narrator-bar">
            <strong>实时解说（全局同构视角）：</strong>
            当前筛选 <strong>{filterIdea === 'ALL' ? '全部元思想 M1–M7' : `${filterIdea} ${META_IDEAS.find((m) => m.id === filterIdea)?.name ?? ''}`}</strong>，
            共亮出 <strong>{visibleEdges.length}</strong> 条跨学科同构连边；
            {selectedNode
              ? ` 选中节点 ${selectedNode.id}（${selectedNode.label}）在当前视图中直接牵连了 ${visibleEdges.filter((e) => e.source === selectedNode.id || e.target === selectedNode.id).length} 条跨界桥梁！`
              : ' 点击或拖动任意节点查看它与哪些看似无关的学科共用同一套基函数骨架。'}
          </div>

          <div className="grid-2" style={{ marginTop: 14 }}>
            <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>添加自定义领域节点</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <input value={newNodeId} onChange={(e) => setNewNodeId(e.target.value)} placeholder="编号" style={{ width: 68, padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)' }} />
                <input value={newNodeLabel} onChange={(e) => setNewNodeLabel(e.target.value)} placeholder="领域名" style={{ flex: 1, minWidth: 100, padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)' }} />
                <select value={newNodeIdea} onChange={(e) => setNewNodeIdea(e.target.value as MetaIdeaId)} style={{ padding: '5px 6px', borderRadius: 6, border: '1px solid var(--border)' }}>
                  {META_IDEAS.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}
                </select>
                <button type="button" className="lab-btn primary" onClick={handleAddNode}><Plus size={13} /> 加节点</button>
              </div>
            </div>
            <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>连接跨领域同构边</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <select value={edgeFrom} onChange={(e) => setEdgeFrom(e.target.value)} style={{ padding: '5px 6px', borderRadius: 6, border: '1px solid var(--border)' }}>{graph.nodes.map((n) => <option key={n.id} value={n.id}>{n.id}</option>)}</select>
                <select value={edgeTo} onChange={(e) => setEdgeTo(e.target.value)} style={{ padding: '5px 6px', borderRadius: 6, border: '1px solid var(--border)' }}>{graph.nodes.map((n) => <option key={n.id} value={n.id}>{n.id}</option>)}</select>
                <select value={edgeIdea} onChange={(e) => setEdgeIdea(e.target.value as MetaIdeaId)} style={{ padding: '5px 6px', borderRadius: 6, border: '1px solid var(--border)' }}>{META_IDEAS.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}</select>
                <input value={edgeRel} onChange={(e) => setEdgeRel(e.target.value)} placeholder="关系说明" style={{ flex: 1, minWidth: 90, padding: '5px 8px', borderRadius: 6, border: '1px solid var(--border)' }} />
                <button type="button" className="lab-btn" onClick={handleAddEdge}><Plus size={13} /> 加连边</button>
              </div>
            </div>
          </div>

          <div className="lab-controls" style={{ marginTop: 12, marginBottom: 0 }}>
            <button type="button" className="lab-btn" onClick={handleExportJson}><Download size={13} /> 导出 JSON</button>
            <label className="lab-btn" style={{ cursor: 'pointer' }}><Upload size={13} /> 导入 JSON<input type="file" accept="application/json" style={{ display: 'none' }} onChange={(e) => handleImportJson(e.target.files?.[0])} /></label>
            <button type="button" className="lab-btn" onClick={handleExportPng}><Download size={13} /> 导出 PNG</button>
            <button type="button" className="lab-btn" onClick={() => { setGraph(createInitialEditableGraph()); setSelectedNodeId('U20'); setStatusMsg('已恢复默认 20 讲图谱。'); }}><RotateCcw size={13} /> 恢复默认</button>
            {statusMsg && <span className="hint-text" style={{ marginTop: 0 }}>{statusMsg}</span>}
          </div>
        </div>
      </div>

      {/* 第二部分：五步陌生领域盲测工作坊 */}
      <div className="lab-card" id="u20-blind-lab">
        <div className="lab-header"><div className="lab-title-group"><span className="lab-badge">盲测实战</span><h4 className="lab-title">《陌生系统五步解剖协议》现场演练与自定义工作台</h4></div></div>
        <div className="lab-body">
          <div className="lab-controls">
            {BLIND_TEST_CASES.map((c) => (
              <button key={c.id} type="button" className={`lab-btn ${activeCaseId === c.id ? 'primary' : ''}`} onClick={() => setActiveCaseId(c.id)}>
                {c.tag} · {c.id === 'lora' ? 'LoRA 微调' : c.id === 'diffusion' ? '扩散去噪' : '轴承振动'}
              </button>
            ))}
            <button type="button" className={`lab-btn ${activeCaseId === 'custom' ? 'success-active' : ''}`} onClick={() => setActiveCaseId('custom')}>+ 填入我自己的陌生课题</button>
          </div>
          {activeCase ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="status-banner info" style={{ marginTop: 0 }}><strong>{activeCase.title}</strong>　{activeCase.prompt}</div>
              <label className="case-prediction">
                写下你的预测和一项能推翻它的检验
                <textarea rows={3} maxLength={1200} placeholder="我预计……如果测到……就要修改这个判断。"
                  value={caseDrafts[BLIND_TEST_CASES.indexOf(activeCase)]}
                  onChange={event => updateDiscovery({
                    caseDrafts: caseDrafts.map((v, i) => BLIND_TEST_CASES[i] === activeCase ? event.target.value : v),
                  })} />
              </label>
              <details key={activeCase.id} className="case-example">
                <summary>展开五步示范，和我的判断对照</summary>
                <div className="comparison-table-wrap" style={{ margin: 0 }}>
                <table className="comparison-table">
                  <tbody>
                    {BLIND_CASE_KEYS.map((key, i) => <tr key={key}>
                      <th style={{ width: 170 }}>{i + 1}　{METHOD[i].name}</th><td>{activeCase.steps[key]}</td>
                    </tr>)}
                  </tbody>
                </table>
                </div>
                <p className="hint-text">哪一步用了还没有验证的假设？试着给它安排一次对照实验。</p>
              </details>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span className="hint-text" style={{ marginTop: 0 }}>回看相关章节：</span>
                {activeCase.linkedChapters.map((cid) => (
                  <button key={cid} type="button" className="lab-btn" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => onNavigateChapter(cid)}>{cid}</button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', fontWeight: 600 }} />
              {BLIND_CASE_KEYS.map((key, i) => (
                <label key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
                  <strong>{i + 1}　{METHOD[i].name}　{METHOD[i].question}</strong>
                  <input value={customSteps[key]} onChange={(e) => setCustomSteps((prev) => ({ ...prev, [key]: e.target.value }))} placeholder="用一两句大白话写下你的判断…" style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid var(--border)' }} />
                </label>
              ))}
              <div><button type="button" className="lab-btn primary" onClick={() => setExportedMd(exportBlindTestMarkdown(customTitle, customSteps))}>生成五步解剖 Markdown 报告</button></div>
              {exportedMd && <pre style={{ background: 'var(--bg-subtle)', padding: 12, borderRadius: 8, fontSize: 12, whiteSpace: 'pre-wrap', margin: 0 }}>{exportedMd}</pre>}
            </div>
          )}
        </div>
      </div>

      {/* 第三部分：4 题互动红灯选基闯关 */}
      <div className="lab-card" id="u20-quiz-lab">
        <div className="lab-header"><div className="lab-title-group"><span className="lab-badge">毕业闯关</span><h4 className="lab-title">四道跨学科选基实战题（点击选项立刻检验直觉！）</h4></div></div>
        <div className="lab-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {DIAGNOSTIC_QUIZ.map((q, qi) => {
            const picked = quizChoice[qi];
            const isCorrect = picked === q.answer;
            return (
              <div key={qi} style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 10 }}>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Q{qi + 1}. {q.prompt}</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {q.options.map((opt, oi) => (
                    <button
                      key={oi}
                      type="button"
                      className={`lab-btn ${picked === oi ? (oi === q.answer ? 'success-active' : 'danger-active') : ''}`}
                      onClick={() => setQuizChoice((prev) => ({ ...prev, [qi]: oi }))}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {picked !== undefined && (
                  <div className={`status-banner ${isCorrect ? 'ok' : 'warn'}`} style={{ marginTop: 8 }}>
                    {isCorrect ? '回答正确！' : '再想一下～ '} {q.explain}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
