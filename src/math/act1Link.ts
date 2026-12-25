import { vecDot } from './common';
import { DETAIL, FLAT, PHOTO, SIDES, measure } from './discovery';
import { EDGES, projectPair, RULERS, scanStrip } from './act1Discovery';
import { matVec2, type Mat2, type Vec2 } from './u03';

export const SEND_GOALS = ['整体最接近', '保住条纹'] as const;
export const LINK_MODES = ['原样', '取整', '受干扰', '错一格'] as const;

export function checkPair(rulers: number[], answers: string[], goal: number) {
  const [i, j] = rulers;
  if (!RULERS[i] || !RULERS[j] || i === j) return '需要从四把尺子中选两把不同的。';
  const plan = projectPair(i, j);
  const expected = [plan.a, plan.b];
  for (let k = 0; k < 2; k++) {
    if (!answers[k]?.trim()) return '请给两把尺子都填上份数。';
    if (Number(answers[k]) !== expected[k]) {
      const { name, values } = RULERS[rulers[k]];
      const { reading, self } = measure(PHOTO, values);
      return `再看“${name}”。原图读数是 ${reading}，每份模板量自己是 ${self}。需要几份？`;
    }
  }
  if (!rulers.includes(0)) return '这些份数算对了。两种模板的四格加起来都是零，怎样才能保住平均亮度？';
  if (goal === 0 && plan.error !== projectPair(0, 1).error) {
    return `平均亮度对了。当前误差平方和为 ${plan.error}。试着换掉另一把尺子，看哪一种能补回更多偏差。`;
  }
  if (goal === 1 && vecDot(plan.image, DETAIL) !== vecDot(PHOTO, DETAIL)) {
    return '读数和份数都算对了。但接收端量到的条纹读数为 0，原图读到 4。哪把尺子能专门留下这份差异？';
  }
  return null;
}

// 导频和数据各用一条轨道，共用起点。直接用相关峰决定数据的接收窗口。
export const PILOT = [0, 0, ...DETAIL, 0, 0] as const;
export const PILOT_SCAN = scanStrip(PILOT);

export function sendPhoto(goal: number, mode: number, align = false) {
  const shape = goal === 1 ? DETAIL : SIDES;
  const plan = projectPair(0, goal === 1 ? 2 : 1);
  const exact = [plan.a, plan.b];
  // 为了让因果关系可复核，每种试验只动一个条件。
  const encoded = mode === 1 ? exact.map(x => 2 * Math.round(x / 2)) : exact;
  const pulses = SIDES.map((x, i) => x * encoded[0] + DETAIL[i] * encoded[1]);
  const wave = [0, 0, ...pulses.map((v, i) => v + (mode === 2 ? DETAIL[i] : 0)), 0, 0];
  const start = mode === 3 && !align ? 3 : PILOT_SCAN.start;
  const packet = wave.slice(start, start + 4);
  const recovered = [measure(packet, SIDES).coefficient, measure(packet, DETAIL).coefficient];
  const image = FLAT.map((x, i) => x * recovered[0] + shape[i] * recovered[1]);
  const sourceError = plan.error;
  const linkError = image.reduce((sum, x, i) => sum + (x - plan.image[i]) ** 2, 0);
  const totalError = image.reduce((sum, x, i) => sum + (x - PHOTO[i]) ** 2, 0);
  return { plan, exact, encoded, pulses, wave, start, packet, recovered, image, sourceError, linkError, totalError };
}

export const CHECK_PHOTO = [7, 3, 3, 7] as const;
export function checkEdges(signs: number[], answers: string[]) {
  if (!EDGES.every((x, i) => signs[i] === x)) {
    if (vecDot(FLAT, signs) !== 0) return '把四格都调亮 1，边缘与中间的差异不变。你的读数也能保持不变吗？';
    if (signs[0] !== signs[3]) return '交换第 1 和第 4 格，两端的平均值没有变。检查这两个位置的权重。';
    return '两端比中间亮时要读到正数。请核对加减方向。';
  }
  const coefficients = [FLAT, EDGES].map(u => measure(CHECK_PHOTO, u).coefficient);
  if (answers.length !== 2 || answers.some(v => !v.trim())) return '还要填写两份系数。';
  if (Number(answers[0]) !== coefficients[0]) return '权重通过了。请再算一次底色的份数。';
  if (Number(answers[1]) !== coefficients[1]) return '试把第二个系数乘回你的模板，加上底色。能拼出给定的记录吗？';
  return null;
}

export function checkPeak(entries: string[]) {
  const row = entries.map(Number);
  if (entries.length !== 4 || entries.some(v => !v.trim()) || !row.every(n => Number.isInteger(n) && n >= 0 && n <= 10)) {
    return '请把四个亮度都填成 0 到 10 之间的整数。';
  }
  if (vecDot(row, FLAT) !== vecDot(CHECK_PHOTO, FLAT)) return '底色变了。试着让四格的总和保持不变。';
  if (vecDot(row, EDGES) !== vecDot(CHECK_PHOTO, EDGES)) return '底色相同。两端的和减去中间的和，是否也保持不变？';
  if (Math.max(...row) < 8) return '两个读数都吻合。但你的图同样没有亮度达到 8。能让其中一格触发警报吗？';
  return null;
}

// 一个不对称的例子。总量固定，每轮的偏差乘 1/4。两根特征轴不垂直。
export const TRANSFER_RULE: Mat2 = [[.75, .5], [.25, .5]];
export const WATER: Vec2 = [16, 32];
export const TANK_TASK = '两只水箱，每轮同时从左送出原水量的四分之一给右边，从右送出原水量的一半给左边。找一对保持不动的正整数水量。若从平衡状态给左边少放 1 升、右边多放 1 升，一轮后这份偏差还剩原来的几倍？从左 16 升、右 32 升开始，两轮后各有多少？';

export function checkTank(entries: string[]) {
  const [a, b, factor, l, r] = entries.map(Number);
  if (entries.length !== 5 || entries.some(s => !s.trim())) return '需要一对平衡水量、一个倍数和两轮后的水量。';
  if (![a, b].every(n => Number.isSafeInteger(n) && n > 0)) return '请用一对正整数表示平衡水量。';
  if (a !== 2 * b) return `左边送出 ${a / 4} 升，右边送出 ${b / 2} 升。要让两边都不变，先让流出去的量和收到的量相等。`;
  const deviation = matVec2(TRANSFER_RULE, [-1, 1]);
  if (factor !== deviation[1]) return '平衡比例找对了。只跟踪多出来的那 1 升和少掉的那 1 升。右边留下自己偏差的一半，还要加上左边偏差的四分之一。';
  if (l + r !== WATER[0] + WATER[1]) return '前两项正确。水只在两箱之间转移，两轮后总量应该保持不变。';
  const end = matVec2(TRANSFER_RULE, matVec2(TRANSFER_RULE, WATER));
  if (l !== end[0] || r !== end[1]) return '总水量对了。先按你找到的比例分配全部 48 升，再把初始偏差连续缩小两次，加回平衡水量。';
  return null;
}
