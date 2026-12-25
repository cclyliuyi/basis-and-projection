import { vecDot } from './common';
import { FLAT, mean, measure } from './discovery';
import { sameNumeric, tidy } from './shiftDiscovery';
import { STAR_C, STAR_S } from './act5Transfer';

// 三组正交但未必归一的实基。换基只改变候选的描述，接线才会改变可以观测的数。
export const TABLE_BASES = [
  { label: '逐格', rows: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], names: ['格一', '格二', '格三', '格四'] },
  { label: '两级 Haar', rows: [[...FLAT], [1, 1, -1, -1], [1, -1, 0, 0], [0, 0, 1, -1]], names: ['总和', '前后', '前两格', '后两格'] },
  { label: '环上正余弦', rows: [[...FLAT], STAR_C, STAR_S, [1, -1, 1, -1]], names: ['常数', '余弦', '正弦', '交替'] },
];
export const TARGETS = ['至少一格达到', '四格平均达到', '后两格均值减前两格均值达到'];
export const openTable = {
  ownValues: ['24', '28', '28', '24', '24', '32', '24', '24'], ownSettings: ['30', '0'],
  ownTask: 0, ownBasis: 1, ownWire: [1, 1, 1, 1], ownWork: ['', ''], ownDone: false, ownTried: false,
};
type TableState = typeof openTable;
const decimal = (s: string) => s.trim() !== '' && Number.isFinite(+s) && Math.abs(+s) <= 1e5 && tidy(+s, 4) === +s;
const targetValue = (x: number[], k: number) => k === 0 ? Math.max(...x) : k === 1 ? mean(x) : mean(x.slice(2)) - mean(x.slice(0, 2));

// 两个闭区间相交意味着至少存在一个同时兼容的仪表报告。在两路误差可分别选取时逐路检验。
export function observationPair(values: string[], settings: string[], task: number, wire: number[]) {
  if (values.length !== 8 || settings.length !== 2 || !values.every(decimal) || !settings.every(decimal) || +settings[1] < 0) return null;
  const a = values.slice(0, 4).map(Number), b = values.slice(4).map(Number);
  const [cut, eps] = settings.map(Number);
  const targets = [a, b].map(x => tidy(targetValue(x, task)));
  const verdict = targets.map(x => x >= cut);
  const change = b.map((x, i) => tidy(x - a[i]));
  const read = (r: readonly number[]) => {
    const pair = [a, b].map(x => tidy(vecDot(x, r)));
    const delta = tidy(pair[1] - pair[0]);
    return { pair, delta, overlap: Math.abs(delta) <= 2 * eps, common: tidy(mean(pair)) };
  };
  const total = read(FLAT), extra = read(wire);
  const split = verdict[0] !== verdict[1];
  const ambiguous = total.overlap && extra.overlap;
  return { a, b, eps, cut, change, targets, verdict, total, extra, split, ambiguous, self: vecDot(wire, wire) };
}
export const coordinatesFor = (delta: number[], basis: number) => TABLE_BASES[basis].rows.map(r => tidy(measure(delta, r).coefficient));
export function checkOpenTable(p: TableState) {
  const t = observationPair(p.ownValues, p.ownSettings, p.ownTask, p.ownWire);
  if (!t) return '请把两份记录、门槛和误差填全。误差应非负，数字的绝对值不超过十万，最多四位小数。';
  if (!t.self) return '全零模板不读取任何变化。至少接上一格。';
  if (!sameNumeric(p.ownWork.slice(0, 1), [t.extra.delta])) return '先用乙逐格减甲，再乘相应开关并相加。保留正负号。';
  if (!sameNumeric(p.ownWork.slice(1), [t.self])) return '模板量自己时，正负一的平方都等于 1，未接的格子贡献为 0。';
  return '';
}

export function tableConclusion(t: NonNullable<ReturnType<typeof observationPair>>) {
  if (!t.split) return '这两份记录给出同一决定，暂时不能用它们证明判断有歧义。再找一份结论会变的候选。';
  if (!t.total.overlap) return '仅总和就能分开这两份。要检验总和的盲点，试着在两格间搬动等量数值。';
  if (t.ambiguous) return `两路都可能报告 (${t.total.common}, ${t.extra.common})，决定却相反。这对反例足以否定可靠区分的保证。`;
  return '总和可能相同，补测区间已分开。它足以区分这两个候选。若还允许别的记录，得继续找反例或给出一般证明。';
}
export function tableNote(p: TableState) {
  const t = observationPair(p.ownValues, p.ownSettings, p.ownTask, p.ownWire);
  if (!p.ownDone || !t || checkOpenTable(p)) return '';
  const row = p.ownWire.join(', ');
  return `自拟检验　甲 (${t.a.join(', ')})，乙 (${t.b.join(', ')})。问题为“${TARGETS[p.ownTask]} ${t.cut} 吗？”两份结果为 ${t.targets.join('、')}。用${TABLE_BASES[p.ownBasis].label}看乙减甲，份数为 (${coordinatesFor(t.change, p.ownBasis).join(', ')})。总和 ${t.total.pair.join('、')}，补测 (${row}) 读到 ${t.extra.pair.join('、')}，读数差 ${t.extra.delta}，模板量自身为 ${t.self}。每路误差至多 ${t.eps}。${tableConclusion(t)}`;
}
