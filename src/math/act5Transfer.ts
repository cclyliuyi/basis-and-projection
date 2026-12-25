import { vecDot } from './common';
import { compareSuperResPhoto, createRgbImage, setPx, type RgbImage } from './mediaLab';
import { close, sameNumeric, tidy } from './shiftDiscovery';

export const ROUTES = [
  {
    case: '两张照片的均值都为 5。要查哪张左暗右亮。',
    options: ['继续比较均值', '用左右相减的模板，再用它量自己', '增加模型层数'],
    answer: 1, reason: '左右差才回应任务。内积给出读数，除以模板平方长度才得到它的份数。',
  },
  {
    case: '环形灯带的亮斑移动一格。要报新位置，不能只报有无。',
    options: ['只留最强响应', '只存全段傅里叶幅度', '在每个位置用同一把尺，保留整排响应'],
    answer: 2, reason: '位置必须跟着移动。整体最大值和全段幅度会抹掉这条线索。',
  },
  {
    case: '礼堂两种振动在现有话筒上几乎相同。反推的份数随噪声乱跳。',
    options: ['检查最弱的奇异方向，换位置再量', '一定是训练轮数不够', '把测量矩阵的最大奇异值当增长率'],
    answer: 0, reason: '最小增益很低会放大误差。先定边界允许的模式，再为容易漏听的组合补一行。',
  },
  {
    case: '录音里要同时找到短响和两个很近的音。现有仪器已能采到它们。',
    options: ['补零就能让单窗任意精细', '短窗定位，长窗辨频，错开起点复验', '只要提高采样率就好'],
    answer: 1, reason: '采样率与分析窗宽度约束不同。分开检验定位误差和串音，不能拿一个总分替代。',
  },
  {
    case: 'AI 把缺格填得很像。两份允许的原图通过同一台相机后完全相同，结论却相反。',
    options: ['把相机读数升到更高维', '采用更稀疏的那张作为事实', '说明先验，申请能分开两张图的读数'],
    answer: 2, reason: '任何只吃这些读数的确定函数，对两份输入都会返回同样的结果。偏好某个答案和证实它是两件事。',
  },
];

// 盲测照片。每格是一个 4×4 子块的平均，目标块为第 2 行第 3 列。
// 两种目标块的实测均值都能精确存为 0.5。改变隐藏纹理时实测数组逐位不变。
export const TARGET = 6;
export const TILES = [2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 4, 2, 4, 3, 2];
export const AUDIT_NAMES = ['甲', '乙', '丙'];
const engines = ['fourierAi', 'oracle', 'bilinear'] as const;
export function tileScene(striped: boolean) {
  const img = createRgbImage(16, 16);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const k = 4 * Math.floor(j / 4) + Math.floor(i / 4);
    const v = (TILES[k] + (k === TARGET && striped ? (i % 2 ? -3 : 3) : 0)) / 10;
    setPx(img, i, j, v, v, v);
  }
  return img;
}
export function tilePixels(img: RgbImage, k = TARGET) {
  return Array.from({ length: 16 }, (_, i) => {
    const x = 4 * (k % 4) + i % 4, y = 4 * Math.floor(k / 4) + Math.floor(i / 4);
    return img.data[(y * img.width + x) * 3] * 10;
  });
}
export function blindRun(striped: boolean, engine: number) {
  const output = compareSuperResPhoto(tileScene(striped), engines[engine], 16);
  const patch = tilePixels(output.out);
  const truth = tilePixels(output.orig);
  const values = Array.from(output.low.data.filter((_, i) => i % 3 === 0), v => tidy(10 * v, 5));
  const max = Math.max(...patch), target = Math.max(...truth);
  const mean = patch.reduce((s, v) => s + v, 0) / 16;
  return { values, patch, truth, max, mean, target, psnr: output.psnrDb, image: output.out, original: output.orig };
}
export function blindIssue(pair: string[]) {
  if (pair.length !== 2 || pair.some(v => !v.trim() || !(+v >= 0 && +v <= 10))) return '请填两个在 0 到 10 之间的列亮度。';
  const x = pair.map(Number);
  if (!close(x[0] + x[1], 10)) return '每种列各出现两次，原来的块均值必须仍为 5。';
  if (Math.max(...x) < 8) return '再找一个局部会达到 8 的例子，才能改变判断。';
  return '';
}

