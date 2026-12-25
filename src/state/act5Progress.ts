import { METHOD } from '../data/throughline';
import { checkOpenTable, openTable, tableNote } from '../math/openMeasurement';
import { inRange } from './act1Progress';
import { sameNumeric } from '../math/shiftDiscovery';
import { BEST_WIDTH, WIDTHS, powerRows, trainingLoss } from '../math/featureDiscovery';
import { probeXs, stringCheck, tieIssue, usableMask } from '../math/sparseDiscovery';
import { blindIssue, coarseIssue, instrument, legalWires, ROUTES, starCounter, validateForecast } from '../math/act5Transfer';

const blank = (n: number) => Array<string>(n).fill('');
export const initialAct5 = {
  ...openTable,
  alarmGuess: -1, alarmSlope: 1, alarmBias: -1, alarmSeen: [false, false], alarmFeature: 0, alarmRule: -1,
  liftMode: 0, liftCut: 5, liftFit: false, liftNumbers: blank(2), liftPassed: false,
  kernelX: 2, kernelY: -1, kernelParts: blank(3), kernelPassed: false, kernelRule: -1,
  widthGuess: -1, kernelIndex: 0, widthChecked: [false, false, false], widthVote: -1,
  hingeT: 1, hingeA: 1, hingeValue: [''], hingePassed: false, firstHinge: '',
  gradNumbers: blank(2), gradPassed: false, trainStart: 0, trainTime: 0, trainSeen: [false, false, false], trainRule: -1,
  networkPoint: 0, firstNetwork: -1, networkVotes: blank(2), networkTest: false, networkRule: -1,
  localWeight: 1, localPassed: false, shareTurn: 0, shareMode: 0, shareTrials: [false, false], shareRule: -1,
  outputKinds: [-1, -1, -1], edgeValues: blank(2), detectorEdgePassed: false,
  lookupMode: 0, lookupReversed: false, lookupKey: 0, lookupNumbers: blank(2), lookupPassed: false, lookupSeen: [false, false], lookupRule: -1,
  sparseBasis: -1, maskRow: [1, 1, -1, -1], maskPassed: false, firstMask: '',
  sparseSlide: 0, sparseSeen: [false, false], sparseHidden: [''], sparsePassed: false,
  twinSlide: 0, twinNumbers: blank(2), twinPassed: false, twinRule: -1,
  lawAmount: 1, lawSite: 0, lawGuess: -1, lawValues: blank(2), lawChecked: false, lawRule: -1,
  routeVotes: [-1, -1, -1, -1, -1], routeFirst: [-1, -1, -1, -1, -1],
  blindEngine: 0, blindGuess: -1, blindPair: blank(2), firstBlind: '', blindPassed: false, blindRule: -1,
  leakTruth: 0, leakSeen: [false, false], leakPick: -1, leakRule: -1,
  starBasisPick: -1, starExample: blank(4), starWires: [1, 1, 1, 1, 1, -1, 1, -1],
  starCal: blank(2), starReady: false, starFirst: '', starAttempts: 0, starHints: 0,
  starPredict: blank(5), starPredicted: false, starCandidate: blank(2), starSupplement: -1, starRechecked: false,
  starEstimate: blank(2), starVerdict: -1, starPassed: false, firstForecast: '', starNote: '',
  myStudy: blank(6), binNumbers: blank(2), binRule: -1, binPassed: false,
};
export type Act5Progress = typeof initialAct5;
export const ALARM_GUESS = ['只存两轮均值就能判', '留着半差，一条直线就够', '有半差也得换打分规则'];
export const GATE_SITES = [3, 2.5, 4.5];
export const REVIEW_FIVE = METHOD.map(m => m.name + '　' + m.action);
export const STUDY_LABELS = [
  '我遇到的问题，谁根据结论做什么决定？',
  '我要保留和忽略什么？传感器怎样算出读数？',
  '什么变化应当保留？选哪组形状或特征，为什么？',
  '我能手算的一项，和可能推翻它的一对例子',
  '怎样补测、留出数据，并给出误差范围？',
  'AI 用过哪些数据？我能签哪一句，哪一句还不能？',
];
export const allChecked = (p: Act5Progress) => ROUTES.every((v, i) => p.routeVotes[i] === v.answer);
export const readyToRead = (p: Act5Progress) => p.starBasisPick === 1 && !starCounter(p.starExample) &&
  legalWires(p.starWires) && !!instrument(p.starWires).det && sameNumeric(p.starCal, [1, 1]);
