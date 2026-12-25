import { METHOD } from './throughline';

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
    socraticFocus: '用残差核对投影，区分读数和系数，对照 Gibbs 过冲与非正交模板的 Gram 方程',
    clinic: {
      scenario: '你让 AI 用一组互相重叠的“分段线性帽函数” Phi (形状 N×M，列向量非正交) 去求目标波形 f 的最优展开系数：',
      aiBuggyCode: `# ❌ AI 随手给出的“直觉代码”
# Phi: (1000, 12) 12个相邻重叠的三角形帽函数基
c = (Phi.T @ f) * dx       # 直接逐个做内积当系数
f_hat = Phi @ c            # 残差对每个模板的读数都会是零吗？`,
      options: [
        '检查度量。相邻帽函数的内积不为零，读数不能直接作系数。可以解 Gram 方程或做最小二乘。',
        'Step 3 极点越过了单位圆导致数值发散',
        '采样点 1000 个太少，改成 10000 个直接做内积就准了',
      ],
      answerIdx: 0,
      diagnosis: '把候选解的残差再交给每个模板测量。若 Phi.T @ (f - Phi @ c) 有明显非零的分量，还能调低平方误差。只有在当前内积下标准正交时，才总能直接取读数当坐标。',
      expertPrompt: '请先核对采样间隔和模板的自测值，再检查 Gram 矩阵。对等间距、等权的样本，用 np.linalg.lstsq(Phi, f, rcond=None) 求解，并报告残差范数和各模板对残差的读数。',
    },
    codeXray: {
      title: '用 NumPy 对照标准正交投影与非正交最小二乘',
      code: `import numpy as np

x = np.linspace(-np.pi, np.pi, 1024, endpoint=False)
dx = x[1] - x[0]
f = np.where(x >= 0, 1.0, -1.0)  # 目标方波

# 1) 标准正交傅里叶正弦基：直接做内积一步到位！
ks = np.arange(1, 16, 2)[:, None]
Phi_orth = np.sin(ks * x) / np.sqrt(np.pi)      # 满足 <φ_m, φ_n> = δ_mn
c_orth = (Phi_orth @ f) * dx                    # 内积即最优坐标
f_fourier = Phi_orth.T @ c_orth

# 2) 两个不正交的模板。试着把 x > 0 换成 x > 0.3。
B = np.column_stack([np.ones_like(x), (x >= 0).astype(float)])
G, b = (B.T @ B) * dx, (B.T @ f) * dx
c_star = np.linalg.solve(G, b)
print("读数", b, "系数", c_star, "残差的读数", (B.T @ (f - B @ c_star)) * dx)`,
      takeaway: '把右半段的分界移开，误差可能增大，但重新求解后，两个模板对残差的读数仍应接近零。',
    },
  },
  U02: {
    socraticFocus: 'Cauchy–Schwarz 匹配滤波器、最小二乘子空间正交投影与有色噪声预白化',
    clinic: {
      scenario: '工业传感器有明显的低频漂移，目标脉冲既有快变化也有慢变化。下面的代码总能给出一个位置。怎样判断这里真的有脉冲？',
      aiBuggyCode: `# AI 给出的位置
score = np.correlate(rx_signal, pulse_template, mode='valid')
detected_idx = np.argmax(score)  # 把最高分的位置直接当作检出结果`,
      options: [
        '模板没有做归一化，除以脉冲能量就能消除误报',
        '先根据噪声特性给模板加权，再用无脉冲的数据校准阈值。低于阈值时不报告位置',
        '应该把 np.correlate 换成循环卷积',
      ],
      answerIdx: 1,
      diagnosis: '和没印标记的纸带一样，纯噪声也能给出最高分。要分开处理两个问题。低频漂移强时，数据和模板各除以噪声功率谱的平方根，再做相关。是否报告峰，还要用同样长度的纯噪声记录检查误报。',
      expertPrompt: '请用独立的纯噪声段估计功率谱，并说明平稳性假设。对接收数据和已知模板做同一白化变换，计算有效窗口的相关得分。用另一批等长的无目标记录校准最大得分的阈值，在留出的有目标和无目标样本上报告位置误差、漏报与误报。',
    },
    codeXray: {
      title: '用 NumPy 比较普通相关和噪声加权相关',
      code: `import numpy as np

# 实数记录 rx，模板 s，已知标记为正向。示例按周期边界计算。
# noise_psd 在 n // 2 + 1 个实 FFT 频点上给定，threshold 由独立样本校准。
n = len(rx)
R_f, S_f = np.fft.rfft(rx), np.fft.rfft(s, n)
products = R_f * np.conj(S_f)
corr_naive = np.fft.irfft(products, n)
corr_weighted = np.fft.irfft(products / (noise_psd + 1e-8), n)
scores = corr_weighted[:n - len(s) + 1]
peak = int(np.argmax(scores))
detected_idx = peak if scores[peak] >= threshold else None`,
      takeaway: '频域乘积除以功率谱，相当于数据和模板各除一次平方根。分母加小量防止除零。最高得分低于校准阈值时，代码会返回 None。若边缘不能循环相接，需要补零并检查边界效应。',
    },
  },
  U03: {
    socraticFocus: '相似变换换基、实对称正交对角化、耦合振子简正模与亏损矩阵边界',
    clinic: {
      scenario: 'AI 要用一组特征向量计算非对称矩阵 A 描述的系统演化。先检查在初始时刻，按它给的坐标能否拼回原向量。',
      aiBuggyCode: `eigvals, P = np.linalg.eig(A)
c0 = P.T @ x0
reconstructed = P @ c0  # 是否等于 x0？`,
      options: [
        '没有检验 P 是否为实正交矩阵。若特征向量甚至不够独立，这套坐标就不成立',
        '特征值排序没有按从小到大排列',
        '复数特征值必须先取绝对值再算指数',
      ],
      answerIdx: 0,
      diagnosis: '混光镜头的两列 (1, 1)、(−1, 1) 虽然垂直，却都缺一步单位化。直接转置会把两项坐标都放大一倍。对一般矩阵，先检查特征向量能否构成基。若 P 可逆且条件良好，可以解 P c₀ = x₀。若近乎共线，可考虑 Schur 分解或直接计算矩阵指数。',
      expertPrompt: '检查 P 的秩、条件数和共轭转置乘 P 的结果，给出初值重建误差。在 P 稳定可逆时用 solve 求坐标，比较 scipy.linalg.expm(A*t) @ x0 的结果。再用非零剪切矩阵测试，说明什么时候应放弃特征向量展开。',
    },
    codeXray: {
      title: '用 NumPy 检查双弹簧振子的简正模',
      code: `import numpy as np

k, kc = 4.0, 1.2
K = np.array([[k + kc, -kc], [-kc, k + kc]])  # 原始坐标：非对角有耦合 -kc

# eigh 为实对称 K 选取单位正交特征向量
w2, Q = np.linalg.eigh(K)                     # 本征频率平方: [k, k + 2*kc]
K_diag = Q.T @ K @ Q                          # 换到简正基：瞬间变纯对角阵！

x0 = np.array([1.0, 0.0])                     # 初始只拉开左边小球
modes_0 = Q.T @ x0                            # 投影到同相模 + 反相模
x_t = lambda t: Q @ (modes_0 * np.cos(np.sqrt(w2) * t))  # 各自独立振荡再旋转回原空间`,
      takeaway: 'Q.T @ x0 读出两个简正模坐标，各自按自己的角频率振动，最后 Q @ (...) 拼回两车位移。这里假定质量为 1、初速度为零。先试 x_t(0)，应回到 x0。',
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
      title: '用四格照片核对平移，再交换两幅图的幅度和相位',
      code: `import numpy as np

# 默认用两排四格，也可把 img_A 和 img_B 换成同尺寸灰度图
img_A = np.array([[2, 4, 6, 8], [4, 6, 4, 6]])
img_B = np.roll(img_A, 1, axis=1)
FA = np.fft.fft2(img_A)
FB = np.fft.fft2(img_B)
print(np.allclose(np.abs(FA), np.abs(FB)))

F_hybrid = np.abs(FA) * np.exp(1j * np.angle(FB))
img_hybrid = np.fft.ifft2(F_hybrid).real
print(np.round(img_hybrid, 3))`,
      takeaway: '试着仅把图片循环平移一格。各频率的幅度不变，相位随位置改变。再交换两张不同照片的相位，观察轮廓变化，同时检查幅度对对比度的影响。',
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
      title: '在 NumPy 中检验循环前缀和逐载波均衡',
      code: `import numpy as np

N, L_cp = 64, 16
X_syms = np.random.choice([1+1j, 1-1j, -1+1j, -1-1j], size=N)  # 64路 QPSK 符号
x_time = np.fft.ifft(X_syms, norm='ortho')
tx_with_cp = np.concatenate([x_time[-L_cp:], x_time])          # 贴上尾巴当循环前缀 CP！

h = np.array([0.8, -0.35+0.2j, 0.18, -0.09j])                  # 4径无线信道 (长 <= L_cp+1)
rx_full = np.convolve(tx_with_cp, h)                           # 真实空气只认线性卷积
rx_window = rx_full[L_cp : L_cp + N]                           # 扔掉 CP，窗内恰好等价循环卷积！

H_diag = np.fft.fft(h, n=N)                                    # 64个子载波复增益
assert np.min(np.abs(H_diag)) > 1e-9
X_hat = np.fft.fft(rx_window, norm='ortho') / H_diag
print(np.max(np.abs(X_hat-X_syms)))`,
      takeaway: '这里最大延迟为 3，前缀有 16 格，且收发同步。把 h 换成 [0.5, 0.5] 试试，为什么前缀足够长，仍会有一路无法相除？',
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
      diagnosis: '温度从 20°C 升到 80°C。周期重复时，接缝处会出现记录里没有的突降。用镜像边界可以避免高度跳变，但内部突变和斜率仍会影响误差。该比较要固定独立实数的个数。',
      expertPrompt: '同一段温度序列分别用实傅里叶基和正交归一化的 DCT-II 压缩。给两边相同数量的实数，报告重建误差和保留的项。再换成首尾自然相接的周期数据，检验先前的判断。',
    },
    codeXray: {
      title: '各用五个实数，比较一段斜坡的周期与镜像重建',
      code: `import numpy as np

N = 64
t = np.linspace(0, 1, N)
f = 0.2 + 1.5 * t + 0.3 * np.cos(2 * np.pi * t)  # 左低右高的平滑非周期曲线

# 两个非零频率各有一对实坐标，再加一个直流
F = np.fft.rfft(f)
F[3:] = 0
err_dft = np.linalg.norm(f - np.fft.irfft(F, n=N))

# 先镜像，频谱相位受半格边界约束，每个余弦只需一个实数
f_mirror = np.concatenate([f, f[::-1]])
Fm = np.fft.rfft(f_mirror)
Fm[5:] = 0
err_dct = np.linalg.norm(f - np.fft.irfft(Fm, n=2*N)[:N])
print(err_dft, err_dct)`,
      takeaway: '两侧都按五个独立实数计，预先固定为低频。相同预算下再试 f = np.sin(2*np.pi*np.arange(N)/N)，哪边能精确重建？',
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
      diagnosis: '孤立分子整体转动，原子坐标改变，势能保持不变。直接输入绝对坐标无法保证模型尊重这条规则。距离等不变量或带旋转等变约束的球谐表示都可利用这个结构，预测精度还要实测。',
      expertPrompt: '对无外场的孤立分子，分别构造基于距离与基于球谐方向的表示。任取一个旋转和一次平移，检查预测的标量势能是否不变，力向量是否跟随旋转。',
    },
    codeXray: {
      title: '一阶球谐在转动后为何仍是一阶',
      code: `import numpy as np

# 取 l=1 的 3 个实球谐方向基 (对应化学 px, py, pz 轨道 / 偶极天线三轴):
# 在单位球面上采样方向向量 u = (sinθ cosφ, sinθ sinφ, cosθ)
def Y_1(u):  # 在单位球面上取一阶的三个实方向
    return np.sqrt(3 / (4 * np.pi)) * u

u = np.array([1., 2., 3.]) / np.sqrt(14)
R = np.array([[0., -1., 0.], [1., 0., 0.], [0., 0., 1.]])
print(np.allclose(Y_1(R @ u), R @ Y_1(u)))
print(Y_1(u) @ Y_1(u), 3/(4*np.pi))`,
      takeaway: '一阶的三个实球谐可以选成 x、y、z 乘同一个归一化常数。旋转改变分量，保持平方和。这一组内的变化无需添加其他阶。',
    },
  },
  U08: {
    socraticFocus: '有界空间边界条件导出离散谱、波导截止频率、量子势阱能级与开放边界复频准正规模',
    clinic: {
      scenario: '两端钉死的一根弦，只给 80 个内部点分配未知数。AI 算出的最低特征值却几乎为零。请找到一处能解释这个结果的建模选择。',
      aiBuggyCode: `import numpy as np
N = 80
dx = 1 / (N + 1)
I = np.eye(N)
H = (2*I - np.roll(I, 1, 0) - np.roll(I, -1, 0)) / dx**2
eigvals, modes = np.linalg.eigh(H)
print(eigvals[:3])`,
      options: [
        'eigh 只适合非对称矩阵，换普通 eig 就能修好。',
        '检查矩阵两个角。把最左和最右内部点接在了一起，常数形状也就能通过了。',
        '离散点不够多。把 N 加倍，最低特征值就会接近 π²。',
      ],
      answerIdx: 1,
      diagnosis: '用全 1 向量试 H。回绕后每行之和为零，说明这个模型允许常数平移。固定端下第一行和最后一行各少一个邻居，端点用已知的零代入，常数就过不了。偶数个点的周期环还有一个独立的交替模式。',
      expertPrompt: '给出两端固定弦的内部点负二阶差分矩阵。列出首尾两行，用全 1 向量检查边界，再把网格加密一倍，比较最低三个特征值与 (nπ/L)² 的误差。',
    },
    codeXray: {
      title: '用 NumPy 算出半波数，再把网格加密一倍',
      code: `import numpy as np

L, c = 1.0, 2.0
for N in (80, 160):
    dx = L / (N + 1)
    edge = -np.ones(N-1)
    H = (2*np.eye(N) + np.diag(edge, 1) + np.diag(edge, -1)) / dx**2
    lam, modes = np.linalg.eigh(H)
    q = np.sqrt(lam[:4]) * L / np.pi
    print(N, "半波数", q, "频率 Hz", c*q/(2*L))
    print("特征值误差", lam[:3] - (np.arange(1, 4)*np.pi/L)**2)`,
      takeaway: '矩阵给出的是空间特征值 λ。均匀弦的频率为 c√λ/(2π)，一维无限深势阱的能级为 ℏ²λ/(2m)。同一张谱换算成什么量，取决于运动方程。',
    },
  },
  U09: {
    socraticFocus: '复平面极点与单位圆稳定性、Q 值、FDTD CFL 条件、RNN/SSM 谱半径与非正规伪谱瞬态暴涨',
    clinic: {
      scenario: '连续系统满足 x′=Ax。AI 断言，任何长度为 1 的初态都不会在中途超过 2。它给出的证据足够吗？',
      aiBuggyCode: `import numpy as np
A = np.array([[-0.15, 40.0], [0.0, -0.15]])
if np.all(np.linalg.eigvals(A).real < 0):
    print("任意时刻都不超过 2")`,
      options: [
        '足够。两个特征值都为负，长度从一开始就只能变小。',
        '缺少短时检验。从 (0, 1) 出发，第二路向第一路持续传入，先算一秒后的长度。',
        '缺少离散判据。应该直接把这两个连续特征值与单位圆比较。',
      ],
      answerIdx: 1,
      diagnosis: '矩阵只有一个独立的特征方向。从 (0, 1) 出发，状态为 exp(−0.15t)·(40t, 1)，一秒后长度已经超过 34。两路最终都归零，却足以推翻“始终不超过 2”。',
      expertPrompt: '请分别证明长期行为并寻找有限时间反例。列出 exp(At)，比较从 (0,1) 出发的长度与该时刻所有单位初态的最大长度。区分长度倍率与平方倍率，并标明采样时间范围。',
    },
    codeXray: {
      title: '同一台装置，分开查长期和最强瞬态',
      code: `import numpy as np

A = np.array([[-0.15, 40.0], [0.0, -0.15]])
def step(t):
    return np.exp(-.15*t) * np.array([[1., 40*t], [0., 1.]])

ts = np.linspace(0, 100, 1001)
gains = np.array([np.linalg.norm(step(t), 2) for t in ts])
i = gains.argmax()
print("特征值", np.linalg.eigvals(A))
print("一秒后", step(1) @ [0, 1])
print("采样峰值时刻与长度倍率", ts[i], gains[i])
print("40 秒和 100 秒的最大长度倍率", gains[400], gains[-1])`,
      takeaway: '按 0.1 秒取样，约在 6.7 秒出现 98.1 倍的长度增益，40 秒仍约 3.97 倍。长度平方的倍率还要再平方。对称部 (A+Aᵀ)/2 的最大特征值为 19.85，只表明存在起初增长的方向，峰值要另算。',
    },
  },
  U10: {
    socraticFocus: '奇异值分解 SVD 双正交基、Eckart–Young 最优低秩逼近、PCA 中心化、MIMO 与大模型 LoRA',
    clinic: {
      scenario: '把下面的五组读数交给 AI。任务是找穿过数据中心、使垂直残差平方和最小的直线。下面的代码找到了它的方向吗？',
      aiBuggyCode: `import numpy as np
X = np.array([[8,3], [3,8], [6,4], [4,6], [4,4]])
U, S, Vt = np.linalg.svd(X, full_matrices=False)
print(Vt[0])`,
      options: [
        '应该拿 U 的第一列当作平面上的方向。',
        '应该先减去每列的均值，让原点落在点云中心。',
        '应该改用最后一行 Vt，任何数据都是这个规律。',
      ],
      answerIdx: 1,
      diagnosis: '原矩阵给出沿 (1,1) 的轴，包含了均值 (5,5) 的偏移。减去均值再计算，长轴沿 (1,−1)，垂距平方和为 3。这一次原矩阵的短轴碰巧合适，换一组数据未必如此。把方向整体变号仍是同一条直线。',
      expertPrompt: '用中心化 SVD 找过均值的最佳直线，把投影点加回均值，并用垂距平方和验证。另算限制直线过原点的结果。若各列单位不同，请先说明选择的尺度会怎样影响距离。',
    },
    codeXray: {
      title: '一对低秩因子省多少存储，误差有多大？',
      code: `import numpy as np

rng = np.random.default_rng(42)
d, r = 128, 4
delta_W = rng.normal(size=(d, 4)) @ rng.normal(size=(4, d))
delta_W += 0.1 * rng.normal(size=(d, d))
U, S, Vt = np.linalg.svd(delta_W, full_matrices=False)
B = U[:, :r] * np.sqrt(S[:r])
A = np.sqrt(S[:r])[:, None] * Vt[:r]
err = np.linalg.norm(delta_W - B @ A, "fro")
print("存储比例", (B.size + A.size) / delta_W.size)
print("相对误差", err / np.linalg.norm(delta_W, "fro"))
print("与尾项核对", np.isclose(err**2, S[r:] @ S[r:]))`,
      takeaway: '把 r 改为 2、4、8，比较误差与存储。上例已知完整更新矩阵，用截断 SVD 压缩它。LoRA 通常冻结原权重、按任务损失直接学习低秩因子。二者都用 BA，优化目标和获得因子的方法不同。',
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
        '先估完整核矩阵的存储成本，再用随机傅里叶特征等近似和小规模精确计算对照。',
        '必须换成 100 阶多项式显式展开（24¹⁰⁰ 维）',
      ],
      answerIdx: 1,
      diagnosis: '20 万的平方是 400 亿。仅一份双精度矩阵就约 320 GB，还未计距离矩阵和求解开销。随机特征能把主要计算移到特征维度，但近似误差和内存都要实测。',
      expertPrompt: '在 N = 200000 的预算下估算显式高斯核、分块计算和随机傅里叶特征的存储与时间。先用小样本核对近似的核读数，留出验证集选宽度与特征数，再封存方案做独立评估。',
    },
    codeXray: {
      title: 'NumPy · 用随机傅里叶特征逼近高斯核并做岭回归',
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
      takeaway: '随机内积的期望与高斯核一致。比较多次重抽的误差，再检查回归在未知样本上的误差，两项保证不同。',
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
        '先查训练残差主要集中在哪些频率，再试正弦余弦特征，保持训练和验证的分组不变。',
        '输出层 3 个通道太少，应该改成 300 个通道',
      ],
      answerIdx: 1,
      diagnosis: '从代码本身无法断定模糊的唯一原因。先检查采样、损失、训练曲线及残差谱。若快速变化的成分学得慢，可以把不同频率的正弦和余弦提供给网络。',
      expertPrompt: '请把坐标 MLP 作为基准，另试多频位置编码。列出参数量、学习率和初始化。用训练点与未参与训练的相邻点分别比较误差和频谱。另留一幅纹理评估方案的适用范围。',
    },
    codeXray: {
      title: 'PyTorch · 为坐标网络增加多尺度正弦和余弦输入',
      code: `import torch, torch.nn as nn

def fourier_encode(xy: torch.Tensor, num_bands: int = 8) -> torch.Tensor:
    # xy: (B, 2) 原始平滑坐标 -> 展开成多倍频正余弦高频基积木！
    freqs = (2.0 ** torch.arange(num_bands, device=xy.device)) * torch.pi  # [π, 2π, ..., 128π]
    angles = xy.unsqueeze(-1) * freqs                                      # (B, 2, L)
    return torch.cat([xy, torch.sin(angles).flatten(1), torch.cos(angles).flatten(1)], dim=-1)

# 输入维度为 2 + 2×2×8。用 net(fourier_encode(xy)) 计算输出，再训练并复验。
net = nn.Sequential(nn.Linear(2 + 2 * 2 * 8, 128), nn.ReLU(), nn.Linear(128, 3))`,
      takeaway: '频率由我们事先指定，各频率如何组合再由网络学习。固定一组频率，换一幅图，看看高频误差是否也能下降。',
    },
  },
  U18: {
    socraticFocus: '对称群决定 AI 架构（CNN 平移等变、GNN 图拉普拉斯谱基、Transformer 置换对称与 RoPE 复旋转）',
    clinic: {
      scenario: '给三段控制日志标注先后顺序。模型只有逐条内容特征，不含时间戳、顺序掩码或位置编码。推断时关闭随机丢弃，张量按批次、位置、通道排列。',
      aiBuggyCode: `# ❌ AI 既没加位置编码，最后还用 Global Average Pooling 把时间维拍扁求平均！
attn_out, _ = self.mha(x_tokens, x_tokens, x_tokens)  # 无位置编码！
feat = attn_out.mean(dim=1)                           # 全局平均池化！
logits = self.classifier(feat)                        # 调换首尾两条，输出未变`,
      options: [
        'MultiheadAttention 的头数必须设成奇数才能区分先后顺序',
        '这组自注意力对调序等变，随后沿位置求平均会让输出对调序不变。',
        '把 mean(dim=1) 换成 sum(dim=1) 就能区分先后顺序了',
      ],
      answerIdx: 1,
      diagnosis: '交换键和值的顺序，固定查询的加权结果不变。整个序列一起调序时，输出跟着调序。全局均值再丢掉位置，刚好把任务依赖的差异消掉了。',
      expertPrompt: '用两份次序不同、内容相同的控制日志做对照。先说明哪些计算对置换等变，哪些不变。加入位置或因果顺序线索，保留无位置基准，独立检验能否分辨次序。',
    },
    codeXray: {
      title: 'PyTorch · 用复旋转写出 RoPE 的相对位置项',
      code: `import torch

def apply_rope(q: torch.Tensor, k: torch.Tensor):
    # q, k: (B, L, D) 偶维度两两配成复数 z = x + j*y，第 m 个位置乘旋转因子 e^{j m θ}!
    L, D = q.shape[1], q.shape[2]
    theta = 1.0 / (10000 ** (torch.arange(0, D, 2, device=q.device).float() / D))
    angles = torch.outer(torch.arange(L, device=q.device).float(), theta)  # (L, D/2): m * θ_i
    rot = torch.polar(torch.ones_like(angles), angles).unsqueeze(0)        # e^{j m θ_i}

    q_rot = torch.view_as_real(torch.view_as_complex(q.reshape(-1, L, D//2, 2)) * rot).flatten(2)
    k_rot = torch.view_as_real(torch.view_as_complex(k.reshape(-1, L, D//2, 2)) * rot).flatten(2)
    return q_rot, k_rot  # 保持 q 和 k 不变时，角度差只取决于 n - m`,
      takeaway: '点积仍然取决于内容。固定一对查询和键，令位置一起移动，再单独移动其中一个，比较两次计算。',
    },
  },
  U19: {
    socraticFocus: 'L¹ 菱形稀疏压缩感知、PINN 配点加权余量法与 FNO 傅里叶神经算子跨分辨率学习',
    clinic: {
      scenario: '一次合成成像实验只测到了部分频率。程序给出最小能量复原，声称已经找回原图。你会先检查什么？',
      aiBuggyCode: `# ❌ AI 用最小 L² 范数伪逆 pinv 求解欠定方程 y = A @ x (测量数 M = 0.3 * N)
x_recon = np.linalg.pinv(A) @ y
# 在采到的频率上误差接近零。能保证其余频率也正确吗？`,
      options: [
        '应该把 pinv 换成普通 inv',
        '检查漏测方向和信号在哪组基中稀疏。保留最小能量基准，用独立测量检验稀疏恢复。',
        '欠定方程在数学上永远不可能恢复出清晰图像',
      ],
      answerIdx: 1,
      diagnosis: '欠定方程有解时，沿非零的漏测方向移动也能解释输入。最小能量和绝对值惩罚各自偏爱一类解。稀疏假设成立也要检查测量能否把这些候选分开。',
      expertPrompt: '写清稀疏合成基 Ψ 与物理测量 M，令 A=MΨ。先造两份稀疏系数尝试骗过观测，再对照伪逆与带绝对值惩罚的恢复。用实测残差、独立测量和误差界报告结论。',
    },
    codeXray: {
      title: 'NumPy · 45 路混合测量找四个脉冲，再用 12 路独立测量复查',
      code: `import numpy as np

# 合成对照。真实信号只用于生成观测和末尾评分。
N, M = 128, 45
rng = np.random.default_rng(27)
x_true = np.zeros(N)
x_true[[8, 31, 76, 92]] = [1, -2, 1.5, -1]
A = rng.normal(size=(M, N)) / np.sqrt(M)
y = A @ x_true
# 最小能量基准
x_l2 = np.linalg.pinv(A) @ y

# ISTA 交替计算平方误差的梯度和软阈值。
x_l1 = np.zeros(N)
step, lam = 0.9 / (np.linalg.norm(A, 2) ** 2), 0.04
for _ in range(250):
    z = x_l1 - step * (A.T @ (A @ x_l1 - y))
    x_l1 = np.sign(z) * np.maximum(0.0, np.abs(z) - step * lam)

B = rng.normal(size=(12, N)) / np.sqrt(12)
y_new = B @ x_true
for estimate in [x_l2, x_l1]:
    print(np.linalg.norm(A @ estimate - y), np.linalg.norm(B @ estimate - y_new))`,
      takeaway: '两列分别是原测量和独立测量的残差。试改变脉冲数和随机种子。软阈值可能把真脉冲幅值也压低，不能承诺每次都精确复原。',
    },
  },
  U20: {
    socraticFocus: 'M1–M7 七元思想闭环、《陌生系统五步解剖协议》、框架适用边界（强混沌/非自伴/因果博弈）与跨界迁移',
    clinic: {
      scenario: '你的毕业设计面对一个全新复杂工程问题（既有已知几何旋转对称和偏微分守恒律，又只有区区 300 组昂贵实验样本），AI 给你的开局建议是：',
      aiBuggyCode: `# 先把传感器读数拉平，用 12 层全连接网络从零训练。
# 不用处理对称性和守恒律，训练误差足够小就能部署。`,
      options: [
        '把 12 层加到 48 层就能在 300 个样本上泛化了',
        '留出独立样本，和保留已知对称性、守恒约束的模型对照，同时检查预测误差和守恒误差。',
        '把优化器从 Adam 换成 SGD 就能自动学会能量守恒',
      ],
      answerIdx: 1,
      diagnosis: '训练误差只反映见过的数据。把已知的对称性或守恒约束引入模型，可能减少需要学习的内容。300 组样本是否足够，要用独立数据和误差标准检验。',
      expertPrompt: '请按五步协议列出需要验证的假设，设计一组对照。比较纯数据模型、仅使用物理模型和学习物理模型残差的方案。固定训练与验证的划分，分别报告预测误差、守恒误差和失效样本。',
    },
    codeXray: {
      title: '用物理模型作基线，再检验学习残差是否有效',
      code: `import numpy as np

# 输入 Phi_phys 为训练样本的物理特征矩阵，y_train 为观测值，K_rbf 为训练集核矩阵。
# 先用已知物理特征拟合一个带微小正则的基线。
G_phys = Phi_phys.T @ Phi_phys
c_phys = np.linalg.solve(G_phys + 1e-6 * np.eye(G_phys.shape[0]), Phi_phys.T @ y_train)
residual = y_train - Phi_phys @ c_phys

# 再拟合残差。K_new 是新样本与训练样本之间的核矩阵。
alpha_res = np.linalg.solve(K_rbf + 0.1 * np.eye(len(residual)), residual)
predict = lambda Phi_new, K_new: (Phi_new @ c_phys) + (K_new @ alpha_res)`,
      takeaway: '在未参与拟合的样本上，先算只用物理基线的误差，再算补上学习项后的误差。若泛化没有改善，就需要检查残差里有多少是噪声。',
    },
  },
};

