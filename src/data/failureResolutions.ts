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
    teaseTitle: 'Gibbs 尖角消不掉 + 非正交基算错账？看 2 项 Haar 归零和 2×2 Gram 矩阵求逆！',
    whyStuck:
      '平滑正弦波天生没有竖直断崖，所以用再多项也压不平约 9% 的 Gibbs 过冲；而两根基向量不垂直时，直接各自做内积会把重叠分量“记账两遍”。',
    workedExampleTitle: '具体算例：方波用 2 项 Haar 归零 & 斜基解 Gram 方程',
    workedSteps: [
      '方波在 [-π, 0) 为 -1、[0, π] 为 +1。用傅里叶加到 N=25 项时，总能量抓了 96.63%，但跳变点仍冲高到 ±1.09；换成同样长成台阶的 1 项母小波 ψ₀，只需 1 个系数 c = √(2π) 就让残差精准归 0.0000！',
      '设两根非正交帽基内积矩阵 G = [[1, 0.5], [0.5, 1]]，若观测内积 b = [1.2, 0.9]ᵀ，直接拿 b 当系数会严重冲过头；必须先解正规方程 Gc = b，得 c = [1.0, 0.4]ᵀ 才能无误差拼回目标。',
    ],
    formulaTex: '\\begin{bmatrix}1 & 0.5\\\\0.5 & 1\\end{bmatrix}\\begin{bmatrix}1.0\\\\0.4\\end{bmatrix} = \\begin{bmatrix}1.2\\\\0.9\\end{bmatrix}',
    smoothBridge:
      '弄懂“什么时候正交投影一步到位、什么时候必须解 Gram 方程”后，下面看手机里天天用的 I/Q 与 MP3 实用案例；下一讲 U02 则把“做内积”反过来用于噪声中捞暗号。',
    targetChapterId: 'U02',
    targetLabel: '前往 U02 投影即测量',
  },
  U02: {
    chapterId: 'U02',
    teaseTitle: '有色噪声把普通匹配滤波带偏了？算一遍 2×2 预白化矩阵 R^{-1/2} 怎么把 SNR 救回来！',
    whyStuck:
      '普通匹配滤波能摸到 Cauchy–Schwarz 天花板，前提是噪声在每个方向一样吵（白噪声）；一旦噪声相关起伏（比如低频浪涌），不同方向的误差“价格”不同，必须先换一把公平尺子。',
    workedExampleTitle: '具体算例：相关噪声 R = [[1, 0.8], [0.8, 1]] 下的信号检测',
    workedSteps: [
      '设信号 s = [1, -1]ᵀ（快速跳变），慢起伏噪声协方差 R = [[1, 0.8], [0.8, 1]]。沿 [1, -1] 方向的噪声方差仅为 0.4，而沿 [1, 1] 方向高达 3.6（相差 9 倍！）。',
      '如果把信号换成混合向量 s = [1, 0]ᵀ：普通模板 h = s 的输出 SNR = 1² / 1 = 1.0；先做预白化（取 h = R⁻¹s = [2.78, -2.22]ᵀ），噪声功率与信号对齐压制，输出 SNR 升至 sᵀR⁻¹s = 2.78（白白多赚 4.4 dB！）。',
    ],
    formulaTex: '\\mathrm{SNR}_{\\mathrm{white}} = \\boldsymbol{s}^{\\mathrm{T}}\\boldsymbol{R}^{-1}\\boldsymbol{s} = 2.78 \\;>\\; 1.00 = \\mathrm{SNR}_{\\mathrm{plain}}',
    smoothBridge:
      '注意预白化本质上就是一次“旋转 + 拉伸的换基变换”！下面先体验雷达与 GPS 实用案例，下一讲 U03 就专门把“换基 = 换视角”彻底讲透。',
    targetChapterId: 'U03',
    targetLabel: '前往 U03 换基即换视角',
  },
  U03: {
    chapterId: 'U03',
    teaseTitle: '单基卡死之后呢？先稳住心态：看看哪些现实问题靠对称换基就够用，何时才上 SVD！',
    whyStuck:
      '上方剪切实验证明了“不是所有矩阵都允许用同一套正交轴对角化”。但这绝不意味着换基没用了——工程里大量协方差阵、能量矩阵和耦合电路本来就是对称的！',
    workedExampleTitle: '决策速查：什么时候用正交特征基，什么时候必须请出 SVD？',
    workedSteps: [
      '先做 1 秒对称体检：检查是否 A = Aᵀ（如图像 RGB 协方差矩阵、耦合弹簧刚度阵、LC 互感阵）。对称就一定有完备正交特征基，一套轴全解耦！',
      '如果不对称（如上方 s = 1.40 的剪切阵）或干脆不是方阵（如 100×64 无线 MIMO 信道阵），立刻把“输入基 V”和“输出基 U”拆成两套——也就是上方抽屉里已经现场验算的 SVD（U10 将完整展开几何意义与低秩压缩）。',
    ],
    formulaTex: '\\boldsymbol{A}^{\\mathrm{T}}=\\boldsymbol{A}\\Rightarrow \\boldsymbol{Q}^{\\mathrm{T}}\\boldsymbol{A}\\boldsymbol{Q}=\\boldsymbol{\\Lambda};\\qquad \\text{一般矩阵}\\Rightarrow \\boldsymbol{U}^{\\mathrm{T}}\\boldsymbol{A}\\boldsymbol{V}=\\boldsymbol{\\Sigma}',
    smoothBridge:
      '下面先通过照片色彩去相关案例和第一幕综合大实验把“表示—测量—换基”三步串成一个完整图像通信链路；然后进入第二幕 U04，看对称性如何把好基直接白送给你。',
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
      '记住“有限长截断必然泄漏”这个物理事实！下面的实用案例带你亲耳听/亲眼看音频均衡与图像低通；紧接着下一讲 U05 会把目光转向离散世界，看 5G 如何花小代价“人工造出”循环对称。',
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
      '球谐函数 Y_l^m 享有 (2l+1) 重简并，完全靠“三维空间每个方向都长得一样”撑腰。只要加个 z 方向外磁场或把金属球压成椭球，各方向不再平等，简并立刻裂开！',
    workedExampleTitle: '具体算例：氢原子 p 轨道（l = 1）的 Zeeman 三裂线',
    workedSteps: [
      '无外磁场时，p 轨道的 m = -1, 0, +1 三个花瓣能量一模一样，光谱只看到 1 条线。',
      '加上强度为 B 的 z 向磁场后，附加能量项 ΔE = m · μ_B B 直接给 m 贴上价签：m = +1 上移 +μ_B B、m = 0 原地不动、m = -1 下移 -μ_B B——1 条谱线瞬间裂成 3 条等距细线！同理，如果天线外壳不再是圆球而是异形机翼，就只能放弃球谐，改用 U10 的特征模理论（CMA）数值算出专属正交电流模。',
    ],
    formulaTex: '\\Delta E_m = m\\,\\mu_{\\mathrm{B}} B \\qquad (m = -1,\\,0,\\,+1)',
    smoothBridge:
      '下面先通过卫星/气象球面压缩案例、氢原子零辐射轨道实验室和第二幕综合实验收束四类经典对称性；下一幕 U08 则正式推开“有限边界与非对称退路”的大门。',
    targetChapterId: 'U10',
    targetLabel: '了解异形退路 U10 CMA',
  },
  U08: {
    chapterId: 'U08',
    teaseTitle: '封闭墙开个口子漏能，复频率 ω̃ = ω₀ - jα 到底怎么读？手算衰减时间 τ 和 Q 值！',
    whyStuck:
      '封闭金属腔体不漏能量，算子是自伴的，所有本征值都是干净的纯实数（虚轴极点）。一旦墙上开了辐射口或存在介质损耗，能量只能往外跑，模式必须携带衰减因子 e^{-αt}。',
    workedExampleTitle: '具体算例：ω₀ = 4.0 rad/s、泄漏率 α = 0.35 s⁻¹ 的开口腔体',
    workedSteps: [
      '把复频率写成 ω̃ = 4.0 - j0.35，对应的时域场强是 e^{-0.35t} sin(4.0t)。',
      '算两个立竿见影的工程指标：振幅跌到 1/e ≈ 36.8% 的衰减时间为 τ = 1/α ≈ 2.86 s；品质因数 Q = ω₀ / (2α) ≈ 5.7（大致代表能量跌到 4% 之前来回振荡的圈数）。口子越大，α 越大，极点越往左漂，Q 就越低！',
    ],
    formulaTex: '\\tilde{\\omega} = 4.0 - \\mathrm{j}0.35 \\;\\Longrightarrow\\; \\tau = \\frac{1}{0.35} \\approx 2.86\\,\\mathrm{s},\\quad Q = \\frac{4.0}{2\\times 0.35} \\approx 5.7',
    smoothBridge:
      '你刚亲眼看见频率从纯虚轴漂进了左半复平面——下面先玩微波炉/光纤波导案例，下一讲 U09 就专门拿这张复平面地图来判别所有系统的“稳定、起振与爆炸”！',
    targetChapterId: 'U09',
    targetLabel: '前往 U09 本征值的位置',
  },
  U09: {
    chapterId: 'U09',
    teaseTitle: '特征值全都是 -0.2，能量怎么会先飙到 11 倍？手算 e^{At} 里的“定时炸弹”！',
    whyStuck:
      '特征值只管“时间趋于无穷大 t → ∞ 时”的最终结局，却管不住“半路上”两个近乎平行的倾斜特征向量互相打架放大的瞬态暴涨。',
    workedExampleTitle: '具体算例：A = [[-0.2, 6], [0, -0.2]] 的指数矩阵手算',
    workedSteps: [
      '把 A 拆成 -0.2I + [[0, 6], [0, 0]]，因为右上角矩阵平方为 0，矩阵指数精确展开为 e^{At} = e^{-0.2t} [[1, 6t], [0, 1]]！',
      '喂入初始向量 [0, 1]ᵀ：在 t = 5 s 时，decay 项 e^{-1} ≈ 0.368 还没来得及压下去，右上角的 6t = 30 却已经发威，输出第一分量飙到 30 × 0.368 ≈ 11.0（超过初始能量 11 倍！），直到很久以后才回落归零。',
    ],
    formulaTex: '\\mathrm{e}^{\\boldsymbol{A}t} = \\mathrm{e}^{-0.2t}\\begin{bmatrix}1 & 6t\\\\0 & 1\\end{bmatrix} \\;\\xrightarrow{\\;t=5\\,\\mathrm{s}\\;}\\; 30\\,\\mathrm{e}^{-1} \\approx 11.0',
    smoothBridge:
      '光盯特征值会被非正规矩阵骗到！要想测量瞬态最大放大倍数，真正靠谱的工具是矩阵范数与 SVD（奇异值）——下面体验啸叫与控制实用案例，然后进 U10 请出这位万能主角。',
    targetChapterId: 'U10',
    targetLabel: '前往 U10 SVD 退路',
  },
  U10: {
    chapterId: 'U10',
    teaseTitle: '线性 PCA 被同心圆卡死了，怎么只加一个数就能 100% 切开？抢先算两个具体点！',
    whyStuck:
      'SVD 和 PCA 已经把“线性空间里能旋转出来的所有好基”榨干了。但内圈和外圈的区分藏在“离圆心多远”（半径平方 x² + y²）这种弯曲二次关系里，任何直线投影都会把左右两半叠到一起。',
    workedExampleTitle: '具体算例：同心圆上两点加高度轴 z = x² + y²',
    workedSteps: [
      '取内圈一点 A = (0.4, 0) 与外圈一点 B = (1.1, 0)：无论把水平投影线转到哪个角度，所有外圈点在数轴上的区间 [-1.1, +1.1] 都严严实实包住了内圈 [-0.4, +0.4]。',
      '现在给每个点多算一个坐标 z = x² + y²：内圈点落在高度 z_A = 0.16，外圈点飞到高度 z_B = 1.21！只需水平切一刀平面 z = 0.65，就能把整整两圈点 100% 无损劈开。',
    ],
    formulaTex: '(x,y)\\mapsto(x,y,\\,x^2+y^2):\\quad z_A=0.16 < 0.65 < 1.21=z_B',
    smoothBridge:
      '下面先通过夜景 SVD 降噪案例与第三幕综合大实验巩固“谱与退路”；随后第四幕（U11–U15）补齐采样/网格/极限，第五幕 U16 就会正式把这套“升维切刀”升级成无穷维核技巧！',
    targetChapterId: 'U16',
    targetLabel: '抢先看 U16 升维与核',
  },
  U11: {
    chapterId: 'U11',
    teaseTitle: '为什么 CD 偏偏选 44.1 kHz 而不是 40 kHz？算清抗混叠模拟滤波器的过渡带预算！',
    whyStuck:
      '理想 sinc 基假设信号在 f_s/2 外一刀切零；但真实世界里的矩形阶跃、咔哒声和模拟电路都拖着无限高频尾巴，必须靠硬件模拟低通滤波器提前“砍掉”它们。',
    workedExampleTitle: '具体算例：人耳上限 20 kHz → 为什么 CD 要采到 44.1 kHz？',
    workedSteps: [
      '理论上奈奎斯特只要求 f_s ≥ 2 × 20 kHz = 40 kHz。但现实里没有“一刀垂直掉下去”的砖墙模拟滤波器，如果硬采 40 kHz，滤波器从通带到阻带只有 0 Hz 缓冲，造出来既贵又失真。',
      '多留出 4.1 kHz（即 f_s/2 = 22.05 kHz），就给模拟低通留出了 20 → 22.05 kHz 这段舒服的过渡坡道，在折返前把高频尾巴压下去（同理若信号天生极度稀疏，还可以靠 U19 压缩感知合法绕开 Nyquist！）。',
    ],
    formulaTex: 'f_{\\max}=20\\,\\mathrm{kHz},\\; f_{\\mathrm{s}}=44.1\\,\\mathrm{kHz} \\;\\Rightarrow\\; \\text{过渡带 } 20\\text{–}22.05\\,\\mathrm{kHz}',
    smoothBridge:
      '看清“连续变离散”的采样代价后，下面看视频车轮倒转与蓝牙音频实用案例；下一讲 U12 把同样思路搬进微分方程仿真——看网格和基函数如何统一 MoM/FEM/FDTD。',
    targetChapterId: 'U12',
    targetLabel: '前往 U12 数值方法即选基',
  },
  U12: {
    chapterId: 'U12',
    teaseTitle: '网格画太粗只慢了 5%，为什么长距离仿真全相位跑飞？算 20 个波长的累积漂移！',
    whyStuck:
      '有限差分/低阶帽函数在每一步只看紧挨的邻居，相当于把光滑正弦波硬拆成折线，导致数值波速略小于光速（数值色散），走得越远相位差越离谱。',
    workedExampleTitle: '具体算例：每波长仅 6 个网格点时的累积相位误差',
    workedSteps: [
      '经验铁律要求 FDTD 每波长至少切 10–20 个网格。如果图省算力只切 6 格，1D 波动数值相速度大约偏慢 ~5%（若走对角线误差更大）。',
      '只传播 1 个波长好像差得不多；但若仿真电大尺寸飞机（传播 20 个波长），累积延迟就是 20 × 5% = 1.0 个整波长——波峰和波谷刚好错开一整圈（相位差 360°）！解决办法要么加密网格，要么改用高阶多项式/谱元基（但注意几何尖端需局部加密）。',
    ],
    formulaTex: '\\Delta \\phi = 2\\pi \\cdot N_{\\lambda} \\cdot \\frac{\\Delta v_{\\mathrm{p}}}{c} \\approx 2\\pi\\cdot 20\\cdot 0.05 = 2\\pi\\text{（漂移整整 1 个周期！）}',
    smoothBridge:
      '学会用“选基 + 网格密度”平衡精度与算力后，下面看手机天线仿真与结构力学案例；下一讲 U13 追问更根本的问题：无论网格划多细，信道或图像里“真正独立的信息量”到底有几个？',
    targetChapterId: 'U13',
    targetLabel: '前往 U13 自由度与信息',
  },
  U13: {
    chapterId: 'U13',
    teaseTitle: '噪点只有 0.01，为什么直接求逆会飙到 10.0？手算 2 通道 TSVD vs Tikhonov 阻尼比！',
    whyStuck:
      '模糊或衍射算子的奇异值在 DPSS 台阶 (≈2WT) 外会指数塌陷到接近零。直接做除法 1/σ 会把微不足道的测量噪声当成宝贝信号疯狂放大！',
    workedExampleTitle: '具体算例：σ₁ = 1.0、σ₂ = 0.001，测量噪声 n = 0.01',
    workedSteps: [
      '如果硬求逆（λ = 0），第二通道系数被乘以 1/σ₂ = 1000，区区 0.01 的噪声瞬间核爆成 10.0 的巨幅震荡，把真信号彻底撕碎！',
      '加上柔阻尼 Tikhonov（取 λ = 0.08）：第二通道滤波因子变成 σ₂ / (σ₂² + λ²) = 0.001 / 0.006401 ≈ 0.156，噪声被温柔压成 0.00156（足足缩小了 6400 倍！），而主通道 σ₁ = 1.0 的因子依然高达 0.994，几乎零损耗保住真结构。',
    ],
    formulaTex: '\\frac{\\sigma_2}{\\sigma_2^2 + \\lambda^2} = \\frac{10^{-3}}{10^{-6}+0.08^2}\\approx 0.156 \\quad\\text{vs}\\quad \\frac{1}{\\sigma_2} = 1000',
    smoothBridge:
      '记住“自由度台阶外强挖信息一定会炸噪声”！下面体验医学 CT/天文去模糊与 5G 注水案例；下一讲 U14 会把这种物理限制推广到时宽×带宽、雷达模糊与小天线极限。',
    targetChapterId: 'U14',
    targetLabel: '前往 U14 不确定性与积分约束',
  },
  U14: {
    chapterId: 'U14',
    teaseTitle: '手机天线越做越小却想覆盖宽频？用 Chu 极限手算 ka = 0.2 时的物理死线！',
    whyStuck:
      '海森堡、Woodward 模糊与 Bode–Fano / Chu 极限全都是“守恒积分预算”。想把无源天线的尺寸压得很小（ka ≪ 1），无源电磁场必然把大量能量囤成近场电抗，窄得像针尖。',
    workedExampleTitle: '具体算例：电小天线 ka = 0.2 的 Chu 下界 Q_min 与带宽',
    workedSteps: [
      '代入 Chu 极限公式 Q_min ≈ 1/(ka)³ + 1/(ka) = 1/0.008 + 1/0.2 = 125 + 5 = 130！',
      '对应最大无源相对带宽大约只有 2 / Q_min ≈ 1.5%（在 1 GHz 频段只能塞进 15 MHz！）。若有人宣称“同尺寸无源做到了 30% 带宽”，一定是偷偷换掉了前提——例如接上电源造出负电容/负电感（有源非 Foster 电路），代价是耗电、额外热噪声和自激风险。',
    ],
    formulaTex: 'Q_{\\min} \\approx \\frac{1}{(ka)^3} + \\frac{1}{ka} \\xrightarrow{\\;ka=0.2\\;} 125 + 5 = 130 \\;\\Rightarrow\\; \\text{BW} \\approx 1.5\\%',
    smoothBridge:
      '既然总积分预算死死守恒，聪明的做法是在不同频段“按需切砖”——下面看蓝牙/降噪耳机案例，下一讲 U15 就让变焦小波和极简 ±1 的 Walsh 正交码压轴登场！',
    targetChapterId: 'U15',
    targetLabel: '前往 U15 小波与有限群基',
  },
  U15: {
    chapterId: 'U15',
    teaseTitle: '错开 1 个码片为什么立刻串台？手算长度-4 Walsh 码对齐 vs 错位内积！',
    whyStuck:
      'Walsh–Hadamard 码靠 ±1 对称正负抵消换来零乘法极速多用户隔离，但这种完美正交极其“脆皮”——只针对同步零延迟有效。',
    workedExampleTitle: '具体算例：c₁ = [+1, +1, +1, +1] 与 c₂ = [+1, -1, +1, -1]',
    workedSteps: [
      '严格对齐时：c₁ · c₂ = 1 - 1 + 1 - 1 = 0，两位用户互不串台（100% 干净隔离）！',
      '假设第二位用户的反射波晚到了 1 个码片（循环错位成 [+1, +1, -1, +1] 再与 c₁ 或 c₃ 算内积）：例如 c₃ = [+1, +1, -1, -1] 与错位 1 格的 c₂′ = [-1, +1, -1, +1] 点积 = -1 + 1 + 1 - 1 = 0 侥幸还在，但与另一码 c₄ = [+1, -1, -1, +1] 立刻撞出 +1 级或 ±2 级非零串扰！现实 3G CDMA 必须靠高自相关伪随机扰码 + RAKE 多径对齐接收机救场。',
    ],
    formulaTex: '\\text{对齐：}\\langle c_1, c_2\\rangle = 0 \\;\\;\\text{vs}\\;\\; \\text{异步错位：}\\langle c_i, S_1 c_j\\rangle \\neq 0',
    smoothBridge:
      '下面通过心电 ECG 去噪案例与第四幕综合大实验，把前三幕和第四幕的“固定线性/局部基”彻底收官；下一幕 U16 开始，我们将正面迎战高维与非线性，走进核方法与 AI 时代！',
    targetChapterId: 'U16',
    targetLabel: '进入第五幕 U16 升维与核',
  },
  U16: {
    chapterId: 'U16',
    teaseTitle: '高维固定基到底炸得多可怕？算一笔 d = 20 维网格 vs 随机傅里叶特征 RFF 的账！',
    whyStuck:
      '固定多项式或网格基只能“按每个维度独立铺格子”，每加一个维度，基函数总个数就按指数暴涨——这就是臭名昭著的维数灾难。',
    workedExampleTitle: '具体算例：d = 20 维输入空间里铺设基函数',
    workedSteps: [
      '假设每个维度只粗糙切 10 格（远不够精细），全空间张量网格基函数总数是 10²⁰ 个——比全世界所有硬盘加起来还多得多！',
      '固定核方法虽能用核技巧绕开显式维度，却要存 N×N 核矩阵（N = 10 万时占内存约 80 GB，求逆 O(N³) 直接卡死）。两条突围路：① 用 Bochner 随机傅里叶特征（RFF）采样 D = 500 个随机余弦显式降成本；② 更彻底的是让基函数跟着数据自己走——也就是 U17 的神经网络！',
    ],
    formulaTex: '\\text{网格基 } 10^{20} \\;\\gg\\; \\text{RFF 采样 } D\\approx 500 \\;\\xrightarrow{\\text{让基自己学}}\\; \\text{U17 神经网络}',
    smoothBridge:
      '下面先体验信用卡盗刷异常检测实用案例，感受固定 RBF 核的威力；紧接着下一讲 U17 就揭晓“把固定频率变成可训练权重”的魔法！',
    targetChapterId: 'U17',
    targetLabel: '前往 U17 学出来的基',
  },
  U17: {
    chapterId: 'U17',
    teaseTitle: '为什么普通 MLP 学高频波慢如蜗牛？算一遍原始 x vs 傅里叶预嵌入的斜率门槛！',
    whyStuck:
      '梯度下降天生偏爱平滑缓变的低频函数（频谱偏置）：用原始标量 x 当输入时，每个 tanh/ReLU 折线神经元得费很大力气把权重 |w| 越拉越大，才能拼出密集来回震荡的高频波。',
    workedExampleTitle: '具体算例：拟合 4 周期高频波 sin(8πx)（x ∈ [-1, 1]）',
    workedSteps: [
      '原始 MLP 要在 [-1, 1] 里弯出 8 个波峰波谷，至少需要 8 个折点并把内层权重拉高到约 |w| ≈ 10–20，前几百步梯度几乎全被低频大轮廓抢光。',
      '只做一步极简预处理：把输入 x 升维成傅里叶特征 [sin(2π·4x), cos(2π·4x)]，目标函数直接变成输出层 1 次线性乘法！几十步就能把高频残差压平——这正是 NeRF 神经渲染和 PINN 能画出精细纹理的共同秘诀。',
    ],
    formulaTex: 'x \\;\\mapsto\\; \\bigl[\\sin(2\\pi k x),\\,\\cos(2\\pi k x)\\bigr] \\;\\Rightarrow\\; \\sin(8\\pi x) \\text{ 瞬间变线性组合！}',
    smoothBridge:
      '既然预嵌入这么管用，下一步自然要问：能不能把图像平移、图结构、二维旋转这些先验直接焊死进网络里，不用靠海量大算力重学？下面先玩图像超分案例，然后进 U18！',
    targetChapterId: 'U18',
    targetLabel: '前往 U18 对称性决定架构',
  },
  U18: {
    chapterId: 'U18',
    teaseTitle: '把不变性焊死过头会闹什么笑话？看“猫追狗”和“狗追猫”在 GAP 下的翻车对比！',
    whyStuck:
      '对称性是双刃剑：当你把“顺序无关（置换不变）”或“角度无关（旋转不变）”硬焊死进模型，如果现实任务其实靠顺序或朝向区分语义（如 6 与 9、主语与宾语），关键信息就被提前抹掉了！',
    workedExampleTitle: '具体算例：两句话“猫追狗” vs “狗追猫”',
    workedSteps: [
      '若直接做全局平均池化（GAP）：(v_猫 + v_追 + v_狗)/3 与 (v_狗 + v_追 + v_猫)/3 算出来的向量分毫不差——模型根本分不清谁在追谁！',
      '解法是“保留相对位置对称、但别抹平顺序”：给每个词元贴上 RoPE 二维旋转角 θ_n = nω，内积 ⟨R(mω)q, R(nω)k⟩ 只取决于有符号相对距离 (n - m)——"猫→追(+1)"与"追→猫(-1)"清清楚楚，同时整句平移依然保持等变！',
    ],
    formulaTex: '\\mathrm{GAP}(\\text{猫追狗}) = \\mathrm{GAP}(\\text{狗追猫}) \\quad\\text{vs}\\quad \\boldsymbol{R}^{\\mathrm{T}}(m\\omega)\\boldsymbol{R}(n\\omega)=\\boldsymbol{R}((n-m)\\omega)',
    smoothBridge:
      '下面先体验推荐系统/分子图案例（亦可跳进 AI 架构几何透视超级实验室）；下一讲 U19 将把前四幕的物理 PDE 与第五幕深度学习彻底合流！',
    targetChapterId: 'U19',
    targetLabel: '前往 U19 物理遇见学习',
  },
  U19: {
    chapterId: 'U19',
    teaseTitle: '高波数 PDE 上普通 PINN 慢到崩溃？对比 k = 20 波动方程里 FNO 频域截断的加速账！',
    whyStuck:
      'PINN 本质上是把神经网络当成试探基，在随机配点上强迫微分方程残差归零；一旦波数变高（解震荡剧烈）或缺乏稀疏性，普通 MLP 频谱偏置加上高阶导数震荡，训练极难收敛。',
    workedExampleTitle: '具体算例：波数 k = 20 的一维波动求解与 FNO 算子',
    workedSteps: [
      '在 1000 个随机配点上让普通 PINN 学高频波，往往需要数万步优化，而且每换一个新初始条件都得从头重新训练一遍。',
      '傅里叶神经算子（FNO）直接回到 U04 的主场：在频域里保留前 K = 16 个主模态，只学一套可复用的频域乘法矩阵 W_k（等价于广义频率响应 H(jω)）——训练一次后，面对任何新边界输入只需 1 次 FFT + 乘法 + IFFT，毫秒级出结果！',
    ],
    formulaTex: '\\mathcal{G}_{\\theta}(u) = \\mathcal{F}^{-1}\\!\\bigl(\\boldsymbol{W}_k \\cdot \\mathcal{F}(u)_k\\bigr) \\quad (|k|\\le K)',
    smoothBridge:
      '至此，从“函数也是向量”到“物理遇见 AI”的 19 讲全部打通！下面体验核磁共振 CS-MRI 欠采样加速案例，随后进入收官总章 U20，把整本书织成属于你的方法论地图。',
    targetChapterId: 'U20',
    targetLabel: '前往 U20 收官总章',
  },
  U20: {
    chapterId: 'U20',
    teaseTitle: '框架在“强非线性混沌”里真会失灵吗？用天气预报举个诚实的边界实例！',
    whyStuck:
      '基函数与投影假设“空间有合理度量、局部线性或对称可分”。遇到蝴蝶效应支配的强混沌系统，微小初值误差会随时间按 e^{λt} 指数发散，没有全局不变的本征基能管用到底。',
    workedExampleTitle: '具体算例：14 天后的全球天气预报（局部好用 vs 全局边界）',
    workedSteps: [
      '在 1–3 天短临窗口或单张气象场压缩里，地球球面几何仍让球谐基（U07）、气象模态 SVD/EOF（U10）以及 FNO/图神经算子（FourCastNet/GraphCast，U18–U19）大显身手，比传统超算快上千倍。',
      '但超过约 14 天可预报极限，强非线性对流混沌让任何单条确定性轨道预测都失真——此时不能硬套“找一套更好的基函数”就能解决，必须坦然切换到集合预报（同时跑 50 组微扰初值统计概率分布）。',
    ],
    formulaTex: '\\|\\delta \\boldsymbol{x}(t)\\| \\sim \\|\\delta \\boldsymbol{x}_0\\|\\,\\mathrm{e}^{\\lambda_{\\max} t} \\quad (\\lambda_{\\max} > 0 \\text{ 混沌发散边界})',
    smoothBridge:
      '知道一条工具“在哪里神效、在哪里必须停手”，才是真正掌握了一门方法论。下面体验 U20 的盲测打擂台与第五幕综合修复赛——随时也可以回到第〇章重看整本书的俯瞰全景！',
    targetChapterId: 'U00',
    targetLabel: '回到第〇章俯瞰全景',
  },
};
