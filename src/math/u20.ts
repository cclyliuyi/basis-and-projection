/** U20：全书同构图谱编辑器内核与陌生领域五步盲测数据结构 */
import { METHOD } from '../data/throughline';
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

export const BLIND_CASE_KEYS = ['step1Space', 'step2Symmetry', 'step3Boundary', 'step4Dof', 'step5Switch'] as const;
export const BLIND_TEST_CASES: BlindTestCase[] = [
  {
    id: 'lora',
    title: '大模型 LoRA 低秩微调与注意力位置',
    tag: 'AI 前沿',
    prompt: '有一张 8 × 8 的权重表。现在只改动两张窄表，让它们的乘积作为更新。若中间只留 2 路，能省下几个训练参数？怎样检查模型有没有学会新任务？位置编码能替你作出这个判断吗？',
    steps: {
      step1Space: '给定训练预算，目标是在新样本上少出错。可以用 Frobenius 范数比较两份矩阵更新的差别，任务效果要另测。',
      step2Symmetry: '把训练、挑选秩和最终检验用的样本分开。若模型采用 RoPE，可平移同一对内容的位置，检查点积是否只依赖相对位移。这在量位置关系。',
      step3Boundary: '把 ΔW 写成 d×r 的 B 乘 r×d 的 A，秩至多为 r。8×2 加 2×8 共 32 个参数，比 64 少 32 个。一般要训练 2dr 个数。恰为 r 秩时矩阵有 (2d−r)r 个独立自由度。',
      step4Dof: '把 B 加倍、A 减半，乘积不变。参数个数和独立自由度不同。位置关系也推不出更新必定低秩。若有全量更新可比，检查它的奇异值尾部是否仍大。',
      step5Switch: '在同一预算下比较几档 r，用验证集选档。再把决定交给从未参与选档的样本，包括容易漏掉的少见任务。若加大 r 也没改善，另查数据和更新层。',
    },
    linkedChapters: ['U10', 'U13', 'U18'],
  },
  {
    id: 'diffusion',
    title: '扩散模型（Diffusion）多尺度去噪',
    tag: '生成式 AI',
    prompt: '一张带噪照片经过多步去噪，轮廓和细小纹理通常谁先清晰？怎样验证新增的细节跟原图一致？',
    steps: {
      step1Space: '把图像按像素排成向量。对照有干净原图的样本，分别记录整图误差、边缘误差和指定细节能否正确辨认。',
      step2Symmetry: '平移一张照片，理想去噪结果也应随之移动。卷积可利用这种关系，边界、下采样等环节可能改变它。',
      step3Boundary: '用傅里叶或小波分开粗细。若各频率的噪声功率相同，两段信号功率为 9 和 1，噪声功率为 3，信噪比就是 3 和 ⅓。哪一段可能先看清？',
      step4Dof: '把能量集中在细条纹，交换刚才的两段功率。粗轮廓还一定先出现吗？再保持观测和模型相同，换随机种子重建。即使纹理一致也可能只是共同的偏好。',
      step5Switch: '若下游判断依赖一个细小笔画，补拍更清楚的局部，或要求报告不确定性。不要用看起来清楚代替核验。',
    },
    linkedChapters: ['U04', 'U15', 'U17'],
  },
  {
    id: 'bearing',
    title: '旋转机械轴承的振动记录',
    tag: '工业监测',
    prompt: '高速轴承的振动记录中混有很强的背景干扰。如何检验其中是否藏着重复出现的短脉冲？',
    steps: {
      step1Space: '先记采样率、振动单位和转速。选取相同转速和负载下的对照记录，约定比较的指标。',
      step2Symmetry: '匀速转动可能带来近似周期性。先用全局频谱寻找重复频率，再用局部方法检查突变时刻。',
      step3Boundary: '若相邻冲击约隔 0.05 秒，可以先查 1 ÷ 0.05 = 20 Hz 的重复节奏，再用小波或带通后的包络查看每次振铃。短窗利于定位，长窗利于分辨相近频率。',
      step4Dof: '工位上的另一台机器也可能每秒敲 20 次。只找到一个谱峰不足以定位来源。检查采样间隔和记录长度，再改变其中一台的转速，看节奏跟谁走。',
      step5Switch: '用另一批事先留出的记录核对误报与漏报。若只在一种转速下试过，就把结论限定在这档转速。',
    },
    linkedChapters: ['U02', 'U08', 'U14', 'U15'],
  },
];

export function exportBlindTestMarkdown(title: string, steps: BlindTestCase['steps']): string {
  return [
    `# 陌生系统五步解剖报告　${title || '未命名课题'}`,
    '',
    ...BLIND_CASE_KEYS.map((k, i) => `${i + 1}. **${METHOD[i].name}**　${steps[k] || '（待填写）'}`),
    '',
    '> 由《基与投影》U20 陌生领域盲测工作台导出',
  ].join('\n');
}
