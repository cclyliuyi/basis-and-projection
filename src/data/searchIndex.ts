import { BASIS_CARDS } from './basisCards';
import { CHAPTERS } from './curriculum';
import { RED_LIGHT_ROUTES } from './playbook';
import type { ViewMode } from '../state/studyStore';

export interface SearchHit {
  id: string;
  category: '章节' | '综合大实验' | '基函数身份证' | '换基诊断症状' | '全局超级实验';
  title: string;
  subtitle: string;
  keywords: string;
  target: {
    mode: ViewMode;
    chapterId?: string;
    anchorId?: string;
  };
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
  U20: '世界观 五步解剖协议 同构图谱 陌生领域盲测 LoRA KV-Cache 扩散模型 Diffusion 轴承故障 脑电 EEG AI Skill 导出',
};

export function buildSearchCatalog(): SearchHit[] {
  const items: SearchHit[] = [
    {
      id: 'CH-U00',
      category: '章节',
      title: 'U00 · 序言与全书导论',
      subtitle: '同一份信号换 4 副基函数眼镜 · 五幕因果地图 · 三条阅读路线',
      keywords: EXTRA_CHAPTER_KEYWORDS.U00,
      target: { mode: 'reader', chapterId: 'U00' },
    },
  ];

  for (const ch of CHAPTERS) {
    items.push({
      id: `CH-${ch.id}`,
      category: '章节',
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
      target: { mode: 'reader', chapterId: ch.id },
    });
  }

  items.push(
    {
      id: 'GL-THEATER',
      category: '全局超级实验',
      title: '⚡ 跨学科共基震撼馆（7 组同屏双生世界 + 量子测量分水岭）',
      subtitle: '原子轨道⇄5G天线、音乐⇄激光衍射、Wi-Fi⇄芯片能带、吉他⇄量子能级、经典投影⇄量子坍缩',
      keywords: '跨学科 共基 震撼馆 量子力学 测量坍缩 玻恩定则 电影推荐 夜景降噪',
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

  const capstones = [
    { id: 'CAP-1', ch: 'U03', anchor: 'act1-capstone', title: '★ 第 1 幕综合大实验：图像通信抗噪链路', kw: 'YCbCr QAM 星座 匹配滤波' },
    { id: 'CAP-2', ch: 'U07', anchor: 'act2-capstone', title: '★ 第 2 幕综合大实验：音视频编解码与 3D 球谐声场', kw: '音频 DCT OFDM 球谐' },
    { id: 'CAP-3', ch: 'U10', anchor: 'act3-capstone', title: '★ 第 3 幕综合大实验：房间声学驻波与 SVD 降噪', kw: '声场 驻波 极点 SVD' },
    { id: 'CAP-4', ch: 'U15', anchor: 'act4-capstone', title: '★ 第 4 幕综合大实验：智能车雷达热图与路标维纳复原', kw: '智驾 FMCW 雷达 去模糊 小波瞬态' },
    { id: 'CAP-5', ch: 'U20', anchor: 'act5-capstone', title: '★ 第 5 幕综合大实验：受损彩色照片四派基函数同台修复赛', kw: '超分 CNN 压缩感知 TV 全变分' },
  ];
  for (const cap of capstones) {
    items.push({
      id: cap.id,
      category: '综合大实验',
      title: cap.title,
      subtitle: `位于 ${cap.ch} 章末综合实验台`,
      keywords: cap.kw,
      target: { mode: 'reader', chapterId: cap.ch, anchorId: cap.anchor },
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
