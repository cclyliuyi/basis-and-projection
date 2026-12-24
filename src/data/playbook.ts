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
      '区分度量目标：L² 能量（导出来的是最小二乘投影）、L¹ 稀疏（导出来的是压缩感知）。',
      '系数公式是正交性逼出来的；遇到非正交基必须解 Gram 方程 Gc = b 或找对偶基。',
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
      '有连续平移 → 复指数（傅里叶/拉普拉斯）；有循环平移 → DFT；有镜像 → 奇偶/DCT。',
      '有球/圆对称 → Bessel 与球谐 Y_l^m；有图结构 → 图拉普拉斯基。',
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
    question: '定义域有界还是无界？特征值/极点落在复平面或单位圆哪里？',
    actions: [
      '有界紧致空间 → 离散谱（模式/能级）；无界空间 → 连续谱。',
      '连续系统看虚轴左右（Re λ < 0 稳定），离散/迭代看单位圆内外（|λ| < 1 稳定）。',
      '无对称性时，直接对算子或协方差做 SVD / PCA / 特征模分解。',
    ],
    trap: '只看特征值实部而忽略非正规矩阵的瞬态放大（伪谱效应）。',
    chapters: ['U08', 'U09', 'U10'],
    color: '#d97706',
  },
  {
    num: 4,
    title: '算自由度与天花板',
    meta: 'M5 自由度 · M6 守恒',
    question: '真正有效的独立模式有几个？哪条积分守恒律锁死了物理上限？',
    actions: [
      '数特征值谱“悬崖台阶”上的有效模式数（2WT、(ka)²、MIMO 有效秩），而非参数个数。',
      '寻找守恒预算：Δt·Δω ≥ 1/2、λ/D、雷达模糊体积 E²、Bode-Fano 与 Chu 极限。',
      '把工程设计视为“在预算内重新分配资源”；遇到“破极限”宣称先查它换了哪条前提。',
    ],
    trap: '盲目增大模型参数或放大台阶外的小奇异值，导致噪声瞬间爆炸。',
    chapters: ['U11', 'U12', 'U13', 'U14'],
    color: '#dc2626',
  },
  {
    num: 5,
    title: '失配诊断与换基路由',
    meta: 'M7 超越线性与边界',
    question: '前面哪条假设先破了？应该精准切换到哪一类基？',
    actions: [
      '局部突变 → 局部/多尺度基（小波/Gabor/FEM）；无对称 → SVD/PCA。',
      '线性不可分且低维 → 核/RFF；高维复杂有大数据 → 可学习基（神经网络）。',
      '大数据但仍含已知对称性 → 把对称群焊回架构（CNN/GNN/RoPE/PINN/FNO）。',
    ],
    trap: '不先诊断失效根因，盲目在错误坐标系里叠层数或堆算力。',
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
    symptom: '异形天线、任意 MIMO 信道矩阵、多维统计样本：查遍对称群表也没有现成基。',
    diagnosis: '几何对称性缺失，无法走群表示论捷径。',
    routeTo: '对称群基 → 算子/数据驱动正交基（SVD / PCA / CMA 特征模）',
    targetBasisIds: ['B10'],
    targetChapters: ['U10', 'U20'],
  },
  {
    id: 'undersampled',
    label: '采样率 / 阵元数低于 Nyquist',
    symptom: '硬件受限导致欠采样，传统 L² 最小二乘重建出现严重混叠或栅瓣。',
    diagnosis: '只用了能量最小假设，忽略了信号本身在某个基下极度稀疏。',
    routeTo: 'L² 正交投影 → 稀疏基 + L¹ 凸优化恢复（压缩感知）',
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

export const BLIND_TEST_CASES: BlindTestCase[] = [
  {
    id: 'lora',
    title: 'LLM 的 LoRA 低秩微调与 KV-Cache 压缩',
    domain: '大语言模型',
    summary: '为何只训练不到 1% 的低秩参数就能匹敌全量微调？',
    steps: [
      '空间与度量：权重增量 ΔW ∈ ℝᵈˣᵈ，以 Frobenius（L²）输出扰动衡量误差。',
      '算子与对称：具体下游任务无显式平移/旋转几何对称。',
      '边界与谱：ΔW 的奇异值谱存在陡峭“悬崖台阶”（内在维度极低）。',
      '自由度天花板：有效自由度由低秩 r 决定：(2d−r)r ≪ d²。',
      '换基决策：命中“无几何对称”→ 用低秩基 ΔW=BA 做 SVD 式数据驱动压缩。',
    ],
  },
  {
    id: 'diffusion',
    title: '扩散模型为何先画轮廓再补细节？',
    domain: '生成式 AI',
    summary: '这竟然和神经网络的频率原则、MIMO 注水分配同构？',
    steps: [
      '空间与度量：自然图像空间，前向扩散在各频率均匀注入高斯白噪声。',
      '算子与对称：自然图像近似平移平稳，功率谱呈幂律衰减 S(f)∝1/f^α。',
      '边界与谱：随去噪推进，噪声水平下降，不同频率的 SNR 依次跨过门限 1。',
      '自由度天花板：高噪阶段仅低频自由度浮出水面；低噪阶段高频自由度依次解锁。',
      '换基决策：傅里叶/小波基下天然呈现由粗到细的谱演化动力学。',
    ],
  },
  {
    id: 'bearing',
    title: '工业轴承故障诊断 / 脑电图分析',
    domain: '工业与生物信号',
    summary: '面对强背景噪声里的微弱周期性冲击，FFT 为何常常失手？',
    steps: [
      '空间与度量：一维振动/电位序列，短时冲击能量弱，易被稳态噪声淹没。',
      '算子与对称：正常运转稳态成分近似平移对称；故障撞击稀疏且非平稳。',
      '边界与谱：撞击激起高频宽带共振，其重复间隔藏在包络谱特征峰中。',
      '自由度天花板：Δt·Δω ≥ 1/2 迫使固定窗 STFT 难以兼顾高频时刻与低频周期。',
      '换基决策：命中“突变+非平稳”→ 切向小波/Gabor 多尺度基或带通包络解调。',
    ],
  },
];
