import { birdCheck, highestPassing, IMPACT_METHODS, lampCheck, lampVerdict, requiredRate, requiredSweep, ringWitness } from '../math/act4Transfer';
import { calibrationTrial, LAMBDAS, SEATS, imprint } from '../math/limitDiscovery';
import { same, sameNumeric } from '../math/shiftDiscovery';
import { STOP_NAMES } from '../math/samplingDiscovery';
import { inRange } from './act1Progress';

export const initialAct4 = {
  micSwap: 0, thirdGuess: -1, thirdSite: 0, middleTried: false, clearSite: -1, countRule: -1,
  modeSums: ['', ''], modeSplit: ['', '', ''], wallPassed: false, splitPassed: false, firstSplit: '',
  clockRate: 4, clockPair: 0, clockFound: [false, false, false], clockSafe: false, firstClock: -1,
  gapAnswers: ['', ''], gapPassed: false, gapExtra: 0, gapFound: false, gapRule: -1,
  joinKind: 0, joinVotes: [false, false], joinGuess: -1, joinRule: -1,
  knotHeights: [0, 0, 0], knotFocus: 1, knotPassed: false, knotRule: -1,
  meshLevel: 0, meshSeen: [false, false], meshPassed: false, meshRule: -1,
  lightGain: 0, lightSwap: 0, lightBias: 0, lightTrials: [false, false, false], lightBound: ['', ''], boundPassed: false,
  damping: 0, firstDamping: -1, trainingDone: false, heldDone: false, dampingRule: -1,
  bandPlan: 0, bandFound: [false, false, false, false], bandGuess: -1, bandRule: -1,
  sliceLength: 0, sliceStart: 28, sliceFound: [false, false, false], sliceRule: -1,
  pulseMs: 60, pulseFound: [false, false], pulseGuess: -1, pulseRule: -1,
  pairWeight: 1, pairAmount: ['', ''], pairDecoded: ['', ''], pairPassed: false, decoded: false,
  stamps: [false, false, false, false, false, false, false, false], stampFocus: 0, stampPassed: false, stampRule: -1,
  moveTicks: 0, keepCount: 3, offsetFound: [false, false], offsetRule: -1,
  radarRate: 0, radarWidth: 0, radarFine: false, radarGrids: [false, false], radarPassed: false, firstRadar: '',
  ringValues: ['', '', '', ''], ringPassed: false, ringProbe: -1, ringMissing: ['', ''], ringSolved: false, firstRing: '',
  impactPlan: 0, impactFirst: -1, impactChecked: false, impactPassed: false, impactRule: -1,
  lampPair: -1, flashWitness: ['', '', '', ''], lampChannel: -1, lampConfirmed: false, lampLimits: ['', ''],
  lampAction: -1, lampSign: -1, lampNarrow: ['', ''], lampExposed: false, flashPassed: false, firstFlash: '', lampAttempts: 0,
  lampHints: 0, evidenceNote: '', birdRate: '', birdPick: -1, birdPassed: false,
};
export type Act4Progress = typeof initialAct4;

export const EVIDENCE_REVIEW = [
  '先说清要判定什么。哪些变化会改变结论？你允许原信号有哪些形状、多少个独立的未知数？',
  '试造两个答案不同、读数相同的对象。找到了就设计一次能把它们分开的补测。',
  '区分实测、插值和方程预测。多画格子后，哪一条证据真的增加了？能拿预留的实测点核对吗？',
  '把误差也倒推一次。通道很弱、完全为零、传得足够强，三种情形分别能承诺什么？',
  '把时间、频率和允许的误差都写上单位。用一段没调过参数的记录再试，先平移一格也可以。',
];

export function validStamps(selected: boolean[]) {
  return selected.filter(Boolean).length === 3 && imprint(SEATS, selected).error === 0;
}
const bestTrain = Math.min(...LAMBDAS.map(lambda => calibrationTrial(lambda).risk));
export const trainingBest = LAMBDAS.findIndex(lambda => calibrationTrial(lambda).risk === bestTrain);

