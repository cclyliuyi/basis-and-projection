import type { MetaIdeaId } from './curriculum';

export interface GraphNode {
  id: string;
  label: string;
  x: number; // 0..1000
  y: number; // 0..560
  primaryIdea: MetaIdeaId;
  act: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  idea: MetaIdeaId;
  relation: string;
}

export const GRAPH_NODES: GraphNode[] = [
  // 第一幕
  { id: 'U01', label: '函数也是向量', x: 95, y: 120, primaryIdea: 'M1', act: 1 },
  { id: 'U02', label: '投影即测量', x: 95, y: 270, primaryIdea: 'M2', act: 1 },
  { id: 'U03', label: '换基即换视角', x: 95, y: 420, primaryIdea: 'M1', act: 1 },
  // 第二幕
  { id: 'U04', label: '平移与傅里叶', x: 295, y: 100, primaryIdea: 'M3', act: 2 },
  { id: 'U05', label: '循环/DFT/OFDM', x: 295, y: 225, primaryIdea: 'M3', act: 2 },
  { id: 'U06', label: '镜像与 DCT', x: 295, y: 350, primaryIdea: 'M3', act: 2 },
  { id: 'U07', label: '旋转与球谐', x: 295, y: 475, primaryIdea: 'M3', act: 2 },
  // 第三幕
  { id: 'U08', label: '边界与振动模式', x: 500, y: 150, primaryIdea: 'M4', act: 3 },
  { id: 'U09', label: '振幅随时间演化', x: 500, y: 285, primaryIdea: 'M4', act: 3 },
  { id: 'U10', label: 'SVD/PCA/特征模', x: 500, y: 425, primaryIdea: 'M4', act: 3 },
  // 第四幕
  { id: 'U11', label: '采样时空对偶', x: 700, y: 80, primaryIdea: 'M5', act: 4 },
  { id: 'U12', label: '数值方法即选基', x: 700, y: 185, primaryIdea: 'M1', act: 4 },
  { id: 'U13', label: '自由度台阶', x: 700, y: 290, primaryIdea: 'M5', act: 4 },
  { id: 'U14', label: '不确定性/守恒', x: 700, y: 395, primaryIdea: 'M6', act: 4 },
  { id: 'U15', label: '小波与有限群', x: 700, y: 500, primaryIdea: 'M1', act: 4 },
  // 第五幕
  { id: 'U16', label: '升维与核技巧', x: 900, y: 100, primaryIdea: 'M7', act: 5 },
  { id: 'U17', label: '神经网络学基', x: 900, y: 210, primaryIdea: 'M7', act: 5 },
  { id: 'U18', label: '对称性定架构', x: 900, y: 320, primaryIdea: 'M3', act: 5 },
  { id: 'U19', label: 'CS/PINN/FNO', x: 900, y: 425, primaryIdea: 'M7', act: 5 },
  { id: 'U20', label: '世界观与盲测', x: 900, y: 515, primaryIdea: 'M1', act: 5 },
];

export const GRAPH_EDGES: GraphEdge[] = [
  { source: 'U01', target: 'U02', idea: 'M2', relation: '内积既用于表示系数，也用于白噪声下最大化 SNR 测量。' },
  { source: 'U01', target: 'U04', idea: 'M1', relation: 'U04 解释为什么傅里叶基恰恰是平移算子的天然坐标系。' },
  { source: 'U01', target: 'U12', idea: 'M2', relation: 'Galerkin/MoM/FEM 都是把残差向检验基做正交投影。' },
  { source: 'U01', target: 'U15', idea: 'M1', relation: '方波 Gibbs 失配直接引出哈尔及多尺度局部小波基。' },
  { source: 'U02', target: 'U16', idea: 'M2', relation: '线性分类器就是高维特征空间里的“匹配滤波 + 门限判决”。' },
  { source: 'U03', target: 'U10', idea: 'M4', relation: '把一次作用写成独立的伸缩。SVD 为输入与输出分别选基，也适用于长方矩阵。' },
  { source: 'U04', target: 'U05', idea: 'M3', relation: '连续平移群 ℝ 离散周期化为循环群 ℤₙ，导出 DFT 与 OFDM。' },
  { source: 'U04', target: 'U14', idea: 'M6', relation: '口径场 ↔ 远场角谱与脉冲 ↔ 频谱同构于不确定性关系。' },
  { source: 'U04', target: 'U18', idea: 'M3', relation: '平移等变必然是卷积——CNN 直接复用 U04 的代数定理。' },
  { source: 'U05', target: 'U06', idea: 'M3', relation: '镜像偶延拓消除 DFT 周期边界跳变，得到高压缩比 DCT。' },
  { source: 'U05', target: 'U18', idea: 'M3', relation: '环图拉普拉斯是循环矩阵，图傅里叶基直接退化为 DFT 基。' },
  { source: 'U05', target: 'U15', idea: 'M3', relation: '有限阿贝尔群 ℤ₂ⁿ 上同样的特征标逻辑导出 Walsh–Hadamard 码。' },
  { source: 'U07', target: 'U13', idea: 'M5', relation: '球面波有效模式截止 N ≳ ka 给出空间辐射自由度 (ka)²。' },
  { source: 'U07', target: 'U18', idea: 'M3', relation: 'SO(3) 球谐与角动量耦合直接进入球面 CNN 与 e3nn。' },
  { source: 'U07', target: 'U08', idea: 'M4', relation: '两面鼓角向编号相同。增加固定圈后，径向形状还要通过整圈、每刻为零的检验。' },
  { source: 'U08', target: 'U09', idea: 'M4', relation: '在测点上投影分开两种弦形，再追踪各自的时间系数，区分翻面与衰减。' },
  { source: 'U09', target: 'U10', idea: 'M4', relation: '耦合装置最终归零，一步却能放大。固定初始长度，最大奇异值给出一步最大倍率。' },
  { source: 'U09', target: 'U12', idea: 'M4', relation: 'FDTD 的 CFL 稳定性与数值色散本质是推进算子的谱性质。' },
  { source: 'U09', target: 'U17', idea: 'M4', relation: 'RNN 的梯度沿雅可比矩阵的乘积传递。有限步放大还取决于方向和非正规耦合。' },
  { source: 'U10', target: 'U13', idea: 'M5', relation: 'MIMO 容量与 DPSS 谱台阶都是“有效奇异值个数”账本。' },
  { source: 'U11', target: 'U19', idea: 'M5', relation: '换成稀疏基并改用 L¹ 准则，即可在欠采样下打破 Nyquist 限制。' },
  { source: 'U12', target: 'U19', idea: 'M7', relation: 'PINN 把加权余量法里的试探基换成神经网络，配点最小化残差。' },
  { source: 'U13', target: 'U14', idea: 'M6', relation: 'Chu 极限是球内低阶模式自由度上限与储能积分约束的结合。' },
  { source: 'U14', target: 'U17', idea: 'M6', relation: 'CNN 浅层与稀疏编码自发收敛到满足不确定性下界的类 Gabor 核。' },
  { source: 'U16', target: 'U17', idea: 'M7', relation: '固定核基遭遇维数灾难，推动基函数参数本身进入梯度优化。' },
  { source: 'U17', target: 'U19', idea: 'M7', relation: 'FNO 在截断傅里叶基上学习可训练算子乘子，打通物理与 AI。' },
  { source: 'U18', target: 'U20', idea: 'M3', relation: '把“对称性决定架构”汇入收官五步解剖协议。' },
  { source: 'U19', target: 'U20', idea: 'M7', relation: '物理先验与可学习基合流，完成全书七元闭环。' },
];
