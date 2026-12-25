import type { StepId } from '../data/discoveryPath';
import type { DiscoveryProgress } from './discoveryProgress';
import { completedAct2 } from './act2Progress';
import { completedAct3 } from './act3Progress';
import { completedAct4 } from './act4Progress';
import { completedAct5 } from './act5Progress';

// 只反映操作记录。访问导学或正文都不会自动完成一个步骤。
export function guideProgress(p: DiscoveryProgress): Record<StepId, boolean> {
  return {
    photos: p.photo >= 0 && p.alarmObserved, measure: p.designed, copies: p.calibrated,
    residual: p.measured.every(Boolean), sine: p.sineCompared,
    stripes: p.stripesPassed, scan: p.thresholdPassed, noise: p.noiseGuesses[0] === 0 && p.noiseGuesses[1] === 2,
    coordinates: p.tonePassed && p.editChoices[0] === 1 && p.editChoices[1] === 0,
    mix: p.blurPassed && !!p.axes[2], shade: p.shadePassed, send: p.sent.every(Boolean),
    channel: p.linkTrials.every(Boolean) && p.aligned && p.linkVerdict === 1,
    verify: p.peakPassed && p.extraPeak === 1,
    ...completedAct2(p),
    ...completedAct3(p),
    ...completedAct4(p),
    ...completedAct5(p),
    shifts: p.shiftDone, audit: p.witnessDone && p.extra === 1, notebook: !!p.reflection.trim(),
  };
}
