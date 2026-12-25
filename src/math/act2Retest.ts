import { right, same, sameNumeric } from './shiftDiscovery';

export const RETEST = '两台六路调光器的输入和输出都按圆环编号。已知两台都线性。只给第 1 路输入 4，其余给 0，两台都输出 (2, 2, 0, 0, 0, 0)。假如机器与右移交换，只给第 6 路输入 4 时应输出什么？再独立选取单路输入，找出能按频率分开计算的那台，写出排除另一台的证据。对通过的机器，每格逆时针转 60° 的模板右移一格会退几度？正负交替的偏差会剩几倍？';

export const FIRST_LAMP = [2, 2, 0, 0, 0, 0] as const;
export const sixthLamp = right(FIRST_LAMP, 5);

export function lampTest(n: number) {
  const expected = right(FIRST_LAMP, n);
  const a = [...expected];
  const b = n === 3 ? right([3, 1, 0, 0, 0, 0], n) : [...expected];
  return { a, b, expected, matches: same(a, b) };
}

export function checkLampPrediction(row: string[]) {
  if (sameNumeric(row, sixthLamp)) return '';
  if (row.some(v => !v.trim())) return '六路都要写，没亮的位置填 0。';
  if (row.reduce((s, x) => s + Number(x), 0) !== 4) return '把同一排数挪位置，六项加起来应该仍是 4。';
  if (Number(row[0]) === 0) return '第 6 路的右邻是第几路？看看原来的两个亮点会不会跨过接缝。';
  return '第 1 路到第 6 路相当于向右挪五格。把输出也按这个方向挪同样远。';
}

export function checkLampEvidence(seen: boolean[], choice: number, witness: string, answers: string[]) {
  if (!seen.every(Boolean)) return '只知道机器线性。还有哪一路的单独输入完全没有测过？';
  if (choice !== 0) return '每一行都得和第一行的循环移位吻合。总和相同还不够。';
  if (Number(witness) !== 4) return '请填乙机在单路输入时违背平移规律的输入编号。';
  if (!sameNumeric([answers[0]], [60])) return '向右移一格，每个位置收到的是前一个指向。退多少度就填多少。';
  if (!sameNumeric([answers[1]], [0])) return '每个位置收到当前和左邻各一半。两个偏差恰好反号时，还剩多少？';
  return '';
}
