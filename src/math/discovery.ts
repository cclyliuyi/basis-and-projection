import { vecDot } from './common';

export const PHOTO = [2, 4, 6, 8] as const;
export const MIRROR = [...PHOTO].reverse();
export const FLAT = [1, 1, 1, 1] as const;
export const SIDES = [-1, -1, 1, 1] as const;
export const DETAIL = [-1, 1, -1, 1] as const;
export const SWAP_LEFT = [PHOTO[1], PHOTO[0], PHOTO[2], PHOTO[3]] as const;

export function redistribute(amount: number) {
  const pixels = [5 - amount, 5, 5, 5 + amount];
  return { pixels, average: mean(pixels), alarm: Math.max(...pixels) >= 8 };
}

export function mean(x: readonly number[]) {
  return x.reduce((s, v) => s + v, 0) / x.length;
}

export function measure(x: readonly number[], u: readonly number[]) {
  if (x.length !== u.length) throw new RangeError('数据与模板格数不同');
  const self = vecDot(u, u);
  if (!self) throw new RangeError('全零模板不能标定份数');
  const reading = vecDot(x, u);
  return { reading, self, coefficient: reading / self };
}

/** 这里的底色与左右模板正交。固定底色后，允许试拼任意份数。 */
export function fitPhoto(copies: number, scale = 1, grey = mean(PHOTO)) {
  const template = SIDES.map(v => v * scale);
  const image = template.map(v => grey + copies * v);
  const residual = PHOTO.map((v, i) => v - image[i]);
  return { template, image, residual, error: vecDot(residual, residual), ...measure(PHOTO, template) };
}

export function inspectWeights(w: readonly number[]) {
  const reading = vecDot(PHOTO, w);
  const mirror = vecDot(MIRROR, w);
  const shift = vecDot(FLAT, w);
  const swap = vecDot(SWAP_LEFT, w);
  const grouped = w[0] === w[1] && w[2] === w[3];
  return { reading, mirror, shift, swap, grouped, valid: shift === 0 && grouped && reading > 0 };
}

export const GRID_SIZES = [4, 8, 16, 64, 0] as const;

/** 0 表示使用精确积分。非零时，分子与分母采用相同的中点求积规则。 */
export function squareToSine(count: typeof GRID_SIZES[number], normalized: boolean) {
  const scale = normalized ? 1 / Math.sqrt(Math.PI) : 1;
  const dx = count ? 2 * Math.PI / count : 0;
  const heights = Array.from({ length: count }, (_, i) =>
    Math.abs(Math.sin(-Math.PI + (i + 0.5) * dx)) * scale);
  const reading = count ? heights.reduce((a, v) => a + v * dx, 0) : 4 * scale;
  const self = count ? vecDot(heights, heights) * dx : Math.PI * scale ** 2;
  const coefficient = reading / self;
  return { heights, dx, reading, self, coefficient, scale, amplitude: coefficient * scale };
}

export const SHIFTS = [3, 9, 5, 7] as const;
export const REPORT = [8, 12, 8, 12, 8, 12] as const;
export const SHIFT_LABELS = ['白班一', '夜班一', '白班二', '夜班二'];
export const SHIFT_FIELDS = ['机器读数', '模板量自己的读数', '从平均值出发所需的份数', '夜班平均多几件'];

export const LIGHT = [13, 2, 4, 11, 1, 5] as const;
export const LIGHT_GROUPS = ['窗边', '里侧', '里侧', '窗边', '里侧', '里侧'] as const;
export const LIGHT_FIELDS = ['本次读数', '从六格均值出发，需要几份模板', '窗边平均比里侧亮多少'];

/** 检验一整类测量，接受任意允许的正比例缩放。目标是保住两个组均值。 */
export function checkLight(weights: readonly string[], answers: readonly string[]) {
  const w = weights.map(Number);
  if (w.length !== LIGHT.length || weights.some(v => !v.trim()) ||
    w.some(n => !Number.isInteger(n) || Math.abs(n) > 6)) return '每个测点都要选一个权重。';
  const drift = w.reduce((a, b) => a + b, 0);
  if (drift) return `如果六个测点全是 1，两组一样亮，这台机器却会读到 ${drift}。`;
  for (const [i, group] of LIGHT_GROUPS.entries()) {
    const j = LIGHT_GROUPS.indexOf(group);
    if (w[i] !== w[j]) return `把第 ${j + 1} 和第 ${i + 1} 个测点的数值交换，${group}均值不变。你的读数也能保持不变吗？`;
  }
  if (w[0] <= 0) return '如果只把窗边两点调亮，机器能读出正数吗？';
  const { reading, coefficient } = measure(LIGHT, w);
  if (answers.length !== 3 || answers.some(v => !v.trim())) return '还需要填写三项结果。';
  if (Number(answers[0]) !== reading) return '这组权重符合要求。请核对本次记录逐格相乘后的总和。';
  if (Number(answers[1]) !== coefficient) return '这组权重和读数都通过了。把你写的份数乘回模板，加上底色，看看能否保住两组的平均数。';
  const diff = mean(LIGHT.filter((_, i) => LIGHT_GROUPS[i] === '窗边')) -
    mean(LIGHT.filter((_, i) => LIGHT_GROUPS[i] === '里侧'));
  if (Number(answers[2]) !== diff) return '重建的份数已经正确。请核对两组的平均亮度差。';
  return null;
}

export function checkShifts(weights: readonly string[], answers: readonly string[]) {
  const w = weights.map(Number);
  if (w.length !== 4 || !w.every(n => Math.abs(n) === 2)) return '请给四个班次都选一个权重。';
  if (vecDot(FLAT, w) !== 0) return '假如四个班次都生产 1 件，两组没有差别。你的读数会是 0 吗？';
  if (w[0] !== w[2]) return '两次白班的权重不同。只交换它们的产量，白班均值会变吗？';
  if (w[0] > 0) return '分组正确。如果夜班产量增加，你的读数会增大还是减小？';
  const { reading, self, coefficient } = measure(SHIFTS, w);
  const expected = [reading, self, coefficient, vecDot(SHIFTS, DETAIL) / 2];
  const hints = [
    '先算第一格。3 乘 −2 得多少？其余三格也要带上符号，再相加。',
    '读数算对了。量模板自己时，负数也要乘它自己。',
    '你已经知道一份模板值多少。要凑出机器读数，需要多少份？',
    '前三项正确。分别求夜班和白班的平均值，再计算两者的差。',
  ];
  for (let i = 0; i < expected.length; i++) {
    if (!answers[i]?.trim()) return `还没有填写「${SHIFT_FIELDS[i]}」。`;
    if (Number(answers[i]) !== expected[i]) return hints[i];
  }
  return null;
}

/** 给一组真实的候选记录，检查它能否推翻“没有一场达到 15 人”。 */
export function checkAudience(entries: readonly string[]) {
  const x = entries.map(Number);
  if (x.length !== 6 || entries.some(v => !v.trim()) || !x.every(n => Number.isSafeInteger(n) && n >= 0)) {
    return '请把六场人数都填成非负整数，空白不能当成零。';
  }
  const morning = x[0] + x[2] + x[4];
  const evening = x[1] + x[3] + x[5];
  if (morning + evening !== 60) return `六场共 ${morning + evening} 人。先检查总人数是否符合平均每场 10 人。`;
  if (evening - morning !== 12) return '总体均值符合。现在比较早、晚两组各三场的总人数，晚场平均多 4 人吗？';
  if (Math.max(...x) < 15) return '这组数符合两项摘要，但峰值和 AI 的结论一致。能让某一场达到 15 人，同时保持两组总数吗？';
  return null;
}
