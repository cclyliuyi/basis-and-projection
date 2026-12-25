import { compareProbes, compressStrip, SENSOR_NAMES, BASIS_NAMES } from '../math/act2Transfer';
import { same, sameNumeric, tidy } from '../math/shiftDiscovery';
import { inRange } from './act1Progress';
import { checkLampEvidence, checkLampPrediction } from '../math/act2Retest';

export const initialAct2 = {
  lapGuess: -1, lapNow: 0, lapMax: 0, lapWhere: -1,
  device: 0, deviceGuesses: [-1, -1, -1], deviceAnswer: -1,
  realPattern: [1, 1, -1, -1], realFound: [false, false],
  turnDeg: 45, turnsFound: [false, false, false, false],
  moveGuess: -1, modeK: 1, mixPercent: 25, erased: false, modeReason: -1,
  dftK: 1, complexSum: ['', ''], complexShare: ['', ''], coeffPassed: false, firstSum: '',
  layerOn: [true, false, false], rebuilt: false, phaseGuess: -1, phaseSteps: 0, phaseChecked: false,
  cpRule: 0, cpLength: 0, cpTrial: '', cpPassed: false,
  continuation: -1, seamGuess: -1, foldIndex: 1, foldHalf: 0, foldType: 1, folded: false, silentFound: false,
  smallPhoto: 0, savings: [-1, -1], firstSavings: [-1, -1],
  circleTurns: 2.5, ringSpin: 0, circleGuess: -1, circlePassed: false,
  diskScale: 5.5, diskFound: [false, false], diskGuess: -1,
  sphereL: 1, sphereM: 0, sphereSpin: 0, sphereTilt: 0, split: 0, splitSeen: false, sphereGuess: -1,
  stripIndex: 0, stripChoices: [-1, -1], firstStrip: [-1, -1],
  relayStrip: 0, relayBasis: 1, relayMode: 0, relayLength: 0, relayFix: -1,
  relayDone: [false, false, false], relayDiagnosis: -1,
  kilnWeights: [0, 0, 0, 0, 0, 0, 0, 0], kilnAmounts: ['', ''], kilnOrder: '', kilnPassed: false, firstKiln: '',
  kilnHints: 0, rotatedKiln: -1, aliasM: 3, probeTick: 0, probePassed: false, symmetryNote: '',
  lampPrediction: ['', '', '', '', '', ''], firstLamp: '', lampPredicted: false, lampIndex: 0,
  lampSeen: [true, false, false, false, false, false], lampChoice: -1, lampWitness: '',
  lampAmounts: ['', ''], lampPassed: false,
};
export type Act2Progress = typeof initialAct2;

export const LAP_GUESSES = ['仍是 8', '变成 0', '变成 −8'];
export const MIX_ANSWERS = ['两项都通过', '只通过平移', '只通过加倍', '都不通过'];
export const KILN_WEIGHTS = [1, 0, -1, 0, 1, 0, -1, 0];
export const SYMMETRY_REVIEW = [
  '先说清任务。我要让一次操作容易算，还是只存几个数也能还原关心的细节？',
  '换个顺序试。先移动再处理，和先处理再移动是否一致？缩放和叠加也成立吗？边缘怎么办？',
  '找变化简单的形状。它只乘一个数，还是会在一组方向里混合？量完还要用自测校准，拼回去检查。',
  '主动找反例。有没有被乘成零的方向，或者两个模型在旧测点完全相同？下一次量哪里最能区分它们？',
];
export const probeDegrees = (tick: number) => tick * 45 / 8;
export function kilnSolved(p: Act2Progress) {
  return same(p.kilnWeights, KILN_WEIGHTS) && Number(p.kilnOrder) === 2 && sameNumeric(p.kilnAmounts, [8, 2]);
}

export function completedAct2(p: Act2Progress) {
  return {
    translate: p.lapMax === 4 && p.lapWhere === 1,
    machines: p.deviceGuesses.every(x => x >= 0) && p.deviceAnswer === 0,
    turns: p.turnsFound.every(Boolean),
    modes: p.moveGuess === 1 && p.erased && p.modeReason === 2,
    coeffs: p.coeffPassed,
    rebuild: p.rebuilt && p.phaseChecked && p.phaseGuess === 2,
    prefix: p.cpPassed,
    seam: p.continuation === 1 && p.seamGuess === 2,
    cosine: p.folded && p.silentFound,
    budget: same(p.savings, [1, 0]),
    circle: p.circlePassed && p.circleGuess === 1,
    disk: p.diskFound.every(Boolean) && p.diskGuess === 2,
    sphere: p.splitSeen && p.sphereGuess === 1,
    compare: same(p.stripChoices, [1, 0]),
    relay: p.relayDone.every(Boolean) && p.relayDiagnosis === 1,
    independent: p.kilnPassed && p.rotatedKiln === 1 && p.probePassed,
  };
}