// 星点追踪。每一拍均已减去零点，四格读数属于 span{C,S}。
// 在前一拍选两次线性测量，下一拍检验旋转缩放的标定规律。
export const STAR_C = [1, 0, -1, 0], STAR_S = [0, 1, 0, -1];
export const starSignal = (a: number, b: number) => [a, b, -a, -b].map(v => v + 0);
export const starNext = (a: number, b: number) => [-b / 2 + 0, a / 2 + 0];
export const starScore = (a: number, b: number) => (a * a + b * b) / 4;
export const STAR_LIMIT = 6;
export function legalWires(w: number[]) {
  return w.length === 8 && w.every(x => [-1, 0, 1].includes(x));
}
export function instrument(w: number[]) {
  const wires = [w.slice(0, 4), w.slice(4)];
  const rows = wires.map(row => [vecDot(row, STAR_C), vecDot(row, STAR_S)]);
  const [[p, q], [r, s]] = rows, det = p * s - q * r;
  const read = (a: number, b: number) => rows.map(row => vecDot(row, [a, b]));
  const measured = read(3, 4);
  // 两次读数独立地落在各自的误差区间。逆矩阵逐行取绝对值求和。
  const adj = [[s, -q], [-r, p]];
  const inverse = det === 0 ? null : adj.map(row => row.map(v => v / det));
  const center = inverse?.map(row => tidy(vecDot(row, measured))) ?? [0, 0];
  const bound = (error: number) => {
    const radii = inverse?.map(row => error * (Math.abs(row[0]) + Math.abs(row[1]))) ?? [Infinity, Infinity];
    const min = center.map((v, i) => Math.max(0, Math.abs(v) - radii[i]));
    const max = center.map((v, i) => Math.abs(v) + radii[i]);
    // 保守区间向外保留五位小数，避免把安全边际显示得过大。
    return { radii, minScore: Math.floor(starScore(min[0], min[1]) * 1e5) / 1e5,
      maxScore: Math.ceil(starScore(max[0], max[1]) * 1e5) / 1e5 };
  };
  const fits = (a: number, b: number, eps: number) => read(a, b).every((v, i) => Math.abs(v - measured[i]) <= eps + 1e-9);
  return { rows, wires, read, det, measured, inverse, adj, center, bound, fits };
}
export const starBasis = ['四格总和与隔格交替', '两组对径差的一半', '只留最亮一格'];
export function starCounter(values: string[]) {
  if (values.length !== 4 || values.some(v => !v.trim() || !(Math.abs(+v) <= 6))) return '填满四格。每一格的偏差都在 −6 到 6 之间。';
  const [a, b, c, d] = values.map(Number);
  if (!close(a + c, 0) || !close(b + d, 0)) return '检查相对的两格。它们相加必须分别为零。';
  if (starScore(a, b) < STAR_LIMIT) return '这份记录和全零都不会触发。找一份下一拍会触发的记录。';
  return '';
}
export function validateForecast(w: number[], values: string[]) {
  const m = instrument(w), [a, b] = m.center;
  return !!m.det && sameNumeric(values, [a, b, ...starNext(a, b), starScore(a, b)]);
}
export function coarseIssue(w: number[], v: string[]) {
  if (v.length !== 2 || !v.every(x => x.trim() && Math.abs(+x) <= 6)) return '填入 a、b，各自在 −6 到 6 之间。';
  const [a, b] = v.map(Number);
  if (!instrument(w).fits(a, b, .4)) return '代回你接的两行。至少一个读数和仪器报告相差超过 0.4。';
  if (starScore(a, b) >= STAR_LIMIT) return '两路都符合。还需要一份下一拍不触发的候选。';
  return '';
}
export const LAST_RETEST = '隔日复测 · 两只储料箱本次增量都是非负数。总量为 6，两箱中至多一箱有增加。助手说“第一箱增加了 6”。你能写出两种情况吗？补存第一箱减第二箱，仪器报 −5.9，误差至多 0.2。先按原先验判断，再撤去“至多一箱”，第一箱的增加量最多是多少？';
