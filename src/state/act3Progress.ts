import { same, sameNumeric, tidy } from '../math/shiftDiscovery';
import { LONG_ANGLE, PANEL_GAINS, PANEL_OUTPUTS, stepAxes } from '../math/frameDiscovery';
import { HALL_LABELS, nightTrial, pipeCheck, RANKS } from '../math/act3Transfer';
import { inRange } from './act1Progress';

export const initialAct3 = {
  bracePercent: 45, bracePrediction: -1, firstBrace: '', braceFound: false, braceReason: -1,
  tipQuarter: 5, tipFree: false, tipsFound: [false, false, false, false], tipRule: -1,
  pluckAmounts: ['', ''], firstPluck: '', pluckPassed: false, pluckSeen: false, pluckGuess: -1,
  loopAmounts: ['', ''], loopPassed: false, loopIndex: 0, loopRead: [false, false, false], loopRule: -1,
  rateTick: 0, turnTick: 1, sampleTick: 2, poleTargets: [false, false], timeRule: -1,
  burstAmounts: ['', ''], burstPassed: false, burstGuess: -1, burstStep: 0, burstLate: false, burstReason: -1,
  trialAngle: 90, axisFirst: -1, axisFound: false, axisRule: -1,
  frameChoice: -1, frameSum: ['', '', ''], frameDiff: ['', '', ''], frameSeen: false,
  frameGains: ['', ''], framePassed: false, firstGains: '',
  layerPlan: [true, true], layerChoice: -1, layerAnswer: ['', ''], layerPassed: false, lostDirection: false, lossRule: -1,
  cloudAngle: 0, cloudCenter: false, cloudFound: [false, false], cloudReason: -1,
  hallMode: -1, hallSite: 1, hallGain: '', hallLocated: false, hallScale: 10, hallFixed: false, firstHall: '',
  micSites: [1, 3], micAngle: 0, micNull: false, micBest: false, micRule: -1,
  nightPick: 0, nightVotes: [-1, -1], nightFirst: '', nightPassed: false, nightCheck: -1,
  pipeShapes: ['', ''], pipeSite: -1, pipeAmounts: ['', '', '', ''], pipeVerdict: -1, pipePassed: false,
  pipeHints: 0, pipeAttempts: 0, firstPipe: '', modeNote: '',
  boxAmounts: ['', ''], boxChoice: -1, boxPassed: false,
};
export type Act3Progress = typeof initialAct3;

export const BRACE_GUESSES = ['只剩甲', '只剩乙', '两种都行', '两种都不行'];
export const BURST_GUESSES = ['继续越变越大', '会逐渐趋近零', '永远停在新长度'];
export const MODE_REVIEW = [
  '先写约束。测的是什么量？边缘要求值为零，还是斜率为零？候选形状也满足内部的运动规律吗？',
  '逐个追踪。分解后的每一项怎样随时间变？测点会不会刚好漏掉某个模式？',
  '区别时间尺度。要问一直重复的结果，还是一次操作最能放大、最容易漏掉的方向？',
  '约定什么叫好。固定单位和误差标准，把方案用在另一份数据上，再专门查一次你最怕丢掉的细节。',
];

export function panelCorrect(p: Act3Progress) {
  return p.frameChoice === 1 && sameNumeric(p.frameSum, PANEL_OUTPUTS[0]) && sameNumeric(p.frameDiff, PANEL_OUTPUTS[1]);
}
export function bestSites(sites: number[]) {
  return same(sites, [0, 4]) || same(sites, [4, 0]);
}
export function completedAct3(p: Act3Progress) {
  return {
    brace: p.braceFound && p.braceReason === 1,
    ends: p.tipsFound.every(Boolean) && p.tipRule === 2,
    pluck: p.pluckPassed && p.pluckSeen && p.pluckGuess === 1,
    echo: p.loopPassed && p.loopRead.every(Boolean) && p.loopRule === 2,
    poles: p.poleTargets.every(Boolean) && p.timeRule === 1,
    surge: p.burstPassed && p.burstLate && p.burstReason === 1,
    stretch: p.axisFound && p.axisRule === 2,
    frames: p.framePassed,
    rank: p.layerPassed && p.lostDirection && p.lossRule === 0,
    cloud: p.cloudFound.every(Boolean) && p.cloudReason === 1,
    hall: p.hallFixed,
    listen: p.micNull && p.micBest && p.micRule === 1,
    beacon: p.nightPassed && p.nightCheck === 1,
    commission: p.pipePassed,
  };
}