export function sanitizeAct2(p: Act2Progress) {
  const ranges = {
    lapGuess: [-1, 2], lapNow: [0, 4], lapMax: [0, 4], lapWhere: [-1, 2], device: [0, 2], deviceAnswer: [-1, 2],
    turnDeg: [0, 360, 15], moveGuess: [-1, 2], modeK: [0, 3], mixPercent: [0, 100, 5], modeReason: [-1, 2],
    dftK: [0, 3], phaseGuess: [-1, 2], phaseSteps: [0, 4], cpRule: [0, 2], cpLength: [0, 3],
    continuation: [-1, 2], seamGuess: [-1, 2], foldIndex: [0, 4], foldHalf: [0, 1], foldType: [0, 1],
    smallPhoto: [0, 1], circleTurns: [-3, 3, .5], ringSpin: [0, 360, 15], circleGuess: [-1, 2],
    diskScale: [4, 9, .01], diskGuess: [-1, 2],
    sphereL: [1, 3], sphereM: [-3, 3], sphereSpin: [0, 180, 15], sphereTilt: [0, 90, 15], split: [0, 100, 5], sphereGuess: [-1, 2],
    stripIndex: [0, 1], relayStrip: [0, 1], relayBasis: [0, 1], relayMode: [0, 2], relayLength: [0, 3],
    relayFix: [-1, 2], relayDiagnosis: [-1, 2], kilnHints: [0, 3], rotatedKiln: [-1, 2],
    aliasM: [3, 18], probeTick: [0, 8],
    lampIndex: [0, 5], lampChoice: [-1, 2],
  } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [min, max, step = 1] = ranges[key];
    const t = (p[key] - min) / step;
    if (p[key] < min || p[key] > max || Math.abs(t - Math.round(t)) > 1e-8) p[key] = initialAct2[key];
  }
  if (p.lapGuess < 0) p.lapMax = 0;
  if (p.realPattern[0] !== 1 || p.realPattern.some(v => Math.abs(v) !== 1)) p.realPattern = initialAct2.realPattern;
  if (p.lapNow > p.lapMax) p.lapNow = p.lapMax;
  if (!p.lapMax) p.lapWhere = -1;
  if (Math.abs(p.sphereM) > p.sphereL) p.sphereM = 0;
  for (const key of ['firstSavings', 'savings', 'stripChoices', 'firstStrip', 'kilnWeights', 'deviceGuesses'] as const) {
    if (!p[key].every(v => inRange(v, -1, key === 'deviceGuesses' ? 3 : 1))) p[key] = initialAct2[key];
  }
  p.coeffPassed &&= sameNumeric(p.complexSum, [-4, 4]) && sameNumeric(p.complexShare, [-1, 1]);
  p.phaseChecked &&= p.rebuilt;
  p.kilnPassed &&= kilnSolved(p);
  if (!p.kilnPassed) p.rotatedKiln = -1;
  p.probePassed &&= p.rotatedKiln === 1 && compareProbes(p.aliasM, probeDegrees(p.probeTick)).separates;
  p.lampPredicted &&= !checkLampPrediction(p.lampPrediction);
  if (!p.lampPredicted) {
    p.lampIndex = 0;
    p.lampSeen = initialAct2.lampSeen;
  } else if (!p.lampSeen[0] || !p.lampSeen[p.lampIndex]) {
    p.lampSeen = p.lampSeen.map((v, i) => i === 0 || i === p.lampIndex || v);
  }
  p.lampPassed &&= p.lampPredicted && !checkLampEvidence(p.lampSeen, p.lampChoice, p.lampWitness, p.lampAmounts);
}

