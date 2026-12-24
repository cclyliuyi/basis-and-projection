/** U20：全书同构图谱编辑器内核与陌生领域五步盲测数据结构 */
import type { MetaIdeaId } from '../data/curriculum';
import { GRAPH_EDGES, GRAPH_NODES, type GraphEdge, type GraphNode } from '../data/isomorphismGraph';

export interface EditableGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function createInitialEditableGraph(): EditableGraph {
  return {
    nodes: GRAPH_NODES.map((n) => ({ ...n })),
    edges: GRAPH_EDGES.map((e) => ({ ...e })),
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateGraph(graph: EditableGraph): ValidationResult {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const node of graph.nodes) {
    if (!node.id.trim()) errors.push('存在空节点编号');
    if (ids.has(node.id)) errors.push(`重复的节点编号：${node.id}`);
    ids.add(node.id);
    if (!node.label.trim()) errors.push(`节点 ${node.id} 的名称为空`);
  }
  const edgeKeys = new Set<string>();
  for (const edge of graph.edges) {
    if (!ids.has(edge.source)) errors.push(`连边起点不存在：${edge.source}`);
    if (!ids.has(edge.target)) errors.push(`连边终点不存在：${edge.target}`);
    const key = `${edge.source}->${edge.target}:${edge.idea}`;
    if (edgeKeys.has(key)) errors.push(`重复的连边：${key}`);
    edgeKeys.add(key);
  }
  return { valid: errors.length === 0, errors };
}

export function addGraphNode(graph: EditableGraph, node: GraphNode): EditableGraph {
  const trimmedId = node.id.trim();
  if (!trimmedId || graph.nodes.some((n) => n.id === trimmedId)) return graph;
  return {
    nodes: [...graph.nodes, { ...node, id: trimmedId, label: node.label.trim() || trimmedId }],
    edges: graph.edges,
  };
}

export function removeGraphNode(graph: EditableGraph, id: string): EditableGraph {
  return {
    nodes: graph.nodes.filter((n) => n.id !== id),
    edges: graph.edges.filter((e) => e.source !== id && e.target !== id),
  };
}

export function addGraphEdge(graph: EditableGraph, edge: GraphEdge): EditableGraph {
  if (edge.source === edge.target) return graph;
  const hasSource = graph.nodes.some((n) => n.id === edge.source);
  const hasTarget = graph.nodes.some((n) => n.id === edge.target);
  if (!hasSource || !hasTarget) return graph;
  const exists = graph.edges.some(
    (e) => e.source === edge.source && e.target === edge.target && e.idea === edge.idea,
  );
  if (exists) return graph;
  return {
    nodes: graph.nodes,
    edges: [...graph.edges, { ...edge, relation: edge.relation.trim() || '跨域同构连结' }],
  };
}

export function removeGraphEdge(
  graph: EditableGraph,
  source: string,
  target: string,
  idea: MetaIdeaId,
): EditableGraph {
  return {
    nodes: graph.nodes,
    edges: graph.edges.filter(
      (e) => !(e.source === source && e.target === target && e.idea === idea),
    ),
  };
}

export function serializeGraph(graph: EditableGraph): string {
  return JSON.stringify(graph, null, 2);
}

export function deserializeGraph(
  json: string,
): { ok: true; graph: EditableGraph } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(json) as Partial<EditableGraph>;
    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      return { ok: false, error: 'JSON 必须包含 nodes 与 edges 数组' };
    }
    const graph: EditableGraph = { nodes: parsed.nodes, edges: parsed.edges };
    const check = validateGraph(graph);
    if (!check.valid) {
      return { ok: false, error: check.errors[0] };
    }
    return { ok: true, graph };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'JSON 解析失败' };
  }
}

export interface BlindTestCase {
  id: string;
  title: string;
  tag: string;
  prompt: string;
  steps: {
    step1Space: string;
    step2Symmetry: string;
    step3Boundary: string;
    step4Dof: string;
    step5Switch: string;
  };
  linkedChapters: string[];
}

