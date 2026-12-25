import { describe, expect, it } from 'vitest';
import { DISCOVERY_STEPS } from '../data/discoveryPath';
import {
  acceptsAnswer, dyeInstrument, EDITIONS, numericAnswer, PRACTICE_STOPS, practiceProblem, UNITS,
} from '../math/independentPractice';
import { emptyProgress, restoreProgress } from './discoveryProgress';
import { newAttempt, pickReview, practiceNotes, practiceSummary, recordAttempt, saveAttempt, status, validResponse } from './practiceProgress';

describe('合上示范，换题独立验算', () => {
  it('每章有一个主线落点，三份新数据均有可核对的答案，漏项、空白和相近的错误答案不能通过', () => {
    expect(UNITS).toEqual(Array.from(new Set(DISCOVERY_STEPS.map(step => step.chapter))));
    for (const u of UNITS) {
      expect(DISCOVERY_STEPS.some(s => s.id === PRACTICE_STOPS[u] && s.chapter === u)).toBe(true);
      const examples = EDITIONS.map((_, i) => {
        const q = practiceProblem(u, i);
        expect(q.labels.length).toBe(q.sample.length);
        expect(acceptsAnswer(q, validResponse(q.sample.map(x => String(+x.toFixed(7))))!)).toBe(true);
        expect(acceptsAnswer(q, q.sample.slice(1))).toBe(false);
        expect(acceptsAnswer(q, [NaN, ...q.sample.slice(1)])).toBe(false);
        expect(acceptsAnswer(q, [...q.sample.slice(0, -1), q.sample[q.sample.length - 1] + .01])).toBe(false);
        return JSON.stringify([q.given, q.ask, q.table]);
      });
      expect(new Set(examples).size).toBe(3);
    }
  });

  it('能写分数和中文负号，不能把没填的空格自动算成零', () => {
    expect(validResponse(['−3／4', ' +.5 ', '0'])).toEqual([-.75, .5, 0]);
    for (const s of ['', '  ', '1/0', '2/', '1+1', '0x0', '2e5', '3/4/5', 'Infinity']) expect(numericAnswer(s)).toBeUndefined();
  });

  it('豆子反例、接故障箱、染坊反例和测量有多组合法答案', () => {
    const beans = practiceProblem('U00', 0);
    expect(acceptsAnswer(beans, [1, 11])).toBe(true);
    expect(acceptsAnswer(beans, [6, 6])).toBe(false);
    for (let i = 0; i < 3; i++) {
      const q = practiceProblem('U19', i);
      let masks = 0;
      for (let bits = 0; bits < 16; bits++) {
        const a = Array.from({ length: 4 }, (_, j) => bits & (1 << j) ? 1 : -1);
        const r = [2, 3, 0][i];
        if (acceptsAnswer(q, [...a, a[r] * [-3, 2, -4][i]])) masks++;
      }
      expect(masks).toBe(4);
      const dye = practiceProblem('U20', i);
      const m = 6 + i;
      for (const w of [-3, -2, -1, 1, 2, 3]) {
        const limit = dyeInstrument(i, w).map(([z, e]) => [m + 2 * Math.max(0, Math.abs(z) - e) / Math.abs(w), m + 2 * (Math.abs(z) + e) / Math.abs(w)]);
        const lo = Math.max(limit[0][0], limit[1][0]), hi = Math.min(limit[0][1], limit[1][1]);
        expect(lo).toBeLessThanOrEqual(hi);
        expect(limit[0][0]).toBeLessThan(m + 2);
        expect(limit[0][1]).toBeGreaterThan(m + 2);
        const verdict = [1, 0, 2][i];
        expect(lo >= m + 2).toBe(verdict === 1);
        expect(hi < m + 2).toBe(verdict === 0);
        if (verdict === 2) expect(hi).toBe(m + 2);
        expect(acceptsAnswer(dye, [m - 3, m + 3, w, -w, ...limit[0], lo, hi, verdict])).toBe(true);
      }
      expect(acceptsAnswer(dye, [m, m, ...dye.sample.slice(2)])).toBe(false);
    }
  });

  it('第一次、修正后和使用提示分开；换题、旧档与错误存档不会覆盖或拔高首试', () => {
    const x = practiceProblem('U01', 0);
    const first = recordAttempt({ ...newAttempt(x), draft: ['1', '1', '1'] });
    const second = recordAttempt({ ...first, draft: x.sample.map(String) });
    expect(status(x, second)).toBe('自行修正');
    expect(status(x, { ...second, help: 2 })).toBe('看过拆解后做对');
    const y = practiceProblem('U01', 1);
    const fresh = recordAttempt({ ...newAttempt(y), draft: y.sample.map(String) });
    const log = saveAttempt(saveAttempt({}, 'U01', 0, { ...second, help: 1 }), 'U01', 1, fresh);
    const recovered = restoreProgress({ practice: log, reflection: '保留我的旧反思' });
    expect(recovered.reflection).toBe('保留我的旧反思');
    expect(practiceSummary(recovered.practice, 'U01')).toEqual({ passed: 2, count: 2, first: 1, assisted: true });
    expect(practiceNotes(recovered.practice).join('')).toContain('首次提交　1 / 1 / 1');
    expect(restoreProgress({}).practice).toEqual(emptyProgress.practice);
    const broken = restoreProgress({ practice: { U20: { current: -4, rows: [{ connected: true, draft: null }, null, true] } } });
    expect(broken.practice.U20?.rows[0]?.connected).toBe(false);
    expect(practiceSummary(broken.practice, 'U20').passed).toBe(0);
  });
});

