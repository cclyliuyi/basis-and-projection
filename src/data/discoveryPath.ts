export const DISCOVERY_STEPS = [
  { chapter: 'U00', id: 'photos', label: '四格照片' },
  { chapter: 'U00', id: 'measure', label: '设计测量' },
  { chapter: 'U01', id: 'copies', label: '算出投影' },
  { chapter: 'U01', id: 'residual', label: '检查残差' },
  { chapter: 'U01', id: 'sine', label: '从格子到波' },
  { chapter: 'U02', id: 'stripes', label: '辨认条纹' },
  { chapter: 'U02', id: 'scan', label: '寻找标记' },
  { chapter: 'U02', id: 'noise', label: '分配权重' },
  { chapter: 'U03', id: 'coordinates', label: '两种记法' },
  { chapter: 'U03', id: 'mix', label: '混光镜头' },
  { chapter: 'U03', id: 'shade', label: '半边遮光' },
  { chapter: 'U03', id: 'send', label: '只发两数' },
  { chapter: 'U03', id: 'channel', label: '排查传输' },
  { chapter: 'U03', id: 'verify', label: '独立验收' },
  { chapter: 'U04', id: 'translate', label: '平移一格' },
  { chapter: 'U04', id: 'machines', label: '交换顺序' },
  { chapter: 'U04', id: 'turns', label: '设计指针' },
  { chapter: 'U04', id: 'modes', label: '各走各的' },
  { chapter: 'U05', id: 'coeffs', label: '算出份数' },
  { chapter: 'U05', id: 'rebuild', label: '拼回照片' },
  { chapter: 'U05', id: 'prefix', label: '补出循环' },
  { chapter: 'U06', id: 'seam', label: '检查接缝' },
  { chapter: 'U06', id: 'cosine', label: '折出余弦' },
  { chapter: 'U06', id: 'budget', label: '只留两数' },
  { chapter: 'U07', id: 'circle', label: '绕圆一周' },
  { chapter: 'U07', id: 'disk', label: '敲一面鼓' },
  { chapter: 'U07', id: 'sphere', label: '转动球面' },
  { chapter: 'U07', id: 'compare', label: '选择边界' },
  { chapter: 'U07', id: 'relay', label: '修复传输' },
  { chapter: 'U07', id: 'independent', label: '独立布点' },
  { chapter: 'U08', id: 'brace', label: '给鼓加圈' },
  { chapter: 'U08', id: 'ends', label: '放开一端' },
  { chapter: 'U08', id: 'pluck', label: '拨一次弦' },
  { chapter: 'U09', id: 'echo', label: '追踪振幅' },
  { chapter: 'U09', id: 'poles', label: '改变时钟' },
  { chapter: 'U09', id: 'surge', label: '再走几拍' },
  { chapter: 'U10', id: 'stretch', label: '找最长轴' },
  { chapter: 'U10', id: 'frames', label: '配两套尺' },
  { chapter: 'U10', id: 'rank', label: '拆成两层' },
  { chapter: 'U10', id: 'cloud', label: '只记一数' },
  { chapter: 'U10', id: 'hall', label: '找漏听处' },
  { chapter: 'U10', id: 'listen', label: '布置话筒' },
  { chapter: 'U10', id: 'beacon', label: '看清小灯' },
  { chapter: 'U10', id: 'commission', label: '独立验管' },
  { chapter: 'U11', id: 'thirdmic', label: '补一支话筒' },
  { chapter: 'U11', id: 'separate', label: '分开三种' },
  { chapter: 'U11', id: 'clock', label: '每秒几次' },
  { chapter: 'U11', id: 'missing', label: '找回一拍' },
  { chapter: 'U12', id: 'connect', label: '两拍之间' },
  { chapter: 'U12', id: 'balance', label: '让弦平衡' },
  { chapter: 'U12', id: 'refine', label: '加密网格' },
  { chapter: 'U13', id: 'contrast', label: '分辨明暗' },
  { chapter: 'U13', id: 'restore', label: '复原标定' },
  { chapter: 'U13', id: 'band', label: '数清方向' },
  { chapter: 'U14', id: 'window', label: '移动时间窗' },
  { chapter: 'U14', id: 'squeeze', label: '算宽度下界' },
  { chapter: 'U15', id: 'pairing', label: '设计短尺' },
  { chapter: 'U15', id: 'haar', label: '拼回八拍' },
  { chapter: 'U15', id: 'offset', label: '错开一拍' },
  { chapter: 'U15', id: 'radar', label: '雷达辨距' },
  { chapter: 'U15', id: 'sign', label: '查验路标' },
  { chapter: 'U15', id: 'impact', label: '保住颠簸' },
  { chapter: 'U15', id: 'lamps', label: '独立验灯' },
  { chapter: 'U16', id: 'alarm', label: '两端报警' },
  { chapter: 'U16', id: 'lift', label: '升起一列' },
  { chapter: 'U16', id: 'kernel', label: '核的捷径' },
  { chapter: 'U16', id: 'width', label: '选择宽度' },
  { chapter: 'U17', id: 'hinge', label: '调神经元' },
  { chapter: 'U17', id: 'train', label: '学走一步' },
  { chapter: 'U17', id: 'unseen', label: '留出新点' },
  { chapter: 'U18', id: 'share', label: '共用一把尺' },
  { chapter: 'U18', id: 'boundary', label: '任务与边界' },
  { chapter: 'U18', id: 'query', label: '按内容找' },
  { chapter: 'U19', id: 'encode', label: '接第三路' },
  { chapter: 'U19', id: 'sparse', label: '两种最小' },
  { chapter: 'U19', id: 'twins', label: '稀疏双解' },
  { chapter: 'U19', id: 'law', label: '换点查方程' },
  { chapter: 'U20', id: 'shifts', label: '轮班记录' },
  { chapter: 'U20', id: 'audit', label: '审查 AI' },
  { chapter: 'U20', id: 'diagnose', label: '五幕会诊' },
  { chapter: 'U20', id: 'blind', label: '盲审修图' },
  { chapter: 'U20', id: 'leak', label: '检查泄漏' },
  { chapter: 'U20', id: 'wire', label: '设计接线' },
  { chapter: 'U20', id: 'signoff', label: '星点验收' },
  { chapter: 'U20', id: 'notebook', label: '我的手记' },
] as const;

