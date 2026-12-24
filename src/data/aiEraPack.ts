export interface AiClinicItem {
  scenario: string;
  aiBuggyCode: string;
  options: string[];
  answerIdx: number;
  diagnosis: string;
  expertPrompt: string;
}

export interface CodeXrayItem {
  title: string;
  code: string;
  takeaway: string;
}

export interface ChapterAiPack {
  clinic: AiClinicItem;
  codeXray: CodeXrayItem;
  socraticFocus: string;
}

export const AI_ERA_PACK: Record<string, ChapterAiPack> = {
  U01: {
    socraticFocus: '函数内积、标准正交基投影定理、Gibbs 过冲与非正交基 Gram 矩阵求逆',
    clinic: {
      scenario: '你让 AI 用一组互相重叠的“分段线性帽函数” Phi (形状 N×M，列向量非正交) 去求目标波形 f 的最优展开系数：',
      aiBuggyCode: `# ❌ AI 随手给出的“直觉代码”
# Phi: (1000, 12) 12个相邻重叠的三角形帽函数基
c = (Phi.T @ f) * dx       # 直接逐个做内积当系数
f_hat = Phi @ c            # 结果波形整体鼓胀失真 30%+！`,
      options: [
        'Step 1 度量与正交性失察：帽函数彼此重叠（非正交），直接做内积重复记账，漏解了 Gram 矩阵 G c = b！',
        'Step 3 极点越过了单位圆导致数值发散',
        '采样点 1000 个太少，改成 10000 个直接做内积就准了',
      ],
      answerIdx: 0,
      diagnosis: '大模型最爱把“正交基特权公式 c = ⟨f, φ⟩”无脑套到一切基函数上！只要基之间不垂直（Phi.T @ Phi 不是单位阵），重叠区能量就被算了两遍，必须解正规/Gram 方程 G c = b。',
      expertPrompt: '注意这组帽函数基 Phi 非正交（相邻基支撑重叠）！请勿直接用内积 Phi.T @ f 当系数，必须先组装 Gram 矩阵 G = (Phi.T @ Phi) * dx，再用 np.linalg.solve(G, b) 求解最小 L² 投影系数。',
    },
    codeXray: {
      title: '12 行 NumPy 看穿：正交直接内积 vs 非正交 Gram 投影',
      code: `import numpy as np

x = np.linspace(-np.pi, np.pi, 1024, endpoint=False)
dx = x[1] - x[0]
f = np.sign(np.sin(x))  # 目标方波

# 1) 标准正交傅里叶正弦基：直接做内积一步到位！
ks = np.arange(1, 16, 2)[:, None]
Phi_orth = np.sin(ks * x) / np.sqrt(np.pi)      # 满足 <φ_m, φ_n> = δ_mn
c_orth = (Phi_orth @ f) * dx                    # 内积即最优坐标
f_fourier = Phi_orth.T @ c_orth

# 2) 任意非正交基 B (列向量重叠)：必须过 Gram 账本！
# G = (B.T @ B) * dx;  c_star = np.linalg.solve(G, (B.T @ f) * dx)`,
      takeaway: '第 10 行 (Phi_orth @ f) * dx 就是整章的灵魂：因为正交基满足 Gram 矩阵 G = I，解方程直接退化成一行矩阵乘法！',
    },
  },
  U02: {
    socraticFocus: 'Cauchy–Schwarz 匹配滤波器、最小二乘子空间正交投影与有色噪声预白化',
    clinic: {
      scenario: '工业传感器存在强烈的 50Hz 工频与低频漂移（严重有色噪声），你让 AI 写一段相关检测代码抓微弱脉冲 s：',
      aiBuggyCode: `# ❌ AI 照搬教科书白噪声公式
score = np.correlate(rx_signal, pulse_template, mode='valid')
detected_idx = np.argmax(score)  # 结果每次都误报在低频大漂移波峰上！`,
      options: [
        '模板没有做归一化，除以脉冲能量就能消除误报',
        'Step 1 内积度量失配：噪声协方差 C_n ≠ σ²I（有色噪声），未先做预白化 C_n^{-1/2} 就直接做普通欧氏内积！',
        '应该把 np.correlate 换成循环卷积',
      ],
      answerIdx: 1,
      diagnosis: 'AI 默认天下噪声皆白噪！当低频噪声方差比高频大 100 倍时，普通内积把大量权重浪费在极吵的低频方向。必须先按噪声功率谱 S_n(ω) 做频域白化（除以 S_n），再匹配滤波。',
      expertPrompt: '背景噪声为强低频有色噪声（非白噪声）！请先从纯噪声段估计噪声功率谱 Sn(f)（或协方差矩阵 Cn），在频域执行预白化匹配滤波 R(f)*conj(S(f)) / (Sn(f) + eps)，不要直接用普通时域互相关。',
    },
    codeXray: {
      title: '13 行 NumPy 实现：有色噪声下的预白化匹配滤波器',
      code: `import numpy as np

# rx: 接收信号(N,), s: 补零对齐的已知暗号模板(N,), noise_psd: 噪声功率谱(N,)
R_f = np.fft.rfft(rx)
S_f = np.fft.rfft(s)

# 普通白噪声匹配滤波（遇到低频漂移会翻车）
corr_naive = np.fft.irfft(R_f * np.conj(S_f))

# 预白化最优匹配滤波：相当于把 R_f 和 S_f 同时除以 sqrt(noise_psd) 换公平尺子！
corr_whitened = np.fft.irfft((R_f * np.conj(S_f)) / (noise_psd + 1e-8))
peak_time = np.argmax(np.abs(corr_whitened))`,
      takeaway: '第 11 行分母除以 noise_psd 就是“换度量”：吵的频段话语权折价，安静频段话语权提权，瞬间救活信噪比。',
    },
  },
  U03: {
    socraticFocus: '相似变换换基、实对称正交对角化、耦合振子简正模与亏损矩阵边界',
    clinic: {
      scenario: '你让 AI 分析一个带强非对称耦合的阻尼动力学矩阵 A 的长期与瞬态演化：',
      aiBuggyCode: `# ❌ AI 盲目信任任意非对称矩阵的特征分解
eigvals, P = np.linalg.eig(A)
# AI 直接假设 P 的列向量互相正交，用 P.T 代替 P^{-1} 投影初值：
c0 = P.T @ x0   # 算出的轨迹和真实 scipy.linalg.expm(A*t)@x0 差十万八千里！`,
      options: [
        'Step 1/3 混淆了“实对称正交变换”与“一般相似变换”：非对称阵特征向量不正交（P⁻¹ ≠ Pᵀ），甚至可能近共线病态！',
        '特征值排序没有按从小到大排列',
        '复数特征值必须先取绝对值再算指数',
      ],
      answerIdx: 0,
      diagnosis: '只有实对称/厄米/正规矩阵才享有“特征向量两两垂直（P⁻¹ = Pᴴ）”的贵族待遇！一般非对称矩阵必须解线性方程组求 P⁻¹x₀，若矩阵接近亏损（条件数极大），还应改用 Schur 分解或矩阵指数 expm。',
      expertPrompt: '矩阵 A 非对称且可能接近非正规/亏损！请勿假设特征向量正交（严禁用 P.T 代替求逆），请检查 np.linalg.cond(P) 条件数，并使用 scipy.linalg.expm 或 Schur 分解安全计算状态演化。',
    },
    codeXray: {
      title: '12 行 NumPy：把耦合双弹簧振子一键换基解耦为简正模',
      code: `import numpy as np

k, kc = 4.0, 1.2
K = np.array([[k + kc, -kc], [-kc, k + kc]])  # 原始坐标：非对角有耦合 -kc

# K 实对称 => 特征向量 Q 自动标准正交 (Q.T @ Q = I)！
w2, Q = np.linalg.eigh(K)                     # 本征频率平方: [k, k + 2*kc]
K_diag = Q.T @ K @ Q                          # 换到简正基：瞬间变纯对角阵！

x0 = np.array([1.0, 0.0])                     # 初始只拉开左边小球
modes_0 = Q.T @ x0                            # 投影到同相模 + 反相模
x_t = lambda t: Q @ (modes_0 * np.cos(np.sqrt(w2) * t))  # 各自独立振荡再旋转回原空间`,
      takeaway: 'Q.T @ x0 把纠缠问题翻译进本征基，中间乘 cos(ωt) 互不干扰，最后 Q @ (...) 翻译回肉眼坐标系——所有换基解题全是这三拍！',
    },
  },
  U04: {
    socraticFocus: '平移对易导出卷积、复指数本征基、天线口径角谱与 2D 图像相位谱主导性',
    clinic: {
      scenario: '雷达回波里目标正在高速加速靠近（时变多普勒拉伸），你让 AI 用频域乘法加速系统仿真：',
      aiBuggyCode: `# ❌ AI 把时变多普勒系统硬套 LTI 傅里叶乘法
X_f = np.fft.fft(tx_waveform)
H_f = np.fft.fft(channel_snapshot_t0, n=len(X_f))
rx_f = X_f * H_f   # 彻底漏掉了多普勒产生的新频率展宽！`,
      options: [
        'FFT 点数没有凑够 2 的整数次幂',
        'Step 2 平移对称性已破缺：高速时变信道不再与时间平移算子对易（ℒS_τ ≠ S_τℒ），根本不能写成卷积，傅里叶基不再对角化该系统！',
        '应该把 fft 换成 rfft',
      ],
      answerIdx: 1,
      diagnosis: '卷积定理的命根子是“线性 + 时不变（平移对称）”！一旦系统参数随时间剧烈变化，输入单一正弦波都会裂变出新频率，频域矩阵不再是对角阵，必须用时变核积分或短时分帧/时延-多普勒基。',
      expertPrompt: '该信道存在强时变多普勒效应，打破了 LTI 平移不变假设，不能用全局 FFT 逐点相乘 H(f)X(f) 仿真！请改用时变冲激响应 h(t, τ) 积分或短时平稳分块（STFT / 时延-多普勒域）建模。',
    },
    codeXray: {
      title: '12 行 NumPy 震撼实验：交换两张图像的 2D 幅度谱与相位谱',
      code: `import numpy as np

# img_A (猫), img_B (大楼): 同尺寸二维灰度矩阵
FA = np.fft.fft2(img_A)
FB = np.fft.fft2(img_B)

# 猫的频率能量大小 + 大楼的波峰对齐位置（相位）
F_hybrid = np.abs(FA) * np.exp(1j * np.angle(FB))
img_hybrid = np.real(np.fft.ifft2(F_hybrid))
# 肉眼看 img_hybrid：90% 是大楼的清晰边缘结构！`,
      takeaway: '第 8 行 np.exp(1j * np.angle(FB)) 证明了：决定结构轮廓的是各基函数在何处同相叠加（相位），而不是幅度大小！',
    },
  },
  U05: {
    socraticFocus: '循环移位矩阵、DFT 对角化循环卷积、OFDM 循环前缀 CP 与频偏 ICI 漏水',
    clinic: {
      scenario: '你让 AI 用 FFT 快速计算长度为 64 的信号 x 和长度为 16 的多径信道 h 的真实线性卷积输出：',
      aiBuggyCode: `# ❌ AI 忘了补零（或没加 CP），直接同长度 FFT 相乘
y_wrong = np.fft.ifft(np.fft.fft(x, 64) * np.fft.fft(h, 64))
# 前 15 个采样点全被尾巴绕回来污染了（循环混叠）！`,
      options: [
        'Step 2 混淆线性卷积与循环卷积：64 点 DFT 对角化的是“首尾相接循环移位”，必须补零到 ≥ 64+16−1=79 点（或通信里加 ≥15 点循环前缀 CP）！',
        'ifft 算完后忘记乘以 64',
        '信道 h 必须先做翻转才能用 fft',
      ],
      answerIdx: 0,
      diagnosis: 'DFT 是循环群 ℤ_N 的本征基，天然把第 63 号点的下一步绕回第 0 号点！做离线快速线性卷积必须 zero-pad 到 N+L−1；做无线通信实时接收则靠发射端贴一段 CP 把线性卷积伪装成循环卷积。',
      expertPrompt: '注意 np.fft.fft 直接相乘计算的是循环卷积而非线性卷积！请先将长度 N 和 L 的序列补零（zero-padding）到至少 N + L - 1 点再做 FFT 相乘，避免尾部回绕污染开头数据。',
    },
    codeXray: {
      title: '14 行 NumPy 复现 5G/Wi-Fi OFDM 循环前缀单抽头均衡魔法',
      code: `import numpy as np

N, L_cp = 64, 16
X_syms = np.random.choice([1+1j, 1-1j, -1+1j, -1-1j], size=N)  # 64路 QPSK 符号
x_time = np.fft.ifft(X_syms, norm='ortho')
tx_with_cp = np.concatenate([x_time[-L_cp:], x_time])          # 贴上尾巴当循环前缀 CP！

h = np.array([0.8, -0.35+0.2j, 0.18, -0.09j])                  # 4径无线信道 (长 <= L_cp+1)
rx_full = np.convolve(tx_with_cp, h)                           # 真实空气只认线性卷积
rx_window = rx_full[L_cp : L_cp + N]                           # 扔掉 CP，窗内恰好等价循环卷积！

H_diag = np.fft.fft(h, n=N)                                    # 64个子载波复增益
X_hat = np.fft.fft(rx_window, norm='ortho') / H_diag           # 零矩阵求逆！一行除法完美还原！`,
      takeaway: '第 6 行贴 CP + 第 10 行去 CP，硬生生把带状 Toeplitz 信道掰成了循环阵，让第 13 行用一次除法就解开了 64 个纠缠方程！',
    },
  },
  U06: {
    socraticFocus: '镜像反射群 ℤ₂、奇偶正交分解、DCT 余弦变换消除边界断崖与 JPEG 块压缩',
    clinic: {
      scenario: '你要压缩一段带明显缓慢上升趋势的 128 点传感器温度曲线，AI 给你写了段“FFT 保留前 8 个频点压缩”：',
      aiBuggyCode: `# ❌ AI 对首尾高度差很大的非周期曲线直接截断 FFT
F = np.fft.rfft(temp_curve)
F[8:] = 0
recon = np.fft.irfft(F, n=len(temp_curve))
# 重建曲线在开头和结尾剧烈上下甩尾振铃，边界误差爆表！`,
      options: [
        '保留 8 个频点太多了，只留 2 个频点就不会甩尾',
        'Step 2 边界延拓失配：曲线首尾高度不等，FFT 隐含“周期硬拼接”制造了人造悬崖！应改用镜像偶延拓的 DCT-II（scipy.fft.dct）！',
        '温度数据必须先取对数才能做傅里叶变换',
      ],
      answerIdx: 1,
      diagnosis: '一段从 20°C 爬到 80°C 的平滑曲线，在 FFT 眼里却是“每 128 点从 80°C 垂直摔回 20°C 的锯齿断崖”，大量高频能量全浪费在拼这道假悬崖上！换成照镜子折返的 DCT，8 个系数就能贴得严丝合缝。',
      expertPrompt: '该有限长信号首尾数值不相等（非周期平滑趋势），直接截断 FFT 会因周期延拓边界跳变产生严重端点振铃！请改用镜像偶延拓的 Type-II DCT (scipy.fft.dct(..., norm="ortho")) 进行稀疏压缩。',
    },
    codeXray: {
      title: '12 行 Python 对比：同一条斜坡曲线，DCT 比 DFT 省多少高频？',
      code: `import numpy as np

N = 64
t = np.linspace(0, 1, N)
f = 0.2 + 1.5 * t + 0.3 * np.cos(2 * np.pi * t)  # 左低右高的平滑非周期曲线

# 方法 A: 直接 DFT (隐含首尾硬焊断崖) -> 前 5 项误差依然很大
F = np.fft.rfft(f); F[5:] = 0
err_dft = np.linalg.norm(f - np.fft.irfft(F, n=N))

# 方法 B: 镜像偶延拓 [f, f[::-1]] 构造 DCT 等价平滑周期 -> 前 5 项误差骤降 10 倍！
f_mirror = np.concatenate([f, f[::-1]])
Fm = np.fft.rfft(f_mirror); Fm[5:] = 0
err_dct = np.linalg.norm(f - np.fft.irfft(Fm, n=2*N)[:N])`,
      takeaway: '第 12 行 np.concatenate([f, f[::-1]]) 一句照镜子，彻底消灭了首尾高度差断崖——这就是 JPEG 钟情 DCT 的全部秘密！',
    },
  },
  U07: {
    socraticFocus: '圆周 S¹ 整数波数、三维旋转群 SO(3) 非阿贝尔简并 2l+1、球谐基与三维等变网络',
    clinic: {
      scenario: '你要训练一个预测小分子势能的神经网络（分子在空间任意旋转，势能必须严格不变），AI 让你直接喂原子三维直角坐标：',
      aiBuggyCode: `# ❌ AI 把分子原子的 (x, y, z) 坐标直接展平塞进普通 MLP
coords_flat = atom_xyz.reshape(batch_size, -1)  # [B, 3*N_atoms]
energy_pred = mlp(coords_flat)
# 训练完把同一个水分子在空间旋转 45°，预测出的化学能居然剧烈跳变！`,
      options: [
        'MLP 隐藏层神经元不够多，加到 4096 维旋转就自动不变了',
        'Step 2 忽视三维旋转群 SO(3) 对称性：普通 MLP 权重绑死在固定 x/y/z 轴上；应改用距离/夹角不变量或基于球谐函数 Y_l^m 的 E(3) 等变图网络！',
        '把激活函数从 ReLU 换成 Sigmoid 就能保证旋转不变',
      ],
      answerIdx: 1,
      diagnosis: '分子在宇宙里转个身，物理能量一分钱不变，但 (x,y,z) 数字全变了！用普通 MLP 等于逼它靠十万倍旋转数据增强死记硬背几何学；直接用原子间距 + 球谐张量积（如 SchNet / PaiNN / e3nn），1% 的数据就能做到数学级精确旋转不变！',
      expertPrompt: '分子势能满足严格的三维平移与 SO(3) 旋转不变性！严禁把绝对直角坐标 (x,y,z) 直接展平输入普通 MLP；请基于成对距离 r_ij 与相对方向向量的球谐展开 Y_l^m 构建 E(3)/SE(3) 不变或等变消息传递层。',
    },
    codeXray: {
      title: '12 行 NumPy 验证：球面同阶 l 的 2l+1 朵球谐花瓣在旋转下封闭守恒',
      code: `import numpy as np

# 取 l=1 的 3 个实球谐方向基 (对应化学 px, py, pz 轨道 / 偶极天线三轴):
# 在单位球面上采样方向向量 u = (sinθ cosφ, sinθ sinφ, cosθ)
def real_sh_l1(u):  # u shape: (..., 3) -> 返回 2l+1 = 3 个基函数值
    return np.sqrt(3 / (4 * np.pi)) * u

# 任取一个 3D 正交旋转矩阵 R ∈ SO(3)，旋转空间点 u -> R @ u:
# Y_1(R u) = R @ Y_1(u) —— 只在 l=1 这 3 个模式内部线性组合，绝不串到 l=0 或 l=2！
# 且总角向能量 sum_m |Y_1^m(u)|^2 = 3/(4π) 在球面任意方向恒为常数（Unsöld 定理）！`,
      takeaway: '最后一行 Unsöld 定理顺手解释了为什么填满同一层 2l+1 个电子轨道的原子（如稀有气体）电子云永远是完美正球形！',
    },
  },
  U08: {
    socraticFocus: '有界空间边界条件导出离散谱、波导截止频率、量子势阱能级与开放边界复频准正规模',
    clinic: {
      scenario: '你要用有限差分矩阵求一维两端固定琴弦（ψ(0)=ψ(L)=0）的固有振动模态，AI 写了如下离散拉普拉斯矩阵：',
      aiBuggyCode: `# ❌ AI 构造二阶差分矩阵时把首尾两个端点循环连起来了
L_mat = (2*np.eye(N) - np.roll(np.eye(N), 1, 0) - np.roll(np.eye(N), -1, 0)) / dx**2
eigvals, modes = np.linalg.eigh(L_mat)
# 算出了 λ=0 的常数平移模，且所有非零频率全都成对简并，和两端按死的弦完全对不上！`,
      options: [
        'np.linalg.eigh 不能求对称矩阵特征值',
        'Step 3 边界条件装错：np.roll 构造的是“无边界闭合圆环（周期边界）”，而两端固定弦是 Dirichlet 零边界（应砍掉环首尾回绕连边）！',
        'dx 应该取负数',
      ],
      answerIdx: 1,
      diagnosis: '微分方程一模一样（都是 −ψ″ = λψ），但“边界怎么封口”直接决定了谱的长相！周期环有平移对称所以简并且含零模；Dirichlet 硬墙掐断了回绕，只留纯正弦驻波 sin(nπx/L)，零模被彻底禁绝（量子零点能 E₁ > 0 的根源！）。',
      expertPrompt: '注意本问题边界条件为两端固定 Dirichlet 零边界 ψ(0)=ψ(L)=0，而非周期边界！请勿使用 np.roll 回绕首尾元素，应仅对内部网格点构造严格三对角对称矩阵（无右上/左下角耦合项）再调用 eigh。',
    },
    codeXray: {
      title: '11 行 NumPy：十行代码同时算出吉他泛音、波导截止波数与量子势阱能级',
      code: `import numpy as np

L, N = 1.0, 80
dx = L / (N + 1)  # 仅对内部 N 个自由活动点建网格（两端墙壁固定为 0）

# 内部点三对角二阶负差分算子 -d²/dx²（天然实对称正定自伴矩阵！）
main_diag = np.full(N, 2.0 / dx**2)
off_diag  = np.full(N - 1, -1.0 / dx**2)
H = np.diag(main_diag) + np.diag(off_diag, 1) + np.diag(off_diag, -1)

eigvals, modes = np.linalg.eigh(H)  # 前4个特征值精准逼近 (π/L)², (2π/L)², (3π/L)², (4π/L)²！`,
      takeaway: '同一个三对角矩阵 H：乘上弦张力就是吉他泛音，放进麦克斯韦就是波导截止频率，乘上 ℏ²/(2m) 就是薛定谔量子能级！',
    },
  },
  U09: {
    socraticFocus: '复平面极点与单位圆稳定性、Q 值、FDTD CFL 条件、RNN/SSM 谱半径与非正规伪谱瞬态暴涨',
    clinic: {
      scenario: '师弟设计了一个两级高增益反馈放大/控制状态矩阵 A，AI 帮他做完稳定性体检后拍胸脯打包票：',
      aiBuggyCode: `# ❌ AI 只查了特征值实部就宣布“系统绝对安全、绝不会过载烧毁”
A = np.array([[-0.15, 40.0], [0.0, -0.15]])
eigs = np.linalg.eigvals(A)
assert np.all(np.real(eigs) < 0), "所有极点都在左半平面，全程单调衰减绝对不爆！"
# 结果一上电，微弱干扰在 t=6.7s 时把电压顶爆了 98 倍，当场烧穿芯片！`,
      options: [
        'np.linalg.eigvals 算错了上三角矩阵的特征值',
        'Step 3 漏查非正规矩阵伪谱效应：AᵀA ≠ AAᵀ（强剪切亏损/非正规），特征值只管 t→∞ 最终归零，根本管不住半路 t·e^{-0.15t} 的百倍瞬态能量暴涨！',
        '采样步长太大导致了混叠',
      ],
      answerIdx: 1,
      diagnosis: '这是控制系统和流体力学里最隐蔽的杀手！当矩阵严重非正规（右上角有巨大单向耦合 40.0）时，特征向量几乎重叠。判断短期会不会过载烧芯片，除了看特征值实部，还必须查数值横坐标 ω(A) = max eig((A+Aᴴ)/2) 是否大于 0！',
      expertPrompt: '请勿仅凭 Re(eig(A)) < 0 就断定系统无瞬态过载风险！请同时检查矩阵的非正规度与对称部最大特征值 max(eigvalsh((A + A.T)/2))：若大于 0，必须仿真瞬态最大能量放大倍数 max_t ||expm(A*t)||_2。',
    },
    codeXray: {
      title: '11 行 NumPy 亲测：所有特征值均为 −0.15，能量却半路暴涨近百倍！',
      code: `import numpy as np

A = np.array([[-0.15, 40.0],
              [ 0.00, -0.15]])     # 两个特征值全为 -0.15 < 0（左半平面）

# 精确解析矩阵指数 exp(A*t) = e^{-0.15 t} * [[1, 40*t], [0, 1]]
ts = np.linspace(0, 40, 200)
gains = [np.linalg.norm(np.exp(-0.15*t) * np.array([[1.0, 40.0*t], [0.0, 1.0]]), 2) for t in ts]

print("渐近终点增益:", gains[-1])   # -> 0.40 (最终确实衰减)
print("半路峰值放大:", max(gains))  # -> 98.1 倍！(在 t ≈ 1/0.15 = 6.67s 处达到恐怖峰值)`,
      takeaway: '对称部 (A+A.T)/2 的最大特征值是 +19.85 > 0——这一眼就能提前揪出“先暴涨 98 倍再衰减”的非正规伪谱陷阱！',
    },
  },
  U10: {
    socraticFocus: '奇异值分解 SVD 双正交基、Eckart–Young 最优低秩逼近、PCA 中心化、MIMO 与大模型 LoRA',
    clinic: {
      scenario: '你有一组各特征均值不在零点的高维实验测量数据 X (形状 N×D)，让 AI 用 SVD 做 PCA 提取第一主成分方向：',
      aiBuggyCode: `# ❌ AI 忘了减均值中心化，直接对原始非零均值矩阵做 SVD！
U, S, Vt = np.linalg.svd(X, full_matrices=False)
pc1_direction = Vt[0]
# 结果算出的“第一主成分”根本不是数据散布拉长的方向，而是直勾勾指着数据团的平均重心！`,
      options: [
        'PCA 应该取左奇异向量 U[:, 0] 而不是 Vt[0]',
        'Step 1/3 忘了原点中心化：未先减去列均值 X_c = X - X.mean(axis=0)，导致第一奇异值全被“整体偏移均值向量”霸占！',
        '必须先把矩阵转置才能做 SVD',
      ],
      answerIdx: 1,
      diagnosis: 'SVD 忠实地找“离坐标原点能量最大的方向”！如果数据团悬浮在 (1000, 1000) 附近没挪回原点，第一奇异向量 Vt[0] 99.9% 只是在指向 (1000, 1000) 这个直流均值偏置，真正反映数据起伏方差的主轴被挤到了第二位以后！',
      expertPrompt: '用 SVD 实现 PCA 提取主成分前，必须先对特征列做零均值中心化 X_centered = X - X.mean(axis=0, keepdims=True)（若各特征量纲不同还需除以标准差），再对 X_centered 做经济型 SVD！',
    },
    codeXray: {
      title: '12 行 NumPy 看懂：SVD 低秩压缩与大模型 LoRA 省显存同构',
      code: `import numpy as np

# 假设 ΔW 是大模型微调时的权重变化矩阵 (4096 × 4096 = 1677万参数)
d, r = 512, 8
U, S, Vt = np.linalg.svd(delta_W, full_matrices=False)

# Eckart-Young 最优秩 r=8 逼近：砍掉微小的尾部奇异值
B = U[:, :r] * np.sqrt(S[:r])          # 仅 512 × 8
A = np.sqrt(S[:r])[:, None] * Vt[:r]   # 仅 8 × 512
delta_W_lora = B @ A                   # 参数量从 262,144 暴降到 8,192 (仅 3.1%)！
rel_err = np.linalg.norm(delta_W - delta_W_lora, 'fro') / np.linalg.norm(delta_W, 'fro')`,
      takeaway: '只要奇异值谱 S 掉得够快（存在低秩台阶），B @ A 用 3% 的存储就能锁住 99% 的矩阵动作——LoRA 和图像 SVD 压缩是同一个定理！',
    },
  },
  U11: {
    socraticFocus: 'Nyquist 采样定理、泊松求和频谱延拓、sinc 正交插值基、抗混叠滤波与相控阵栅瓣',
    clinic: {
      scenario: '你要把一段采样率 48kHz 的录音降采样 4 倍变成 12kHz（里面含有 10kHz 的高频金属擦音），AI 写了最省事的一行代码：',
      aiBuggyCode: `# ❌ AI 不做抗混叠低通滤波，直接每隔 4 个点抽 1 个点！
audio_12k = audio_48k[::4]
# 播放时原本清脆的 10kHz 金属声变成了刺耳怪异的 2kHz 假低音，且再也滤不掉！`,
      options: [
        '应该取 audio_48k[1::4] 从第 2 个点开始抽',
        'Step 4 违反采样带限前提：12kHz 采样的 Nyquist 上限是 6kHz；未在抽取前滤除 >6kHz 成分，导致 10kHz 折叠伪装成 |12−10|=2kHz 不可逆混叠！',
        '降采样后乘以 4 就能恢复原音',
      ],
      answerIdx: 1,
      diagnosis: '先抽取再滤波，神仙难救！一旦 `::4` 抽完，10kHz 和真 2kHz 已经彻底融进同一组采样数字里了。正确姿势永远是“先过 6kHz 抗混叠低通滤波器砍掉超标高频，再下采样”（如 `scipy.signal.resample_poly`）。',
      expertPrompt: '对信号做 M 倍降采样时严禁直接切片 x[::M]！必须在抽取前先施加截止频率 ≤ fs/(2M) 的抗混叠低通滤波器（请直接使用 scipy.signal.decimate 或 scipy.signal.resample_poly）。',
    },
    codeXray: {
      title: '11 行 NumPy：亲手用移位 sinc 正交基从离散采样点完美重建连续曲线',
      code: `import numpy as np

fs = 10.0                                     # 采样率 10 Hz (Nyquist 上限 5 Hz)
n = np.arange(-15, 16)
t_samples = n / fs
x_samples = np.cos(2*np.pi*2.0*t_samples) + 0.5*np.sin(2*np.pi*3.5*t_samples)  # 最高 3.5Hz < 5Hz

t_fine = np.linspace(-1.0, 1.0, 1000)[:, None]
# 每个采样点 x[n] 直接作为系数，乘以对应的移位 sinc 正交基 (np.sinc(u) 定义为 sin(πu)/(πu))！
Sinc_basis = np.sinc(fs * (t_fine - t_samples[None, :]))
x_reconstructed = Sinc_basis @ x_samples      # 连续曲线误差 < 1e-3！`,
      takeaway: '第 10–11 行没有任何解方程——因为移位 sinc 族天生标准正交，采样值 x_samples 本身就是这组基下的展开坐标！',
    },
  },
  U12: {
    socraticFocus: '加权余量法统一框架、Galerkin 最佳能量逼近、局部帽函数稀疏刚度矩阵与 FDTD 数值色散',
    clinic: {
      scenario: '你要用一维有限元（100,000 个网格节点的局部帽函数）求解静电势泊松方程，AI 给你写了组装与求解代码：',
      aiBuggyCode: `# ❌ AI 用稠密二维数组存 100,000 × 100,000 的有限元刚度矩阵！
N = 100_000
K_dense = np.zeros((N, N), dtype=np.float64)   # 瞬间申请 80 GB 内存直接 OOM 崩溃！
# 然后还试图调 np.linalg.inv(K_dense) @ b ...`,
      options: [
        '应该把 float64 换成 complex128',
        'Step 1/4 暴殄局部基的紧支稀疏红利：帽函数仅与左右邻居重叠，矩阵 99.997% 全是 0！应用 scipy.sparse 三对角/CSR 格式 + spsolve，且绝不显式求逆 inv()！',
        '有限元最多只能算 100 个节点',
      ],
      answerIdx: 1,
      diagnosis: '我们放弃全局正交基、忍受非正交帽函数，图的就是它组装出的刚度矩阵是极度稀疏的三对角/带状阵（10 万阶只需存 30 万个浮点数 ≈ 2.4 MB，求解不到 0.05 秒）！开 80GB 稠密阵再求满阵逆，把局部基最大的看家本领全扔进垃圾桶了。',
      expertPrompt: '有限元局部基刚度矩阵具有极高的带状稀疏性！严禁创建 N×N 稠密 numpy 数组或调用 np.linalg.inv；请使用 scipy.sparse.diags / csr_matrix 组装，并用 scipy.sparse.linalg.spsolve 线性复杂度求解。',
    },
    codeXray: {
      title: '12 行 SciPy/NumPy：用三对角稀疏 Galerkin 有限元秒解 10 万网格泊松方程',
      code: `import numpy as np

# 求解 -u''(x) = f(x), u(0)=u(1)=0，使用局部帽函数基 φ_i(x)
N = 5000
h = 1.0 / (N + 1)
x = np.linspace(h, 1.0 - h, N)
b = h * np.sin(np.pi * x)          # 右端投影项 b_i = <f, φ_i> ≈ h * f(x_i)

# 相邻帽函数导数内积组装出超简洁的三对角刚度矩阵 A_ij = <φ'_j, φ'_i>:
# 用 Thomas 追赶法 / 带状求解只需 O(N) 时间，无需存 N×N 零元素！
A_band = (2*np.eye(N) - np.eye(N, k=1) - np.eye(N, k=-1)) / h  # 大规模时换 scipy.sparse.diags
u_fem = np.linalg.solve(A_band, b) # 与真解 sin(πx)/π² 最大误差 < 1e-7！`,
      takeaway: '为什么只有主对角线和紧挨着的两条副对角线有数？因为第 i 顶小帐篷和第 i+2 顶小帐篷压根不挨着，内积严格为 0！',
    },
  },
  U13: {
    socraticFocus: '2WT 自由度谱台阶、DPSS 长球波函数、MIMO 注水功率分配与不适定反问题 Tikhonov/维纳正则化',
    clinic: {
      scenario: '相机运动模糊核为 h，拍到的带轻微底噪模糊图像为 y，你让 AI 写频域反卷积复原清晰原图：',
      aiBuggyCode: `# ❌ AI 写了“精确数学逆滤波”
Y = np.fft.fft2(y_blur_noisy)
H = np.fft.fft2(psf_kernel, s=y_blur_noisy.shape)
x_restored = np.real(np.fft.ifft2(Y / (H + 1e-15)))  # 出来全是五颜六色的刺眼噪声雪花！`,
      options: [
        '1e-15 还是太大了，改成 0 就能看清原图',
        'Step 4 强闯自由度谱台阶禁区：模糊核 H 在高频有大量趋近 0 的盲区（信噪比 ≪ 1），直接硬除把高频底噪放大了上亿倍！必须用维纳/Tikhonov 正则化阻尼！',
        '应该用 fft 而不是 fft2',
      ],
      answerIdx: 1,
      diagnosis: '模糊是平滑积分算子，它的奇异值/频率响应在越过有效自由度台阶后会断崖跌向 0。台阶之外信息早已被底噪淹没，硬除 H 等于专挑全是噪声的废墟狂开百万倍功放！把 `1/H` 换成维纳滤波 `conj(H) / (|H|² + λ)` 立刻药到病除。',
      expertPrompt: '图像反卷积是典型的不适定反问题（模糊核高频响应趋近 0）！严禁做直接逆滤波 Y / H；请改用维纳滤波 / Tikhonov 正则化：conj(H) * Y / (np.abs(H)**2 + lam)，并提供合理的噪信比阻尼超参 lam（如 1e-2）。',
    },
    codeXray: {
      title: '11 行 NumPy 对比：直接逆滤波雪花爆炸 vs 维纳/Tikhonov 正则化清晰复原',
      code: `import numpy as np

# y: 带微弱噪声的模糊信号, H: 模糊算子的频域响应
Y = np.fft.rfft(y)

# ❌ 莽撞逆滤波：在 |H| ≈ 1e-4 的高频盲区，噪声被狂放大 10,000 倍！
x_explode = np.fft.irfft(Y / (H + 1e-12))

# ✅ Tikhonov / 维纳软门限：|H| >> √λ 时正常求逆，|H| << √λ 时温柔压向 0 不碰噪声！
lam = 0.015
x_clean = np.fft.irfft((np.conj(H) / (np.abs(H)**2 + lam)) * Y)`,
      takeaway: '看透分式 conj(H)/(|H|² + λ)：它就是一位聪明的守门员——只放谱台阶以内的真自由度进门，把台阶外的纯噪声礼貌劝退！',
    },
  },
  U14: {
    socraticFocus: '海森堡时宽带宽积下界、高斯/Gabor 最优原子、Woodward 模糊体积守恒、加窗旁瓣权衡与 Chu 极限',
    clinic: {
      scenario: '你要在一颗强干扰雷达回波（0 dB）旁边不远处的频点，检测一架隐身小无人机微弱回波（−35 dB），AI 直接做了裸 FFT：',
      aiBuggyCode: `# ❌ AI 对有限截断数据直接裸做矩形窗 FFT
spec_db = 20 * np.log10(np.abs(np.fft.rfft(radar_echo)) + 1e-12)
# 强干扰非整周期截断洒出的 -13 dB 高旁瓣铺满全场，把 -35 dB 的真无人机盖得严严实实！`,
      options: [
        '在时域把信号整体乘以 1000 就能让无人机露出来',
        'Step 4 忽视时频窗权衡：裸截断等价于硬矩形窗（第一旁瓣高达 −13 dB）！必须用略微展宽主瓣的代价换取 Hann / Blackman 窗（旁瓣压低至 −32 ~ −58 dB）！',
        '把对数底数从 log10 换成自然对数 ln',
      ],
      answerIdx: 1,
      diagnosis: '这就是 M6 守恒与腾挪的活教材！矩形窗主瓣最窄，但代价是边缘一刀切洒出 −13dB 的漫天旁瓣；乘上两端平滑归零的汉宁窗/Blackman 窗，虽然主瓣稍微胖了半格，但旁瓣瞬间暴降 40+ dB，躲在暗处的微弱目标立刻水落石出！',
      expertPrompt: '接收信号存在强弱悬殊（动态范围 >35 dB）的邻频目标！严禁直接裸做矩形窗 FFT（第一旁瓣仅 -13 dB 会淹没弱目标）；请先乘以 Blackman 或 Hann 窗函数并进行相干增益归一化后再做谱峰检测。',
    },
    codeXray: {
      title: '12 行 NumPy 实测：加一行 Blackman 窗，揪出被矩形窗旁瓣淹没的 −45dB 隐身弱信号',
      code: `import numpy as np

N = 256
n = np.arange(N)
# 强干扰在 k=30.4 (非整数周期，必触发泄漏)，微弱目标在 k=42.0 (幅度仅 0.005 ≈ -46 dB)
x = 1.0 * np.cos(2*np.pi*30.4*n/N) + 0.005 * np.cos(2*np.pi*42.0*n/N)

spec_rect = np.abs(np.fft.rfft(x)) / (N / 2)                    # 矩形窗：k=42 处旁瓣底噪高达 0.025 (弱目标彻底阵亡)
win = np.blackman(N)
spec_blk  = np.abs(np.fft.rfft(x * win)) / (np.sum(win) / 2)    # Blackman窗：k=42 处干净露出 0.005 尖峰！`,
      takeaway: '第 8–10 行就是“用一点主瓣宽度预算，买回 45 dB 的旁瓣清净度”——在守恒天花板底下把资源挪到刀刃上！',
    },
  },
  U15: {
    socraticFocus: '多分辨分析小波变焦、瞬态冲击稀疏检测、Walsh–Hadamard 有限群正交基、CDMA 与量子 Hadamard 门',
    clinic: {
      scenario: '心电图/轴承振动信号里既有平稳背景波，又有毫秒级的尖锐异常毛刺，你让 AI 滤掉高斯白噪同时完整保留异常尖刺高度：',
      aiBuggyCode: `# ❌ AI 用全局傅里叶硬切掉高频（理想低通滤波）来去噪
F = np.fft.rfft(noisy_ecg)
F[cutoff_bin:] = 0
clean_ecg = np.fft.irfft(F)  # 白噪声是变小了，但关键的病理 R 波尖刺也被削矮磨平了 45%！`,
      options: [
        '把截止频率调得更低一点，尖刺就能变高',
        'Step 5 基函数失配（触发红灯 1）：瞬态尖刺在傅里叶域铺满所有高频，一刀切低通必毁掉尖刺！应切换到多尺度小波基做软阈值收缩（Wavelet Shrinkage）！',
        '改用滑动平均滤波求均值就能保住尖刺',
      ],
      answerIdx: 1,
      diagnosis: '平滑噪声和尖锐毛刺在“全局频域”里全挤在高频段，傅里叶根本分不清谁是噪声谁是病灶尖峰！但在**小波基**下，白噪声均匀摊成一地矮草（小系数），而瞬态尖峰集中在极少数几根参天大柱（大系数）上——卡个软阈值砍掉矮草，既灭了噪又 95%+ 保住尖刺高度！',
      expertPrompt: '该信号包含关键的短时瞬态冲击尖峰（如心电 R 波 / 轴承裂纹脉冲），严禁使用全局傅里叶低通或滑动平均去噪（会严重削平峰值并产生振铃）！请改用离散小波变换（DWT）在细节层执行 Donoho 软阈值去噪后再逆小波重构。',
    },
    codeXray: {
      title: '14 行纯 NumPy 手写多级 Haar 小波软阈值去噪（零第三方库依赖！）',
      code: `import numpy as np

def haar_denoise_1d(x, thresh=0.25):
    # 1级正交 Haar 分解：相邻点算粗平均 a 与细突变细节 d（能量严格守恒！）
    a = (x[0::2] + x[1::2]) / np.sqrt(2)
    d = (x[0::2] - x[1::2]) / np.sqrt(2)
    # 软阈值：细碎背景噪声 |d| < thresh 直接拍零，真瞬态尖峰大系数稳稳留住！
    d_shrunk = np.sign(d) * np.maximum(0.0, np.abs(d) - thresh)
    # 精确正交逆变换还原
    out = np.empty_like(x)
    out[0::2] = (a + d_shrunk) / np.sqrt(2)
    out[1::2] = (a - d_shrunk) / np.sqrt(2)
    return out`,
      takeaway: '看第 5–8 行：平滑区相邻两点差不多，d 天然接近 0；只有撞上瞬态悬崖那一刻 d 猛地窜高越过阈值——所以小波天生就是瞬态猎手！',
    },
  },
  U16: {
    socraticFocus: '非线性升维、核技巧 RKHS、表示定理、Bochner 随机傅里叶特征 RFF 与偏差–方差/维数灾难',
    clinic: {
      scenario: '你有 N = 200,000 条中等维度（d = 24）工业传感器非线性分类样本，AI 直接给你调了精确高斯核矩阵岭回归：',
      aiBuggyCode: `# ❌ AI 试图显式构造 200,000 × 200,000 的精确 RBF 核矩阵并求逆！
K = np.exp(-gamma * cdist(X_train, X_train, 'sqeuclidean'))  # 需 320 GB 内存当场爆掉！
alpha = np.linalg.solve(K + lam * np.eye(len(X_train)), y_train)`,
      options: [
        '把 gamma 设成 0 就不会爆内存了',
        'Step 4/5 忽视核矩阵 O(N²) 内存与 O(N³) 算力爆炸：样本量 N=20万 >> D 时，应用 Bochner 随机傅里叶特征（RFF，如 D=1024 维余弦基）转回线性复杂度求解！',
        '必须换成 100 阶多项式显式展开（24¹⁰⁰ 维）',
      ],
      answerIdx: 1,
      diagnosis: '表示定理把维度灾难转嫁成了样本量 N×N 核矩阵！当 N 上十万时精确核矩阵必死无疑；利用本讲证明的 Bochner 定理抽样 D=1000 个随机余弦特征 Z(X)，只需解 1000×1000 的小线性方程，内存从 320GB 降到几十 MB！',
      expertPrompt: '样本量 N=200,000 极大，严禁构造 N×N 精确 RBF 核矩阵（会导致 O(N²) 内存 OOM）！请使用 Bochner 随机傅里叶特征（RFF: Z = sqrt(2/D)*cos(X @ W + b)，D=1024）逼近高斯核，在显式 D 维特征空间用岭回归 O(N D²) 高效求解。',
    },
    codeXray: {
      title: '12 行 NumPy 实现 Bochner 随机傅里叶特征（RFF）：十几行代码平替百万样本核 SVM',
      code: `import numpy as np

# X: (N, d) 大规模非线性数据，目标逼近 RBF 高斯核 k(x,y) = exp(-gamma * ||x-y||²)
N, d = X.shape
D, gamma, lam = 512, 2.0, 1e-2

# 按高斯谱分布采样 D 个随机频率方向 W 与均匀随机初相 b:
W = np.random.normal(0, np.sqrt(2 * gamma), size=(d, D))
b = np.random.uniform(0, 2 * np.pi, size=(1, D))
Z = np.sqrt(2.0 / D) * np.cos(X @ W + b)        # Z @ Z.T 的期望精确等于 N×N 高斯核矩阵 K！

# 只解 D×D (512×512) 线性正规方程，彻底绕开 N×N 大核矩阵！
w_rff = np.linalg.solve(Z.T @ Z + lam * np.eye(D), Z.T @ y)`,
      takeaway: '第 10 行 cos(X @ W + b) 把傅里叶变换和机器学习核方法焊在了一起：高斯核其实就是无穷多随机频率余弦基的加权内积！',
    },
  },
  U17: {
    socraticFocus: '神经网络可学习岭函数基、频率原则（谱偏差 Spectral Bias）与 NeRF 傅里叶位置编码破局',
    clinic: {
      scenario: '你要训练一个坐标网络（隐式神经表示 INR / 2D NeRF）记住一张高清纹理照片 `RGB = f(x, y)`，AI 写了标准 4 层 MLP：',
      aiBuggyCode: `# ❌ AI 把归一化像素坐标 (x, y) ∈ [-1, 1]² 直接喂进 ReLU MLP
model = nn.Sequential(nn.Linear(2, 256), nn.ReLU(), nn.Linear(256, 256), nn.ReLU(), nn.Linear(256, 3))
pred_rgb = model(xy_coords)  # 训练 5000 轮，出来的照片依然像高度近视眼摘了眼镜一样糊成色块！`,
      options: [
        '学习率设得太小，改成 100.0 就能清晰',
        'Step 5 撞上神经网络“频率原则（谱偏差）”红灯：低维光滑激活 MLP 的神经正切核高频本征值极小，学不动高频细纹理！必须在输入门口先套多倍频 sin/cos 傅里叶特征编码！',
        '输出层 3 个通道太少，应该改成 300 个通道',
      ],
      answerIdx: 1,
      diagnosis: '直接把平滑的 (x, y) 喂进 ReLU MLP，每个神经元只是一道平缓折线，高频梯度正负抵消慢如蜗牛！在第一层前加一行 `[sin(2^k π x), cos(2^k π x)]` 傅里叶特征预嵌入（先把高频基积木递到网络手边），1000 轮就纤毫毕现！',
      expertPrompt: '低维连续坐标 MLP 直接拟合高频图像/物理场会严重受困于谱偏差（Spectral Bias）导致结果发糊！请在输入层前添加多尺度傅里叶特征位置编码 γ(x) = [sin(2^k π x), cos(2^k π x)] (k=0..L-1) 或采用 SIREN 周期正弦激活。',
    },
    codeXray: {
      title: '13 行 PyTorch：一行傅里叶特征编码瞬间治好坐标 MLP 的“高频近视眼”',
      code: `import torch, torch.nn as nn

def fourier_encode(xy: torch.Tensor, num_bands: int = 8) -> torch.Tensor:
    # xy: (B, 2) 原始平滑坐标 -> 展开成多倍频正余弦高频基积木！
    freqs = (2.0 ** torch.arange(num_bands, device=xy.device)) * torch.pi  # [π, 2π, ..., 128π]
    angles = xy.unsqueeze(-1) * freqs                                      # (B, 2, L)
    return torch.cat([xy, torch.sin(angles).flatten(1), torch.cos(angles).flatten(1)], dim=-1)

# 门口戴上傅里叶高频眼镜后，普通浅层 MLP 就能秒学高清建筑窗格与胡须细节！
net = nn.Sequential(nn.Linear(2 + 2 * 2 * 8, 128), nn.ReLU(), nn.Linear(128, 3))`,
      takeaway: '这就是“固定高频傅里叶基（U04）+ 可学习组合网络（U17）”的黄金联手——也是 NeRF 开创三维神经渲染时代的临门一脚！',
    },
  },
  U18: {
    socraticFocus: '对称群决定 AI 架构（CNN 平移等变、GNN 图拉普拉斯谱基、Transformer 置换对称与 RoPE 复旋转）',
    clinic: {
      scenario: '师兄让你写一个用自注意力（Self-Attention）识别一维心电波形时序先后因果异常的模型，AI 写了纯注意力 + 全局平均池化：',
      aiBuggyCode: `# ❌ AI 既没加位置编码，最后还用 Global Average Pooling 把时间维拍扁求平均！
attn_out, _ = self.mha(x_tokens, x_tokens, x_tokens)  # 无位置编码！
feat = attn_out.mean(dim=1)                           # 全局平均池化！
logits = self.classifier(feat)                        # 把心电图倒着放进去，输出概率一模一样！`,
      options: [
        'MultiheadAttention 的头数必须设成奇数才能区分先后顺序',
        'Step 2/5 对称性双重滥用：无位置编码的 Attention + 全局平均池化对“任意打乱时间顺序”严格置换不变！模型在数学上彻底瞎了时间先后眼，必须注入 RoPE/位置编码并保留时序结构！',
        '把 mean(dim=1) 换成 sum(dim=1) 就能区分先后顺序了',
      ],
      answerIdx: 1,
      diagnosis: '对称性不是越多越好！当业务靠“先 A 后 B 还是先 B 后 A”判生死时，全置换不变架构等于自废武功（把一句话剪碎摇匀再看）。必须用 RoPE 复指数旋转打破任意置换对称，只保留“相对时间间隔 m−n”平移对称！',
      expertPrompt: '注意不带位置编码的 Self-Attention 加上 mean/sum 池化对序列排列是完全置换不变的，会彻底丢失时间先后与因果顺序！请为 Q/K 注入 RoPE 旋转位置编码，并使用因果掩码（Causal Mask）或步幅下采样保留时序先后结构。',
    },
    codeXray: {
      title: '13 行 PyTorch 手写大模型核心 RoPE（旋转位置编码）：复指数保内积只认词距 m−n',
      code: `import torch

def apply_rope(q: torch.Tensor, k: torch.Tensor):
    # q, k: (B, L, D) 偶维度两两配成复数 z = x + j*y，第 m 个位置乘旋转因子 e^{j m θ}!
    L, D = q.shape[1], q.shape[2]
    theta = 1.0 / (10000 ** (torch.arange(0, D, 2, device=q.device).float() / D))
    angles = torch.outer(torch.arange(L, device=q.device).float(), theta)  # (L, D/2): m * θ_i
    rot = torch.polar(torch.ones_like(angles), angles).unsqueeze(0)        # e^{j m θ_i}

    q_rot = torch.view_as_real(torch.view_as_complex(q.reshape(-1, L, D//2, 2)) * rot).flatten(2)
    k_rot = torch.view_as_real(torch.view_as_complex(k.reshape(-1, L, D//2, 2)) * rot).flatten(2)
    return q_rot, k_rot  # 此时 <q_rot[m], k_rot[n]> 严格只依赖相对距离 (m - n)！`,
      takeaway: '第 8–11 行就是 U04 复指数平移相移性质在百亿参数大模型里的原版投胎：位置变角度，点积自动抵消绝对位置，只留角度差 (m−n)θ！',
    },
  },
  U19: {
    socraticFocus: 'L¹ 菱形稀疏压缩感知、PINN 配点加权余量法与 FNO 傅里叶神经算子跨分辨率学习',
    clinic: {
      scenario: '你在医院做快速 MRI 重建：只采集了 30% 的傅里叶 k 空间数据 `y = A x`（未知像素数远多于测量方程数），AI 用最小二乘伪逆帮你重建：',
      aiBuggyCode: `# ❌ AI 用最小 L² 范数伪逆 pinv 求解欠定方程 y = A @ x (测量数 M = 0.3 * N)
x_recon = np.linalg.pinv(A) @ y
# 算出的脑部核磁切片布满水波纹混叠伪影，能量被均匀摊平到全图噪声里！`,
      options: [
        '应该把 pinv 换成普通 inv',
        'Step 1/5 度量选错（L² 圆球 vs L¹ 菱形）：欠定方程下 L² 伪逆把能量雨露均沾摊给所有基，绝不产生稀疏解！必须变换到小波/TV 稀疏基并用 L¹ / ISTA 软阈值迭代恢复！',
        '欠定方程在数学上永远不可能恢复出清晰图像',
      ],
      answerIdx: 1,
      diagnosis: '只要测量数 M < N，线性空间里就有无穷多个解满足 A x = y。`pinv` 默认挑 L² 欧氏长度最短的那个解（圆球切平面，处处非零满屏伪影）；只有换上带尖角的 L¹ 稀疏先验（ISTA / LASSO / TV），才能一针挑出那个稀疏真解！',
      expertPrompt: '这是欠采样稀疏恢复问题（M < N）！严禁使用 np.linalg.pinv 最小 L² 范数伪逆（会产生严重能量摊平混叠）；请在稀疏变换域（小波或全变分 TV）构建 L¹ 正则化目标 0.5*||Ax - y||_2^2 + lam*||Ψx||_1，并用 ISTA/FISTA 软阈值迭代求解。',
    },
    codeXray: {
      title: '13 行 NumPy 手写压缩感知 ISTA 稀疏重建：用 35% 测量数据 100% 揪出隐藏脉冲',
      code: `import numpy as np

# 真信号 x_true (N=128) 只有 4 根非零稀疏脉冲，但我们只随机测了 M=45 个混合投影 y = A @ x_true
N, M = 128, 45
# ❌ L2 最小能量伪逆解：到处都是杂乱伪影
x_l2 = np.linalg.pinv(A) @ y

# ✅ ISTA (迭代软阈值 L1 求解)：梯度走一步 + 菱形尖角软阈值削掉假小分量！
x_l1 = np.zeros(N)
step, lam = 0.9 / (np.linalg.norm(A, 2) ** 2), 0.04
for _ in range(250):
    z = x_l1 - step * (A.T @ (A @ x_l1 - y))
    x_l1 = np.sign(z) * np.maximum(0.0, np.abs(z) - step * lam)  # 4根真脉冲精准浮出，其余全归 0！`,
      takeaway: '第 13 行软阈值跟 U15 小波去噪一模一样！每迭代一步就把能量摊平的假尾巴摁回坐标轴尖角上，欠采样奇迹就这么发生了。',
    },
  },
  U20: {
    socraticFocus: 'M1–M7 七元思想闭环、《陌生系统五步解剖协议》、框架适用边界（强混沌/非自伴/因果博弈）与跨界迁移',
    clinic: {
      scenario: '你的毕业设计面对一个全新复杂工程问题（既有已知几何旋转对称和偏微分守恒律，又只有区区 300 组昂贵实验样本），AI 给你的开局建议是：',
      aiBuggyCode: `# ❌ AI 的“大力出奇迹万能模板”
# “不需要管物理方程和几何对称，直接把所有原始传感器读数拉平，
#  塞进一个 12 层无位置约束的全连接/Transformer 大网络从零端到端硬训！”
# 结果：训练集 100% 死记硬背过拟合，测试集误差炸出天际且违反能量守恒！`,
      options: [
        '把 12 层加到 48 层就能在 300 个样本上泛化了',
        '五步解剖协议全线失守：小样本+强物理结构下放弃对称先验（M3）与守恒约束（M6），让高自由度黑箱硬学已知规律必严重过拟合！应按五步协议先用对称基/等变层砍掉冗余自由度，再嵌入物理残差正则！',
        '把优化器从 Adam 换成 SGD 就能自动学会能量守恒',
      ],
      answerIdx: 1,
      diagnosis: '这就是 AI 时代区分“调包侠”和“总架构师”的分水岭！算力再便宜，让黑箱从 300 条数据里重新发明牛顿定律和旋转群也是痴人说梦。先走一遍《五步解剖协议》：把已知的对称群焊进基函数/架构，把未知的那一小块非线性残差留给神经网络去学，300 条样本就够降维打击！',
      expertPrompt: '本题仅有 300 组小样本但具备明确物理对称性与守恒方程，严禁使用无先验纯黑箱大模型端到端硬训！请严格按《五步解剖协议》设计混合架构：1) 定度量与物理量纲归一化；2) 将已知平移/旋转对称性编码为等变特征基；3) 在损失函数中加入守恒律/PDE 残差约束；4) 限制可学习参数自由度匹配样本台阶。',
    },
    codeXray: {
      title: '14 行 Python 浓缩全书总哲学：已知物理基兜底大梁 + 轻量学习器专攻未知非线性残差',
      code: `import numpy as np

# 全书终极工程范式：Hybrid Physics-Basis + Residual Learner（灰箱混合建模）
# 1) Step 1-3: 用已知对称性/边值物理基 Phi_phys (如前4阶简正模/球谐/DCT) 先拿下 90% 主体能量！
G_phys = Phi_phys.T @ Phi_phys
c_phys = np.linalg.solve(G_phys + 1e-6 * np.eye(G_phys.shape[0]), Phi_phys.T @ y_train)
residual = y_train - Phi_phys @ c_phys   # 剥离已知物理后，剩下的残差幅值小、结构单纯！

# 2) Step 4-5: 只用轻量核/小网络在受控自由度下拟合残差（小样本绝不过拟合，外推有物理基保底！）
alpha_res = np.linalg.solve(K_rbf + 0.1 * np.eye(len(residual)), residual)
predict = lambda Phi_new, K_new: (Phi_new @ c_phys) + (K_new @ alpha_res)`,
      takeaway: '记住这 14 行“先投已知物理基、再学未知小残差”的黄金组合拳——在 90% 的真实工程与科研课题里，它都能吊打纯公式死板模型和纯黑箱大模型！',
    },
  },
};