/** 导出的五步工作单与教材共用同一组问题。 */
export function buildBasisMethodologySkillMarkdown(): string {
  return `---
name: basis-and-projection-playbook
description: 用《基与投影：陌生系统五步解剖协议》拆解任何跨学科工程、信号/图像、物理或 AI 架构问题，并审查代码中的基函数/度量/对称性/自由度失配 Bug。
---

# 《基与投影》AI 时代跨学科系统五步解剖协议 (The Basis Playbook)

先让学习者写下决定、预报和一项可以推翻预报的检查。未尝试时先给一个小提示。清楚区分题设、实测、模拟、模型假设和未核验的信息。无法访问的数据直接标明缺失。

先写一张五问工作单。每一步先让读者写，再追问缺失的信息。

${METHOD.map((m, i) => (i + 1) + '. ' + m.name + '　' + m.question + ' ' + m.prompt).join('\n')}

## Step 1 · ${METHOD[0].name}　定义决定与度量（M1 表示 · M2 投影）
- 写明对象、单位、阈值、误判代价、预算和仪器读数。给出一个能手算的极小例子。
- 写成 y=Mx+e，说明误差上界或噪声模型。若非线性，直接写真实测量函数。
- 单把非零尺的份数为内积除以尺的平方长度。非正交字典先看 Gram 矩阵。最小二乘可以用 QR 或 SVD，出现相关列时区分拟合值和系数是否唯一。需要时用协方差加权或预白化。
- 比较整体误差与实际决定。全图均方误差小仍可能漏掉一处峰值。

## Step 2 · ${METHOD[1].name}　找变换与对称性（M3 对称）
- 对输入平移、翻转、换序各试一次。答案应不变、同步变化还是取决于绝对位置？说明边界如何处理。
- 连续平移可试傅里叶表示，循环移位可试 DFT 或循环卷积，偶延拓可试 DCT，圆盘与球面可试贝塞尔函数与球谐，图结构可试图拉普拉斯。每项都给出适用条件和一个反例。
- 若要区分先后，给只用内容的注意力加全局平均做一次调序检查，再决定是否需要掩码或位置线索。

## Step 3 · ${METHOD[2].name}　查边界、动力学和测量（M4 谱）
- 先界定允许的模式。分开描述物体怎样演化、传感器怎样观察。
- 有限维线性时不变系统的渐近稳定性，连续时间检查全部特征值实部为负，离散时间检查全部模长小于 1。非正规系统另查瞬态放大。
- 做 SVD 前约定输入输出尺度，查最弱可测方向和零空间。给样本做 PCA 时说明中心化。比较候选基各自能让什么计算变简单。

## Step 4 · ${METHOD[3].name}　查样本量、分辨率和误差（M5 自由度 · M6 守恒）
- 写出一对可能同读数、不同决定的候选，逐项代回原测量，检查边界和先验。允许误差时检查读数区间能否重叠。
- 估计有效自由度和噪声放大。近零奇异值可试截断或 Tikhonov 正则化。分开讨论采样与时频窗、带宽、分辨率和补零。给出每条极限的具体假设。
- 如果候选无法分开，设计成本可控、能看到该差异的独立测量。先记录两份预测，再打开结果。

## Step 5 · ${METHOD[4].name}　诊断失配，复验结论（M7 超越线性）
- 保留简单基准。局部变化试小波、Gabor 或有限元。已有读数不同而单个仿射分数分不开时，可试平方、核或学习特征。完全相同的输入经同一确定计算仍相同。
- 试稀疏恢复前写出稀疏基和测量矩阵，排查同样稀疏的双解。用 PINN 或 FNO 要说明方程、边界和网格，另换配点与输入检验。
- 分开训练、选择和独立评估。检查参考答案是否进入特征、归一化、选参或推断。锁住输入、参数和随机性，只调换封存的参考答案，看程序输出本身是否改变。
- 给出可复算数字、最有力的反例、一次未参与选择的复测和仍未排除的情况。没有实测就写预期和待验证项。搜索不到反例不能代替证明。
- 最后留一题，改变一个前提，让学习者独立重做判断。
`;
}
