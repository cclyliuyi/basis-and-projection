import { BASIS_CARDS } from './basisCards';
import { ACT_LABS, CHAPTERS, PREFACE_TITLE } from './curriculum';
import { DISCOVERY_STEPS, type StepId } from './discoveryPath';
import { QUESTION_GUIDES, guidePosition } from './questionGuides';
import { RED_LIGHT_ROUTES } from './playbook';
import { chapterRoute, guideIndex, stepRoute, type StudyRoute } from '../state/routes';

export interface SearchHit {
  id: string;
  category: '问题导学' | '进阶阅读' | '进阶实验' | '学习工具' | '基函数身份证' | '换基诊断症状' | '全局超级实验';
  title: string;
  subtitle: string;
  keywords: string;
  target: StudyRoute;
}

const EXTRA_CHAPTER_KEYWORDS: Record<string, string> = {
  U00: '序言 导论 阅读路线 五幕地图 四副眼镜',
  U01: '内积 正交投影 勾股定理 Parseval 能量守恒 Gibbs 吉布斯 过冲 帽函数 Gram 矩阵 I/Q 星座图 狄拉克符号',
  U02: '匹配滤波器 Cauchy-Schwarz 柯西施瓦茨 信噪比 SNR 最小二乘 Gram-Schmidt 正交化 有色噪声 预白化 巴克码 雷达 GPS',
  U03: '换基 相似变换 酉变换 特征向量 对角化 简正模 弹簧振子 YCbCr 亏损矩阵 非正规 Jordan',
  U04: '平移对称 LTI 卷积 复指数 欧拉公式 相量 傅里叶变换 角谱 衍射 相位谱 幅度谱 多普勒 动量表象',
  U05: '循环对称 循环矩阵 DFT FFT OFDM 循环前缀 CP 载波频偏 ICI 布洛赫定理 Bloch 晶格 Toeplitz',
  U06: '镜像对称 奇偶分解 Z2 反射群 DCT 离散余弦变换 JPEG 图像压缩 蚊式振铃 PEC 理想导体镜像法',
  U07: '旋转对称 圆周群 S1 SO3 贝塞尔 Bessel 球谐函数 简并度 Schur 舒尔引理 氢原子轨道 电子不辐射 5G 天线方向图 Zeeman 分裂',
  U08: '边界条件 离散谱 量子化 驻波 吉他泛音 微波波导 TE10 TM 截止频率 Sturm-Liouville 无限深势阱 准正规模式',
  U09: '极点 特征值 复平面 s平面 z平面 单位圆 稳定性 Q值 谐振腔 振荡器 FDTD CFL 梯度爆炸 RNN 非正规 伪谱 HiPPO Mamba 状态空间',
  U10: 'SVD 奇异值分解 PCA 主成分分析 KL变换 Eckart-Young 低秩逼近 MIMO 特征模 CMA LoRA 同心圆 流形',
  U11: '采样定理 Nyquist 奈奎斯特 泊松求和 sinc 插值基 混叠 假频 车轮倒转 相控阵 栅瓣 半波长 抗混叠',
  U12: '数值方法 加权余量法 Galerkin 伽辽金 配点法 有限元 FEM 矩量法 MoM FDTD 稀疏矩阵 刚度矩阵 数值色散',
  U13: '自由度 2WT DPSS Slepian 长球波函数 谱台阶 MIMO 注水算法 香农容量 衍射极限 超分辨 Tikhonov 正则化 维纳复原',
  U14: '海森堡不确定性原理 时宽带宽积 高斯脉冲 Gabor 原子 雷达模糊函数 Woodward 体积守恒 Bode-Fano Chu极限 加窗泄漏 汉宁窗',
  U15: '小波变换 Haar 哈尔 多分辨分析 MRA 时频变焦 STFT Walsh-Hadamard 沃尔什 CDMA 扩频 量子 Hadamard 门 JPEG2000 麦克风语音',
  U16: '升维 核函数 Kernel RKHS 支持向量机 SVM 核岭回归 高斯过程 表示定理 Bochner 随机傅里叶特征 RFF 维数灾难 偏差方差',
  U17: '神经网络 可学习基 MLP 岭函数 反向传播 频率原则 谱偏差 Spectral Bias NeRF 位置编码 AI超分 扩散去噪',
  U18: '对称性决定架构 平移等变 权重共享 CNN 卷积 图拉普拉斯 图傅里叶 GNN ChebNet Transformer 自注意力 RoPE 旋转位置编码 e3nn Mamba',
  U19: 'AI for Science 物理遇见学习 L1稀疏 压缩感知 CS 欠采样 MRI PINN 物理信息神经网络 FNO 傅里叶神经算子 跨分辨率',
  U20: '世界观 五步解剖协议 同构图谱 陌生领域盲测 LoRA KV-Cache 扩散模型 Diffusion 轴承故障 轴承振动 可辨识性 AI Skill 导出',
};

