import { SHIFT_FIELDS, checkAudience, checkLight, checkShifts, inspectWeights } from '../math/discovery';
import { act1Notes, initialAct1, sanitizeAct1 } from './act1Progress';
import { act2Notes, initialAct2, sanitizeAct2 } from './act2Progress';
import { act3Notes, initialAct3, sanitizeAct3 } from './act3Progress';
import { act5Notes, initialAct5, sanitizeAct5 } from './act5Progress';
import { act4Notes, initialAct4, sanitizeAct4 } from './act4Progress';

import { restorePractice, type PracticeLog } from './practiceProgress';

export const PREDICTIONS = ['甲更亮', '一样亮', '乙更亮'];
export const VERDICTS = ['能确定', '与摘要矛盾', '信息不足'];
export const EXTRA = ['再存一次总人数', '记录是否有一场达到 15 人', '保存每场完整的人数'];

export const emptyProgress = {
  ...initialAct1,
  ...initialAct2,
  ...initialAct3,
  ...initialAct4,
  ...initialAct5,
  practice: {} as PracticeLog,
  firstPhoto: -1, photo: -1, transferred: 0, alarmObserved: false, signs: [1, 1, 1, 1], designed: false,
  firstCopies: '', copies: 0, calibrated: false, doubleChecked: false,
  measured: [false, false, false], sineCompared: false,
  weights: ['', '', '', ''], answers: ['', '', '', ''], firstShift: '', shiftCount: 0,
  shiftHints: 0, shiftDone: false, shiftAssisted: false,
  decisions: [-1, -1], firstDecision: '', decisionsChecked: false,
  audience: ['', '', '', '', '', ''], firstWitness: '', witnessCount: 0, witnessHints: 0,
  witnessDone: false, witnessAssisted: false, extra: -1,
  reflection: '', revision: '', caseDrafts: ['', '', ''],
  lightWeights: ['', '', '', '', '', ''], lightAnswers: ['', '', ''], lightCount: 0, lightDone: false, firstLight: '',
};

export type DiscoveryProgress = typeof emptyProgress;

/** 旧存档没有这条线。逐项恢复，忽略截断、类型不符或超出控件范围的值。 */
export function restoreProgress(saved: unknown): DiscoveryProgress {
  if (!saved || typeof saved !== 'object') return emptyProgress;
  const source = saved as Record<string, unknown>;
  const result = { ...emptyProgress };
  for (const [key, fallback] of Object.entries(emptyProgress)) {
    if (key === 'practice') continue;
    const value = source[key];
    if (Array.isArray(fallback)) {
      if (!Array.isArray(value) || value.length !== fallback.length ||
        !value.every(v => typeof v === typeof fallback[0])) continue;
    } else if (typeof value !== typeof fallback) continue;
    if (typeof value === 'number' && !Number.isFinite(value)) continue;
    Object.assign(result, { [key]: value });
  }
  if (!result.signs.every(v => Math.abs(v) === 1)) result.signs = emptyProgress.signs;
  if (!result.weights.every(v => ['', '-2', '2'].includes(v))) result.weights = emptyProgress.weights;
  if (!result.decisions.every(v => [-1, 0, 1, 2].includes(v))) result.decisions = emptyProgress.decisions;
  if (result.copies < 0 || result.copies > 8 || !Number.isInteger(result.copies * 2)) result.copies = 0;
  if (!Number.isInteger(result.transferred) || result.transferred < 0 || result.transferred > 5) result.transferred = 0;
  for (const key of ['shiftCount', 'witnessCount', 'lightCount', 'shiftHints', 'witnessHints'] as const) {
    if (!Number.isSafeInteger(result[key]) || result[key] < 0) result[key] = 0;
  }
  for (const key of ['firstPhoto', 'photo', 'extra'] as const) {
    if (![-1, 0, 1, 2].includes(result[key])) result[key] = -1;
  }
  result.alarmObserved = result.alarmObserved === true || result.transferred >= 3;
  result.designed &&= inspectWeights(result.signs).valid;
  result.calibrated &&= result.copies === 2;
  result.shiftDone &&= !checkShifts(result.weights, result.answers);
  result.decisionsChecked &&= result.decisions[0] === 0 && result.decisions[1] === 2;
  result.witnessDone &&= result.decisionsChecked && !checkAudience(result.audience);
  result.lightDone &&= !checkLight(result.lightWeights, result.lightAnswers);
  if (!result.witnessDone) result.extra = -1;
  sanitizeAct1(result);
  sanitizeAct2(result);
  sanitizeAct3(result);
  sanitizeAct4(result);
  sanitizeAct5(result);
  result.practice = restorePractice(source.practice);
  return result;
}