export const BLIND_TEST_CASES: BlindTestCase[] = [
  {
    id: 'lora',
    title: '大模型 LoRA 低秩微调与注意力位置',
    tag: 'AI 前沿',
    prompt: '面对千亿参数大模型，为什么只改动极少数秩 r≪d 的参数就能适配新任务？位置编码又凭什么让句子平移不乱？',
    steps: {
      step1Space: '权重更新矩阵 ΔW ∈ ℝᵈˣᵈ 所在空间用 Frobenius 内积衡量改动能量；注意力的查询与键向量用欧氏内积衡量相似度。',
      step2Symmetry: '语言具有“相对距离不变”的近似对称性——因此 RoPE 用 2D 旋转群给 Q/K 编码，让点积只依赖相对位移 m-n。',
      step3Boundary: '没有几何对称性的权重矩阵 ΔW 只能直接查谱：实验发现微调增量的奇异值谱存在极窄的“陡峭台阶”（低内在维）。',
      step4Dof: '有效自由度不是 d²，而是秩 r×(2d) 对应的前几个大奇异值！用 B·A 截断丢掉尾部噪声，极大节省显存。',
      step5Switch: '若新任务与预训练分布差距巨大导致低秩失配（红灯），则必须提高秩 r、全量微调或加入外部检索知识库。',
    },
    linkedChapters: ['U10', 'U13', 'U18'],
  },
  {
    id: 'diffusion',
    title: '扩散模型（Diffusion）多尺度去噪',
    tag: '生成式 AI',
    prompt: '把一张照片一点点加高斯白噪声毁掉，再一步步逆向还原回来——它先画出轮廓还是先画出睫毛？',
    steps: {
      step1Space: '自然图像位于高维像素空间的 L² 空间中，但能量高度集中在低频结构与局部边缘子空间里。',
      step2Symmetry: '图像本身近似平移不变，因此去噪骨架网络选用平移等变的 U-Net 卷积，而非无结构全连接。',
      step3Boundary: '加噪过程在频域里按不同速率淹没信号：高频细节幅值本来就小，最先被白噪声彻底埋没；低频大轮廓最后才消失。',
      step4Dof: '逆向去噪的时间步本质上是一次“由粗到细的谱能量恢复”——先定低频结构自由度，再逐步填补高频纹理细节。',
      step5Switch: '固定傅里叶基无法分离局域物体边缘，因此用多尺度 U-Net + 注意力在学出来的局部特征基上执行自适应去噪。',
    },
    linkedChapters: ['U04', 'U15', 'U17'],
  },
  {
    id: 'bearing',
    title: '旋转机械轴承故障 / 脑电 EEG 诊断',
    tag: '工业与生医',
    prompt: '高速轴承内圈裂了一条小缝，振动传感器录下来全是吵闹背景，怎样一眼揪出“咔哒、咔哒”的故障脉冲？',
    steps: {
      step1Space: '采集的是带强背景噪声的一维时间序列，先用有色噪声白化或带通滤波把度量调整到信噪比最优的内积空间。',
      step2Symmetry: '匀速转动带来了周期冲击对称性，但单次故障冲击是极短的局域瞬态——全局傅里叶基会被整段噪声淹没！',
      step3Boundary: '查看时频谱的局部共振频带（结构固有频率即腔体/弹性体本征模），确定故障冲击激起哪个频段的振铃。',
      step4Dof: '受不确定性原理约束，用窄窗才能抓住瞬态冲击时刻（Δt 小），宽带才能包住全部衰减振铃（Δω 大）。',
      step5Switch: '红灯亮起：傅里叶失败！果断换用多尺度小波基（Gabor/Morlet 小波）做包络解调，故障特征频率瞬间跳出噪声底。',
    },
    linkedChapters: ['U02', 'U08', 'U14', 'U15'],
  },
];

export function exportBlindTestMarkdown(title: string, steps: BlindTestCase['steps']): string {
  return [
    `# 陌生系统五步解剖报告：${title || '未命名课题'}`,
    '',
    `1. **定空间与度量（M1/M2）**：${steps.step1Space || '（待填写）'}`,
    `2. **找算子与对称群（M3）**：${steps.step2Symmetry || '（待填写）'}`,
    `3. **查边界与谱（M4）**：${steps.step3Boundary || '（待填写）'}`,
    `4. **算自由度与天花板（M5/M6）**：${steps.step4Dof || '（待填写）'}`,
    `5. **失配诊断与换基（M7）**：${steps.step5Switch || '（待填写）'}`,
    '',
    '> 由《基与投影》U20 陌生领域盲测工作台导出',
  ].join('\n');
}