export function act2Notes(p: Act2Progress) {
  const done = completedAct2(p);
  const notes: string[] = [];
  if (p.lapGuess >= 0) notes.push(`右移一格时，我猜左右读数“${LAP_GUESSES[p.lapGuess]}”。`);
  if (done.translate) notes.push('左右、两端两项从 (8, 0) 到 (0, 8)，四次右移后回到起点。单看一个零读数会漏掉变化。');
  if (p.realFound.every(Boolean)) notes.push('我亲手找到了全相同与正负交替两种实模板。它们右移后只乘 +1 或 −1，还缺两个方向。');
  if (done.machines) notes.push('邻格混光既线性又与循环平移交换。固定遮挡破坏平移对称，逐格平方破坏线性。');
  if (done.turns) notes.push('我试出了每格转 0°、90°、180°、270° 的四种走法。走四步要回到起点。');
  if (done.modes) notes.push('每种平移倍数只对应一条复方向，所以线性且与平移交换的操作不会把它混到别的方向。半对半混光会抹掉交替项。');
  if (p.firstSum) notes.push(`我的首次复投影计算　${p.firstSum}`);
  if (done.coeffs) notes.push('让每格反向旋转再相加，读数为 −4 + 4i。自测为 4，拼图用 −1 + i 份。');
  if (done.rebuild) notes.push('我把底色、成对的频率和交替项拼回甲图。右移一格，第一频率的份数转成 1 + i，长度没变。');
  if (p.cpTrial) notes.push(`循环前缀首次方案　${p.cpTrial}`);
  if (done.prefix) notes.push('回声最晚迟到两格，复制末尾的 6、8 放在开头，丢掉前缀后与环上计算吻合。');
  if (done.seam) notes.push('斜坡 2、4、6、8 直接接回去会跳 −6。照镜子接上 8、6、4、2，接缝差变成 0。');
  if (done.cosine) notes.push('对折八格圆环，离镜面半格起采的余弦正好重合。第 4 项全零，剩下 0 到 3 四种模板。');
  p.firstSavings.forEach((basis, i) => {
    if (basis >= 0) notes.push(`只留两项时，${i === 0 ? '渐亮图' : '交替图'}首次选“${BASIS_NAMES[basis]}”。`);
  });
  if (done.budget) notes.push('各留两个实数，四格斜坡用镜像余弦更准，交替明暗用周期基可精确复原。');
  if (done.circle) notes.push('把平移换成转动，绕一周要回到原指向。两圈模板转 45°，固定点的相位退 90°。');
  if (done.disk) notes.push('同为角向两圈且边缘固定，鼓面内部仍可以没有节圆或多出一条节圆。');
  if (done.sphere) notes.push('球面上，完整旋转对称把同阶的 2ℓ+1 个方向放在一组。加入偏向后，同组读数可能分开。');
  for (const [i, first] of p.firstStrip.entries()) {
    if (first >= 0) notes.push(`${SENSOR_NAMES[i]}首次选“${BASIS_NAMES[first]}”。固定传三个实数，周期与镜像方案的误差平方和分别为 ${[0, 1].map(b => tidy(compressStrip(i, b).error, 3)).join('、')}。`);
  }
  if (done.relay) notes.push('我分别用最短足够的前缀、校正频率、改用备用载波恢复了发送的数。坐标间没有串扰也可能丢掉某个方向。');
  if (p.firstKiln) notes.push(`环窑首次方案　${p.firstKiln}`);
  if (p.kilnPassed) notes.push(`环窑复测　我用 (${p.kilnWeights.join(', ')}) 得到读数 8、自测 4、振幅 2。${p.kilnHints ? '打开过计算提示。' : '未打开计算提示。'}`);
  if (done.independent) {
    const angle = probeDegrees(p.probeTick);
    const { old, extra } = compareProbes(p.aliasM, angle);
    notes.push(`我构造了 ${p.aliasM} 圈的反例。原来八点与两圈完全相同。在 ${angle}° 加测，两种预测为 ${tidy(old, 3)} 和 ${tidy(extra, 3)}，可区分这两个模型。`);
  }
  if (p.symmetryNote.trim()) notes.push(`我会怎样检验对称性　${p.symmetryNote.trim()}`);
  if (p.firstLamp) notes.push(`六路调光器首次预测　${p.firstLamp}`);
  if (p.lampPassed) notes.push('六路调光器复测通过。六种单路输入覆盖一组基，甲机线性且每行都符合移位规律。乙机在第 4 路出现反例。甲机的一圈模板右移退 60°，交替偏差完全消失。');
  return notes;
}