describe('从提示到独立复验', () => {
  it('跨章抽查优先拿薄弱章的空白卷，保留已动笔的题，全部做完无须覆盖', () => {
    const a = newAttempt(practiceProblem('U09', 0));
    const tried = saveAttempt({}, 'U09', 0, { ...a, help: 1 });
    const draft = saveAttempt(tried, 'U09', 1, { ...a, why: '保留我的想法' });
    expect(pickReview(draft, .5)).toMatchObject({ unit: 'U09', index: 2 });
    const passed = recordAttempt({ ...a, draft: practiceProblem('U09', 2).sample.map(String) });
    expect(pickReview(saveAttempt(draft, 'U09', 2, passed), .5)?.unit).not.toBe('U09');
    expect(draft.U09?.rows[1]?.why).toBe('保留我的想法');
    const all = Object.fromEntries(UNITS.map(u => [u, { current: 1, rows: EDITIONS.map((_, j) => newAttempt(practiceProblem(u, j))) }]));
    expect(pickReview(all)).toBeNull();
  });

  it('染坊初稿不泄露验算要求，先交的区间不能被开封后改写，帮助按阶段恢复', () => {
    const q = practiceProblem('U20', 2), draft = q.sample.map(String);
    const first = { ...newAttempt(q), plan: '两桶都多一点时算一次' };
    const before = practiceNotes(saveAttempt({}, 'U20', 2, first)).join('\n');
    expect(before).toContain(first.plan);
    expect(before).not.toContain(q.ask);
    const complete = recordAttempt({ ...first, opened: true, connected: true, designs: 1,
      firstDesign: draft.slice(0, 4), prediction: draft.slice(4, 6), draft });
    expect(status(q, complete)).toBe('首次独立做对');
    const edited = { ...complete, prediction: ['7', '9'] };
    expect(status(q, edited)).toBe('自行修正');
    const progress = restoreProgress({ practice: saveAttempt({}, 'U20', 2, { ...edited, dyeHelp: [0, 2, 1] }) });
    const restored = progress.practice.U20!.rows[2]!;
    expect(restored.help).toBe(2);
    expect(restored.prediction).toEqual(['7', '9']);
    expect(restored.dyeHelp).toEqual([0, 2, 1]);
    expect(practiceNotes(progress.practice).join('')).toContain('初测看过拆解');
    expect(practiceSummary(progress.practice, 'U20').first).toBe(0);
  });

  it('换条件后旧规则有时继续有效，有时反过来，有时失去依据', () => {
    expect(acceptsAnswer(practiceProblem('U03', 2), [4, -2, -2])).toBe(true);
    expect(acceptsAnswer(practiceProblem('U06', 2), [7, 4, 16])).toBe(true);
    expect(acceptsAnswer(practiceProblem('U09', 2), [-5 / 4, -125 / 64, -125 / 8])).toBe(true);
    expect(acceptsAnswer(practiceProblem('U13', 2), [-5, -3])).toBe(true);
    expect(acceptsAnswer(practiceProblem('U13', 2), [-3, -5])).toBe(false);
    expect(acceptsAnswer(practiceProblem('U17', 2), [0, 2, 4])).toBe(true);
    expect(acceptsAnswer(practiceProblem('U18', 0), [2, 0, 2])).toBe(true);
    const q = practiceProblem('U20', 2);
    expect(acceptsAnswer(q, [10, 6, -2, 2, 9.5, 10.5, 9.75, 10, 2])).toBe(true);
    expect(acceptsAnswer(q, [10, 6, -2, 2, 9.5, 10.5, 9.75, 10, 0])).toBe(false);
  });
});