export function sanitizeAct3(p: Act3Progress) {
  const ranges = {
    bracePercent: [15, 90], bracePrediction: [-1, 3], braceReason: [-1, 2], tipQuarter: [0, 12], tipRule: [-1, 2],
    pluckGuess: [-1, 2], loopIndex: [0, 2], loopRule: [-1, 2], rateTick: [-2, 2], turnTick: [0, 6],
    sampleTick: [1, 2], timeRule: [-1, 2], burstGuess: [-1, 2], burstStep: [0, 12], burstReason: [-1, 2],
    trialAngle: [0, 180], axisFirst: [-1, 180], axisRule: [-1, 2], frameChoice: [-1, 2], layerChoice: [-1, 1],
    lossRule: [-1, 2], cloudAngle: [0, 180, 5], cloudReason: [-1, 2], hallMode: [-1, 2], hallSite: [0, 4],
    hallScale: [5, 10], micAngle: [0, 180, 5], micRule: [-1, 2],
    nightPick: [0, RANKS.length - 1], nightCheck: [-1, 2], pipeSite: [-1, 2],
    pipeVerdict: [-1, 2], pipeHints: [0, 3], boxChoice: [-1, 2],
  } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [min, max, step = 1] = ranges[key];
    if (!inRange(p[key], min, max) || (p[key] - min) % step !== 0) p[key] = initialAct3[key];
  }
  if (!Number.isSafeInteger(p.pipeAttempts) || p.pipeAttempts < 0) p.pipeAttempts = 0;
  if (!p.micSites.every(x => inRange(x, 0, 4))) p.micSites = initialAct3.micSites;
  if (!p.nightVotes.every(x => inRange(x, -1, RANKS.length - 1))) p.nightVotes = initialAct3.nightVotes;
  p.pluckPassed &&= sameNumeric(p.pluckAmounts, [2, 1]);
  p.pluckSeen &&= p.pluckPassed;
  p.loopPassed &&= sameNumeric(p.loopAmounts, [-.5, -1]);
  if (!p.loopPassed) p.loopRead = initialAct3.loopRead;
  p.burstPassed &&= sameNumeric(p.burstAmounts, [2, .5]);
  p.burstLate &&= p.burstPassed && p.burstGuess >= 0;
  p.frameSeen &&= panelCorrect(p);
  p.framePassed &&= p.frameSeen && sameNumeric(p.frameGains, PANEL_GAINS);
  p.layerPassed &&= p.layerChoice === 0 && sameNumeric(p.layerAnswer, [1, 2]);
  p.lostDirection &&= p.layerPassed;
  p.hallLocated &&= p.hallMode === 1 && p.hallSite === 2 && sameNumeric([p.hallGain], [-1.25]);
  p.hallFixed &&= p.hallLocated && p.hallScale === 7;
  p.nightPassed &&= same(p.nightVotes, [nightTrial().best, nightTrial().first]);
  if (!p.nightPassed) p.nightCheck = -1;
  p.pipePassed &&= !pipeCheck(p.pipeShapes, p.pipeSite, p.pipeAmounts, p.pipeVerdict);
  p.boxPassed &&= sameNumeric(p.boxAmounts, [4, .5]) && p.boxChoice === 1;
}

