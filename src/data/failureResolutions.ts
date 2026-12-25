/**
 * 全书 20 讲（U01–U20）失效实验后的“还没说完 · 破局算例与平滑过渡”数据层。
 * 目标：避免任何一讲在抛出红灯或“只能用 XX”后戛然而止，统一用可折叠抽屉补上
 *   ① 为什么会卡住  ② 带真实数字的破局算例  ③ 平滑衔接下文与后续章节。
 * 公式严格遵循 GB/T 3102.11（TS 字符串中使用双反斜杠 \\）。
 */

export interface FailureResolution {
  chapterId: string;
  teaseTitle: string;
  whyStuck: string;
  workedExampleTitle: string;
  workedSteps: string[];
  formulaTex: string;
  smoothBridge: string;
  targetChapterId?: string;
  targetLabel?: string;
}

export const FAILURE_RESOLUTIONS: Record<string, FailureResolution> = {
  U01: {
    chapterId: 'U01',
    teaseTitle: '用两项哈尔基重建方波，再用两个非正交方向解 Gram 方程',
    whyStuck:
      '傅里叶部分和的整体误差可以很小，跳变附近仍可能过冲。对非正交模板，单个读数也会混入其他方向的贡献。',
    workedExampleTitle: '同样是换模板，何时只改系数，何时需要联立求解？',
    workedSteps: [
      '方波左半为 −1，右半为 +1。傅里叶 N = 25 时保留约 96.63% 能量，跳变右侧第一峰约为 1.1813。哈尔实验的前两项里，常数系数是 0，母小波左正右负，与目标方向相反，所以系数是 −√(2π)。乘回来正好得到方波。',
      '用两个非正交模板时，假设内积矩阵 G = [[1, 0.5], [0.5, 1]]，读数 b = [1.2, 0.9]ᵀ。解 Gc = b，得 c = [1.0, 0.4]ᵀ。把答案代回即可验证两个读数都吻合。目标若还有这两个方向之外的成分，重建仍有残差。',
    ],
    formulaTex: '\\begin{bmatrix}1 & 0.5\\\\0.5 & 1\\end{bmatrix}\\begin{bmatrix}1.0\\\\0.4\\end{bmatrix} = \\begin{bmatrix}1.2\\\\0.9\\end{bmatrix}',
    smoothBridge:
      '弄懂“什么时候正交投影一步到位、什么时候必须解 Gram 方程”后，下面看手机里天天用的 I/Q 与 MP3 实用案例；下一讲 U02 则把“做内积”反过来用于噪声中捞暗号。',
    targetChapterId: 'U02',
    targetLabel: '前往 U02 投影即测量',
  },
  U02: {
    chapterId: 'U02',
    teaseTitle: '两格读数的噪声一起变动，怎样选权重？',
    whyStuck:
      '白噪声里可以直接用信号波形当模板。若噪声有相关性，就要看这个波形沿哪些方向分布。',
    workedExampleTitle: '具体算例：相关噪声 R = [[1, 0.8], [0.8, 1]] 下的信号检测',
    workedSteps: [
      '先比较两种测量。两格相减，噪声方差为 1 + 1 − 2 × 0.8 = 0.4。两格相加，方差为 3.6。若已知信号就是 [1, −1]ᵀ，它恰好沿着相减这条轴。换上逆协方差权重也只会改变刻度。它的信噪比不变。',
      '换成 s = [1, 0]ᵀ。只读第一格，输出信噪比为 1。试读第一格减去第二格的 0.8 倍，信号仍为 1，噪声方差降为 1 − 0.8² = 0.36，信噪比约为 2.78。',
      '把数据和模板都乘以 R⁻¹ᐟ² 再做内积，相当于选 h = R⁻¹s ≈ [2.78, −2.22]ᵀ。它和刚才的 [1, −0.8]ᵀ 成比例。',
    ],
    formulaTex: '\\mathrm{SNR}_{\\mathrm{white}} = \\boldsymbol{s}^{\\mathrm{T}}\\boldsymbol{R}^{-1}\\boldsymbol{s} = 2.78 \\;>\\; 1.00 = \\mathrm{SNR}_{\\mathrm{plain}}',
    smoothBridge:
      '预白化让原来的误差有了不同的代价。下一讲，先把评分标准固定下来，只改记录两半亮度的坐标，看看哪一步变得更好算。',
    targetChapterId: 'U03',
    targetLabel: '前往 U03 换基即换视角',
  },
  U03: {
    chapterId: 'U03',
    teaseTitle: '剪切找不到第二根特征轴，还能分开算吗？',
    whyStuck:
      '非零剪切只有一个独立的特征方向，无法在同一组基下对角化。若允许输入和输出采用不同的坐标轴，就多了一种选择。',
    workedExampleTitle: '先问是否需要在同一套坐标下反复施加操作',
    workedSteps: [
      '实对称的方阵可以选一组单位正交特征向量，输入和输出用同一组基。实非对称矩阵也可能在一组非正交基下对角化，需要检查是否有足够多独立的特征向量。',
      '若只需要描述一次输入到输出的映射，可以分别选输入基 V 和输出基 U。SVD 对剪切矩阵和长方形矩阵也适用。重复操作时，还要把这次的输出坐标换成下次的输入坐标。',
    ],
    formulaTex: '\\boldsymbol{A}^{\\mathrm{T}}=\\boldsymbol{A}\\Rightarrow \\boldsymbol{Q}^{\\mathrm{T}}\\boldsymbol{A}\\boldsymbol{Q}=\\boldsymbol{\\Lambda};\\qquad \\text{一般矩阵}\\Rightarrow \\boldsymbol{U}^{\\mathrm{T}}\\boldsymbol{A}\\boldsymbol{V}=\\boldsymbol{\\Sigma}',
    smoothBridge:
      '用后面的彩色案例区分换坐标和丢信息。第一幕实验再加入噪声与同步，下一幕从循环平移出发寻找傅里叶基。',
    targetChapterId: 'U10',
    targetLabel: '跳看 U10 完整 SVD',
  },
  U04: {
    chapterId: 'U04',
    teaseTitle: '高铁多普勒和截断泄漏到底有多大？算一笔 350 km/h @ 3.5 GHz 的真实频移账！',
    whyStuck:
      '只要系统随时间变脸（多普勒）、出现非线性（功放削顶）或只能测有限长窗口，完美的“平移对易”就会出现裂缝，单频正弦不再独善其身。',
    workedExampleTitle: '具体算例：高铁 5G 频移与 20 ms 窗口泄漏',
    workedSteps: [
      '高铁时速 v = 350 km/h ≈ 97.2 m/s，在 5G 载频 f_c = 3.5 GHz（λ = 8.57 cm）下，多普勒频移 f_d = v/λ ≈ 1.13 kHz！',
      '若取 20 ms 短窗做 FFT（频点间距 50 Hz），它瞬间把信号搬移 22.6 个频点——如果窗内速度还在加速变化，频谱就不再是一根针而是拖着尾巴的胖包。工程上先靠短时分段近似“准时不变”（U15），再用汉宁/布莱克曼平滑窗压低泄漏裙摆（U14）。',
    ],
    formulaTex: 'f_{\\mathrm{d}} = \\frac{v f_{\\mathrm{c}}}{c} \\approx \\frac{97.2\\times 3.5\\times 10^{9}}{3\\times 10^{8}} \\approx 1.13\\,\\mathrm{kHz}',
    smoothBridge:
      '截断可能让能量散到邻近频点。先把频率对准 DFT 格点，再偏半格比较。U05 会用循环前缀把保留的窗口变成循环卷积。',
    targetChapterId: 'U05',
    targetLabel: '前往 U05 DFT 与 OFDM',
  },
  U05: {
    chapterId: 'U05',
    teaseTitle: '频偏 CFO 引发漏水 ICI 后，真实 5G 基站怎么救场？看三招工程算例！',
    whyStuck:
      'OFDM 的神迹建立在“CP ≥ 信道拖尾”且“接收端载波与发送端分毫不差”两个条件上。一旦出现哪怕 0.10 个子载波的频偏，DFT 基就不再严格对角化信道矩阵。',
    workedExampleTitle: '具体算例：15 kHz 子载波遭遇 1.5 kHz 频偏（CFO = 0.10）',
    workedSteps: [
      '招式 1 · 导频估计 + 相位反旋转：在帧头放已知参考符号，算出频偏 f_d = 1.5 kHz 后，接收时域信号先乘 e^{-j2π f_d t}，把旋转硬掰回来。',
      '招式 2 · 拉宽子载波间距（5G 参数集）：把 15 kHz 换成 60 kHz，同样的 1.5 kHz 物理频偏立刻被稀释成 CFO = 1.5 / 60 = 0.025，非对角串台能量骤降约 16 倍！',
      '招式 3 · 干脆换基：在超高动态低轨卫星或极高速场景，改用抗多普勒的时延–多普勒基（OTFS），不再硬死守频域循环对称。',
    ],
    formulaTex: '\\varepsilon = \\frac{f_{\\mathrm{d}}}{\\Delta f} : \\quad \\frac{1.5}{15}=0.10 \\;\\xrightarrow{\\text{改 }60\\,\\mathrm{kHz}}\\; \\frac{1.5}{60}=0.025',
    smoothBridge:
      '看清“补救对称性”的代价与边界后，下面体验 Wi-Fi/5G 抗回声实用案例；下一讲 U06 我们把循环对称换成更轻巧的“镜像对称”，看 JPEG 图片怎么靠 DCT 省下 90% 空间。',
    targetChapterId: 'U06',
    targetLabel: '前往 U06 镜像对称与 DCT',
  },
  U06: {
    chapterId: 'U06',
    teaseTitle: '遇到 45° 斜条纹块，DCT 压缩变差怎么办？看 H.264/HEVC 帧内预测如何补位！',
    whyStuck:
      '标准 2D DCT 是“先按行、再按列”的可分离镜像基，天然最擅长水平和竖直纹理；遇上斜向边缘时，高频能量会沿着对角线洒出一大片非零系数。',
    workedExampleTitle: '具体算例：4×4 斜向边缘块 vs 方向预测残差',
    workedSteps: [
      '假设一个 4×4 小块左上角全白（200）、右下角全黑（20），沿 45° 切开：直接做 DCT 后，往往需要保留 7–9 个系数才能不糊边，压缩率大幅下滑。',
      '视频编码标准（H.264/H.265）的做法极聪明：先拿上方和左侧像素沿 45° 方向“预测抄一遍”填出斜边，只对极小的残差块做 DCT——高频系数瞬间大半归零！如果连残差还带尖锐跳变，还可以换小波（JPEG2000，见 U15）。',
    ],
    formulaTex: '\\boldsymbol{X}_{\\mathrm{res}} = \\boldsymbol{X}_{\\mathrm{block}} - \\hat{\\boldsymbol{X}}_{\\mathrm{dir}(45^\\circ)} \\;\\xrightarrow{\\;\\mathrm{DCT}\\;}\\; \\text{仅留 1–2 个主系数}',
    smoothBridge:
      '这就是“选基 + 预处理”的组合拳。下面用卷帘门对比 JPEG 压缩失真；下一讲 U07 把镜像对称推向三维球面，看看旋转对称性送来的球谐花瓣和氢原子轨道。',
    targetChapterId: 'U07',
    targetLabel: '前往 U07 旋转对称与球谐',
  },
  U07: {
    chapterId: 'U07',
    teaseTitle: '球对称被压扁或加磁场后，能级真的裂开了？算一遍 p 轨道 3 重分裂与异形导体去向！',
    whyStuck:
      '球面同一阶的 2ℓ+1 个模式，在完整旋转对称下共享响应。外磁场或形状改变会削弱对称性，可能出现部分或全部分裂。',
    workedExampleTitle: '具体算例：氢原子 p 轨道（l = 1）的 Zeeman 三裂线',
    workedSteps: [
      '忽略自旋和精细结构，取理想球对称场中的一个 p 子层。三个磁量子数 m = −1、0、+1 具有相同的能量。',
      '在弱磁场的简单轨道模型中，沿 z 轴的磁场带来一阶修正 ΔE = m μ_B B，三者分别下移、不动、上移。这个例子讲的是能级，观测到的谱线还取决于跃迁。',
    ],
    formulaTex: '\\Delta E_m = m\\,\\mu_{\\mathrm{B}} B \\qquad (m = -1,\\,0,\\,+1)',
    smoothBridge:
      '在球谐光照案例和第二幕进阶实验中，检查只留低阶时还看得见哪些起伏。第二幕问题导学的灯带与环窑实验再追问测量是否足够。U08 将继续讨论边界怎样选出离散的频率。',
    targetChapterId: 'U10',
    targetLabel: '了解异形退路 U10 CMA',
  },
  U08: {
    chapterId: 'U08',
    teaseTitle: '开口腔体的复频率怎么读？手算衰减时间和 Q 值',
    whyStuck:
      '理想无损封闭腔体的振动可以等幅持续。现在只追踪一个向外泄漏的共振。先约定时间因子，再看虚部怎样决定衰减。',
    workedExampleTitle: '取振荡角频率 4.0 rad/s、振幅衰减率 0.35 s⁻¹',
    workedSteps: [
      '采用 exp(−jω̃t)，代入 ω̃ = 4.0 − j0.35，得到 exp(−0.35t) exp(−j4t)。取实部就是逐渐减小的余弦。',
      '振幅包络降到起初的 1/e，所需时间 τ = 1/0.35 ≈ 2.86 秒。按图中的二阶模型，Q 使用无阻尼角频率 √(4²+0.35²)，约为 5.74。能量与振幅平方成正比时，能量的衰减时间只有一半。',
    ],
    formulaTex: '\\tau=1/0.35\\approx 2.86\\,\\mathrm{s},\\quad Q=\\frac{\\sqrt{4^2+0.35^2}}{2\\times0.35}\\approx5.74',
    smoothBridge:
      '将同一项写成 exp(st)，就有 s = −0.35 − j4。频率的负虚部变成 s 的负实部。下一讲用同一个判据换算成每拍的倍率。',
    targetChapterId: 'U09',
    targetLabel: '前往 U09 本征值的位置',
  },
  U09: {
    chapterId: 'U09',
    teaseTitle: '两个特征值都为 −0.2，长度怎么会先增长到约 11 倍？',
    whyStuck:
      '这个上三角矩阵只有一个独立的特征方向。第二路向第一路单向传入，初始长度为 1 的状态可以在一段时间内变长。',
    workedExampleTitle: '试算 A = [[−0.2, 6], [0, −0.2]]，初态 (0, 1)',
    workedSteps: [
      '把 A 拆成 −0.2I + N。N 只有右上角的 6 非零，N² = 0，故 exp(Nt) = I + tN。两部分可交换，指数矩阵可以相乘。',
      '把初态代入，x(t) = exp(−0.2t)·(6t, 1)。到 5 秒第一路为 30/e，整体长度是 √901/e ≈ 11.04，长度平方约为 122。两路最终都趋零。',
    ],
    formulaTex: 'e^{At}=e^{-0.2t}\\begin{bmatrix}1&6t\\\\0&1\\end{bmatrix},\\quad\\|x(5)\\|_2=\\sqrt{901}/e',
    smoothBridge:
      '从 (0, 1) 出发的表现只是一个例子。如果让你任意选一个单位初态，怎样让 5 秒后的长度最大？到 U10 试着给演化矩阵找输入和输出两套方向。',
    targetChapterId: 'U10',
    targetLabel: '前往 U10 找最长方向',
  },
  U10: {
    chapterId: 'U10',
    teaseTitle: '两圈在直线上总有重叠，还能量什么？',
    whyStuck:
      '中心相同、半径不同的两圈，投影到任意一条直线都出现重叠。PCA 追求保留方差，并没有把区分两类写进目标。',
    workedExampleTitle: '给两个同心圆上的点加一个读数 z = x² + y²',
    workedSteps: [
      '取以原点为圆心、半径分别为 0.4 和 1.1 的两个完整圆。外圈的标量投影覆盖 [−1.1,1.1]，整个包含了内圈的投影区间。',
      '内圈上每个点的 z 都是 0.16，外圈都是 1.21。阈值取 0.65 就能分开这两圈。若圆心改变或半径带噪声，要重新验证。',
    ],
    formulaTex: '(x,y)\\mapsto(x,y,\\,x^2+y^2):\\quad z_A=0.16 < 0.65 < 1.21=z_B',
    smoothBridge:
      '回到综合实验，分别验证保留整图和辨认一盏灯需要多少层。U16 会继续讨论怎样用非线性特征让任务变简单。',
    targetChapterId: 'U16',
    targetLabel: '抢先看 U16 升维与核',
  },
  U11: {
    chapterId: 'U11',
    teaseTitle: '目标频带到 20 kHz，每秒采 40 000 点和 44 100 点差在哪里？',
    whyStuck:
      '采样后，高频成分可能和低频成分留下相同的数字。为了保留目标频带，需要先把可能折回来的成分压低。真实滤波器从通过到衰减需要一段过渡带。',
    workedExampleTitle: '给低通滤波留多宽？先按半采样率前达到阻带来估算',
    workedSteps: [
      '每秒 40 000 点，半采样率正好是 20 kHz。按这个设计要求，过渡带宽度是零。若还允许边缘处有初相未知的单音，过零采样会漏掉它。',
      '改成每秒 44 100 点，半采样率是 22.05 kHz，过渡带多了 2.05 kHz。采样率的差是 4.1 kHz，半采样率的差只有一半。这是一种保守的设计示例。',
    ],
    formulaTex: 'f_{\\max}=20\\,\\mathrm{kHz},\\; f_{\\mathrm{s}}=44.1\\,\\mathrm{kHz} \\;\\Rightarrow\\; \\text{过渡带 } 20\\text{–}22.05\\,\\mathrm{kHz}',
    smoothBridge:
      '若知道只有少数方向非零，可以像 U19 那样另行设计测量。仅凭均匀采样得到的一对相同记录，仍然分不开。U12 接着追问，怎样在点与点之间填上数？',
    targetChapterId: 'U12',
    targetLabel: '前往 U12 数值方法即选基',
  },
  U12: {
    chapterId: 'U12',
    teaseTitle: '局部误差会积多大？算一次传过 20 个波长后的延迟',
    whyStuck:
      '用网格代替连续空间，不同波长的数值波速可能略有差别。误差和网格、步长、方向、算法都有关。先给一个已测得的波速，看小偏差如何积累。',
    workedExampleTitle: '同一频率，数值相速度只有真实值的 95%',
    workedSteps: [
      '约定真实波速为 c、周期为 T。走过 20 个真实波长的距离，真实相位需要 20T，数值相位需要 20T/0.95。',
      '相差约 1.053 个周期。若只看最后一帧，整圈的差别会被藏起来。加密一倍网格后重新量一次，比较累计误差。',
    ],
    formulaTex: '\\frac{\\Delta t}{T}=20\\left(\\frac{1}{0.95}-1\\right)\\approx 1.053',
    smoothBridge:
      '学会用“选基 + 网格密度”平衡精度与算力后，下面看手机天线仿真与结构力学案例；下一讲 U13 追问更根本的问题：无论网格划多细，信道或图像里“真正独立的信息量”到底有几个？',
    targetChapterId: 'U13',
    targetLabel: '前往 U13 自由度与信息',
  },
  U13: {
    chapterId: 'U13',
    teaseTitle: '噪声只有 0.01，为什么反推后会变成 10？',
    whyStuck:
      '有些方向的变化几乎透不过镜头。除以很小的奇异值时，一起放大的还有测量误差。先把真信号和噪声分开算。',
    workedExampleTitle: '具体算例：σ₁ = 1.0、σ₂ = 0.001，测量噪声 n = 0.01',
    workedSteps: [
      '直接求逆，第二个方向的噪声变成 0.01 / 0.001 = 10。若截断这个方向，噪声贡献为零，原本的细节也一同舍弃。',
      '取进阶实验的阻尼 α = 0.08，即惩罚系数 λ = α² = 0.0064。第二个方向的读数乘 0.156，噪声贡献约 0.00156。原细节只剩约 0.016%，第一个方向却保留约 99.36%。降噪的代价算清了吗？',
    ],
    formulaTex: '\\frac{\\sigma_2}{\\sigma_2^2 + \\lambda} = \\frac{10^{-3}}{10^{-6}+0.08^2}\\approx 0.156,\\qquad \\lambda=\\alpha^2',
    smoothBridge:
      '能恢复到什么程度，取决于测量强度、噪声和目标精度。U14 把问题换成两种都想测准的量，一项变准时，另一项会怎样？',
    targetChapterId: 'U14',
    targetLabel: '前往 U14 不确定性与积分约束',
  },
  U14: {
    chapterId: 'U14',
    teaseTitle: '手机天线越做越小却想覆盖宽频？用 Chu 极限手算 ka = 0.2 时的物理死线！',
    whyStuck:
      '时频宽度乘积有下界，模糊函数的平方积分有恒等式，天线品质因数又有自己的下界。先说清在什么模型里约束了哪个量，才能判断带宽承诺。',
    workedExampleTitle: '具体算例：电小天线 ka = 0.2 的 Chu 下界 Q_min 与带宽',
    workedSteps: [
      '代入 Chu 极限公式 Q_min ≈ 1/(ka)³ + 1/(ka) = 1/0.008 + 1/0.2 = 125 + 5 = 130！',
      '若在单谐振模型下粗估相对带宽为 2/Q，便得到约 1.5%，中心频率 1 GHz 时约 15 MHz。这个换算受匹配标准和模型影响。核对更宽的带宽宣称，先要求给出结构、效率和反射容限。',
    ],
    formulaTex: 'Q_{\\min} \\approx \\frac{1}{(ka)^3} + \\frac{1}{ka} \\xrightarrow{\\;ka=0.2\\;} 125 + 5 = 130,\\qquad 2/130\\approx1.54\\%',
    smoothBridge:
      '换一个问题。若短促的冲击和缓慢的起伏都重要，能不能分别用两种长度去测？沿着这条线进入 U15。',
    targetChapterId: 'U15',
    targetLabel: '前往 U15 小波与有限群基',
  },
  U15: {
    chapterId: 'U15',
    teaseTitle: '两种码都错一格，为什么只有一种串到了别人那里？',
    whyStuck:
      '固定四把接收尺，移动一行发送码。把它分别投到四把尺上，才知道谁读到了原本属于你的信号。用户按实验从 0 起编号。',
    workedExampleTitle: '循环右移一格，逐项核对用户 1 和用户 2',
    workedSteps: [
      '用户 1 的码 (1, −1, 1, −1) 变成 (−1, 1, −1, 1)，正好是自己的相反数。它和另外三把尺仍正交，只有自己读反。',
      '用户 2 的码 (1, 1, −1, −1) 变成 (−1, 1, 1, −1)，正好是用户 3 的相反数。它与用户 2 的内积为 0，与用户 3 的内积为 −4，除以 4 就是 −1 份。',
    ],
    formulaTex: 'S_1c_1=-c_1,\\qquad S_1c_2=-c_3,\\qquad \\langle c_3,S_1c_2\\rangle /4=-1',
    smoothBridge:
      '同样是错一格，Haar 的代价看需要保留多少项，通信的代价看谁读错。去第四幕综合实验，给雷达、路标和座椅冲击分别定一个能复验的判断。',
    targetChapterId: 'U16',
    targetLabel: '进入第五幕 U16 升维与核',
  },
  U16: {
    chapterId: 'U16',
    teaseTitle: '网格数、样本数和特征数，哪一个正在增加计算量？',
    whyStuck:
      '完整张量网格要在每个方向铺点。核岭回归和随机特征的开销还取决于样本数与特征数，三者要分开算。',
    workedExampleTitle: '具体算例：d = 20 维输入空间里铺设基函数',
    workedSteps: [
      '20 个方向，每个放 10 个位置，张量网格有 10²⁰ 个位置。如果限制自己只用二次特征，则两两乘积至多 20² 项。先说清选了什么表示。',
      '10 万个样本的完整核矩阵有 10¹⁰ 项，双精度约 80 GB。取 512 个随机特征，存全部样本特征约 0.41 GB。应对照小规模精确核，另检验近似误差。',
    ],
    formulaTex: '10^{20}\\quad N^2=10^{10}\\quad ND=5.12\\times10^7',
    smoothBridge:
      '下面看核响应怎样用来给合成刷卡记录打分。下一讲把特征的位置交给训练过程调整。',
    targetChapterId: 'U17',
    targetLabel: '前往 U17 学出来的基',
  },
  U17: {
    chapterId: 'U17',
    teaseTitle: '给坐标网络一项恰好合适的正弦输入，会发生什么？',
    whyStuck:
      '单个仿射打分不能反复穿过零点。要拟合高频波形，可以合成许多局部转折，也可以预先提供周期特征。',
    workedExampleTitle: '拟合 [0,1] 上的四个周期 sin(8πx)',
    workedSteps: [
      '在 [0,1] 取 x=0、1/16、1/8，目标值是 0、1、0。一个仿射分数在中点只能取两端平均，第一段已经不合适。',
      '若输入恰含 sin(8πx)，直接给它权重 1 就能表达目标。真实任务中未必事先知道频率，先在验证集挑选，再用独立样本检验。',
    ],
    formulaTex: 'x \\;\\mapsto\\; \\bigl[\\sin(2\\pi k x),\\,\\cos(2\\pi k x)\\bigr] \\;\\Rightarrow\\; \\sin(8\\pi x) \\text{ 瞬间变线性组合！}',
    smoothBridge:
      '下方用整图和局部细节复查超分辨。再到 U18 检验同一个特征能否搬到别的位置。',
    targetChapterId: 'U18',
    targetLabel: '前往 U18 对称性决定架构',
  },
  U18: {
    chapterId: 'U18',
    teaseTitle: '只保留全局平均，能分清谁追谁吗？',
    whyStuck:
      '如果结论依赖次序，把任意调序都当成同一种输入，就会丢掉决定所需的线索。',
    workedExampleTitle: '具体算例：两句话“猫追狗” vs “狗追猫”',
    workedSteps: [
      '若直接做全局平均池化（GAP）：(v_猫 + v_追 + v_狗)/3 与 (v_狗 + v_追 + v_猫)/3 算出来的向量分毫不差——模型根本分不清谁在追谁！',
      '可把位置引入查询与键的相对旋转，或给出顺序掩码。即使有这些线索，也要用交换主宾的成对记录实测。',
    ],
    formulaTex: '\\mathrm{GAP}(\\text{猫追狗}) = \\mathrm{GAP}(\\text{狗追猫}) \\quad\\text{vs}\\quad \\boldsymbol{R}^{\\mathrm{T}}(m\\omega)\\boldsymbol{R}(n\\omega)=\\boldsymbol{R}((n-m)\\omega)',
    smoothBridge:
      '先检验固定卷积对图像的作用。U19 把通道减到三路，再找哪些假设能让信息足够。',
    targetChapterId: 'U19',
    targetLabel: '前往 U19 物理遇见学习',
  },
  U19: {
    chapterId: 'U19',
    teaseTitle: '方程检查处处通过，为什么换几个位置就露出问题？',
    whyStuck:
      '配点只检查有限个位置。频域分支也只处理指定模态。高频可能恰好绕开了检验，或已经混进低频。',
    workedExampleTitle: '用两个已算过的反例复查学习模型',
    workedSteps: [
      '在两端固定的弦上加 sin(4πx)。每隔四分之一取一次，高度和方程残差都看不到这段细波。改到 x=1/8 就能检出。',
      '输入含 30 周正弦时，32 个等距样本把它折成负的 2 周。换成 64 点再量，2 周成分会改变。只把 32 点的输出插值到 64 点并不能补上这份信息。',
    ],
    formulaTex: '\\sin(2\\pi\\cdot 30n/32)=-\\sin(2\\pi\\cdot 2n/32)',
    smoothBridge:
      '下面还可以试一次缺失频率的复原。之后到 U20，看看该向 AI 索取什么证据。',
    targetChapterId: 'U20',
    targetLabel: '前往 U20 收官总章',
  },
  U20: {
    chapterId: 'U20',
    teaseTitle: '初值只差一点点，能把预测保证延长到多远？',
    whyStuck:
      '以天气预测为思考情境。即使一幅场能被少量基函数描述，初值误差仍可能随时间放大，表示误差和预测误差要分别检验。',
    workedExampleTitle: '用假设的增长率估计可接受的时长',
    workedSteps: [
      '假设每一拍误差恰好翻倍。起初为 0.01，第五拍为 0.32，第六拍为 0.64。若只容许 0.5，就不能把第五拍的判断照搬到第六拍。',
      '这是演算用的增长模型。面对真实时空记录，另查增长率是否成立、不同初值造成的分歧以及各预测时长的独立误差。',
    ],
    formulaTex: 'e_n=0.01\\cdot2^n,\\qquad e_5<0.5<e_6',
    smoothBridge:
      '先说清可以保证到哪一步。再回到星点验收，把有条件的结论写给委托人。',
    targetChapterId: 'U00',
    targetLabel: '回到第〇章俯瞰全景',
  },
};
