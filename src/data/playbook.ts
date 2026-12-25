import { BLIND_CASE_KEYS, BLIND_TEST_CASES as U20_CASES } from '../math/u20';

export interface PlaybookStep {
  num: number;
  title: string;
  meta: string;
  question: string;
  actions: string[];
  trap: string;
  chapters: string[];
  color: string;
}

export const PLAYBOOK_STEPS: PlaybookStep[] = [
  {
    num: 1,
    title: '定空间与度量',
    meta: 'M1 表示 · M2 投影',
    question: '研究对象住在什么空间？什么叫“误差小 / 接近 / 最优”？',
    actions: [
      '明确定义域、实/复值，以及积分内积是否需要权重 w(x)。',
      '若按误差平方和评分，可求最小二乘投影。若希望少数坐标解释记录，可试绝对值和惩罚，另查测量是否能分开稀疏候选。',
      '正交尺的份数等于读数除以自测。用非正交基时，联立 Gram 方程 Gc = b 或找对偶基。',
    ],
    trap: '误把 L² 能量收敛当成逐点处处收敛，或对非正交基直接套用 ⟨f, φₙ⟩。',
    chapters: ['U01', 'U02', 'U03'],
    color: '#2563eb',
  },
  {
    num: 2,
    title: '找算子与对称群',
    meta: 'M3 对称 → 解耦',
    question: '把系统写成算子 ℒ 后，平移 / 循环 / 镜像 / 旋转 / 置换会让它不变吗？',
    actions: [
      '先查线性。循环平移对称可试 DFT，直线上的平移可试傅里叶表示。镜像先分奇偶，具体怎样延拓决定哪种正弦或余弦变换合适。',
      '旋转对称先给出一组共同变化的方向。球面可试球谐，圆膜还得靠运动方程和边界筛选贝塞尔函数。图上可试图拉普拉斯基。',
      '差一点就对称时，评估能否花小代价人工造出对称性（例如 OFDM 循环前缀）。',
    ],
    trap: '忽视系统内禀对称性而直接蛮算大矩阵，或忘了对称性只是近似成立。',
    chapters: ['U04', 'U05', 'U06', 'U07', 'U18'],
    color: '#0284c7',
  },
  {
    num: 3,
    title: '查边界与谱',
    meta: 'M4 谱',
    question: '哪些形状满足约束？要判断长期演化、一步放大，还是哪一路可能被漏掉？',
    actions: [
      '把边界条件和内部方程一起写出。有限弦的端点装法可以改变离散谱，仅看区域大小不够。',
      '对无外力的有限维线性时不变系统，若要求所有初态都趋零，连续时间查所有特征值实部是否为负，离散时间查所有模长是否小于 1。',
      '约定尺度后，用最大奇异值查一步放大，用最小增益查测量盲点。要给点云找主轴，先中心化再做 SVD。',
    ],
    trap: '把一支话筒读数下降当成所有模式衰减，或用一步的最大增益推断长期行为。',
    chapters: ['U08', 'U09', 'U10'],
    color: '#d97706',
  },
  {
    num: 4,
    title: '查自由度与误差上限',
    meta: 'M5 自由度 · M6 守恒',
    question: '多少种变化可以区分？哪些差别会被采样、带宽或噪声掩盖？',
    actions: [
      '先定噪声和门槛，再数能用的方向。有限时长与带宽下，2WT 是集中率之和，过线的整数个数还要另数。',
      '检查约束和单位。用能量标准差，Δt·Δω ≥ 1/2。若频率用 Hz，右端改成 1/(4π)。进阶中再对照衍射、雷达、匹配与天线的限制。',
      '听到突破上限的说法，先查它是否换了信号假设、误差标准或测量方式。',
    ],
    trap: '盲目增大模型参数或放大台阶外的小奇异值，导致噪声瞬间爆炸。',
    chapters: ['U11', 'U12', 'U13', 'U14'],
    color: '#dc2626',
  },
  {
    num: 5,
    title: '找出失效环节，独立复验',
    meta: 'M7 超越线性与边界',
    question: '哪些差异没有量到？哪些量到了却没用好？换方法后准备用什么新证据检验？',
    actions: [
      '局部突变可试小波、Gabor 或有限元。没有现成的对称方向时，依据测量和误差标准试 SVD 或 PCA。',
      '两份允许记录同读数而决定相反，先补测。读数已不同但单个仿射分数分不开，再试平方、核或学习特征。',
      '位置变化先查任务的对称性。传感器少，先检查表示是否稀疏、测量是否能区分稀疏候选。方程约束另换配点检查。',
      '把训练、选参数与独立复测分开。检查答案有没有泄漏给 AI，先写可推翻的预测，再打开封存数据。',
    ],
    trap: '只凭训练误差、整图高分或模型的一致意见签字。要能说出一个可能使结论翻转的例子。',
    chapters: ['U15', 'U16', 'U17', 'U18', 'U19', 'U20'],
    color: '#0f766e',
  },
];

export interface RedLightSymptom {
  id: string;
  label: string;
  symptom: string;
  diagnosis: string;
  routeTo: string;
  targetBasisIds: string[];
  targetChapters: string[];
}

