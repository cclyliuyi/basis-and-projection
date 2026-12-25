import { describe, expect, it } from 'vitest';
import { vecDot } from './common';
import { DETAIL, FLAT, measure, PHOTO, SIDES } from './discovery';
import {
  compareNoise, EDGES, HALF_LEVELS, LENSES, probeLens, projectPair, repeatLens,
  REVERSED_PAIRS, RULERS, scanStrip, stripeTest, testDirection, TEST_STRIPS, toHalves, toTone, TRUST, weightedHalves,
} from './act1Discovery';
import { CHECK_PHOTO, checkEdges, checkPair, checkPeak, checkTank, PILOT_SCAN, sendPhoto, TRANSFER_RULE } from './act1Link';
import { matVec2 } from './u03';
import { passesThreshold } from '../state/act1Progress';

const signs = Array.from({ length: 16 }, (_, mask) => [1, 2, 4, 8].map(b => mask & b ? 1 : -1));

describe('U02 · 根据区别和可靠性设计测量', () => {
  it('旧尺子读数相同，只有一排加减号满足条纹任务', () => {
    for (const u of [FLAT, SIDES]) {
      expect(measure(PHOTO, u)).toEqual(measure(REVERSED_PAIRS, u));
    }
    expect(signs.filter(w => stripeTest(w).valid)).toEqual([DETAIL]);
    expect(stripeTest(DETAIL)).toMatchObject({ a: 4, b: -4, left: 0, right: 0 });
  });

  it('滑窗起点和报警阈值是不同判断，校准题接受所有能分开的阈值', () => {
    expect(scanStrip(TEST_STRIPS[0])).toEqual({ scores: [0, 2, -5, 8, -7, 6, -4], start: 3, peak: 8 });
    expect(scanStrip(TEST_STRIPS[1])).toMatchObject({ peak: 4, start: 2 });
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(passesThreshold)).toEqual([5, 6, 7, 8]);
  });

  it('16 次枚举包含每种偏差且均值无偏，误差符合解析值', () => {
    for (const a of [1, 3]) {
      const mses = TRUST.map(q => {
        const model = compareNoise(a, q);
        expect(model.self).toBeCloseTo(3 + q);
        expect(new Set(model.trials.map(t => t.noise.join(','))).size).toBe(16);
        expect(model.trials.reduce((s, t) => s + t.estimate / 16, 0)).toBeCloseTo(1);
        expect(model.mse).toBeCloseTo((3 + a ** 2 * q ** 2) / (3 + q) ** 2);
        return model.mse;
      });
      expect(TRUST[mses.indexOf(Math.min(...mses))]).toBeCloseTo(1 / a ** 2);
    }
  });
});

describe('U03 · 换坐标、改变度量与改变保留方向', () => {
  it('学生可自选不同的刻度与方向，拒绝零向量和同一条线的重复解', () => {
    expect(testDirection([0, 0], []).issue).toBe('zero');
    expect(testDirection([1, 0], []).issue).toBe('turn');
    expect(testDirection([-2, -2], [1, 1]).issue).toBe('repeat');
    for (const v of [-2, -1, 1, 2]) {
      expect(testDirection([v, -v], [1, 1])).toMatchObject({ issue: null, factor: .5 });
      expect(testDirection([v, v], [-2, 2])).toMatchObject({ issue: null, factor: 1 });
    }
  });

  it('换来换去仍是同一张图，加重两端时最佳图才改变', () => {
    expect(HALF_LEVELS).toEqual([3, 7]);
    expect(toTone(HALF_LEVELS)).toEqual([5, 2]);
    for (let l = 0; l <= 10; l++) for (let r = 0; r <= 10; r++) {
      expect(toHalves(toTone([l, r]))).toEqual([l, r]);
    }
    expect(weightedHalves(1)).toEqual({ image: [3, 3, 7, 7], error: 4, oldError: 4 });
    expect(weightedHalves(3)).toEqual({ image: [2.5, 2.5, 7.5, 7.5], error: 6, oldError: 8 });
  });

  it('换机器，能各算各的基交换。单独试两列可以预测连续作用', () => {
    const [blur, shade] = LENSES;
    expect(probeLens(blur, false).first.output).toEqual([.75, .25]);
    expect(probeLens(shade, true).second.output).toEqual([-.25, .75]);
    for (const [i, lens] of LENSES.entries()) {
      const good = probeLens(lens, i === 0);
      expect(good.independent).toBe(true);
      expect(good.first.output).toEqual([1, 0]);
      expect(good.second.output).toEqual([0, .5]);
      expect(probeLens(lens, i !== 0).independent).toBe(false);
    }
    expect(repeatLens(blur, HALF_LEVELS, 1).levels).toEqual([4, 6]);
    expect(repeatLens(shade, HALF_LEVELS, 1).levels).toEqual([3, 3.5]);
    for (let k = 1; k <= 4; k++) {
      expect(repeatLens(blur, HALF_LEVELS, k).tone).toEqual([5, 2 / 2 ** k]);
      expect(repeatLens(shade, HALF_LEVELS, k).levels).toEqual([3, 7 / 2 ** k]);
    }
  });
});

