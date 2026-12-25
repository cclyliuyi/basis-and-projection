import { describe, expect, it } from 'vitest';
import { matMul, matVec, svdReal, vecNorm } from './common';
import {
  BEACON, BOXES, boxPath, hallFrame, hallMatrix, micTest, MIN_CONTRAST, nightStudy,
  pipeCheck, pipeData, pipeMatrix, RANKS, testAngle,
} from './act3Transfer';
import { powerLoss } from './shiftDiscovery';

describe('礼堂、夜景与独立验管', () => {
  it('同样的两个模式，在四分之一处只见衰减，中央单独量到增长', () => {
    for (let n = 0; n <= 5; n++) {
      const f = hallFrame(n);
      expect(f.mics[1]).toBeCloseTo(4 * Math.SQRT1_2 / 2 ** n);
      expect(f.mics[2]).toBeCloseTo(-((-1.25) ** n));
    }
    expect(hallFrame(1, .8).modes[1]).toBe(-1);
    expect(hallFrame(1, .7).modes[1]).toBe(-.875);
  });

  it('穷举 25 种布点，单看最大读数会把两支话筒放在同侧', () => {
    const best: number[][] = [];
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const A = hallMatrix(i, j), { peak, floor, weakest } = micTest(A);
      expect(vecNorm(weakest)).toBeCloseTo(1);
      expect(vecNorm(matVec(A, weakest))).toBeCloseTo(floor);
      expect(floor).toBeLessThanOrEqual(Math.SQRT2 + 1e-12);
      if (floor > Math.SQRT2 - 1e-12) best.push([i, j]);
      for (const angle of [0, 30, 45, 90, 135]) {
        const { length } = testAngle(A, angle);
        expect(length).toBeGreaterThanOrEqual(floor - 1e-10);
        expect(length).toBeLessThanOrEqual(peak + 1e-10);
      }
    }
    expect(best).toEqual([[0, 4], [4, 0]]);
    expect(testAngle(hallMatrix(1, 3), 90).length).toBeCloseTo(0, 12);
    expect(micTest(hallMatrix(0, 0)).peak).toBeCloseTo(2);
    expect(micTest(hallMatrix(0, 0)).floor).toBeCloseTo(0);
  });

  it('亮灭用相同噪声，截断误差和相对干净参照的误差分开核算', () => {
    const { on, off, best, first } = nightStudy();
    expect(RANKS[best]).toBe(6);
    expect(RANKS[first]).toBe(24);
    expect(on.layers[best].contrast).toBeLessThan(MIN_CONTRAST);
    expect(on.layers[first].contrast).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(off.layers[first].contrast).toBeLessThan(MIN_CONTRAST);
    const changes = on.noisy.flatMap((row, y) => row.flatMap((v, x) => v === off.noisy[y][x] ? [] : [{ x, y }]));
    expect(changes).toEqual([BEACON]);
    for (const frame of [on, off]) for (const { values, tail, mse } of frame.layers) {
      expect(powerLoss(frame.noisy.flat(), values.flat())).toBeCloseTo(tail, 6);
      expect(powerLoss(frame.clean.flat(), values.flat()) / values.flat().length).toBeCloseTo(mse, 12);
    }
    const repeat = nightStudy(202615);
    expect([RANKS[repeat.best], RANKS[repeat.first]]).toEqual([12, 12]);
  });

  it('为混合边界选补测点，解出翻转增长后还能预测另一拍', () => {
    const floors = [0, 1, 2].map(i => micTest(pipeMatrix(i)).floor);
    expect(floors[0]).toBeCloseTo(0);
    expect(floors[1]).toBeCloseTo(1);
    expect(floors[2]).toBeGreaterThan(0);
    expect(floors[2]).toBeLessThan(1);
    expect(pipeMatrix(1)).toEqual([[1, -1], [.5, 1]]);
    expect([0, 1, 2].map(n => pipeData(1, n).readings)).toEqual([[5, 1], [.5, 2.5], [3.25, -1.75]]);
    const q = ['.5', '1.5'], y = ['-1', '1.5', '-1.5', '3.25'];
    expect(pipeCheck(['1', '2'], 1, y, 2)).toBe('shapes');
    expect(pipeCheck(q, 2, y, 2)).toBe('spot');
    expect(pipeCheck(q, 1, [], 2)).toBe('amounts');
    expect(pipeCheck(q, 1, ['-1', '1.5', '1.5', '3.25'], 2)).toBe('prediction');
    expect(pipeCheck(q, 1, y, 0)).toBe('conclusion');
    expect(pipeCheck(q, 1, y, 2)).toBe('');
  });

  it('两拍复测排除从奇异值直接推出稳定性的错误', () => {
    expect(BOXES.map(A => svdReal(A).S)).toEqual([[2, .25], [2, .25]]);
    expect(boxPath(0)[2]).toEqual([4, 0]);
    expect(boxPath(1)[2]).toEqual([.5, 0]);
    expect(matMul(BOXES[1], BOXES[1])).toEqual([[.5, 0], [0, .5]]);
  });
});