// 逆矩阵可能产生循环小数，允许填到小数点后四位。判定区间始终使用未舍入的半径。
export function validRadii(values: string[], radii: number[]) {
  return values.length === 2 && values.every((v, i) => v.trim() && Math.abs(+v - radii[i]) <= 0.000050001);
}
export const justified = (p: Act5Progress) => {
  const fine = instrument(p.starWires).bound(.02);
  return p.starVerdict === 1 && fine.minScore >= 6 && validRadii(p.starEstimate, fine.radii);
};
export const finishedLaw = (p: Act5Progress) => {
  const sample = stringCheck(probeXs[p.lawSite], p.lawAmount);
  return sample.error !== 0 && sameNumeric(p.lawValues, [sample.reference, sample.value]);
};
export function completedAct5(p: Act5Progress) {
  return {
    alarm: p.alarmSeen.every(Boolean) && p.alarmFeature !== 0 && p.alarmRule === 2,
    lift: p.liftPassed,
    kernel: p.kernelPassed && p.kernelRule === 1,
    width: p.widthChecked.every(Boolean) && p.widthVote === BEST_WIDTH,
    hinge: p.hingePassed,
    train: p.gradPassed && p.trainSeen.every(Boolean) && p.trainRule === 1,
    unseen: p.networkTest && p.networkRule === 2,
    share: p.localPassed && p.shareTrials.every(Boolean) && p.shareRule === 0,
    boundary: p.detectorEdgePassed,
    query: p.lookupPassed && p.lookupSeen.every(Boolean) && p.lookupRule === 1,
    encode: p.maskPassed, sparse: p.sparsePassed, twins: p.twinPassed && p.twinRule === 2,
    law: p.lawChecked && p.lawRule === 1, diagnose: allChecked(p),
    blind: p.blindPassed && p.blindRule === 1,
    leak: p.leakSeen.every(Boolean) && p.leakPick === 1 && p.leakRule === 2,
    wire: p.starReady, signoff: p.starPassed,
  };
}

export function touchedAct5(p: Act5Progress) {
  return p.alarmGuess >= 0 || p.widthGuess >= 0 || p.routeFirst.some(v => v >= 0) ||
    !!p.firstBlind || !!p.starFirst || !!p.starNote || p.ownTried || p.myStudy.some(s => !!s.trim()) || Object.values(completedAct5(p)).some(Boolean);
}

