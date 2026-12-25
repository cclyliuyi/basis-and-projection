import type { DiscoveryProgress } from './discoveryProgress';
import { probeDegrees } from './act2Progress';
import { instrument } from '../math/act5Transfer';
import { compareProbes } from '../math/act2Transfer';
import { tidy } from '../math/shiftDiscovery';
import { METHOD } from '../data/throughline';
import { stepHash } from '../data/questionGuides';

const chapters = [
  ['第一幕', '展柜', stepHash('verify')], ['第二幕', '环形窑', stepHash('independent')],
  ['第三幕', '声管', stepHash('commission')], ['第四幕', '验灯', stepHash('lamps')],
  ['第五幕', '星点', stepHash('signoff')],
];

/** Only use measurements from completed work. A visit cannot turn a sample into personal evidence. */
export function courseEvidence(p: DiscoveryProgress) {
  const stories = ['', '', '', '', ''];
  if (p.peakPassed) stories[0] = `你给出的 (${p.peakRow.join(', ')}) 和 (7, 3, 3, 7) 同样记作底色 5、两端 2 份。若问有没有单灯达到 8，只有你给的这一排会报警。`;
  else if (p.calibrated) stories[0] = '照片读到 8，一份读 4。你用 2 份左右模板，拼出了 (3, 3, 7, 7)。缩略图里没有亮到 8 的格子。';
  if (p.probePassed) {
    const angle = probeDegrees(p.probeTick), { old, extra } = compareProbes(p.aliasM, angle);
    stories[1] = `八个旧位置上，2 圈与 ${p.aliasM} 圈读数相同。你在 ${angle}° 加测，两个预测是 ${tidy(old, 3)} 和 ${tidy(extra, 3)}。`;
  }
  if (p.pipePassed) stories[2] = `只允许两种模式时，你从封口和 ⅓ 处读数算出第二种从 ${p.pipeAmounts[0]} 份变到 ${p.pipeAmounts[1]} 份。封口变安静，一种振动却在增长。`;
  if (p.flashPassed) stories[3] = `你用 (${p.flashWitness.slice(0, 2).join(', ')}) 和 (${p.flashWitness.slice(2).join(', ')}) 推翻了均值的保证。峰值范围从 [7, 9] 缩到 [8.25, 8.75] 才能确定越线。`;
  if (p.starPassed) stories[4] = `你预报的平方和是 6.25。粗测时 (${p.starCandidate.join(', ')}) 也可行。用你的接线精测，保守下界升到 ${instrument(p.starWires).bound(.02).minScore}，足以决定回中。`;
  return stories.map((story, i) => ({
    act: chapters[i][0],
    experiment: i === 0 && !p.peakPassed && p.calibrated ? '照片' : chapters[i][1],
    link: i === 0 && !p.peakPassed && p.calibrated ? stepHash('copies') : chapters[i][2],
    story,
    method: METHOD[i],
  }));
}

export function highlights(p: DiscoveryProgress) {
  const items = courseEvidence(p).filter(v => v.story);
  return items.length ? ['## 五幕中我留下的证据', ...items.map(v =>
    `**${v.act}　${v.method.name}**　${v.story}（${v.link}）`)] : [];
}
