import { scanStrip, stripeTest, testDirection, TEST_STRIPS, TRUST_LABELS } from '../math/act1Discovery';
import { checkEdges, checkPeak, checkTank } from '../math/act1Link';
import { SIDES } from '../math/discovery';

export const initialAct1 = {
  stripeGuess: -1, stripeSigns: [...SIDES] as number[], stripesPassed: false,
  scanStart: 0, firstStart: -1, peakFound: false, threshold: 3, thresholdPassed: false,
  noiseGuesses: [-1, -1], noiseFirst: [-1, -1],
  tone: [3, 0], tonePassed: false, editChoices: [-1, -1],
  direction: [1, 0], axes: [0, 0, 0, 0],
  blurGuess: -1, blurAnswers: ['', ''], blurPassed: false,
  shadeFirst: -1, shadeGuess: -1, shadeAnswers: ['', ''], shadePassed: false,
  sendGoal: 0, sendRulers: [0, -1], sendAnswers: ['', ''], sent: [false, false], lastSent: -1,
  linkMode: 0, linkTrials: [true, false, false, false], aligned: false, linkVerdict: -1,
  edgeSigns: [...SIDES] as number[], edgeAnswers: ['', ''], edgePassed: false, swapBasis: -1, swapAnswers: ['', ''], swapPassed: false,
  firstPeak: '', peakRow: ['', '', '', ''], peakPassed: false, extraPeak: -1,
  actReflection: '',
  tank: ['', '', '', '', ''], firstTank: '', tankPassed: false,
};

export type Act1Progress = typeof initialAct1;
export const signalPeak = scanStrip(TEST_STRIPS[0]);
export const blankPeak = scanStrip(TEST_STRIPS[1]);

export function inRange(value: number, min: number, max: number) {
  return Number.isInteger(value) && value >= min && value <= max;
}
export function passesThreshold(value: number) {
  return value > blankPeak.peak && value <= signalPeak.peak;
}

export function validPair(values: string[], x: number, y: number) {
  return values[0].trim() !== '' && values[1].trim() !== '' && +values[0] === x && +values[1] === y;
}

// 基础结构已由 restoreProgress 检查。这里只核对控件范围及答案之间的依赖。
export function sanitizeAct1(p: Act1Progress) {
  for (const key of ['stripeSigns', 'edgeSigns'] as const) {
    if (!p[key].every(x => Math.abs(x) === 1)) p[key] = initialAct1[key];
  }
  for (const key of ['noiseGuesses', 'noiseFirst', 'sendRulers'] as const) {
    if (!p[key].every(v => inRange(v, -1, 3))) p[key] = initialAct1[key];
  }
  for (const key of ['stripeGuess', 'linkVerdict', 'extraPeak'] as const) {
    if (!inRange(p[key], -1, 2)) p[key] = -1;
  }
  for (const key of ['blurGuess', 'shadeFirst', 'shadeGuess', 'lastSent', 'swapBasis'] as const) {
    if (!inRange(p[key], -1, 1)) p[key] = -1;
  }
  if (!p.editChoices.every(v => inRange(v, -1, 1))) p.editChoices = initialAct1.editChoices;
  if (!p.tone.every((v, i) => inRange(v, i ? -5 : 0, i ? 5 : 10))) p.tone = initialAct1.tone;
  if (!p.direction.every(v => inRange(v, -2, 2))) p.direction = initialAct1.direction;
  if (!p.axes.every(v => inRange(v, -2, 2)) ||
    (p.axes.some(Boolean) && testDirection([p.axes[0], p.axes[1]], []).issue) ||
    (p.axes.slice(2).some(Boolean) && testDirection([p.axes[2], p.axes[3]], p.axes.slice(0, 2)).issue)) {
    p.axes = initialAct1.axes;
  }
  if (!inRange(p.scanStart, 0, signalPeak.scores.length - 1)) p.scanStart = 0;
  if (!inRange(p.firstStart, -1, signalPeak.scores.length - 1)) p.firstStart = -1;
  if (!inRange(p.threshold, 1, 10)) p.threshold = initialAct1.threshold;
  if (!inRange(p.sendGoal, 0, 1)) p.sendGoal = 0;
  if (p.sendRulers[0] === p.sendRulers[1] && p.sendRulers[0] >= 0) p.sendRulers = initialAct1.sendRulers;
  if (!inRange(p.linkMode, 0, 3)) p.linkMode = 0;
  if (!p.linkTrials[0] || !p.linkTrials[p.linkMode]) p.linkTrials = p.linkTrials.map((v, i) => i === 0 || i === p.linkMode || v);
  p.aligned &&= p.linkTrials[3];
  p.stripesPassed &&= stripeTest(p.stripeSigns).valid && p.stripeGuess !== -1;
  p.thresholdPassed &&= p.peakFound && passesThreshold(p.threshold);
  p.tonePassed &&= p.tone[0] === 5 && p.tone[1] === 2;
  p.blurPassed &&= p.blurGuess === 1 && validPair(p.blurAnswers, 4, 6);
  p.shadePassed &&= p.shadeGuess === 0 && validPair(p.shadeAnswers, 3, 3.5);
  if (!p.sent[p.lastSent]) p.lastSent = -1;
  p.edgePassed &&= !checkEdges(p.edgeSigns, p.edgeAnswers);
  p.swapPassed &&= p.edgePassed && p.swapBasis === 1 && validPair(p.swapAnswers, 5, -2);
  p.peakPassed &&= p.swapPassed && !checkPeak(p.peakRow);
  if (!p.peakPassed) p.extraPeak = -1;
  p.tankPassed &&= !checkTank(p.tank);
}