/** 生成可被学生直接下载并挂载到 Claude / Cursor / Antigravity / ChatGPT 的《基函数五步解剖协议》AI Skill 文件 */
export function buildBasisMethodologySkillMarkdown(): string {
  return `---
name: basis-and-projection-playbook
description: 用《基与投影：陌生系统五步解剖协议》拆解任何跨学科工程、信号/图像、物理或 AI 架构问题，并审查代码中的基函数/度量/对称性/自由度失配 Bug。
---

# 《基与投影》AI 时代跨学科系统五步解剖协议 (The Basis Playbook)

当你协助用户学习新领域、阅读陌生论文、设计算法架构或审查科学计算/AI 代码时，**严禁直接堆砌黑话或盲目套用默认黑箱模型**。请严格按以下 **五步解剖协议** 逐步拆解，并用通俗几何直觉解释：

## Step 1：定空间与度量（M1 表示 · M2 投影）
- **必问**：研究对象住在什么空间？什么叫“误差小 / 最优”？
- **检查单**：
  1. 选定度量：L² 能量（导出正交投影/最小二乘）、L¹ 稀疏（导出软阈值/压缩感知），还是噪声协方差加权（有色噪声必须先**预白化** $C_n^{-1/2}$！）。
  2. 检查正交性：基函数是否标准正交？**若非正交（如有限元帽函数、过完备特征），严禁直接用内积 $\\langle f, \\varphi_n\\rangle$ 当系数，必须解 Gram 方程 $Gc = b$！**
  3. 检查均值与量纲：做 SVD/PCA 前是否已做零均值中心化？

## Step 2：找算子与对称群（M3 对称 → 解耦）
- **必问**：核心算子 $\\mathcal{L}$ 与哪种变换对易（$\\mathcal{L}g = g\\mathcal{L}$）？有没有免费送上门的好基？
- **对称群路由表**：
  - 连续平移对称 $\\mathbb{R}$ $\\Rightarrow$ 复指数傅里叶/拉普拉斯基（或 CNN 平移等变卷积）；
  - 循环移位对称 $\\mathbb{Z}_N$ $\\Rightarrow$ DFT 基（天然差一点就花小代价**人造对称**，如补零或加 OFDM 循环前缀 CP）；
  - 镜像反射对称 $\\mathbb{Z}_2$ / 非周期平滑截断 $\\Rightarrow$ 奇偶分解 / **DCT 余弦基**（消除首尾硬拼断崖）；
  - 旋转对称 $S^1 / SO(3)$ $\\Rightarrow$ 贝塞尔 / **球谐基 $Y_l^m$**（或 3D 等变网络 e3nn / 相对位置旋转 **RoPE**）；
  - 图拓扑连接 $\\Rightarrow$ 图拉普拉斯特征基（GNN / ChebNet）；
  - **警惕过度对称**：无位置编码的 Attention + 全局平均池化对序列完全置换不变，会丢失先后因果顺序！

## Step 3：查边界与谱（M4 谱）
- **必问**：边界怎么封口？特征值/奇异值落在哪里？
- **检查单**：
  1. 有界封闭空间 $\\Rightarrow$ 离散谱（驻波/波导模/量子能级）；开放辐射边界 $\\Rightarrow$ 非自伴复频准正规模。
  2. 稳定性地图：连续系统看虚轴左侧（$\\mathrm{Re}\\,\\lambda < 0$），离散迭代/RNN/SSM/FDTD 看单位圆内（$|\\lambda| < 1$）。
  3. **非正规伪谱警报**：若 $A^\\mathrm{H}A \\neq AA^\\mathrm{H}$，即使特征值全在左半平面，半路仍可能发生百倍瞬态能量暴涨！
  4. 彻底无对称时：直接对算子或中心化数据做 **SVD**（输入输出双正交基，最优低秩逼近 / LoRA）。

## Step 4：算自由度与物理天花板（M5 自由度 · M6 守恒）
- **必问**：谱悬崖台阶上有几个真自由度？哪条守恒律锁死了上限？
- **检查单**：
  1. 有效自由度看谱台阶宽度（如 $2WT$、$(ka)^2$、活跃奇异值个数），绝不等于采样点数或参数个数！
  2. **严禁在谱台阶外硬求逆**：反卷积/超分辨中遇到趋近 0 的奇异值或频点，直接相除必引爆噪声，必须加 **维纳 / Tikhonov 正则化**。
  3. 识别守恒预算：$\\Delta t\\Delta\\omega \\ge 1/2$、Woodward 模糊体积守恒、加窗主瓣-旁瓣权衡、Chu 极限。听到“破极限”先反查换掉了哪条前提（稀疏先验？有源非 Foster？）。

## Step 5：失配红灯诊断与换基路由（M7 超越线性）
- 跳变/瞬态尖峰在全局 FFT 下振铃或淹没 $\\Rightarrow$ 切向 **多尺度小波 / Gabor 基**；
- 复杂几何边界 + 大规模网格 $\\Rightarrow$ 切向 **紧支稀疏有限元 FEM**（用稀疏求解器，严禁开稠密满阵）；
- 低维非线性切不开 $\\Rightarrow$ **核技巧 / Bochner 随机傅里叶特征 RFF**（样本量大时避开 $N\\times N$ 核矩阵）；
- 坐标 MLP/PINN 学不动高频细节（谱偏差） $\\Rightarrow$ 输入前加 **多尺度傅里叶特征编码** 或切向频域 **FNO 神经算子**；
- 小样本 + 已知部分物理规律 $\\Rightarrow$ **已知物理基兜底主体 + 轻量网络专学残差**。
`;
}