export function describeShift(p: DiscoveryProgress) {
  return `权重 (${p.weights.map(w => w || '未选').join(', ')})，` +
    SHIFT_FIELDS.map((field, i) => `${field} ${p.answers[i] || '未填'}`).join('，');
}

export function describeDecisions(choices: number[]) {
  return `晚场共 36 人，${VERDICTS[choices[0]]}。没有一场达到 15 人，${VERDICTS[choices[1]]}。`;
}

export function groupedPathNotes(p: DiscoveryProgress) {
  const first: string[] = [];
  if (p.firstPhoto >= 0) first.push(`缩略图的首次判断为“${PREDICTIONS[p.firstPhoto]}”。两张图都缩成了 5。`);
  if (p.transferred >= 3) first.push(`把 ${p.transferred} 个单位的亮度从最左移到最右，平均仍为 5，最亮处却触发了警报。`);
  if (p.alarmObserved && p.transferred < 3) first.push('曾让两张平均都是 5 的图给出不同的报警结果。');
  if (p.designed) first.push('用 (−1, −1, +1, +1) 比较左右，整张图一起变亮，读数不变。');
  if (p.firstCopies) first.push(`第一次试拼用了 ${p.firstCopies} 份。`);
  if (p.calibrated) first.push('原图读数 8，一份模板量自己得 4。用 2 份拼成 (3, 3, 7, 7)。');
  if (p.doubleChecked) first.push('两倍刻度下，读数 16，自测 16。用 1 份拼出同一张图。');
  if (p.measured.every(Boolean)) first.push('残差在两把旧尺子上都读到零，换一把隔格起伏的尺子却读到 4。');
  if (p.sineCompared) first.push('同一个方波的正弦项，用两种刻度计算，系数不同，重建相同。');
  first.push(...act1Notes(p));

  const last: string[] = [];
  if (p.firstShift) last.push(`轮班题首次作答　${p.firstShift}`);
  if (p.shiftDone) last.push(`轮班题通过　${describeShift(p)}。共提交 ${p.shiftCount} 次，${p.shiftAssisted ? '使用过提示' : '未打开提示'}。`);
  if (p.firstDecision) last.push(`审查报告首次判断　${p.firstDecision}`);
  if (p.decisionsChecked) last.push('核对后，晚场总人数只能是 36。仅凭这两项摘要无法判定有没有一场达到 15 人。');
  if (p.firstWitness) last.push(`首次构造的客流记录　${p.firstWitness}`);
  if (p.witnessDone) last.push(`客流反例通过　(${p.audience.join(', ')}) 与 (8, 12, 8, 12, 8, 12) 的两项摘要相同，峰值不同。共提交 ${p.witnessCount} 次，${p.witnessAssisted ? '使用过提示' : '未打开提示'}。`);
  if (p.extra === 1) last.push('下次额外记录一个“是否达到 15 人”的标志即可。');
  if (p.firstLight) last.push(`采光复测首次作答　${p.firstLight}`);
  if (p.lightDone) last.push(`采光复测第 ${p.lightCount} 次提交通过。我的权重是 (${p.lightWeights.join(', ')})，读数 ${p.lightAnswers[0]}，用 ${p.lightAnswers[1]} 份模板保住了两组均值，窗边平均比里侧亮 9。`);
  last.push(...act5Notes(p));
  return [first, act2Notes(p), act3Notes(p), act4Notes(p), last];
}

export function pathNotes(p: DiscoveryProgress) {
  return groupedPathNotes(p).flat();
}