export function act1Notes(p: Act1Progress) {
  const notes: string[] = [];
  if (p.stripeGuess >= 0) notes.push(`比较左右读数时，我最初猜“${['甲更大', '一样大', '丙更大'][p.stripeGuess]}”。甲、丙的左右读数都为 8。`);
  if (p.stripesPassed) notes.push('用 (−1, 1, −1, 1) 区分两张图的条纹方向，分别读到 4 和 −4。');
  if (p.firstStart >= 0) notes.push(`移动模板时，我最初把起点选在第 ${p.firstStart + 1} 格。`);
  if (p.thresholdPassed) notes.push(`有标记的带子在第 ${signalPeak.start + 1} 格读到 ${signalPeak.peak}。空白带也有峰值 ${blankPeak.peak}。我用阈值 ${p.threshold} 区分了这两条样带。`);
  if (p.noiseFirst[1] >= 0) notes.push(`第 4 格的误差增大到 3 倍时，我首次选了“${TRUST_LABELS[p.noiseFirst[1]]}”。`);
  if (p.noiseGuesses[0] === 0 && p.noiseGuesses[1] === 2) notes.push('比较全部 16 种误差组合后，我给同样可靠的读数等权，给误差幅度为三倍的第 4 格九分之一权重。');
  if (p.tonePassed) notes.push('我把左 3 右 7 改写成底色 5、半差 2，换回后仍是 (3, 3, 7, 7)。');
  if (p.axes[2]) notes.push(`我自己找出的两条混光方向　(${p.axes.slice(0, 2).join(', ')}) 和 (${p.axes.slice(2).join(', ')})。一起变亮或变暗时不变，一增一减且幅度相同时减半。`);
  if (p.blurPassed) notes.push('两边各混入对面四分之一的亮度，底色不变，半差减半。两条算法都得到左 4、右 6。');
  if (p.shadeFirst >= 0) notes.push(`换成遮光片时，我先试了“${p.shadeFirst ? '底色、半差' : '左、右'}”。`);
  if (p.shadePassed) notes.push('只遮右半边时，直接记左右亮度更简单。能把变化分开计算的坐标取决于操作。');
  if (p.sent[0]) notes.push('只发两个数时，我用底色 5 和左右 2 得到误差平方和 4，条纹读数变成 0。');
  if (p.sent[1]) notes.push('要保住平均亮度和条纹，我发送底色 5 和条纹 1。现在误差平方和为 16，条纹读数仍是 4。');
  if (p.aligned) notes.push('我用标记的相关峰找回接收窗口。对齐能修复错位，无法补回发送前就舍弃的方向。');
  if (p.edgePassed) notes.push('独立测量两端与中间的差异时，我用 (1, −1, −1, 1)，传送底色 5 和两端 2。');
  if (p.swapPassed) notes.push('把展柜两端与中间的亮度对调，用底色和半差来记，底色不变，半差乘以 −1。');
  if (p.firstPeak) notes.push(`我的首份过亮反例　${p.firstPeak}`);
  if (p.peakPassed) notes.push(`已核验　(${p.peakRow.join(', ')}) 和 (7, 3, 3, 7) 发出同一对数，只有前者触发警报。`);
  if (p.extraPeak === 1) notes.push('只要知道是否过亮，可以再传一个是否达到 8 的标志。');
  if (p.actReflection.trim()) notes.push(`我的选尺方法　${p.actReflection}`);
  if (p.firstTank) notes.push(`水箱复测首次作答　${p.firstTank}`);
  if (p.tankPassed) notes.push(`水箱复测通过　我找到的平衡水量是左 ${p.tank[0]}、右 ${p.tank[1]}。从左 16 右 32 出发，偏差每轮保留四分之一，两轮后左 31、右 17。`);
  return notes;
}