export type DiscoveryStep = typeof DISCOVERY_STEPS[number];
export type StepId = DiscoveryStep['id'];

export const PROJECT_LINKS = {
  project: { act: 1, name: '第一幕', chapter: 'U03', anchor: 'send' },
  project2: { act: 2, name: '第二幕', chapter: 'U07', anchor: 'compare' },
  project3: { act: 3, name: '第三幕', chapter: 'U10', anchor: 'hall' },
  project5: { act: 5, name: '第五幕', chapter: 'U20', anchor: 'blind' },
  project4: { act: 4, name: '第四幕', chapter: 'U15', anchor: 'radar' },
} as const;

// 仅用于查找相关进阶材料。问题归属和步骤导航由 questionGuides 定义。
export function discoverySection(step: DiscoveryStep) {
  if (['blind', 'leak', 'wire', 'signoff'].includes(step.id)) return 'project5';
  if (['radar', 'sign', 'impact', 'lamps'].includes(step.id)) return 'project4';
  if (['hall', 'listen', 'beacon', 'commission'].includes(step.id)) return 'project3';
  if (['compare', 'relay', 'independent'].includes(step.id)) return 'project2';
  return ['send', 'channel', 'verify'].includes(step.id) ? 'project' : step.chapter;
}

// 兼容旧的步骤书签，章号本身始终表示正文。
export function discoveryStep(chapter: string, anchor: string | null) {
  return anchor ? DISCOVERY_STEPS.find(step => step.chapter === chapter && step.id === anchor) : undefined;
}
