/**
 * 全书 20 讲（U01–U20）「承前启后 · 对照实验导览 · A vs B 对比 · 关键细节与误区戳破」结构化数据
 * 严格遵循通俗中文与 GB/T 3102.11 公式标准（JS 字符串中用双反斜杠，传给 KaTeX 为单反斜杠）。
 */

export interface GuideBridgeLink {
  chapterId?: string;
  text: string;
}

export interface ContrastTask {
  step: string;
  action: string;
  reveal: string;
}

export interface ContrastRow {
  dim: string;
  a: string;
  b: string;
}

export interface KeyDetailCard {
  myth: string;
  truth: string;
  formulaTex?: string;
}

export interface ChapterGuideData {
  bridge: {
    from: GuideBridgeLink;
    iso: string;
    next: GuideBridgeLink;
  };
  contrastTasks: ContrastTask[];
  contrastTable: {
    colA: string;
    colB: string;
    rows: ContrastRow[];
  };
  keyDetails: KeyDetailCard[];
}

export const CHAPTER_GUIDES: Record<string, ChapterGuideData> = {
  U01: {
    bridge: {
      from: { text: '从高中平面向量点积出发：把有限格子推广成连续函数积分' },
      iso: '同一套正交投影同时统治傅里叶级数、通信 I/Q 解调与量子态概率幅 ⟨φₙ|ψ⟩',
      next: { chapterId: 'U02', text: '把投影当成“抗噪声测量仪”：推导雷达匹配滤波器' },
    },
    contrastTasks: [
      { step: '任务 1 · 低阶 vs 高阶', action: '选「方波」，把项数先拉到 N=3 看轮廓，再一路拉到 N=25 盯住跳变边缘', reveal: '低阶只保住大轮廓，高阶逼近主体几乎贴合，但跳变角永远留着约 8.95% 的 Gibbs 小尖角！' },
      { step: '任务 2 · 换基破局', action: '保持方波不变，把基函数从「三角傅里叶」切换到「哈尔小波」', reveal: '尖角瞬间消失！因为哈尔积木天生带直角阶跃，与方波脾气对路，少量项就能严丝合缝。' },
      { step: '任务 3 · 踩雷验算', action: '在失效实验室里把重叠基函数切到直接内积 ⟨f, φₙ⟩ 对比解 Gram 方程组', reveal: '只要积木不正交，直接内积就会把重叠区域重复算两遍，拼出的曲线立刻“发胖走样”。' },
    ],
    contrastTable: {
      colA: '正交基直接投影',
      colB: '非正交基硬套内积',
      rows: [
        { dim: '系数公式', a: '各自独立算 cₙ = ⟨f, φₙ⟩', b: '必须联立解 Gc = b，互相牵制' },
        { dim: '增加新基项', a: '旧系数纹丝不动（省心！）', b: '所有旧系数全得重算' },
        { dim: '误差面积', a: '满足勾股定理，总能量严格最小', b: '漏解 Gram 阵会把重叠处算重' },
        { dim: '逐点收敛？', a: '仅保证 L² 总面积收敛（会有 Gibbs）', b: '病态重叠时甚至严重数值放大' },
      ],
    },
    keyDetails: [
      { myth: '项数 N 足够大，方波每个点都能贴到零误差', truth: '正交投影只保证积分面积（L² 范数）最小，遇跳变沿时 Gibbs 过冲高度锁死在约 8.95%，只是越挤越窄。', formulaTex: '\\|f - S_N\\|_2 \\to 0 \\not\\Rightarrow S_N(x) \\to f(x)' },
      { myth: '内积就是两个波形简单乘起来', truth: '复信号或复指数必须对第二个因子取共轭再积分，否则 ⟨e^{jωt}, e^{jωt}⟩ 会算成 0，长度全丢！', formulaTex: '\\langle f, g\\rangle = \\int f(x)\\,g^*(x)\\,\\mathrm{d}x' },
      { myth: '随便找几块能拼出图形的积木都能直接套投影公式', truth: '只有单位正交基才配“各自独立读坐标”；只要积木夹角不是 90°，就必须求 Gram 逆矩阵纠偏。', formulaTex: '\\boldsymbol{G}\\boldsymbol{c}^* = \\boldsymbol{b},\\quad G_{mn}=\\langle\\varphi_m,\\varphi_n\\rangle' },
    ],
  },
  U02: {
    bridge: {
      from: { chapterId: 'U01', text: '把 U01 的内积 ⟨f, g⟩ 翻面：既是“读系数”，也是“信噪比最大测量”' },
      iso: '雷达匹配滤波器、GPS 弱信号捕获与维纳/卡尔曼正交性原理写的是同一行不等式',
      next: { chapterId: 'U03', text: '把“选投影方向”推广到“旋转整套坐标系”，让矩阵瞬间对角化' },
    },
    contrastTasks: [
      { step: '任务 1 · 盲拖找峰', action: '在噪声波形里拖动模板，把对齐误差从偏离 5 格一路拖到完全重合', reveal: '重合瞬间输出信噪比飙到最高峰，因为有效信号同向相加，噪声正负抵消！' },
      { step: '任务 2 · 模板失配对比', action: '保持信号不动，把接收模板换成频率不对或相位错开的波形', reveal: '内积输出立刻垮塌，哪怕信号本身功率一点没变——说明测量“认模板不认音量”。' },
      { step: '任务 3 · 有色噪声踩雷', action: '打开有色噪声开关，对比普通匹配滤波 vs 白化后匹配滤波', reveal: '噪声偏爱某些频段时，欧氏内积会“偏心”；先做白化换一把公平的尺子，SNR 立刻回升！' },
    ],
    contrastTable: {
      colA: '白噪声下普通匹配滤波',
      colB: '有色噪声下白化匹配滤波',
      rows: [
        { dim: '内积度量尺', a: '普通点积（各频段一视同仁）', b: '加权内积 R⁻¹（吵的频段打折）' },
        { dim: '噪声协方差 R', a: 'σ²I（各方向一样胖）', b: '拉长的椭圆（有强窄带干扰）' },
        { dim: '最优模板', a: '直接用信号时间反转共轭 s*(T−t)', b: '先乘白化滤除干扰，再匹配' },
        { dim: '实际化身', a: 'GPS 扩频码捕获、理想雷达', b: '5G 抗干扰接收、自适应均衡' },
      ],
    },
    keyDetails: [
      { myth: '只要放大接收机音量，就能把噪声里的信号听清', truth: '统一放大对信号和噪声一视同仁，SNR 纹丝不动；必须靠“模板内积”把信号同相累加、让噪声随机抵消。', formulaTex: '\\mathrm{SNR}_{\\max} = \\frac{2E_{\\mathrm{s}}}{N_0}' },
      { myth: '匹配滤波就是原样抄一份发射波形做卷积', truth: '卷积公式里有一个 t−τ 翻转，所以冲激响应必须先“时间反转再取共轭”才能在时刻 T 完美对齐。', formulaTex: 'h(t) = s^*(T - t)' },
      { myth: '在任何噪声下，匹配模板都是最优的', truth: 'Cauchy–Schwarz 只在噪声协方差为 σ²I 时直接成立；遇到强有色干扰必须先“换内积（白化）”。', formulaTex: '\\langle \\boldsymbol{x}, \\boldsymbol{y}\\rangle_{\\boldsymbol{R}^{-1}} = \\boldsymbol{y}^{\\mathrm{H}}\\boldsymbol{R}^{-1}\\boldsymbol{x}' },
    ],
  },
  U03: {
    bridge: {
      from: { chapterId: 'U02', text: '单方向投影升级为整套正交基旋转：同时看清所有解耦轴' },
      iso: '耦合弹簧简正模、图像 YCbCr 去相关与矩阵对角化全是“转到好视角”',
      next: { chapterId: 'U04', text: '当系统具备平移对称性，免费好基不必自己找——傅里叶自动送上门' },
    },
    contrastTasks: [
      { step: '任务 1 · 歪坐标变正交', action: '拖动坐标轴旋转角，盯住矩阵非对角元数值何时同时变成 0', reveal: '转到特征向量方向时，原本歪斜耦合的二维运动瞬间拆成两条互不相干的纯拉伸轴！' },
      { step: '任务 2 · 耦合摆验证', action: '切换到双耦合振子，对比普通坐标 x₁, x₂ 与简正模坐标', reveal: '普通坐标里能量来回串跳杂乱无章；简正模下各自做安静纯净的单频正弦振荡。' },
      { step: '任务 3 · 亏损矩阵踩雷', action: '打开非正规/亏损矩阵实验，试着找两条独立特征轴', reveal: '亏损矩阵根本凑不齐特征向量张成全空间，只能退而求其次靠 Schur/Jordan 块或 SVD（U10）。' },
    ],
    contrastTable: {
      colA: '实对称 / 正规矩阵',
      colB: '非正规 / 亏损矩阵',
      rows: [
        { dim: '特征向量夹角', a: '不同特征值必然严格垂直（90°）', b: '可能斜成尖角，甚至少了一条轴' },
        { dim: '变换性质', a: '纯旋转（酉/正交变换，保长保角）', b: '需要拉伸歪斜基，甚至无法对角化' },
        { dim: '数值稳定性', a: '条件数友好，能量不暴涨', b: '伪谱可导致瞬态能量猛烈放大' },
        { dim: '救场方案', a: '直接正交对角化 QΛQᵀ', b: 'Schur 分解或奇异值分解 SVD' },
      ],
    },
    keyDetails: [
      { myth: '换基只是把数字写复杂了，不如留在原坐标硬算', truth: '原坐标里 N 个方程死死缠在一起（O(N³)）；转到本征基后立刻解耦成 N 个独立一元方程（O(N)）！', formulaTex: '\\boldsymbol{A} = \\boldsymbol{Q}\\boldsymbol{\\Lambda}\\boldsymbol{Q}^{\\mathrm{T}}' },
      { myth: '所有方阵都有一套互相垂直的特征向量', truth: '只有正规矩阵（如实对称、厄米特、酉矩阵）才享有“正交本征基”；亏损矩阵甚至连足够特征向量都没有。', formulaTex: '\\boldsymbol{A}^{\\mathrm{H}}\\boldsymbol{A} = \\boldsymbol{A}\\boldsymbol{A}^{\\mathrm{H}}' },
      { myth: 'YCbCr 换基压缩只是心理学魔术', truth: '它先用 3×3 换基把高度相关的 R/G/B 拆成亮度 Y 与色差 Cb/Cr，再用人眼敏感度精准砍掉 75% 色度面积。', formulaTex: 'Y = 0.299R + 0.587G + 0.114B' },
    ],
  },
  U04: {
    bridge: {
      from: { chapterId: 'U03', text: '不再手动找旋转矩阵：平移对称群直接钦定了全套本征基' },
      iso: '电路 LTI 频率响应、天线口径远场衍射与量子动量表象同源共基',
      next: { chapterId: 'U05', text: '现实信号总有限长、不是周期的——人工加循环前缀 CP 造出循环对称！' },
    },
    contrastTasks: [
      { step: '任务 1 · 窄口径 vs 宽口径', action: '在下方口径传播实验室点「窄口径 2λ」再点「宽口径 12λ」，比较右图波束宽度', reveal: '口径越大（空间越宽），远场波束越像细针（角谱越窄）——这是傅里叶不确定性铁律！' },
      { step: '任务 2 · 相位斜坡扫角', action: '点击「斜扫 +35°」，盯住左侧淡橙口径相位变化与右侧主瓣位置', reveal: '口径上加线性相位斜坡，在远场频域就是整体平移波束指向——相控阵不用转动铁锅也能扫天！' },
      { step: '任务 3 · 打破时不变', action: '在失效实验里开启多普勒或非线性，看输入单频正弦后的输出频谱', reveal: '一旦与平移算子不对易，正弦波立刻裂出新频率，复指数不再享受 VIP 对角化待遇。' },
    ],
    contrastTable: {
      colA: '输入复指数 / 正弦波',
      colB: '输入方波 / 三角波',
      rows: [
        { dim: '过 LTI 后形状', a: '永远还是同频率正弦波', b: '形状扭曲变形（各谐波缩放不同）' },
        { dim: '数学身份', a: '平移算子 S_τ 的共同本征函数', b: '无穷多个不同本征函数的混搭' },
        { dim: '系统响应', a: '仅乘一个复数 H(ω)（改幅度+相移）', b: '必须先拆开再逐个乘 H(ω)' },
        { dim: '在空间中的对应', a: '单一角度平面波 e^{jkₓx}', b: '多角度混合光场' },
      ],
    },
    keyDetails: [
      { myth: '卷积定理是傅里叶变换碰巧拥有的神奇技巧', truth: '其实是“线性 + 与所有平移对易”逼出了卷积，同时逼出了复指数作对角化基——因果顺序不能倒！', formulaTex: '\\mathcal{L}\\,S_\\tau = S_\\tau\\,\\mathcal{L} \\Rightarrow \\mathcal{L}\\{x\\} = x * h' },
      { myth: '只要是线性系统，输入正弦波输出频率就不变', truth: '错！若系统随时间变（如多普勒频移、开关调制），线性依旧成立但平移对称破了，会冒出新频率。', formulaTex: 'y(t) = \\cos(\\omega_0 t)\\cos(\\Delta\\omega t)' },
      { myth: '近场光场轮廓直接按几何影子传播到远场', truth: '近场的高频细节（倏逝波）随距离 z 指数死掉，真正飞到远场的只剩口径的傅里叶角谱。', formulaTex: 'k_z = \\sqrt{k_0^2 - k_x^2}' },
    ],
  },
  U05: {
    bridge: {
      from: { chapterId: 'U04', text: '理想无限长平移变成有限块：天然卷积丢了循环对称，会前后串扰' },
      iso: 'Wi-Fi 6 / 5G OFDM 单抽头均衡与一维晶体 Bloch 能带共用同一个循环矩阵 DFT',
      next: { chapterId: 'U06', text: '除了首尾接环，还有另一种更贴合图像的边界延拓——照镜子得到 DCT' },
    },
    contrastTasks: [
      { step: '任务 1 · 盯住矩阵右上角', action: '在上方 CP 实验室来回切换「关闭 CP」与「开启 CP（≥多径长度）」', reveal: '加上短短一段循环前缀，矩阵右上角补齐了回卷元素，非循环 Toeplitz 瞬间变身完美循环阵！' },
      { step: '任务 2 · 逐拍看 OFDM 流水线', action: '单步播放 OFDM 步骤动画，核对每路子载波是否互不串扰', reveal: 'DFT 矩阵把循环矩阵彻底对角化：多径回声被拆成 16 个互不干扰的窄带，只需各除一个复数 H[k]！' },
      { step: '任务 3 · 频偏破对称', action: '在失效实验室调大载波频偏 CFO，看子载波正交柱图如何互相“漏血”', reveal: '哪怕一点频偏都会让 DFT 基失去对准，子载波彼此串扰（ICI），SNR 迅速跳水。' },
    ],
    contrastTable: {
      colA: '不加循环前缀 CP',
      colB: '加上足够长的 CP',
      rows: [
        { dim: '等效信道矩阵', a: '带拖尾的 Toeplitz 阵（有符号间干扰）', b: '完美循环阵（零跨符号干扰）' },
        { dim: 'DFT 变换后', a: '仍有非对角串扰项', b: '严格对角阵 Λ = diag(H[k])' },
        { dim: '接收机均衡代价', a: '昂贵的高阶矩阵求逆', b: '每路仅做 1 次复数除法 Y[k]/H[k]' },
        { dim: '工程代价', a: '零冗余但极难解调', b: '牺牲约 10%~25% 保护间隔换极简' },
      ],
    },
    keyDetails: [
      { myth: '循环前缀 CP 是白白浪费带宽的无用废话', truth: '它是人类工程史最划算的“对称性买路钱”：多传一点尾巴，换来整个 5G/Wi-Fi 接收机免掉矩阵求逆。', formulaTex: '\\boldsymbol{F}\\boldsymbol{C}\\boldsymbol{F}^{\\mathrm{H}} = \\mathrm{diag}(\\boldsymbol{H})' },
      { myth: '只要加了 CP，CP 长度随便选一点就行', truth: 'CP 必须 ≥ 房间/基站的最大多径延迟抽头数 L，否则前一符号的回声依然会冲进当前符号。', formulaTex: 'N_{\\mathrm{CP}} \\ge L - 1' },
      { myth: 'FFT 只是把 DFT 写得更快的编码技巧', truth: '它利用复指数旋转因子的对称折叠分治，把 O(N²) 硬生生劈成 O(N log₂ N)，才让实时通信成真。', formulaTex: 'O(N^2) \\longrightarrow O(N\\log_2 N)' },
    ],
  },
  U06: {
    bridge: {
      from: { chapterId: 'U05', text: '把“首尾接成圆环（DFT）”换成“左右照镜子（DCT）”，专为图像块而生' },
      iso: 'JPEG / H.265 / AV1 全部靠镜像偶延拓消除方块接缝，压榨图像高频冗余',
      next: { chapterId: 'U07', text: '从一维反射对称升级到三维球面全方向旋转对称：迎战贝塞尔与球谐' },
    },
    contrastTasks: [
      { step: '任务 1 · 对比边界撕裂', action: '把一条斜线分别做「DFT 周期延拓」与「DCT 镜像延拓」，盯住接缝处的台阶', reveal: 'DFT 把终点强行拉回起点造出大断崖，系数拖长尾；DCT 镜像衔接连续光滑，能量瞬间聚到前几项！' },
      { step: '任务 2 · 亲手点亮余弦砖', action: '在 8×8 DCT 积木画板里分别只点亮左上角 (0,0) 与右下角 (7,7)', reveal: '左上角是平坦直流块，往右/往下频率越来越密——自然照片的能量几乎全挤在左上角三角形！' },
      { step: '任务 3 · 质量滑块踩雷', action: '把 JPEG 质量拉到 Q=10~15，切到「×5 误差图」观察 8×8 网格边界', reveal: '粗暴抹零高频余弦系数会造成“方块断层”和边缘振铃，这就是老表情包发绿发糊的元凶。' },
    ],
    contrastTable: {
      colA: 'DFT 周期延拓（接环）',
      colB: 'DCT 偶对称延拓（照镜）',
      rows: [
        { dim: '非周期斜坡接缝', a: '出现剧烈断崖跳变', b: '连续弯折，零断崖！' },
        { dim: '能量衰减速度', a: '按 1/k 慢衰减（浪费码率）', b: '按 1/k² 极快收敛' },
        { dim: '基函数数域', a: '复指数（需存实部+虚部）', b: '纯实数余弦（硬件更省）' },
        { dim: '主场应用', a: 'OFDM 无线通信、循环滤波', b: 'JPEG、H.264/HEVC 视频帧' },
      ],
    },
    keyDetails: [
      { myth: 'DCT 能压缩图片是因为它偷偷丢掉了像素', truth: 'DCT 本身是严格可逆的正交变换，一比特都没丢！真正“有损压缩”的是后面那一步量化取整表。', formulaTex: 'Q_{uv} = \\mathrm{round}\\!\\left(\\frac{F_{uv}}{q_{uv}}\\right)' },
      { myth: '图片越大，整张做一次 DCT 肯定越清晰', truth: '分 8×8 小块才能兼顾局部相关性、低算力，且避免远处边缘污染整幅图的频率分布（现代标准用可变块）。', formulaTex: '8\\times 8 \\Rightarrow 64\\text{ 块正交余弦积木}' },
      { myth: 'DCT 跟 DFT 是毫无关系的两套东西', truth: 'DCT 本质就是把长度 N 的信号镜像拼成 2N 后做 DFT，所以一样能借 FFT 思路做到 O(N log N)！', formulaTex: '\\mathrm{DCT}(x) \\equiv \\mathrm{DFT}_{2N}(\\text{镜像延拓})' },
    ],
  },
  U07: {
    bridge: {
      from: { chapterId: 'U06', text: '平移、循环、镜像都看过了，现在迎战三维空间最强对称——SO(3) 球旋转' },
      iso: '氢原子电子云、5G 天线远场方向图、3A 游戏天空光照与 e3nn 分子 AI 共用同一组球谐基',
      next: { chapterId: 'U08', text: '对称性不是到处都有——第三幕看“两堵边界墙”如何亲手敲出离散频率！' },
    },
    contrastTasks: [
      { step: '任务 1 · 整数闭合验算', action: '在圆环波实验里把 m 调成非整数 2.5，盯住接缝处的紫点', reveal: '只要 m 不是整数，绕一圈回来永远差一截接不上——圆周紧致性逼出了量子数必须离散！' },
      { step: '任务 2 · 球谐花瓣与天线', action: '在 3D 浏览器里从 l=0 拖到 l=3，切换 m=−l..+l 数一数每层共有几个花瓣', reveal: '每层正好 2l+1 个模式（1, 3, 5, 7 —— 恰好是化学课 s/p/d/f 轨道数目！）。' },
      { step: '任务 3 · 零辐射定态对比', action: '在原子轨道实验里把「2p_z」切换到「⚡ 叠加态 1s+2p_z」，对比右侧辐射功率', reveal: '单一基态的电荷云 |Ψ|² 纹丝不动（P≡0 W）；只有叠加态才像纳米偶极天线晃动发光！' },
    ],
    contrastTable: {
      colA: '2D 圆环旋转群 S¹',
      colB: '3D 球面旋转群 SO(3)',
      rows: [
        { dim: '群是否可交换', a: '是（先转 30° 再转 40° = 先 40° 再 30°）', b: '否（先俯仰再横滚 ≠ 反过来）' },
        { dim: '天然正交基', a: 'e^{jmφ}（圆周傅里叶）', b: '球谐函数 Y_l^m(θ, φ)' },
        { dim: '同一能级简并度', a: '仅 1 个（无简并分块）', b: '2l + 1 个花瓣挤在同一能级' },
        { dim: '外场破坏后果', a: '相位漂移或频移', b: '简并被撬开（Zeeman/Stark 分裂）' },
      ],
    },
    keyDetails: [
      { myth: '电子绕核做圆周运动，应该和经典天线一样不断辐射发光', truth: '单一本征态 |Ψ(r,t)|²=|ψ(r)|² 时间相因子模为 1，电荷分布完全静止，零偶极加速度故零辐射。', formulaTex: '|\\psi_n(\\boldsymbol{r})\\mathrm{e}^{-\\mathrm{j}E_n t/\\hbar}|^2 = |\\psi_n(\\boldsymbol{r})|^2' },
      { myth: '球面辐射要精确算无穷多个高阶球谐项', truth: '电尺寸 ka 球体的有效辐射自由度只需截断到 N ≈ ka（共 (ka)² 个模），再高阶全是衰减死掉的近场。', formulaTex: 'N_{\\mathrm{eff}} \\approx (ka)^2' },
      { myth: 's/p/d/f 轨道是化学家编出来的经验形状', truth: '它们就是球面拉普拉斯算子 −∇²_Ω 的严格本征函数 Y_l^m，由三维旋转不变性唯一决定。', formulaTex: '-\\nabla_\\Omega^2 Y_l^m = l(l+1)\\,Y_l^m' },
    ],
  },
  U08: {
    bridge: {
      from: { chapterId: 'U07', text: '把“头尾闭合接环”推广到“有限硬墙阻挡”：离散谱的真正幕后推手' },
      iso: '吉他泛音、微波矩形波导截止频率与量子无限深势阱能级解的是同一个边值方程',
      next: { chapterId: 'U09', text: '当墙不再理想、有损耗或向外漏辐射，特征值就从实轴跳进复平面！' },
    },
    contrastTasks: [
      { step: '任务 1 · 踩准离散泛音', action: '在琴弦驻波实验先点「非整数倍自毁」，再依次点「n=1 基音」与「n=3 泛音」', reveal: '非整数倍在右墙处无法落零，来回反射自我抵消；只有整数个半波长刚好塞进去才稳如泰山！' },
      { step: '任务 2 · 墙越远谱越密', action: '慢慢拉大墙距 L，盯住右图橙色竖线谱的间距变化', reveal: '间距 π/L 越挤越密——当墙推到无穷远，分立谱自然融化成连续傅里叶谱！' },
      { step: '任务 3 · 奇形怪状波导', action: '在 2D 波导实验切到「自定义画墙」，随手摆几根金属柱', reveal: '解析正弦公式失效也没关系，矩阵离散化求特征向量照样能稳稳算出新的谐振模式！' },
    ],
    contrastTable: {
      colA: 'Dirichlet 边界（钉死 ψ=0）',
      colB: 'Neumann 边界（自由 ∂ₙψ=0）',
      rows: [
        { dim: '物理例子', a: '两端绑死的吉他弦、TM 波导', b: '两端敞开的声管、TE 波导、绝热壁' },
        { dim: '逼出的基函数', a: '正弦基 sin(nπx/L)', b: '余弦基 cos(nπx/L)' },
        { dim: '允许 n=0 直流吗？', a: '不允许（sin 0 恒为 0 无非零解）', b: '允许（cos 0 = 1，代表平均直流模）' },
        { dim: '与图像 DCT 关系', a: '对应 DST 正弦变换', b: '直接对应 JPEG 的 DCT！' },
      ],
    },
    keyDetails: [
      { myth: '“量子化”是微观粒子自带的神秘不可理解属性', truth: '宏观吉他弦同样“量子化”！只要波被有限边界围住且满足零条件，允许的波数就只能取离散整数倍。', formulaTex: 'k_n = \\frac{n\\pi}{L},\\quad \\lambda_n = \\left(\\frac{n\\pi}{L}\\right)^2' },
      { myth: '频率低于波导截止频率 f_c 也能凑合传一点能量', truth: '低于 f_c 时传播常数变纯虚数，场强按指数迅速衰减（倏逝模），能量根本传不到对面。', formulaTex: 'f_{\\mathrm{c}} = \\frac{c}{2a}\\;(\\mathrm{TE}_{10})' },
      { myth: '金属墙不平或有开口，特征频率依旧是纯实数', truth: '一旦允许能量逃逸或损耗，算子失去自伴性，特征值会跑进复平面产生衰减实部（见 U09）。', formulaTex: '\\omega_n \\in \\mathbb{C},\\; \\mathrm{Im}(\\omega_n) < 0' },
    ],
  },
  U09: {
    bridge: {
      from: { chapterId: 'U08', text: '把封闭理想腔的实数特征频率，放进带阻尼和反馈的开放复平面' },
      iso: 'RLC 谐振阻尼、KTV 麦克风啸叫与控制/滤波器极点稳定判据是一枚硬币的三面',
      next: { chapterId: 'U10', text: '如果连清晰的微分算子与对称边界都没有怎么办？请出数据之王 SVD！' },
    },
    contrastTasks: [
      { step: '任务 1 · 越界即爆炸', action: '把极点拖到连续左半平面，再轻轻跨过虚轴拖到右半平面', reveal: '极点刚踏过虚轴，时域波形立刻从衰减振荡翻脸成指数爆炸发散！' },
      { step: '任务 2 · 连续 vs 离散边界', action: '对照单位圆 |z|=1 与虚轴 Re(s)=0，把极点放到半径 0.99 与 1.02', reveal: '离散世界里 1.00 就是生死红线——只差 0.03，一个稳稳归零，一个震耳啸叫！' },
      { step: '任务 3 · 听觉验算陷波器', action: '在下方的 KTV 案例先听无陷波啸叫，再打开陷波抑制器听对比', reveal: '陷波器精准在 1150 Hz 处把危险极点拽回单位圆内，刺耳反馈瞬间熄火！' },
    ],
    contrastTable: {
      colA: '连续系统（s 平面 / 拉普拉斯）',
      colB: '离散系统（z 平面 / Z 变换）',
      rows: [
        { dim: '生死稳定区', a: '左半平面 Re(s) < 0', b: '单位圆内部 |z| < 1' },
        { dim: '稳态纯正弦线', a: '虚轴 s = jω', b: '单位圆周 z = e^{jω}' },
        { dim: '越界后果', a: 'e^{σt} 指数发散（σ>0）', b: '|z|^n 指数爆炸（|z|>1）' },
        { dim: '物理含义', a: '阻尼系数与角频率', b: '单步缩放率与单步旋转角' },
      ],
    },
    keyDetails: [
      { myth: '只要有反馈回路，系统就一定会啸叫发散', truth: '负反馈配合合适增益反而能拓宽稳定边界；关键看闭环极点是否全都乖乖待在左半平面/单位圆内。', formulaTex: '\\mathrm{Re}(s_k) < 0 \\iff |z_k| < 1' },
      { myth: '拉普拉斯变换只是傅里叶变换多写了个 σ', truth: '正是这个衰减因子 e^{-σt} 才救活了原本积不出来的发散/阶跃信号，让我们能用复极点看清瞬态寿命！', formulaTex: 's = \\sigma + \\mathrm{j}\\omega,\\quad z = \\mathrm{e}^{sT_{\\mathrm{s}}}' },
      { myth: '极点在边界内就一定高枕无忧', truth: '贴近虚轴/单位圆的高 Q 极点虽然不发散，但遇到同频激励会剧烈共振（桥梁/音响仍会翻车）。', formulaTex: 'Q = \\frac{\\omega_0}{2|\\sigma|}' },
    ],
  },
  U10: {
    bridge: {
      from: { chapterId: 'U09', text: '前两幕靠对称和物理算子拿基；这一讲正面迎战“既无对称又无方程”的野生数据' },
      iso: '夜景图像 SVD 降噪、PCA 主成分降维与电影推荐矩阵补全共用同一个 UΣVᵀ',
      next: { chapterId: 'U11', text: '第三幕完结！第四幕开始算现实世界的账：采样间隔、网格与物理自由度天花板' },
    },
    contrastTasks: [
      { step: '任务 1 · 奇异值断崖', action: '拖动 SVD 保留秩 K 从 36 降到 6，盯住误差和图像噪点', reveal: '前 6 个大奇异值锁住了建筑和天空主骨架，尾部 30 个平缓小奇异值几乎全是杂色噪声！' },
      { step: '任务 2 · 旋转找主轴', action: '在 PCA 散点图里对比任意斜轴与最大方差主轴的投影长度', reveal: 'SVD 自动把坐标系旋转到方差最大的正交方向上，用最少维数保住最大信息能量。' },
      { step: '任务 3 · 秩 K=1 极简极限', action: '把 K 拉到只剩 1，看看图变成了什么', reveal: '矩阵只剩一对 u₁v₁ᵀ 的外积，只能画出横竖条纹拼块，细节全丢但大明暗轮廓居然还在！' },
    ],
    contrastTable: {
      colA: '固定正交基（傅里叶/DCT）',
      colB: '数据驱动正交基（SVD/PCA）',
      rows: [
        { dim: '基函数怎么来？', a: '提前写死（跟具体数据无关）', b: '为当前矩阵量身定制 U 和 V' },
        { dim: '适用对象', a: '有平移/镜像/周期对称性的信号', b: '任意 m×n 表格/矩形数据矩阵' },
        { dim: '截断最优性', a: '仅对光滑信号近似最优', b: 'Eckart–Young 证明严格 L²/F 范数最优！' },
        { dim: '计算代价', a: '极快 O(N log N)（FFT）', b: '较慢 O(min(m²n, mn²))' },
      ],
    },
    keyDetails: [
      { myth: '非方阵（比如用户×电影表）没法做特征分解', truth: '特征分解确实只认方阵；SVD 对任意长方阵 m×n 照样成立，同时送出左/右两套严格正交基！', formulaTex: '\\boldsymbol{A} = \\sum_{k=1}^{r} \\sigma_k\\,\\boldsymbol{u}_k\\boldsymbol{v}_k^{\\mathrm{T}}' },
      { myth: '丢掉的奇异值越多，图像一定越糊越差', truth: '对于带噪数据，适度截掉尾部小奇异值反而让 PSNR 上升——因为噪声均匀摊在所有奇异值上！', formulaTex: '\\|\\boldsymbol{A}-\\boldsymbol{A}_K\\|_{\\mathrm{F}}^2 = \\sum_{k=K+1}^{r}\\sigma_k^2' },
      { myth: 'SVD 只能用来压缩照片', truth: '在反问题里它还是“透视镜”：小奇异值 σ_k≈0 就是求逆时把噪声放大千倍的罪魁祸首（U13 详聊）。', formulaTex: '\\boldsymbol{A}^+ = \\sum_k \\frac{1}{\\sigma_k}\\boldsymbol{v}_k\\boldsymbol{u}_k^{\\mathrm{T}}' },
    ],
  },
  U11: {
    bridge: {
      from: { chapterId: 'U10', text: '把连续函数搬进计算机的第一步：用离散采样点无损记录连续世界' },
      iso: '音频采样混叠、电影车轮倒转与相控阵天线栅瓣全是同一条周期复制公式的孪生兄弟',
      next: { chapterId: 'U12', text: '采样间距不只在时间上重要——空间里划分有限元网格同样受它支配！' },
    },
    contrastTasks: [
      { step: '任务 1 · 踩准 Nyquist 边界', action: '在下方实验室点「安全采样无栅瓣 ✓」，再点「时间混叠假低频 ⚠」对比红蓝线', reveal: '高于 0.5fₛ 后，蓝色高频波与红色低频假波竟然精确穿过每一颗相同的采样点，事后永远分不清！' },
      { step: '任务 2 · 空间栅瓣现身', action: '点击「空间栅瓣冒假目标 ⚠」并慢慢改变扫描角 θ₀', reveal: '阵元间距 d 一旦过大，旁边就会冒出和主波束一模一样高的假目标波束！' },
      { step: '任务 3 · 悬停拆 sinc 积木', action: '把鼠标滑过底图不同紫色采样点，观察亮起的橙色曲线', reveal: '每一颗采样点都扛着一朵自己的 sinc 积木，且在别的采样点处恰好严格等于 0！' },
    ],
    contrastTable: {
      colA: '时间采样（ADC / 音频）',
      colB: '空间采样（相控阵 / 网格）',
      rows: [
        { dim: '采样间距', a: '时间间隔 Tₛ', b: '阵元间距 d（或网格步长 Δx）' },
        { dim: '安全铁律', a: 'fₛ ≥ 2 fₘₐₓ', b: '全向扫描时 d ≤ λ / 2' },
        { dim: '违规后果', a: '高频折成低频杂音（混叠）', b: '主瓣旁冒出等高假波束（栅瓣）' },
        { dim: '无损重建基', a: '移位 sinc((t−nTₛ)/Tₛ)', b: '空间 sinc 孔径插值基' },
      ],
    },
    keyDetails: [
      { myth: '采样就是狠心丢掉相邻点之间的所有信息', truth: '只要信号严格带限，离散采样点本身就是完整正交基系数，连续曲线可以被一分不差地拼回来！', formulaTex: 'f(t) = \\sum_{n} f(nT_{\\mathrm{s}})\\,\\mathrm{sinc}\\!\\left(\\frac{t-nT_{\\mathrm{s}}}{T_{\\mathrm{s}}}\\right)' },
      { myth: '采样混叠之后，靠高阶软件滤波器还能救回来', truth: '不可能！不同频率在采样点上已经长得一模一样了，抗混叠低通滤镜必须放在“采样之前”。', formulaTex: 'f_{\\mathrm{alias}} = |f_0 - k f_{\\mathrm{s}}|' },
      { myth: '相控阵间距只要略小于一个波长 λ 就不会有栅瓣', truth: '仅正前方 0° 勉强够用；一旦要求波束扫到 ±90° 端射角，必须严守 d ≤ λ/2！', formulaTex: '\\frac{d}{\\lambda} < \\frac{1}{1+|\\sin\\theta_0|}' },
    ],
  },
  U12: {
    bridge: {
      from: { chapterId: 'U11', text: '把“在时间上离散采样”换成“在空间里切三角形拼局部帽函数”' },
      iso: '有限元 FEM 刚度矩阵、电路节点导纳矩阵与芯片热分布求解全靠局部基变稀疏',
      next: { chapterId: 'U13', text: '学会离散化还不够——反演与超分辨时，究竟有多少个独立自由度可用？' },
    },
    contrastTasks: [
      { step: '任务 1 · 稠密 vs 稀疏', action: '切换对比全局正弦基与 FEM 局部帽函数对应的矩阵非零结构', reveal: '全局基牵一发而动全身，矩阵密密麻麻；帽函数只和左右邻居碰面，矩阵只有三对角带极速求解！' },
      { step: '任务 2 · 局部细化破尖角', action: '在带尖锐突变的问题里增加局部网格密度，对比全局低阶拟合', reveal: '局部帽函数哪里陡就只在那里加点，不会像全局正弦那样把整条平坦区都抖出波纹。' },
      { step: '任务 3 · 功率变温度', action: '在 PCB 散热案例把芯片功耗拉高并加密网格，看最高温度变化', reveal: '误差随网格加密稳定下降，求解的是对称正定稀疏线性方程组 KU = F。' },
    ],
    contrastTable: {
      colA: '全局正弦 / 多项式基',
      colB: 'FEM 局部帽函数基',
      rows: [
        { dim: '支集范围', a: '铺满整个求解区域', b: '仅在相邻 2 个小单元内非零' },
        { dim: '矩阵长相', a: '可能稠密满阵（难算）', b: '高度稀疏带状阵（秒解！）' },
        { dim: '遇奇异尖角', a: '引发全局抖动，收敛骤慢', b: '哪里尖就在哪里加密网格' },
        { dim: '复杂外形适应', a: '极难套进飞机/车身曲面', b: '任意三角形/四面体通吃' },
      ],
    },
    keyDetails: [
      { myth: '有限元 FEM 就是把偏微分方程随便换成差分', truth: '它是严格的“弱形式伽辽金投影”：要求近似解的残差与每一顶局部帽函数正交！', formulaTex: '\\langle \\mathcal{L}u_h - f, \\varphi_i \\rangle = 0' },
      { myth: '基函数必须处处光滑无穷可导才能解二阶方程', truth: '通过分部积分把一阶导数“借”给测试函数后，只需连续分段直线（帽函数）就完全合法！', formulaTex: 'K_{ij} = \\int \\varphi_i\'(x)\\,\\varphi_j\'(x)\\,\\mathrm{d}x' },
      { myth: '有限元拼出来的是精确连续解', truth: '它给出的是能量范数下最优的分段逼近；网格过稀时仍会有数值色散误差。', formulaTex: '\\boldsymbol{K}\\boldsymbol{u} = \\boldsymbol{f}\\;(\\text{对称正定稀疏})' },
    ],
  },
  U13: {
    bridge: {
      from: { chapterId: 'U12', text: '把有限基截断往前推一步：看清“信息通道到底有多宽”这道硬天花板' },
      iso: 'DPSS 扁长球序列、相控阵超方向性、MIMO 注水分配与图像维纳去模糊共受谱悬崖支配',
      next: { chapterId: 'U14', text: '紧接着看另一道物理天花板：为什么不可能同时把时间和频率都压到无限窄？' },
    },
    contrastTasks: [
      { step: '任务 1 · 感受谱悬崖', action: '把带宽时间积 2WT 调到 8，数一数前几号特征值掉下悬崖的时刻', reveal: '前 2WT 个特征值几乎贴着 1，一旦跨过门槛就断崖跌到 10⁻¹⁰——这就是真实有效自由度！' },
      { step: '任务 2 · 噪声核爆现场', action: '在超分辨失效实验室先点「直接求逆噪声核爆 💥」，再点「最佳阻尼清晰复原 ✓」', reveal: '直接除以 10⁻⁶ 的小奇异值会把微弱噪点放大百万倍；加一点阻尼 λ 立马压回雪花！' },
      { step: '任务 3 · 注水分配', action: '在 MIMO 实验调低总发射功率，看能量优先灌进哪几条通道', reveal: '聪明的水总是先填最深的坑（大奇异值强信道），弱信道干脆留白不浪费电！' },
    ],
    contrastTable: {
      colA: '直接求逆（λ = 0）',
      colB: 'Tikhonov 阻尼复原（λ > 0）',
      rows: [
        { dim: '小奇异值处理', a: '硬除 1/σₖ → 噪点炸飞百万倍', b: 'σₖ/(σₖ²+λ) 平滑关掉噪声' },
        { dim: '细节 vs 抗噪', a: '理论无限锐，现实全是雪花', b: '舍弃极端微细，换回清晰主干' },
        { dim: '偏差-方差权衡', a: '零偏差、方差爆炸', b: '微偏差、方差剧降（最优折中）' },
        { dim: '对应日常应用', a: '教科书理想无噪反演', b: '维纳去模糊、CT/MRI 重建' },
      ],
    },
    keyDetails: [
      { myth: '只要电脑精度够高，模糊照片就能靠反演完美超分辨', truth: '悬崖外的高频奇异值小于热噪声，数学上信息已永久淹没，硬拉只会制造假雪花！', formulaTex: '\\mathrm{DoF} \\approx 2WT\\;(\\text{或 } 4\\Omega T)' },
      { myth: '正则化参数 λ 越小越好，只要不为零就行', truth: 'λ 太小挡不住噪声爆炸，太大又把正常信号也糊平——必须落在噪底功率附近。', formulaTex: '\\hat{\\boldsymbol{x}} = (\\boldsymbol{A}^{\\mathrm{H}}\\boldsymbol{A} + \\lambda\\boldsymbol{I})^{-1}\\boldsymbol{A}^{\\mathrm{H}}\\boldsymbol{y}' },
      { myth: 'MIMO 天线数量越多，速率就永远线性暴涨', truth: '受限于空间孔径与散射角展宽，有效并行通道数同样卡死在谱悬崖的台阶数内。', formulaTex: 'C = \\sum_k \\log_2\\!\\left(1 + \\frac{p_k\\sigma_k^2}{N_0}\\right)' },
    ],
  },
  U14: {
    bridge: {
      from: { chapterId: 'U13', text: '刚才看了自由度总数悬崖，现在看每一块信息砖的最小面积下限' },
      iso: '海森堡测不准原理、雷达模糊函数、Gabor 时频基与 Chu 天线 Q 值下界共享同一约束',
      next: { chapterId: 'U15', text: '既然方块面积压不小，那就学会“拉伸变焦”——迎战小波多分辨率基！' },
    },
    contrastTasks: [
      { step: '任务 1 · 压扁一个挤爆另一个', action: '把高斯窗宽度 σ_t 从 0.1 一路拉到 1.5，盯住右侧频谱宽度与面积乘积', reveal: '时间压窄时频谱瞬间变胖，乘积 Δt·Δω 永远稳稳卡在 0.5 下限之上——只有高斯窗贴线！' },
      { step: '任务 2 · 雷达脉冲压缩', action: '在 77 GHz 车载雷达里把带宽从 150 MHz 拉到 500 MHz', reveal: '分辨率 ΔR = c/(2B) 急剧变细，原本糊在一起的两辆前车瞬间劈成清晰双峰！' },
      { step: '任务 3 · Chu 天线天花板', action: '把电尺寸 ka 缩小，看无源天线最小 Q 值如何垂直飙升', reveal: '想把天线做得比波长小得多又兼顾超宽带，物理定律绝不答应（除非违反无源性）。' },
    ],
    contrastTable: {
      colA: '窄时间脉冲',
      colB: '宽时间脉冲（或单频正弦）',
      rows: [
        { dim: '时间定位精度', a: '极准（一眼抓住瞬间突变）', b: '极差（铺满整段时间轴）' },
        { dim: '频率分辨精度', a: '极差（频谱摊成宽平坡）', b: '极准（缩成一根针尖谱线）' },
        { dim: 'Δt·Δω 乘积', a: '≥ 1/2（高斯窗恰好取等）', b: '≥ 1/2（无法突破！）' },
        { dim: '破局思路', a: '宽带扩频 / FMCW 线性调频', b: '切入多尺度小波变焦（U15）' },
      ],
    },
    keyDetails: [
      { myth: '海森堡测不准只是量子测量仪器不够精密', truth: '它是任何波（声波、无线电、图像、电子波）在傅里叶对偶变量间的纯数学几何下界！', formulaTex: '\\Delta t\\cdot\\Delta\\omega \\ge \\frac{1}{2}' },
      { myth: '车载雷达想测距更准，只能把发射脉冲做极短极猛', truth: '用 FMCW 线性调频（LFM）宽脉冲+脉压匹配滤波，既保证平均功率高，又能拿满大带宽分辨率！', formulaTex: '\\Delta R = \\frac{c}{2B}' },
      { myth: '矩形硬切窗口是最干净的信号截取方式', truth: '矩形陡边会产生巨大高频旁瓣，反而在所有窗函数里离海森堡下界最远；高斯/汉宁更优雅。', formulaTex: 'g(t) = \\mathrm{e}^{-t^2/(2\\sigma^2)}\\;(\\text{唯一取等号})' },
    ],
  },
  U15: {
    bridge: {
      from: { chapterId: 'U14', text: '面积 Δt·Δf 永远压不小于常数，但我们可以聪明地调整“高矮胖瘦”！' },
      iso: 'Haar 小波心电去噪、JPEG2000 图像压缩、CDMA 正交扩频码共享局部/快速无乘法基',
      next: { chapterId: 'U16', text: '第四幕收官！第五幕跳出线性空间，迎接核方法、神经网络与压缩感知' },
    },
    contrastTasks: [
      { step: '任务 1 · 固定窗的两难', action: '在 STFT 实验室先点「窄窗抓尖峰糊频率」，再点「宽窗分频率糊时间」', reveal: '同一张固定格子无法同时看清高频瞬间毛刺和低频慢音——这就是短时傅里叶的死穴！' },
      { step: '任务 2 · 小波变焦优势', action: '点击「对比小波变焦优势」，盯住高频尖峰处的时间格子与低频处的频率格子', reveal: '高频自动换矮胖短窗抓瞬间，低频自动换瘦高长窗分音高——面积不变但各取所需！' },
      { step: '任务 3 · 心电保峰去噪', action: '在手表 ECG 案例微调去噪阈值，对比噪点是否消失且 R 尖峰是否保住', reveal: '小波把噪声撒进细小细节系数一刀清零，同时牢牢锁住尖锐 R 波峰高！' },
    ],
    contrastTable: {
      colA: 'STFT 短时傅里叶（固定窗）',
      colB: '小波变换 DWT（变焦窗）',
      rows: [
        { dim: '时频砖块形状', a: '全图一模一样大的矩形', b: '高频细窄、低频宽扁，自动变焦' },
        { dim: '抓突发尖刺', a: '若窗宽了，尖峰被抹平', b: '极佳（高频细尺精准贴合）' },
        { dim: '分低频近音', a: '若窗窄了，两音糊成一片', b: '极佳（低频长窗分辨率高）' },
        { dim: '典型主场', a: '语音频谱图、平稳音乐分析', b: '心电 ECG、图像压缩、地震波' },
      ],
    },
    keyDetails: [
      { myth: '小波变换成功打破了海森堡不确定性下界', truth: '没有打破！每一块小波时频砖的面积依然 ≥ 下界，它只是聪明地重排了长宽比。', formulaTex: '\\psi_{j,k}(t) = 2^{j/2}\\psi(2^j t - k)' },
      { myth: 'Haar 小波太简单像台阶，没啥工程用处', truth: '它仅含 ±1 运算极其省电，且对分段常数跳变信号极度稀疏——是理解小波与多分辨的金钥匙。', formulaTex: 'a=(x_0+x_1)/\\sqrt{2},\\; d=(x_0-x_1)/\\sqrt{2}' },
      { myth: 'Walsh–Hadamard CDMA 扩频只要码片正交就永不串扰', truth: '必须保持用户同步！一旦出现多径延迟移位，±1 方波立刻失去严格正交（见 CDMA 同步实验）。', formulaTex: '\\boldsymbol{H}_{2^n}\\boldsymbol{H}_{2^n}^{\\mathrm{T}} = 2^n\\boldsymbol{I}' },
    ],
  },
  U16: {
    bridge: {
      from: { chapterId: 'U15', text: '前四幕在原空间里“挑正交基”；遇上同心圆非线性，改用“升维一刀平切”！' },
      iso: 'SVM 核技巧、高斯过程 GP 与信用卡盗刷核密度检测全是无穷维内积空间投影',
      next: { chapterId: 'U17', text: '核基虽然能弯，但频率仍是固定抽死的——下一步让基函数自己学着动！' },
    },
    contrastTasks: [
      { step: '任务 1 · 2D 直线碰壁', action: '在开篇画线实验里旋转拖动直线，试着切开蓝红同心圆环', reveal: '无论怎么转怎么挪，平纸上一根直线永远只能勉强切对约一半点！' },
      { step: '任务 2 · 升维一刀平切', action: '旋转 3D 抛物面，从侧面水平视角看抬升后的红蓝高度', reveal: '多加一个高度 z = x₁²+x₂² 后，蓝圈沉底、红圈悬高，一块平板横切过去 100% 全对！' },
      { step: '任务 3 · RFF 重抽随机基', action: '拉大随机傅里叶特征数 D 并重抽种子，观察拟合边界如何贴近真实 RBF 核', reveal: '随着 D 增大，随机余弦内积均值按 1/√D 收敛到精确高斯核——不必真写无穷维向量！' },
    ],
    contrastTable: {
      colA: '原始空间线性模型',
      colB: '核方法（RKHS 隐式升维）',
      rows: [
        { dim: '决策边界', a: '只能是直线 / 平面', b: '投影回原空间是任意曲线/圆环' },
        { dim: '特征计算', a: '仅用原始 d 维坐标', b: '直接算样本对核值 k(xᵢ, xⱼ)' },
        { dim: '解的形状', a: 'w = 有限特征权重', b: 'f(x) = Σ αⱼ k(xⱼ, x)（表示定理）' },
        { dim: '计算天花板', a: '便宜但表达力弱', b: 'N×N 核矩阵求逆（大数据卡顿）' },
      ],
    },
    keyDetails: [
      { myth: '核技巧真的在内存里造了一个无穷维大数组', truth: '从不显式展开 φ(x)！只要知道任意两点的内积值 k(xᵢ, xⱼ)，所有优化只需跟 N×N 核矩阵打交道。', formulaTex: 'k(\\boldsymbol{x},\\boldsymbol{y}) = \\langle\\boldsymbol{\\phi}(\\boldsymbol{x}),\\boldsymbol{\\phi}(\\boldsymbol{y})\\rangle' },
      { myth: 'RBF 核宽度 γ 越大（核越尖）泛化就越强', truth: 'γ 太大相当于每个样本各自孤立成一座小岛，训练 100% 但新点全猜错（严重过拟合！）。', formulaTex: 'k(\\boldsymbol{x},\\boldsymbol{y}) = \\mathrm{e}^{-\\gamma\\|\\boldsymbol{x}-\\boldsymbol{y}\\|^2}' },
      { myth: '固定核方法能轻松通吃超高维海量图像数据', truth: '维度一高，固定随机/均匀网格基数呈指数爆炸（维数灾难），逼出 U17 可学习神经网络！', formulaTex: 'D_{\\text{grid}} \\sim M^d' },
    ],
  },
  U17: {
    bridge: {
      from: { chapterId: 'U16', text: '把核函数里的固定频率/中心解开封印：让梯度下降拖着基函数一起跑！' },
      iso: 'MLP 岭函数、NeRF 傅里叶位置编码与视觉皮层 V1 Gabor 感受野本质都是自适应基',
      next: { chapterId: 'U18', text: '基函数可学虽强，但太费数据——怎么把第二幕的“对称性”直接焊进网络架构？' },
    },
    contrastTasks: [
      { step: '任务 1 · 亲手挪滑梯', action: '拖动两颗 tanh 神经元的权重 w 与偏移 b，试着手动凑出一个凸包', reveal: 'w 控制滑梯有多陡（局部频率），b 控制滑梯往哪挪——神经网络就是自动调这批旋钮！' },
      { step: '任务 2 · 锁隐层 vs 全训练', action: '对比「锁死隐层（等价 RFF）」与「联合训练隐层」在尖峰目标上的拟合', reveal: '全训练的神经元会自动扎堆挤到拐点附近，同样个数下远比死板随机特征省力！' },
      { step: '任务 3 · 谱偏差竞速', action: '在失效实验里对比原始输入 x 与加入 sin/cos 位置编码的高频拟合速度', reveal: '原始网络先学会低频大轮廓、高频细纹熬极慢；先喂傅里叶特征瞬间唤醒高频表达！' },
    ],
    contrastTable: {
      colA: '固定基 / 随机特征 RFF',
      colB: '神经网络（可学习基）',
      rows: [
        { dim: '基位置与形状', a: '提前焊死，跟目标拐点无关', b: '随梯度下降自动挪向剧烈变化区' },
        { dim: '优化难度', a: '凸优化，一步求解析解', b: '非凸优化，需调学习率/防陷入' },
        { dim: '高维适应性', a: '遇高维易撞维数灾难', b: '自动挖掘低维特征子空间' },
        { dim: '共同短板', a: '基不贴拐点', b: '谱偏差（慢学高频）+ 边界外推瞎猜' },
      ],
    },
    keyDetails: [
      { myth: '神经网络跟传统基函数展开是完全割裂的两门学科', truth: '单隐层 MLP 就是 ∑ aᵢ σ(wᵢx + bᵢ)——只是把傅里叶里写死的频率/相位变成可学习参数！', formulaTex: '\\hat{f}(x) = c + \\sum_{i=1}^{M} a_i\\tanh(w_i x + b_i)' },
      { myth: '神经网络既然是万能逼近器，高频纹理一秒就能学完', truth: '光滑激活函数的梯度偏向低频，大轮廓先学好，高频细节慢得像蜗牛（故 NeRF 必须配位置编码）。', formulaTex: '\\gamma(x) = [\\sin(2^k\\pi x),\\cos(2^k\\pi x)]' },
      { myth: '训练误差降到 0，走出训练范围也能稳稳预测', truth: '在没有数据点的外推区，tanh 会躺平成直线常数，没有物理/对称先验就毫无外推保证。', formulaTex: '\\lim_{x\\to\\pm\\infty}\\tanh(wx+b)=\\pm 1' },
    ],
  },
  U18: {
    bridge: {
      from: { chapterId: 'U17', text: '把第二幕的对称群思想（U04/U05/U07）焊死进可学习网络，立省百倍训练数据！' },
      iso: 'CNN 继承平移卷积，GNN 继承图拉普拉斯导纳矩阵，Transformer RoPE 继承二维旋转群 SO(2)',
      next: { chapterId: 'U19', text: '除了架构对称，还能把“稀疏先验”与“物理方程”直接写进损失函数！' },
    },
    contrastTasks: [
      { step: '任务 1 · 拖脉冲验等变', action: '在开篇实验里左右拖动脉冲，同时盯住 CNN 输出与全连接层输出', reveal: 'CNN 输出像影子一样稳稳平移跟着走（等变）；全连接层换个位置就当成全新陌生信号！' },
      { step: '任务 2 · 删边看图谱变', action: '在图谱实验室里点删几条连边，观察图拉普拉斯低频特征向量如何跟着重排', reveal: '闭合环图的谱基严格等于 DFT；一旦拓扑变不规则，图拉普拉斯特征向量自动充当广义傅里叶基！' },
      { step: '任务 3 · RoPE 验相对词距', action: '同时把词位置 m 和 n 平移相同的量，看注意力点积变不变', reveal: '旋转角相减后绝对位置完美抵消，只剩相对距离 n − m！' },
    ],
    contrastTable: {
      colA: '全连接暴力学习（MLP）',
      colB: '对称等变架构（CNN/GNN/RoPE）',
      rows: [
        { dim: '平移/换位敏感度', a: '每个位置都要重新学一遍参数', b: '权重共享，天然认识搬家后的物体' },
        { dim: '参数量与样本', a: '极庞大，小数据集易过拟合', b: '骤降数个量级，样本效率飞升' },
        { dim: '数学约束来源', a: '无任何结构先验', b: '群对易 / 等变条件唯一推导！' },
        { dim: '过度硬焊风险', a: '太自由乱猜', b: '丢掉绝对位置或混淆 6 与 9' },
      ],
    },
    keyDetails: [
      { myth: 'CNN 用卷积核只是工程师拍脑袋想出的省内存技巧', truth: '数学严格证明：只要要求线性层满足平移等变，权重矩阵除了卷积核以外别无选择！', formulaTex: 'W_{i,j} = W_{i-s,j-s} \\Rightarrow W_{i,j} = h[i-j]' },
      { myth: '图神经网络每层都要算 O(N³) 拉普拉斯特征分解', truth: '工程里常用拉普拉斯的 K 阶多项式（如 ChebNet/GCN）做局部邻居加权，免分解又保谱含义！', formulaTex: '\\boldsymbol{L} = \\boldsymbol{D} - \\boldsymbol{A}' },
      { myth: '对称性加得越满越强，模型效果一定越好', truth: '遇到中心构图、方向敏感文字（6/9）或全局平均丢顺序时，硬不变性反而会误伤真实语义！', formulaTex: '\\boldsymbol{R}(m\\omega)^{\\mathrm{T}}\\boldsymbol{R}(n\\omega)=\\boldsymbol{R}((n-m)\\omega)' },
    ],
  },
  U19: {
    bridge: {
      from: { chapterId: 'U18', text: '不靠死记海量样本：用 L¹ 稀疏先验与物理 PDE 残差把欠定问题唯一锁死' },
      iso: '医院 4× 加速核磁共振 CS-MRI、天文黑洞成像与 PINN 物理信息网络共乘 L¹/先验翅膀',
      next: { chapterId: 'U20', text: '19 讲全部打通！最后一站汇总七元思想，亲手拆解陌生新领域' },
    },
    contrastTasks: [
      { step: '任务 1 · 球面 vs 菱形', action: '拖动直线斜率，盯住膨胀的 L² 圆盘和 L¹ 菱形分别在何处先碰到直线', reveal: '圆盘光滑总撞在斜边（所有分量都非零）；菱形自带尖角极易戳在坐标轴上（自动稀疏）！' },
      { step: '任务 2 · 打破采样下限', action: '在医院 CS-MRI 案例把 k 空间采样率拉到 35%，对比填零重影与 L¹ 复原', reveal: '只要人体组织在梯度/小波基下足够稀疏，少扫一半以上时间照样复原清晰边界！' },
      { step: '任务 3 · PINN 物理护栏', action: '对比纯数据拟合与加了 PDE 残差的物理网络在缺测区间的表现', reveal: '物理方程就像隐形铁轨，把没有采样点的空白区域也稳稳扶回正轨！' },
    ],
    contrastTable: {
      colA: 'L² 岭回归（圆盘约束）',
      colB: 'L¹ 压缩感知（菱形约束）',
      rows: [
        { dim: '几何球面形状', a: '光滑圆形（无棱角）', b: '尖角菱形（尖端全在坐标轴）' },
        { dim: '解的典型长相', a: '小能量摊满所有位置（稠密）', b: '大量精准为 0，只留少数尖峰' },
        { dim: '欠采样图像效果', a: '满屏混叠重影与拖尾', b: '有效抹除重影、保锐利边缘' },
        { dim: '求解算法', a: '直接解析线性求逆', b: '软阈值迭代 ISTA / TV-POCS' },
      ],
    },
    keyDetails: [
      { myth: '压缩感知违反了 U11 的奈奎斯特采样定理', truth: 'Nyquist 管的是“所有任意带限信号”；CS 多加了“在某组基下高度稀疏”的强先验，两者各管各的条件！', formulaTex: '\\min \\|\\boldsymbol{\\Psi}\\boldsymbol{x}\\|_1\\;\\text{s.t.}\\;\\boldsymbol{y}=\\boldsymbol{A}\\boldsymbol{x}' },
      { myth: 'L¹ 压缩感知在任何测量矩阵下都能神奇复原', truth: '测量基与稀疏基必须“不相干”（RIP 条件）——例如随机欠采样频域行 + 空间分段常数。', formulaTex: 'M \\gtrsim K\\log(N/K)' },
      { myth: 'PINN 只要套上 PDE 损失就再也不需要训练数据', truth: '没有边界条件和初值条件，PDE 有无穷多解；物理残差与边界/观测约束缺一不可。', formulaTex: 'L = L_{\\text{data}} + \\lambda L_{\\text{PDE}}' },
    ],
  },
  U20: {
    bridge: {
      from: { chapterId: 'U19', text: '把前 19 讲全部珍珠穿成一根项链：七元思想 M1–M7 与五步盲测协议' },
      iso: '同一套协议直接解剖智能手机、智能驾驶汽车、医院 MRI 与大模型 Transformer',
      next: { text: '带走 16 张基函数身份证，去你的下一个陌生课题里实战拆解！' },
    },
    contrastTasks: [
      { step: '任务 1 · 盲测协议实战', action: '在总控工作台里切到「五步盲测」，自己填完一个熟悉或陌生的工程项目', reveal: '能按“度量 → 对称群 → 边界与谱 → 自由度天花板 → 超越线性”填满，就已经会跨学科迁移了！' },
      { step: '任务 2 · 日常设备 X 光', action: '在下方扫描仪依次点「智能手机 / 智驾汽车 / MRI / 大模型」再回跳对应讲', reveal: '每一台每天摸得到的现代科技产品，撕开外壳都是一整排基函数在协同打工！' },
      { step: '任务 3 · 标出失灵红灯', action: '回头核对“诚实边界”表，说出一处你当前领域不适用正交对角化的地方', reveal: '强非线性混沌、伪谱开放系统与因果博弈都提醒我们：工具是高维镜片，不是唯一真理。' },
    ],
    contrastTable: {
      colA: '分科死记公式（碎片学习）',
      colB: '五步基函数方法论（迁移思维）',
      rows: [
        { dim: '面对陌生新领域', a: '从头背一堆陌生黑话与推导', b: '先问“内积、对称群、边界、自由度”' },
        { dim: '遇到难解的方程', a: '硬着头皮堆算力暴力算', b: '先怀疑是不是坐标系选歪了！' },
        { dim: '看到方法失败时', a: '迷茫调参碰运气', b: '秒查红灯：对称破了？病态？缺稀疏？' },
        { dim: '长期复利', a: '换个学科归零重学', b: '每学会一个新领域都在加固老网络' },
      ],
    },
    keyDetails: [
      { myth: '学完 20 讲就意味着所有问题都能靠线性基搞定', truth: '强非线性混沌、强耗散非正规伪谱、高维因果博弈均会打破正交本征基——诚实识别红灯才算真懂行。', formulaTex: '\\{\\varphi_k\\} \\to \\langle f,\\varphi_k\\rangle \\to \\text{验边界与失配换基}' },
      { myth: 'AI 大模型时代再也不需要理解傅里叶、SVD 和小波了', truth: '恰恰相反：CNN、GNN、RoPE、扩散模型与 CS-MRI 的核心骨架正是对称群、谱滤波与稀疏先验！', formulaTex: '\\text{先验基} \\longrightarrow \\text{可学习基} \\longrightarrow \\text{物理+学习}' },
      { myth: '只有推导严密长公式才算真正学会了方法论', truth: '能用大白话在陌生领域 3 分钟内画完五步协议、预判一个失效边界，才是最高级的内化。', formulaTex: '\\text{M1}\\text{–}\\text{M7}' },
    ],
  },
};