const GUIDED_SEARCH: Record<StepId, [string, string]> = {
  photos: ['两张图的平均亮度一样，还能分出哪边亮吗？', '起点 像素 缩略图 平均数 灰度 过亮'],
  measure: ['设计一排加减号，检验哪些变化会影响读数', '模板 点积 权重 读数 不变性'],
  copies: ['用原图和模板的两个读数算出合适的份数', '正交投影 份数 系数 自测 误差平方和 标定'],
  residual: ['用三把尺子找回重建遗漏的细节', '残差 垂直 勾股定理 基向量 最小二乘'],
  sine: ['从四格到方波，解释 1.273 和 2.2568 的关系', '正弦 基函数 归一化 积分 中点求积 正交'],
  stripes: ['左右读数都相同，怎样看出两张照片的条纹相反？', '辨认条纹 设计测量 加减号 投影 不变性'],
  scan: ['在纸带上移动四格模板，给有无标记设一道报警线', '纸带 寻找标记 相关峰 阈值 匹配滤波'],
  noise: ['四个传感器的可靠性不同时，怎样分配权重？', '传感器 噪声 方差 加权投影 平均平方误差'],
  coordinates: ['左 3 右 7 和底色 5 半差 2 是同一张图吗？', '旋钮 换基 投影 两种记法 左右'],
  mix: ['逐个送入两种变化，找出可以分开算的方向', '混光镜头 特征值 特征向量 对角化 换基'],
  shade: ['换成半边遮光片，独立选基并算亮度', '遮光片 换基 选基 独立计算'],
  send: ['同样只发两个数，保住整体明暗还是保住条纹？', '第一幕综合实验 压缩 图像通信 四格照片 只发两数'],
  channel: ['用正交波形发送两个数，再用标记对齐接收窗口', '第一幕综合实验 排查传输 同步 错位 取整 干扰 误差'],
  verify: ['展柜照明的三位委托人，另有双水箱换基复测', '第一幕综合实验 展柜 调光师 反例 超标 独立验收 两个水箱'],
  translate: ['四格照片右移，左右读数 8 去了哪里？', '第二幕 循环平移 亮度 两端 条纹 旧坐标'],
  machines: ['拿三台机器试验，先移后做与先做后移', '对称 线性 平移不变 交换 卷积 冲激响应 LTI'],
  turns: ['用四根指针设计平移后只转一个角度的模板', '傅里叶基 复数 指针 闭合 相位 单位根'],
  modes: ['让混光镜头作用于四个模板，推导它们为什么不会串台', '傅里叶基 复指数 特征向量 特征值 对易 频率响应'],
  coeffs: ['亲手算一次复数投影，区分读数与份数', 'DFT 内积 傅里叶系数 共轭 刻度'],
  rebuild: ['分层拼图，改变相位来平移照片', '相位 幅度 傅里叶逆变换 重建 共轭对'],
  prefix: ['给直线上的数据补一段开头，让回声听起来像在环上', '循环前缀 CP OFDM 循环卷积 回声'],
  seam: ['沿照片的边缘放一面镜子，检查接缝', '镜像 延拓 边界 奇偶分解 对称'],
  cosine: ['把八格圆环对折，找出贴合的余弦模板', '离散余弦变换 DCT-II 半格 反射'],
  budget: ['在两组基里各留两个实数，换图再比', '傅里叶 DFT DCT 压缩 误差 能量'],
  circle: ['把四格加密成整圈，什么图案能合拢？', '旋转 圆周 角频率 相位 整数'],
  disk: ['给同一角向图案配两种径向轮廓', '鼓面 圆膜 贝塞尔 Bessel 节圆 固定边界'],
  sphere: ['球面上的同一阶能容纳几个方向？', '球谐 简并 破缺 旋转 群 不变子空间'],
  compare: ['直线与环形灯带共用三个实数，该选哪组基？', '第二幕综合实验 灯带 传感器 压缩 DCT DFT'],
  relay: ['把三项读数送过回声通道，分辨丢失和串扰', '第二幕综合实验 循环前缀 OFDM 频偏 频谱零点 均衡'],
  independent: ['八个测温点能确定热斑数吗？另有六路调光器复测', '第二幕综合实验 环窑 独立迁移 混叠 采样 投影 布点 调光器'],
  brace: ['在两种鼓面上加一道固定圈，哪种还能原样留下？', '第三幕 鼓面 节圆 圆膜 贝塞尔 边界条件 支架'],
  ends: ['右端换成滑环，半波数怎么变？', '弦 驻波 固定端 自由端 斜率 边界条件 离散谱'],
  pluck: ['在弦上测两点，拆开两种模式追踪四分之一周期', '振动 叠加 投影 自测 分解 特征模式 两珠 两颗珠子 受力 回复力 二阶导数'],
  echo: ['记录同一形状的份数，预测翻面后的振幅', '乘数 包络 增长 衰减 振动'],
  poles: ['同一段运动改变拍照间隔，半步与整步怎样核对？', '指数 极点 稳定性 采样 虚轴 单位圆 s平面 z平面'],
  surge: ['两路各自减半，接上线反而先放大？', '非正规 瞬态增长 耦合 谱半径 稳定性'],
  stretch: ['把输入转一圈，找到一步后最长的输出', 'SVD 奇异值分解 单位圆 椭圆 方向 正交 最长轴'],
  frames: ['两只旋钮三扇窗，给输入和输出各配一套尺', 'SVD 奇异值分解 长方矩阵 双基 右奇异向量 增益 两列互测 对称表 Gram 矩阵'],
  rank: ['拆开两层，比较矩阵误差与一次输入的误差', 'SVD 最优低秩 逼近 截断 能量 损失'],
  cloud: ['五组读数只能各存一个数，直线要从哪里走？', 'PCA 主成分分析 中心化 垂距平方和 方差'],
  hall: ['整座礼堂都安静了吗？补测后调整反馈', '第三幕综合实验 声压 硬墙 驻波 节点 漏听 增长'],
  listen: ['布置两支话筒，让最弱的组合也听得见', '第三幕综合实验 SVD 最小奇异值 测量 传感器 盲点'],
  beacon: ['让夜景更干净和看清小灯，各要留多少层？', '第三幕综合实验 夜景 SVD 低秩降噪 对比度 误差'],
  commission: ['审查验管报告，预测第三次读数。另有两台装置复测', '第三幕综合实验 独立迁移 AI 验收 盲验 补测 管道 半波数 两台装置'],
  thirdmic: ['礼堂多一种模式，第三支话筒放哪里？', '第四幕 礼堂 话筒 采样 布点 自由度 线性无关 盲点'],
  separate: ['用两墙和厅内的读数算回三份振动，再核对预留点', '话筒 模式 读数 预留 线性方程 独立测量'],
  clock: ['给 3 Hz 上限选采样率，找出三对相同录音', '采样定理 奈奎斯特 Nyquist 混叠 临界 过零 采样率'],
  missing: ['前三拍不变，丢的一拍能否有两个答案？', '缺失 恢复 重建 补点 带限 冗余 sinc 反例'],
  connect: ['拿预留读数检查折线和弯线的预测', '插值 三角插值 帽子函数 局部基 全局基'],
  balance: ['用三顶小帽调出受力平衡，建立三行方程', '有限元 FEM 刚度矩阵 加权余量 弱式 Galerkin'],
  refine: ['弦的节点全对，为什么段内还有误差？', '离散 网格 收敛 模型误差 高度'],
  contrast: ['灯的反差变淡还是消失，直接倒推会差多少？', '两盏灯 反差 误差界 小奇异值 零空间 物理极限'],
  restore: ['用两张标定图挑阻尼，再用新图复验', '反卷积 复原 Tikhonov 正则化 盲测 噪声'],
  band: ['多存一倍数字能多听清一倍吗？', '带限 时限 DPSS Slepian 2WT 有效自由度 频带 集中率'],
  window: ['听清哪一声和哪一刻，哪一档刚好不串音？', '短响 矩形窗 时频 投影 泄漏 补零'],
  squeeze: ['40 毫秒和 1 Hz，能用同一扇窗达到吗？', '高斯窗 海森堡 不确定性 下界 标准差 时宽 带宽'],
  pairing: ['两个平均都相同，怎样留住最后那一颠？', '均值 半差 多尺度 细节 位置'],
  haar: ['用三把长短不同的正负尺拼回八拍', 'Haar 小波 哈尔 多分辨分析 归一化 能量 正交'],
  offset: ['一段颠簸循环右移，三项还够吗？', 'Haar 小波 平移敏感 时频 局部 起点'],
  radar: ['验车第一站，分开反射板该改带宽还是网格？', '第四幕综合实验 智能车 雷达 距离 分辨率 带宽 采样率'],
  sign: ['验车第二站，用同样的四个读数质疑 AI 复原图', '第四幕综合实验 路标 AI 零空间 补测'],
  impact: ['验车第三站，错开一拍复验去噪参数', '第四幕综合实验 颠簸 冲击 低通 Haar 复验'],
  lamps: ['八轮灯光只留四个平均，能排除闪光吗？另有鸟鸣复测', '第四幕综合实验 独立迁移 灯光 验收 闪光 证据 区间 鸟鸣'],
  alarm: ['留下半差还是只看均值？用两端和中点检查一个仿射分数', '独立验灯 半差 线性打分 中点 绝对值 报警'],
  lift: ['给两路起伏添上平方和，用新零点复验', '升维 圆 同心圆 特征 平方和 校准 零点'],
  kernel: ['用两次点积代替显式展开，核对每一项', '核方法 多项式核 高维内积 特征映射 核技巧'],
  width: ['标定点都穿过，怎样用留出的点选核宽？', '高斯核 核宽 RBF 留出 验证集 过拟合'],
  hinge: ['挪动折点，改变斜率，预报一个新点', '激活函数 ReLU 折点 斜率 神经网络'],
  train: ['手算一次更新，再让三种起点跑同样久', '训练 梯度下降 误差 反向传播 死神经元'],
  unseen: ['挑一条能分开两个网络的独立记录', '泛化 训练集 函数 插值 分歧 独立验证'],
  share: ['移动亮斑，看响应能否跟着移动', '卷积神经网络 CNN 局部 亮斑 权重共享 平移等变'],
  boundary: ['有无与位置需要不同输出，换个接缝再试', '不变性 等变性 池化 端点 边缘 复制 padding'],
  query: ['两份日志同样加权，能找回最后一条吗？', '注意力 日志 顺序 内容权重 位置编码 Transformer softmax'],
  encode: ['在只变一格的假设下设计第三路混合测量', '压缩感知 稀疏 表示 观测矩阵 编码 混合测量'],
  sparse: ['同一组读数，最小平方和与最小绝对值和支持谁？', 'L1 L2 范数 最小二乘 绝对值和 留出'],
  twins: ['两份同样稀疏的解都通过了检验', '稀疏先验 零空间 不唯一 同读数 补测'],
  law: ['在原来的位置都符合弦方程，再选一点查验', '弦 配点 物理约束 PINN FNO 残差 神经算子'],
  diagnose: ['回到五幕现场，判断最先失效的环节', '五幕贯通 方法论 迁移 独立应用 检查方法 选基'],
  blind: ['能用整图高分排除局部亮格吗？', '第五幕综合实验 AI 修复 超分辨率 整体均方误差 PSNR 局部峰值'],
  leak: ['锁住输入替换封存的原图，找出读过答案的程序', '数据泄漏 评分 原图 人工智能 独立检验'],
  wire: ['两路读数，自己选表示、接探头、预报标定', '天文馆 星点 追踪 探头 独立设计测量 选择基 反例'],
  signoff: ['反驳总和为零就安全，带着误差复测并签字', '天文馆 误差上界 陌生问题 签字 检验结论 储料箱 复测'],
  shifts: ['独立设计测量并计算白班与夜班的产量差', '轮班 迁移 权重 白班 夜班'],
  audit: ['从剧场客流的两项摘要判断结论，构造反例', '客流 补测 反例 审查 证据'],
  notebook: ['回看尝试和证据，下载学习手记和复习题', '笔记 学习记录 反思 复习 导出 采光 自己出题 自拟检验 实验方案 储料箱 全书换题册 独立换题 独立练习 染坊 调色桶 五问 迁移 复测'],
};