export function sanitizeAct5(p: Act5Progress) {
  const ranges = {
    ownTask: [0, 2], ownBasis: [0, 2],
    alarmGuess: [-1, 2], alarmSlope: [-2, 2], alarmBias: [-4, 4], alarmFeature: [0, 2], alarmRule: [-1, 2],
    liftMode: [0, 2], liftCut: [-2, 14], kernelX: [-3, 3], kernelY: [-3, 3], kernelRule: [-1, 2],
    widthGuess: [-1, 2], kernelIndex: [0, 2], widthVote: [-1, 2],
    hingeT: [0, 5], hingeA: [0, 4], trainStart: [0, 2], trainTime: [0, 4], trainRule: [-1, 2],
    networkPoint: [0, 2], firstNetwork: [-1, 2], networkRule: [-1, 2],
    localWeight: [0, 3], shareTurn: [0, 3], shareMode: [0, 1], shareRule: [-1, 2],
    lookupMode: [0, 2], lookupKey: [0, 1], lookupRule: [-1, 2],
    sparseBasis: [-1, 2], sparseSlide: [-2, 2], twinSlide: [-2, 2], twinRule: [-1, 2],
    lawAmount: [-2, 2], lawSite: [0, 3], lawGuess: [-1, 2], lawRule: [-1, 2],
    blindEngine: [0, 2], blindGuess: [-1, 2], blindRule: [-1, 2], leakTruth: [0, 1], leakPick: [-1, 2], leakRule: [-1, 2],
    starBasisPick: [-1, 2], starSupplement: [-1, 2], starVerdict: [-1, 2], starHints: [0, 3], binRule: [-1, 2],
  } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    if (!inRange(p[key], ranges[key][0], ranges[key][1])) p[key] = initialAct5[key];
  }
  for (const k of ['outputKinds', 'routeVotes', 'routeFirst'] as const)
    if (!p[k].every(v => inRange(v, -1, 2))) p[k] = initialAct5[k];
  if (!p.maskRow.every(v => v === -1 || v === 1)) p.maskRow = initialAct5.maskRow;
  if (!p.ownWire.every(v => v === -1 || v === 0 || v === 1)) p.ownWire = openTable.ownWire;
  p.ownDone &&= !checkOpenTable(p);
  if (!legalWires(p.starWires)) p.starWires = initialAct5.starWires;
  if (!Number.isSafeInteger(p.starAttempts) || p.starAttempts < 0) p.starAttempts = 0;
  if (p.alarmGuess < 0) p.alarmSeen = [false, false];
  p.liftFit &&= powerRows(p.liftMode, p.liftCut).every(v => v.right);
  p.liftPassed &&= p.liftFit && sameNumeric(p.liftNumbers, [10, 8]);
  p.kernelPassed &&= sameNumeric(p.kernelParts, [1, 9, 5]);
  if (p.widthGuess < 0) p.widthChecked = [false, false, false];
  p.hingePassed &&= trainingLoss(p.hingeT, p.hingeA) === 0 && sameNumeric(p.hingeValue, [5]);
  p.gradPassed &&= sameNumeric(p.gradNumbers, [1.3, .9]);
  p.networkTest &&= p.networkPoint === 1 && sameNumeric(p.networkVotes, [1, 3]);
  p.localPassed &&= p.localWeight === 2;
  p.detectorEdgePassed &&= p.outputKinds.join() === '1,0,2' && sameNumeric(p.edgeValues, [4, 3]);
  p.lookupPassed &&= sameNumeric(p.lookupNumbers, [4.4, 4.4]);
  p.maskPassed &&= p.sparseBasis === 0 && usableMask(p.maskRow);
  p.sparsePassed &&= p.sparseSeen.every(Boolean) && sameNumeric(p.sparseHidden, [-4]);
  p.twinPassed &&= !tieIssue(p.twinNumbers[0], p.twinNumbers[1]);
  p.lawChecked &&= p.lawGuess >= 0 && finishedLaw(p);
  p.blindPassed &&= p.blindGuess >= 0 && !blindIssue(p.blindPair);
  p.starReady &&= readyToRead(p);
  p.starPredicted &&= p.starReady && validateForecast(p.starWires, p.starPredict);
  p.starRechecked &&= p.starPredicted && !coarseIssue(p.starWires, p.starCandidate) && p.starSupplement === 2;
  p.starPassed &&= p.starRechecked && justified(p);
  p.binPassed &&= p.binRule === 0 && sameNumeric(p.binNumbers, [0, .15]);
}