export const RED_LIGHT_ROUTES: RedLightSymptom[] = [
  {
    id: 'gibbs',
    label: '跳变 / 边缘出现振铃过冲',
    symptom: '增加全局三角函数项数，但误差能量下降变慢、跳变点附近始终有 ~9% 尖峰过冲。',
    diagnosis: '全局光滑基不擅长表达局部突变（L² 收敛 ≠ 逐点收敛）。',
    routeTo: '全局基 → 局部 / 多尺度基（哈尔小波、光滑小波）',
    targetBasisIds: ['B03', 'B13'],
    targetChapters: ['U01', 'U15'],
  },
  {
    id: 'geometry',
    label: '边界不规则，解析基写不出',
    symptom: '研究区域是 L 形、散射体表面或复杂机械结构，无法套用矩形/球形分离变量。',
    diagnosis: '定义域破坏了全局解析对称性。',
    routeTo: '全局解析基 → 紧支局部网格基 + Gram/Galerkin 稀疏组装（FEM）',
    targetBasisIds: ['B04'],
    targetChapters: ['U08', 'U12'],
  },
  {
    id: 'nonstationary',
    label: '信号频谱随时间/空间漂移',
    symptom: '语音、啁啾雷达、轴承撞击声：全局 FFT 能看到频率，但完全不知道它何时发生。',
    diagnosis: '平移平稳假设破缺，需要联合时间与频率的局部定位。',
    routeTo: '全局傅里叶 → 时频局域基（Gabor 原子、小波变换、STFT）',
    targetBasisIds: ['B13'],
    targetChapters: ['U14', 'U15'],
  },
  {
    id: 'no-symmetry',
    label: '找不到平移 / 旋转 / 镜像对称',
    symptom: '一台装置输入两个数，读出三个数。单独动两只旋钮，输出会互相影响。',
    diagnosis: '先分别量两列响应。即使装置没有明显的交换对称，列的内积表仍然对称。',
    routeTo: '从双旋钮的 SVD 找两套正交方向。换成点云时先决定是否中心化，做普通 PCA 时减去均值。',
    targetBasisIds: ['B10'],
    targetChapters: ['U10', 'U20'],
  },
  {
    id: 'undersampled',
    label: '读数太少，出现同测量的不同解释',
    symptom: '两份重建都符合已有采样，给出的决定却不同。',
    diagnosis: '先查允许的信号集合。如果声称稀疏，检查是哪组基，以及两份稀疏解会不会有相同读数。',
    routeTo: '造反例 → 设计新读数 → 比较最小能量与稀疏恢复 → 用封存数据复验',
    targetBasisIds: ['B03', 'B13'],
    targetChapters: ['U11', 'U19'],
  },
  {
    id: 'nonlinear-lowdim',
    label: '低/中维数据线性切不开',
    symptom: '类别边界呈同心圆或弯曲曲面，线性分类器/PCA 投影彻底叠在一起。',
    diagnosis: '线性空间容量不足，需引入非线性内积或特征升维。',
    routeTo: '线性投影 → 固定非线性升维 / 核技巧 / 随机傅里叶特征（RFF）',
    targetBasisIds: ['B14'],
    targetChapters: ['U16'],
  },
  {
    id: 'curse-dim',
    label: '高维复杂非线性 + 充足数据',
    symptom: '固定多项式/网格基数量随维度指数爆炸（维数灾难），人工特征设计不动。',
    diagnosis: '固定基无法自适应数据所在的高维低秩结构。',
    routeTo: '固定基 → 可学习的自适应岭函数基（神经网络 / 深度表示）',
    targetBasisIds: ['B14'],
    targetChapters: ['U17'],
  },
  {
    id: 'low-efficiency',
    label: '网络学得太慢、需要海量数据',
    symptom: '全连接网络在图像/分子/图数据上样本效率极低，但问题明显有平移/旋转/图对称。',
    diagnosis: '浪费了数据去重新学习本已知晓的对称性先验。',
    routeTo: '自由全连接 → 把对称群焊进架构（CNN / GNN / RoPE / e3nn）',
    targetBasisIds: ['B06', 'B08', 'B16'],
    targetChapters: ['U18'],
  },
  {
    id: 'pde-surrogate',
    label: '数据稀缺但已知物理 PDE',
    symptom: '观测点很少但有控制方程，或需要把传统慢速全波求解器加速成实时代理。',
    diagnosis: '纯数据拟合缺乏约束，传统网格求解又太慢。',
    routeTo: '纯数据/纯网格 → 物理残差配点或频域算子学习（PINN / FNO）',
    targetBasisIds: ['B14', 'B01'],
    targetChapters: ['U12', 'U19'],
  },
];

export interface BlindTestCase {
  id: string;
  title: string;
  domain: string;
  summary: string;
  steps: string[];
}

/** The global method view and U20 must present the same problem when a draft is shared. */
export const BLIND_TEST_CASES: BlindTestCase[] = U20_CASES.map(c => ({
  id: c.id, title: c.title, domain: c.tag, summary: c.prompt,
  steps: BLIND_CASE_KEYS.map(k => c.steps[k]),
}));