export function buildSearchCatalog(): SearchHit[] {
  const items: SearchHit[] = QUESTION_GUIDES.map(g => ({
    id: 'QUESTIONS-' + g.id,
    category: '问题导学',
    title: g.name + '问题导学',
    subtitle: g.title,
    keywords: '主线 问题导向 ' + g.subject + ' ' + g.questions.map(q => q.topic + ' ' + q.ask).join(' '),
    target: guideIndex(g),
  }));
  for (const step of DISCOVERY_STEPS) {
    const pos = step.id === 'notebook' ? null : guidePosition(step.id);
    const group = pos && (pos.question.topic === '综合实验' ? pos.guide.name + '综合实验' : pos.guide.name);
    const topic = pos && pos.question.steps[0] === step.id && pos.question.topic !== step.label && pos.question.topic !== '综合实验'
      ? pos.question.topic + ' · ' : '';
    items.push({
      id: 'GUIDE-' + step.id,
      category: pos ? '问题导学' : '学习工具',
      title: group ? group + ' · ' + topic + step.label : step.label,
      subtitle: GUIDED_SEARCH[step.id][0],
      keywords: (pos ? '主线 问题导学 ' + pos.question.topic + ' ' : '') + GUIDED_SEARCH[step.id][1],
      target: stepRoute(step.id),
    });
  }
  items.push(
    {
      id: 'CH-U00',
      category: '进阶阅读',
      title: 'U00 · ' + PREFACE_TITLE,
      subtitle: '同一份信号换 4 副基函数眼镜 · 五幕因果地图 · 三条阅读路线',
      keywords: EXTRA_CHAPTER_KEYWORDS.U00,
      target: chapterRoute('U00'),
    },
  );

  for (const ch of CHAPTERS) {
    items.push({
      id: `CH-${ch.id}`,
      category: '进阶阅读',
      title: `${ch.id} · ${ch.title}`,
      subtitle: ch.subtitle,
      keywords: [
        ch.playbookStep,
        ch.coreProof,
        ch.failureExperiment,
        ...ch.plannedLabs,
        ...ch.isomorphisms,
        EXTRA_CHAPTER_KEYWORDS[ch.id] ?? '',
      ].join(' '),
      target: chapterRoute(ch.id),
    });
  }

  items.push(
    {
      id: 'GL-THEATER',
      category: '全局超级实验',
      title: '⚡ 跨学科共基震撼馆（12 组同屏双生世界 + 量子测量分水岭）',
      subtitle: '原子轨道⇄5G天线、音乐⇄激光衍射、Wi-Fi⇄芯片能带、吉他⇄量子能级、JPEG⇄导热、啸叫⇄无人机、车轮⇄栅瓣、心电⇄地震、MRI⇄射电',
      keywords: '跨学科 共基 震撼馆 量子力学 测量坍缩 玻恩定则 电影推荐 夜景降噪 JPEG 导热 极点 无人机 啸叫 车轮 栅瓣 心电 地震 MRI 射电 黑洞 压缩感知',
      target: { mode: 'theater' },
    },
    {
      id: 'GL-AILAB',
      category: '全局超级实验',
      title: '🧠 AI 架构几何透视（MLP · CNN · GNN · Transformer · Mamba · Diffusion）',
      subtitle: '空间折叠、平移卷积、图谱消息、动态注意力、HiPPO/Mamba 状态记忆与扩散模型频域去噪同台透视',
      keywords: 'AI 深度学习 大模型 MLP CNN GNN Transformer Attention 注意力 Mamba HiPPO S4 勒让德 扩散模型 Diffusion Sora Stable Diffusion',
      target: { mode: 'ai-lab' },
    },
    {
      id: 'GL-LAB3D',
      category: '全局超级实验',
      title: '🧊 3D 空间几何实验室（12 组可旋转立体模型）',
      subtitle: '正交投影/GS、傅里叶复螺旋、Bessel 鼓面、球谐花瓣、SVD 椭球、时频模糊山丘、升维核、损失峡谷、L¹ vs L²、交替投影 POCS、幂迭代塌缩、曲面基函数逼近',
      keywords: '3D 3D实验室 立体 旋转 正交投影 Gram-Schmidt 傅里叶螺旋 鼓面 驻波 Bessel 球谐花瓣 SVD 椭球 模糊函数 Chirp 雷达 抛物面 马鞍面 升维核 损失地形 梯度下降 条件数 白化 八面体 压缩感知 交替投影 POCS 幂迭代 特征平面 塌缩 曲面逼近 Gibbs 2D DCT Haar',
      target: { mode: 'lab-3d' },
    },
    {
      id: 'GL-PLAYBOOK',
      category: '全局超级实验',
      title: '🧭 陌生系统五步解剖协议 & AI Skill 导出中心',
      subtitle: '五步通用拆解清单 · 9 大失效红灯路由诊断器 · 一键导出 AI 伴读 Skill',
      keywords: '方法论 五步协议 换基路由 盲测 Skill Prompt Claude Cursor Antigravity 导出',
      target: { mode: 'playbook' },
    },
    {
      id: 'GL-CARDS',
      category: '全局超级实验',
      title: '🗂️ 16 张基函数选型身份证活页库',
      subtitle: '勾选 2–3 张基函数并排横向对比来源、擅长结构与失效红灯',
      keywords: '身份证 选型 对比 活页库 集卡',
      target: { mode: 'cards' },
    },
    {
      id: 'GL-GRAPH',
      category: '全局超级实验',
      title: '🕸️ 全书跨学科同构关系图谱',
      subtitle: '按 M1–M7 七大元思想过滤 20 讲知识网络',
      keywords: '同构图谱 知识图谱 M1 M2 M3 M4 M5 M6 M7',
      target: { mode: 'graph' },
    },
  );

  for (const lab of ACT_LABS) {
    const name = QUESTION_GUIDES.find(g => g.id === lab.act)!.name;
    items.push({
      id: 'CAP-' + lab.act,
      category: '进阶实验',
      title: name + '进阶实验 · ' + lab.title,
      subtitle: '位于 ' + lab.chapterId + ' 章末综合实验台',
      keywords: name + '综合实验 ' + lab.short + ' ' + lab.keywords,
      target: chapterRoute(lab.chapterId, lab.anchorId),
    });
  }

  for (const card of BASIS_CARDS) {
    items.push({
      id: `CARD-${card.id}`,
      category: '基函数身份证',
      title: `${card.id} · ${card.name}`,
      subtitle: `擅长：${card.excelsAt} ｜ 红灯：${card.redLight}`,
      keywords: `${card.origin} ${card.diagonalizes} ${card.avatars} ${card.unlockedIn}`,
      target: { mode: 'cards' },
    });
  }

  for (const route of RED_LIGHT_ROUTES) {
    items.push({
      id: `ROUTE-${route.id}`,
      category: '换基诊断症状',
      title: `红灯症状：${route.label}`,
      subtitle: `推荐路线：${route.routeTo}`,
      keywords: `${route.symptom} ${route.diagnosis} ${route.targetChapters.join(' ')}`,
      target: { mode: 'playbook' },
    });
  }

  return items;
}

const CATALOG_CACHE = buildSearchCatalog();

export function searchTextbook(query: string, limit = 14): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return CATALOG_CACHE.slice(0, 10);
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: { hit: SearchHit; score: number }[] = [];

  for (const hit of CATALOG_CACHE) {
    const titleL = hit.title.toLowerCase();
    const subL = hit.subtitle.toLowerCase();
    const kwL = hit.keywords.toLowerCase();
    let score = 0;
    let allMatched = true;

    for (const tok of tokens) {
      let tokScore = 0;
      if (titleL.includes(tok)) tokScore += titleL.startsWith(tok) ? 18 : 12;
      if (subL.includes(tok)) tokScore += 6;
      if (kwL.includes(tok)) tokScore += 5;
      if (tokScore === 0) {
        allMatched = false;
        break;
      }
      score += tokScore;
    }

    if (allMatched && score > 0) {
      scored.push({ hit, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.hit);
}
