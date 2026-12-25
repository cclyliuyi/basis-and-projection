import { describe, expect, it } from 'vitest';
import { vecDot } from './common';
import { alarmTrial, ANCHORS, BEST_WIDTH, degreeTwo, detectorTrial, driverA, driverB, fitHinge, FLAGS, hinge,
  KERNEL_FITS, kernelReading, localDetector, lookupTrial, PAIRS, powerRows, quadratic, slopeStep, TRAIN_X, TRAIN_Y,
  trainingLoss, VALID_X, VALID_Y } from './featureDiscovery';

describe('从验灯到改变表示', () => {
  it('均值碰撞与单阈值的中点障碍是两个不同问题', () => {
    expect(PAIRS.map(([a, b]) => (a + b) / 2)).toEqual([5, 5, 5]);
    expect(FLAGS).toEqual([true, false, true]);
    for (let w = -2; w <= 2; w++) for (let b = -4; b <= 4; b++) {
      const r = alarmTrial(w, b);
      expect(r.passed).toBe(false);
      expect(r.scores[0] + r.scores[2]).toBe(2 * r.scores[1]);
    }
    expect(alarmTrial(1, -1, 1).flags).toEqual(FLAGS);
    expect(alarmTrial(-1, -1, 2).flags).toEqual(FLAGS);
  });

  it('三种预设和整数门槛中只有平方和配 9 符合全部标定点', () => {
    const fits: number[][] = [];
    for (const m of [0, 1, 2]) for (let t = -2; t <= 14; t++)
      if (powerRows(m, t).every(row => row.right)) fits.push([m, t]);
    expect(fits).toEqual([[2, 9]]);
  });

  it('展开四项和核捷径逐一相等，两路参考尺的平均回到平方和', () => {
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
      const q = [x, y];
      for (const z of [...ANCHORS, [-1, 3], [2, -2]])
        expect(degreeTwo(q, z)).toBe(vecDot(quadratic(q), quadratic(z)));
      expect(kernelReading(q).result).toBe(x * x + y * y);
    }
    expect(kernelReading([2, -1])).toEqual({ terms: [1, 9], result: 5 });
  });

  it('所有核宽都穿过训练点，另用验证点复算排序', () => {
    for (const f of KERNEL_FITS) {
      expect(f.trainingError).toBeLessThan(1e-14);
      expect(f.gram[0][1]).toBeCloseTo(2 ** (-1 / f.width ** 2), 10);
      TRAIN_X.forEach((x, i) => expect(f.predict(x)).toBeCloseTo(TRAIN_Y[i], 7));
      const mse = VALID_X.reduce((s, x, i) => s + (f.predict(x) - VALID_Y[i]) ** 2, 0) / VALID_X.length;
      expect(f.validationError).toBeCloseTo(mse, 10);
    }
    expect(BEST_WIDTH).toBe(1);
    expect(KERNEL_FITS[BEST_WIDTH].width).toBe(1.5);
  });
});

describe('从一次手算到新位置、调序和留出检验', () => {
  it('一次更新采用同一个旧点的梯度，与有限差分相符', () => {
    const s = slopeStep(1, 1, 4, 4, .1);
    const loss = (t: number, a: number) => (hinge(4, t, a) - 4) ** 2 / 2;
    const h = 1e-5;
    expect(s.da).toBeCloseTo((loss(1, 1 + h) - loss(1, 1 - h)) / (2 * h), 7);
    expect(s.dt).toBeCloseTo((loss(1 + h, 1) - loss(1 - h, 1)) / (2 * h), 7);
    expect(s.t).toBe(.9);
    expect(s.a).toBe(1.3);
    expect(s.after).toBeCloseTo(4.03);
  });

  it('固定、可动、失活三条训练轨迹都由真实同批次更新得到', () => {
    expect(trainingLoss(2, 2)).toBe(0);
    const [frozen, movable, dead] = [0, 1, 2].map(i => fitHinge(i, 200));
    expect(frozen.t).toBe(1);
    expect(frozen.loss).toBeGreaterThan(.3);
    expect(movable.loss).toBeLessThan(1e-4);
    expect(movable.history).toHaveLength(201);
    expect(movable.predict(4.5)).toBeCloseTo(5, 1);
    expect(dead.history.every(v => v === 4)).toBe(true);
  });

  it('两个候选都能解释旧记录，只有能区分它们的补测才有用', () => {
    expect(TRAIN_X.map(driverA)).toEqual(TRAIN_Y);
    expect(TRAIN_X.map(driverB)).toEqual(TRAIN_Y);
    expect([3, 2.5, 4.5].map(x => driverB(x) - driverA(x))).toEqual([0, 2, 0]);
  });

  it('共用、等变与边界条件同时影响亮斑检测', () => {
    for (const n of [1, 2, 3]) {
      expect(detectorTrial(n, true).match).toBe(true);
      expect(detectorTrial(n, false).match).toBe(false);
      expect(Math.max(...detectorTrial(n, true).actual)).toBe(6);
    }
    expect(localDetector([8, 2, 2, 6])[0]).toBe(4);
    expect(localDetector([8, 2, 2, 6], false)[0]).toBe(3);
  });

  it('仅按内容、偏向晚到、只选末条是三个不同的操作', () => {
    for (const reverse of [false, true]) {
      const [content, recent, mask] = [0, 1, 2].map(m => lookupTrial(reverse, m));
      expect(content.result).toBe(4.4);
      expect(recent.result).toBe(reverse ? 3 : 6);
      expect(mask.result).toBe(reverse ? 2 : 8);
      expect(mask.result).toBe(mask.wanted);
      expect(lookupTrial(reverse, 2, 1).result).toBe(2);
    }
  });
});