export function act3Notes(p: Act3Progress) {
  const done = completedAct3(p);
  const notes: string[] = [];
  if (p.firstBrace) notes.push(`鼓面首次预测　${p.firstBrace}`);
  if (done.brace) notes.push('把固定圈放在约 61% 半径处。乙的节圆始终不动，甲在这圈还有起伏。只检查某一张快照不够。');
  if (done.ends) notes.push('左端固定。右端固定时，先找到 1、2 段半波。改成自由端，检查斜率，先找到 0.5、1.5 段半波。');
  if (p.firstPluck) notes.push(`弦上两点首次分解　${p.firstPluck}`);
  if (done.pluck) notes.push('把 (3, 1) 分成 2 份同向和 1 份反向。第一模式过四分之一周期，两点变成 (−1, 1)。两端始终合格，合起来的形状仍会变。');
  if (done.echo) notes.push('8、−4、2、−1 每步乘 −0.5。负号管翻面，绝对值管大小。−1 等幅，−1.25 增长。');
  if (done.poles) notes.push('同一个衰减振动，每秒记一次得到 −0.5，半秒记一次得到约 0.707i。两次半步相乘等于整步。');
  if (p.burstGuess >= 0) notes.push(`一步放大后，我预测“${BURST_GUESSES[p.burstGuess]}”。`);
  if (done.surge) notes.push('有单向耦合时，(0, 1) 一步到 (2, 0.5)，第 12 步长度已小于 0.012。所有初始状态最终趋零，短期仍会放大。');
  if (p.axisFirst >= 0) notes.push(`第一次试选 ${p.axisFirst}°，一步后长度为 ${tidy(stepAxes(p.axisFirst).lengths[0], 4)}。`);
  if (done.stretch) notes.push(`沿约 ${tidy(LONG_ANGLE, 3)}° 输入一步伸长最多，约 2.118 倍。垂直的另一路输出与它正交。输入、输出要各配一套方向。`);
  if (p.firstGains) notes.push(`双旋钮的首次倍率　${p.firstGains}`);
  if (done.frames) notes.push('同向、反向试输入，三窗响应 (4, 1, 1) 与 (0, 1, −1) 垂直。除以各自输入长度 √2，奇异值是 3 和 1。');
  if (done.rank) notes.push('只保留第一层，矩阵误差平方和为 1。输入 (3, 1) 的输出误差平方和为 2。换成 (1, −1)，整个响应都会丢掉。');
  if (done.cloud) notes.push('五个点的中心在 (5, 5)。把直线移到中心再转至 135°，垂距平方和从过原点时最好的 29 降到 3。');
  if (p.firstHall) notes.push(`礼堂首次定位　${p.firstHall}`);
  if (done.hall) notes.push(`第一支话筒在 ¼ 处漏掉第二模式。移到${HALL_LABELS[2]}量得每步乘 −1.25。保留 70% 使它变成 −0.875，保留 80% 仍等幅。`);
  if (done.listen) notes.push('两支话筒在 ¼、¾ 处都漏掉第二模式。移到左右墙后，任意单位输入的读数长度都是 √2。');
  if (p.nightFirst) notes.push(`夜景首次选层　${p.nightFirst}`);
  if (done.beacon) notes.push(`第一对夜景在给定六档中，全图均方误差最小选 ${RANKS[p.nightVotes[0]]} 层，能判亮灭的最低档选 ${RANKS[p.nightVotes[1]]} 层。另一对样本两者都选 12 层。`);
  if (p.firstPipe) notes.push(`验管首次提交　${p.firstPipe}`);
  if (done.commission) notes.push(`验管第 ${p.pipeAttempts} 次通过，${p.pipeHints ? '打开过提示' : '未打开提示'}。左开右闭的声压形状取 0.5、1.5 段半波。我在 ⅓ 处补测，第二模式从 −1 到 1.5，每拍乘 −1.5。第 2 拍封口处实测 3.25。`);
  if (p.modeNote.trim()) notes.push(`我会怎样检验一个新系统　${p.modeNote.trim()}`);
  if (p.boxPassed) notes.push('两台装置一步的奇异值相同。甲沿横向每步翻倍，乙两步后所有方向都缩为一半。最大奇异值不能代替长期判据。');
  return notes;
}