describe('第一幕 · 两个数的预算与独立验收', () => {
  it('水箱的新基不正交。平衡比例可任意放大，偏差每轮只剩四分之一', () => {
    expect(matVec2(TRANSFER_RULE, [1, 1])).toEqual([1.25, .75]);
    expect(matVec2(TRANSFER_RULE, [2, 1])).toEqual([2, 1]);
    expect(matVec2(TRANSFER_RULE, [-1, 1])).toEqual([-.25, .25]);
    for (const scale of [1, 3, 16]) {
      expect(checkTank([String(2 * scale), String(scale), '.25', '31', '17'])).toBeNull();
    }
    expect(checkTank(['1', '1', '.25', '31', '17'])).toContain('送出');
    expect(checkTank(['2', '1', '.5', '31', '17'])).toContain('偏差');
    expect(checkTank(['2', '1', '.25', '28', '20'])).toContain('两次');
    expect(checkTank(['2', '1', '.25', '1', '17'])).toContain('总量');
  });
  it('穷举两把模板和选择顺序，两种目标各有一组解，读数不能当份数', () => {
    const passing: number[][] = [[], []];
    for (let i = 0; i < RULERS.length; i++) for (let j = 0; j < RULERS.length; j++) {
      if (i === j) {
        expect(() => projectPair(i, i)).toThrow();
        expect(checkPair([i, i], ['0', '0'], 0)).toBeTruthy();
        continue;
      }
      const plan = projectPair(i, j);
      for (const k of [i, j]) expect(vecDot(plan.residual, RULERS[k].values)).toBe(0);
      for (const goal of [0, 1]) {
        if (!checkPair([i, j], [String(plan.a), String(plan.b)], goal)) passing[goal].push(i * 10 + j);
      }
    }
    expect(passing).toEqual([[1, 10], [2, 20]]);
    expect(checkPair([0, 1], ['20', '8'], 0)).toContain('份');
    expect(checkPair([0, -1], ['', ''], 0)).toBeTruthy();
    expect(projectPair(0, 1)).toMatchObject({ image: [3, 3, 7, 7], error: 4 });
    expect(projectPair(0, 2)).toMatchObject({ image: [4, 6, 4, 6], error: 16 });
  });

  it('同一对系数经复用再投影，量化、一个方向干扰、错位与重新对齐能逐项核对', () => {
    expect(PILOT_SCAN.start).toBe(2);
    for (const g of [0, 1]) {
      const [a, b] = [5, 2 - g];
      const clean = sendPhoto(g, 0);
      expect(clean.recovered).toEqual([a, b]);
      expect(clean.linkError).toBe(0);
      expect(sendPhoto(g, 1).recovered).toEqual([6, 2]);
      expect(sendPhoto(g, 2).recovered).toEqual([a, b + 1]);
      expect(sendPhoto(g, 3).linkError).toBeGreaterThan(0);
      expect(sendPhoto(g, 3, true)).toEqual(clean);
      for (const mode of [0, 1, 2, 3]) {
        const t = sendPhoto(g, mode);
        expect(t.totalError).toBe(t.linkError + t.sourceError);
        expect(t.linkError).toBe(4 * ((t.recovered[0] - a) ** 2 + (t.recovered[1] - b) ** 2));
      }
    }
  });

  it('验收以条件为准，接受多组反例，拒绝仅保住均值或重复原图', () => {
    expect(signs.filter(w => !checkEdges(w, ['5', '2']))).toEqual([EDGES]);
    expect(checkEdges([...EDGES], ['5', '8'])).toBeTruthy();
    for (const bad of [CHECK_PHOTO.map(String), ['8', '2', '3', '7'], ['8', '3', '3', '5'], ['11', '3', '3', '3'], ['8', '', '6', '6']]) {
      expect(checkPeak(bad)).toBeTruthy();
    }
    expect(checkPeak(['8', '3', '3', '6'])).toBeNull();
    expect(checkPeak(['5', '2', '4', '9'])).toBeNull();
  });
});