export function completedAct4(p: Act4Progress) {
  return {
    thirdmic: p.middleTried && p.clearSite > 0 && p.countRule === 1,
    separate: p.splitPassed,
    clock: p.clockSafe,
    missing: p.gapPassed && p.gapFound && p.gapRule === 2,
    connect: p.joinGuess >= 0 && p.joinVotes.every(Boolean) && p.joinRule === 1,
    balance: p.knotPassed && p.knotRule === 0,
    refine: p.meshPassed && p.meshRule === 2,
    contrast: p.lightTrials.every(Boolean) && p.boundPassed,
    restore: p.heldDone && p.dampingRule === 1,
    band: p.bandFound.every(Boolean) && p.bandRule === 2,
    window: p.sliceFound.every(Boolean) && p.sliceRule === 1,
    squeeze: p.pulseFound.every(Boolean) && p.pulseRule === 0,
    pairing: p.decoded,
    haar: p.stampPassed && p.stampRule === 2,
    offset: p.offsetFound.every(Boolean) && p.offsetRule === 1,
    radar: p.radarPassed,
    sign: p.ringSolved,
    impact: p.impactPassed && p.impactRule === 2,
    lamps: p.flashPassed,
  };
}

export const CENTRE_PREDICTIONS = ['能分开', '仍然分不开', '得看第三种有多少份'];
export const JOIN_PREDICTIONS = ['两条都准', '折线更准', '弯线更准', '只凭四点还不知道'];
export const BAND_PREDICTIONS = ['每秒多存一倍', '多听一秒', '两种都同样有效'];
export const PULSE_PREDICTIONS = ['应该能', '恐怕不能', '只要再多采点'];

export function sanitizeAct4(p: Act4Progress) {
  const ranges = {
    micSwap: [0, 4], thirdGuess: [-1, 2], thirdSite: [0, 3], clearSite: [-1, 3], countRule: [-1, 2],
    clockRate: [4, 10], clockPair: [0, 2], firstClock: [-1, 10], gapExtra: [-1, 2], gapRule: [-1, 2],
    joinKind: [0, 1], joinGuess: [-1, 3], joinRule: [-1, 2], knotFocus: [0, 2], knotRule: [-1, 2],
    meshLevel: [0, 3], meshRule: [-1, 2], lightGain: [0, 2], lightSwap: [0, 1], lightBias: [-2, 2],
    damping: [0, 3], firstDamping: [-1, 3], dampingRule: [-1, 2], bandPlan: [0, 3], bandGuess: [-1, 2], bandRule: [-1, 2],
    sliceLength: [0, 3], sliceStart: [0, 56], sliceRule: [-1, 2], pulseMs: [10, 160, 10], pulseGuess: [-1, 2], pulseRule: [-1, 2],
    pairWeight: [-2, 2], stampFocus: [0, 7], stampRule: [-1, 2], moveTicks: [0, 3], keepCount: [1, 8], offsetRule: [-1, 2],
    radarRate: [0, 2], radarWidth: [0, 3], ringProbe: [-1, 2], impactPlan: [0, 3], impactFirst: [-1, 3], impactRule: [-1, 2],
    lampPair: [-1, 3], lampChannel: [-1, 2], lampAction: [-1, 2], lampSign: [-1, 2], lampHints: [0, 3], birdPick: [-1, 2],
  } as const;
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [min, max, step = 1] = ranges[key];
    if (!inRange(p[key], min, max) || (p[key] - min) % step !== 0) p[key] = initialAct4[key];
  }
  if (p.firstClock < 4) p.firstClock = -1;
  if (p.thirdGuess < 0) p.middleTried = false;
  if (!p.middleTried || p.clearSite === 0) p.clearSite = -1;
  p.wallPassed &&= sameNumeric(p.modeSums, [1, 4]);
  p.splitPassed &&= p.wallPassed && sameNumeric(p.modeSplit, [3, 1, -1]);
  p.clockSafe &&= p.clockFound.every(Boolean) && p.clockRate === 7;
  p.gapPassed &&= sameNumeric(p.gapAnswers, [3, 2]);
  p.gapFound &&= p.gapPassed;
  if (!p.knotHeights.every(v => inRange(v, 0, 6))) p.knotHeights = initialAct4.knotHeights;
  p.knotPassed &&= same(p.knotHeights, [3, 4, 3]);
  p.meshPassed &&= p.meshSeen.every(Boolean) && p.meshLevel === 2;
  p.boundPassed &&= p.lightTrials.every(Boolean) && sameNumeric(p.lightBound, [.2, 2]);
  p.heldDone &&= p.trainingDone && p.damping === 0;
  p.sliceStart = Math.min(p.sliceStart, 64 - (8 << p.sliceLength));
  p.pairPassed &&= p.pairWeight === -1 && sameNumeric(p.pairAmount, [4, 4]);
  p.decoded &&= p.pairPassed && sameNumeric(p.pairDecoded, [5, 9]);
  p.stampPassed &&= validStamps(p.stamps);
  p.radarPassed &&= p.radarGrids.every(Boolean) && p.radarWidth === requiredSweep && p.radarRate === requiredRate;
  p.ringPassed &&= !ringWitness(p.ringValues);
  p.ringSolved &&= p.ringPassed && p.ringProbe === 1 && sameNumeric(p.ringMissing, [9, 1]);
  p.impactPassed &&= p.impactChecked && p.impactPlan === highestPassing([0, 1]);
  if (!Number.isSafeInteger(p.lampAttempts) || p.lampAttempts < 0) p.lampAttempts = 0;
  p.lampConfirmed &&= !lampCheck(p.lampPair, p.flashWitness, p.lampChannel);
  p.lampExposed &&= p.lampConfirmed && p.lampAction === 2 && sameNumeric(p.lampLimits, [7, 9]);
  p.flashPassed &&= p.lampExposed && !lampVerdict(p.lampLimits, p.lampAction, p.lampNarrow, p.lampSign);
  p.birdPassed &&= birdCheck(p.birdRate, p.birdPick);
}