export function act5Notes(p: Act5Progress) {
  const done = completedAct5(p), notes: string[] = [];
  if (p.alarmGuess >= 0) notes.push(`验灯时我先猜“${ALARM_GUESS[p.alarmGuess]}”。`);
  if (done.alarm) notes.push(`半差为 −3、0、3 时，两端都该报。单个仿射分数的中点恰是两端的平均。我改用${p.alarmFeature === 1 ? '绝对值' : '平方'}。若只存均值，变换仍分不开。`);
  if (done.lift) notes.push('平方和把双路起伏抬到一个新高度。偏移后的 (3,1) 直接算是 10，扣掉零点 (1,−1) 后是 8，判断翻转。');
  if (done.kernel) notes.push('用两把模板和 (2,−1) 做点积再平方，得到 1 和 9，平均为 5。展开四项得到相同的核读数。');
  if (p.widthGuess >= 0) notes.push(`高斯核宽度首选 ${WIDTHS[p.widthGuess]}。`);
  if (done.width) notes.push(`五个标定点都能穿过。在四个留出点上，三档中半高距离 ${WIDTHS[BEST_WIDTH]} 的均方误差最小。参与挑选的点属于验证集。`);
  if (p.firstHinge) notes.push(`神经元首试　${p.firstHinge}`);
  if (done.hinge) notes.push('我让折点移到 2，斜率调到 2。输入 4.5 时，输出 5。');
  if (done.train) notes.push('从 a=t=1 对单个样本走一步，a=1.3、t=0.9。固定折点会留下误差，起步太晚又可能完全没有梯度。');
  if (p.firstNetwork >= 0) notes.push(`第一次想在 x=${GATE_SITES[p.firstNetwork]} 复验两台控制器。`);
  if (done.unseen) notes.push('整数点全部相同的两个网络，在 2.5 处报 1 和 3。先写下两个预测，再申请一条足以分辨它们的记录。');
  if (done.share) notes.push('用 (−1,2,−1)/2 再取正部检测亮斑。让每一格共用同一把尺，亮斑平移，检测图跟着平移。');
  if (done.boundary) notes.push('数有无可以取最大值，报位置要保留整排响应。接缝改为复制端点，第一格响应从 4 变 3。');
  if (done.query) notes.push('两份日志的内容加权都读到 4.4，最后一次甲的读数却不同。需要额外的顺序信息，权重加起来为 1 也不能保证是正交投影。');
  if (p.firstMask) notes.push(`第三路第一次接线　${p.firstMask}`);
  if (done.encode) notes.push(`只允许一格改变时，我用第三行 (${p.maskRow.join(', ')}) 拆开原来相同的读数。`);
  if (done.sparse) notes.push('三行读数 (4,−4,4) 有多解。最小平方和选 (1,−1,3,1)，最小绝对值和选 (0,0,4,0)。封存行实测 −4，支持后者。');
  if (done.twins) notes.push('改成 (4,0,0) 后，两份不同的两格解同样稀疏，绝对值和也同为 4。需要能看见差异的补测。');
  if (done.law) notes.push(`原配点上两个候选都满足弦方程。我选 x=${probeXs[p.lawSite]} 核对高度，两份预测为 ${p.lawValues.join(' 和 ')}。`);
  if (p.routeFirst.some(v => v >= 0)) notes.push(`五幕回看　${p.routeFirst.filter((v, i) => v === ROUTES[i].answer).length} 题首次判断正确，${p.routeVotes.filter((v, i) => v === ROUTES[i].answer).length} 题已核对。`);
  if (p.firstBlind) notes.push(`修图首判　${p.firstBlind}`);
  if (done.blind) notes.push(`均值为 5 的块也可以由交替列 ${p.blindPair.join('、')} 拼成。整图误差很小仍可能漏掉一格。`);
  if (done.leak) notes.push('我替换了隐藏原图，保持低清输入不变。乙的输出随之改变，查到它直接用了原图残差的 88%。');
  if (p.starFirst) notes.push(`星点首试　${p.starFirst}`);
  if (done.wire) {
    const m = instrument(p.starWires);
    notes.push(`用 (${p.starExample.join(', ')}) 反驳总和为零就安全。接线 ${m.wires.map(w => '(' + w.join(', ') + ')').join(' 与 ')}，两路读数 (${m.measured.join(', ')})。提交 ${p.starAttempts} 次，打开 ${p.starHints} 条提示。`);
  }
  if (p.firstForecast) notes.push(`星点首次预报　${p.firstForecast}`);
  if (done.signoff) notes.push(`中心估计 (3,4) 下一拍 (−2,1.5)，平方和 6.25。误差 0.4 时 (${p.starCandidate.join(', ')}) 也说得通。误差缩到 0.02 后，平方和保守下界为 ${instrument(p.starWires).bound(.02).minScore}，足以确认触发。`);
  if (p.starNote.trim()) notes.push(`我给天文馆的判断　${p.starNote.trim()}`);
  if (p.binPassed) notes.push('隔日复测通过。撤去单箱增加的假设后，第一箱的增量上界从 0 变为 0.15。');
  const custom = tableNote(p);
  if (custom) notes.push(custom);
  return notes;
}