export function act4Notes(p: Act4Progress) {
  const done = completedAct4(p);
  const notes: string[] = [];
  if (p.thirdGuess >= 0) notes.push(`我曾预测中央的话筒“${CENTRE_PREDICTIONS[p.thirdGuess]}”。`);
  if (done.thirdmic) notes.push(`两面墙都分不清第一和第三模式。中央又同时漏听这两种。我把第三支话筒移到${STOP_NAMES[p.clearSite]}，两份记录才有差别。`);
  if (p.firstSplit) notes.push(`分离声场的首次计算　${p.firstSplit}`);
  if (done.separate) notes.push('两墙读数为 5 和 −3。第二种占 1 份，另两种共 4 份。加上 ⅓ 处的零读数，得到 (3, 1, 1)。留作核对的 ⅔ 处果然是 −1。');
  if (p.firstClock >= 0) notes.push(`第一次给 3 Hz 上限选的采样率是 ${p.firstClock} Hz。`);
  if (done.clock) notes.push('每秒 4 点时 1、3 Hz 余弦重合，5 点时 2、3 Hz 重合，6 点可能漏掉整个 3 Hz 正弦。允许任意初相，取严格超过 6 的最低整档 7。');
  if (done.missing) notes.push('只含常量和每秒一圈的波时，前三拍 5、4、1 决定末拍为 2。允许快一倍的波后，可以让末拍变成 6，前三拍仍不动。');
  if (p.joinGuess >= 0) notes.push(`只看到四点时，我猜“${JOIN_PREDICTIONS[p.joinGuess]}”。`);
  if (done.connect) notes.push('相同四个点，⅛ 秒处折线预测 4.5，三角插值预测约 5.121。这次预留点支持后者，仍不能证明所有间隙都对。');
  if (done.balance) notes.push('弦上三顶小帽的高度调成 (3, 4, 3)。每个内部点的两倍高度减去左右邻居都等于 2。局部检验把力学要求变成三行方程。');
  if (done.refine) notes.push('把均布载荷下的弦从 4 段细分到 8 段，最大高度误差从 0.25 降到 0.0625。只增加了计算用的自由度。');
  if (done.contrast) notes.push('半差的测量误差不超过 0.2。倍率从 1 降到 0.1，直接倒推的误差界从 0.2 变成 2。倍率为 0 时，交换左右灯也看不出来。');
  if (p.firstDamping >= 0) notes.push(`复原两张标定图的首选 λ 为 ${LAMBDAS[p.firstDamping]}。`);
  if (done.restore) notes.push('两张带噪标定图中，四档里 λ=0.01 的半差均方误差最小。换无噪验证图，λ=0 反而最准。');
  if (p.bandGuess >= 0) notes.push(`关于怎样增加独立的测量，我先猜“${BAND_PREDICTIONS[p.bandGuess]}”。`);
  if (done.band) notes.push('一秒、半带宽 2 Hz，每秒 16 点改成 32 点，集中率至少 90% 的方向仍有 3 个。改听两秒有 7 个。2WT 算的是集中率之和。');
  if (done.window) notes.push('每秒 64 点。8 点窗会把 8 Hz 大量投到 10 Hz 上。32 点窗恰能让它们正交，但单看窗内有没有一声响，定位范围也扩大了。');
  if (p.pulseGuess >= 0) notes.push(`同时做到 40 毫秒和 1 Hz，我先猜“${PULSE_PREDICTIONS[p.pulseGuess]}”。`);
  if (done.squeeze) notes.push('用能量标准差度量，Δt·Δf ≥ 1/(4π)。40 ms 和 1 Hz 乘起来只有 0.04，得分两把尺去看。');
  if (done.pairing) notes.push('末两拍 (8, 0) 与 (4, 4) 平均相同。要求共同起伏相消，权重 1 和 −1 的和就得是零。存下均值与半差能区分两对。均值 7、半差 −2 时拼回 (5, 9)。');
  if (done.haar) notes.push('整段均值 3，全段左右半差 −1，末两拍半差 4，三项就能拼回八拍。模板长度不同，份数要除以模板的平方长度。');
  if (done.offset) notes.push('循环右移一拍，非零 Haar 系数从 3 个变为 7 个。只留最大的 3 项，误差平方和从 0 变成 13。');
  if (p.firstRadar) notes.push(`雷达首次配置　${p.firstRadar}`);
  if (done.radar) notes.push('雷达慢变信号上限 4 Hz，选每秒 10 次。两目标相距 0.75 m，在规定的凹陷标准下最低合格档为 300 MHz。单把距离网格加密不改变中点和目标处的功率比。');
  if (p.firstRing) notes.push(`路标第一次构造　${p.firstRing}`);
  if (done.sign) notes.push(`路标 (${p.ringValues.join(', ')}) 和全为 5 的图案相邻均值相同。对角补测为 9 后，才能判定实物是 (9, 1, 9, 1)。`);
  if (p.impactFirst >= 0) notes.push(`颠簸首次选择　${IMPACT_METHODS[p.impactFirst]}。`);
  if (done.impact) notes.push('原颠簸记录可用阈值 0.55。错开一拍，峰高比例降到约 77%。在给定方法中改用 Haar 0.42，两次都满足保峰和误差要求。');
  if (p.firstFlash) notes.push(`独立验灯首次提交　${p.firstFlash}`);
  if (done.lamps) notes.push(`验灯时提交了 ${p.lampAttempts} 次反例，${p.lampHints ? '用过提示' : '未打开提示'}。我用 (${p.flashWitness.slice(0, 2).join(', ')}) 和 (${p.flashWitness.slice(2).join(', ')}) 说明均值不够。第 5、6 轮的峰值范围从 [7, 9] 收紧到 [8.25, 8.75]，才确认达到 8。`);
  if (p.evidenceNote.trim()) notes.push(`遇到一张复原图，我会这样找证据　${p.evidenceNote.trim()}`);
  if (p.birdPassed) notes.push('鸟鸣包络上限 6 Hz，三档中选每秒 15 点。0.05 秒与 1 Hz 的标准差要求不能用同一个窗达到。');
  return notes;
}
