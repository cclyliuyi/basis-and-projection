import {
  acceptsAnswer, dyeDesign, dyeInstrument, EDITIONS, numericAnswer, practiceProblem, UNITS, type PracticeProblem, type Unit,
} from '../math/independentPractice';

export type Help = 0 | 1 | 2;

export type Attempt = {
  draft: string[];
  first: string[];
  last: string[];
  tries: number;
  help: Help;
  dyeHelp?: Help[];
  plan?: string;
  opened?: boolean;
  why: string;
  connected: boolean;
  firstDesign: string[];
  prediction: string[];
  designs: number;
};

export interface PracticeSeries {
  current: number;
  rows: (Attempt | null)[];
}

export type PracticeLog = Partial<Record<Unit, PracticeSeries>>;
export const newSeries = (): PracticeSeries => ({ current: 0, rows: EDITIONS.map(() => null) });
export const newAttempt = (problem: PracticeProblem): Attempt => ({
  draft: problem.labels.map(() => ''), first: [], last: [], tries: 0, help: 0, why: '', connected: false, firstDesign: [], prediction: [], designs: 0,
});

export function validResponse(s: string[]) {
  const values = s.map(numericAnswer);
  return values.every((v): v is number => v !== undefined) ? values : null;
}

export function solved(q: PracticeProblem, r: Attempt) {
  return acceptsAnswer(q, validResponse(r.last) || []);
}

export function status(q: PracticeProblem, r?: Attempt | null) {
  if (!r) return '未试';
  if (r.help === 2) return solved(q, r) ? '看过拆解后做对' : '看过拆解';
  if (!solved(q, r)) return r.help ? '已用提示' : r.tries ? '待修正' : '作答中';
  if (r.help) return '提示后做对';
  return cleanPass(r) ? '首次独立做对' : '自行修正';
}

function cleanPass(r: Attempt) {
  if (r.connected && (r.designs !== 1 || r.prediction.length !== 2 ||
    r.firstDesign.length !== 4 || !r.firstDesign.every((v, i) => numericAnswer(v) === numericAnswer(r.last[i])))) return false;
  return !r.help && r.tries === 1 && r.designs <= 1 &&
    r.prediction.every((v, i) => numericAnswer(v) === numericAnswer(r.last[i + 4]));
}

export function recordAttempt(r: Attempt): Attempt {
  return { ...r, tries: r.tries + 1, first: r.tries ? r.first : r.draft, last: r.draft };
}

export function saveAttempt(log: PracticeLog, unit: Unit, index: number, row?: Attempt): PracticeLog {
  const series = log[unit] ?? newSeries();
  return { ...log, [unit]: { current: index, rows: series.rows.map((v, j) => j === index && row ? row : v) } };
}

export function nextEdition(series: PracticeSeries) {
  return series.rows.findIndex((v, i) => i !== series.current && !v);
}

export function restorePractice(raw: unknown): PracticeLog {
  const out: PracticeLog = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const unit of UNITS) {
    const s = (raw as PracticeLog)[unit];
    if (!s || !Array.isArray(s.rows)) continue;
    const series = newSeries();
    if (Number.isInteger(s.current) && EDITIONS[s.current]) series.current = s.current;
    series.rows = EDITIONS.map((_, i) => {
      const r = s.rows[i];
      if (!r || typeof r !== 'object') return null;
      const q = practiceProblem(unit, i);
      const row = newAttempt(q);
      const safe = (xs: unknown): xs is string[] => Array.isArray(xs) && xs.length === q.labels.length &&
        xs.every(x => typeof x === 'string' && x.length <= 22);
      if (safe(r.draft)) row.draft = r.draft;
      if (typeof r.why === 'string') row.why = r.why.slice(0, 450);
      if (r.help === 1 || r.help === 2) row.help = r.help;
      if (safe(r.first) && safe(r.last) && validResponse(r.first) && validResponse(r.last)) {
        row.first = r.first;
        row.last = r.last;
        row.tries = Number.isSafeInteger(r.tries) && r.tries > 0 ? r.tries : 1;
        if (r.first.some((x, j) => x !== r.last[j])) row.tries = Math.max(row.tries, 2);
        if (solved(q, row)) row.draft = row.last;
      }
      if (unit === 'U20') {
        if (typeof r.plan === 'string') row.plan = r.plan.slice(0, 750);
        row.opened = r.opened === true || !!row.tries || !!row.help || r.connected === true || !!r.designs;
      }
      if (unit === 'U20' && Array.isArray(r.dyeHelp)) {
        row.dyeHelp = [0, 1, 2].map(t => r.dyeHelp?.[t] === 2 ? 2 : r.dyeHelp?.[t] === 1 ? 1 : 0);
        row.help = Math.max(row.help, ...row.dyeHelp) as Help;
        if (row.help) row.opened = true;
      }
      if (unit === 'U20' && Array.isArray(r.firstDesign) && r.firstDesign.length === 4 &&
          r.firstDesign.every(v => typeof v === 'string' && v.length <= 22) && validResponse(r.firstDesign)) {
        row.firstDesign = r.firstDesign;
        row.designs = Number.isSafeInteger(r.designs) && r.designs > 0 ? r.designs : 1;
      }
      if (unit === 'U20' && (r.connected === true || solved(q, row))) {
        const values = validResponse(row.draft.slice(0, 4));
        row.connected = !!values && dyeDesign(i, values);
        if (row.connected && Array.isArray(r.prediction) && r.prediction.length === 2 &&
            r.prediction.every(v => typeof v === 'string' && v.length <= 22) && validResponse(r.prediction)) {
          row.prediction = r.prediction;
        }
      }
      return row;
    });
    if (series.rows.some(Boolean)) out[unit] = series;
  }
  return out;
}

export function practiceSummary(log: PracticeLog, unit: Unit) {
  const rows = log[unit]?.rows ?? [];
  let first = 0, passed = 0, assisted = false;
  rows.forEach((r, i) => {
    if (!r) return;
    assisted ||= !!r.help;
    if (solved(practiceProblem(unit, i), r)) {
      passed++;
      if (cleanPass(r)) first++;
    }
  });
  return { first, passed, assisted, count: rows.filter(Boolean).length };
}

/** In a mixed review, first revisit a unit that still needs an unaided attempt.
 * Never replace a draft or a completed paper. */
export function pickReview(log: PracticeLog, random = Math.random()) {
  const choices = UNITS.flatMap(unit => {
    const series = log[unit] ?? newSeries();
    const index = series.rows.findIndex(v => !v);
    if (index < 0) return [];
    const score = practiceSummary(log, unit);
    const retry = series.rows.some(v => v && (v.tries > 0 || v.help > 0 || v.designs > 0));
    const priority = score.first ? 2 : retry ? 0 : 1;
    return [{ unit, index, priority }];
  });
  const best = Math.min(...choices.map(c => c.priority));
  const pool = choices.filter(c => c.priority === best);
  return pool.length ? pool[Math.floor(random * pool.length)] : null;
}

export function practiceNotes(log: PracticeLog) {
  const result: string[] = [];
  for (const u of UNITS) {
    log[u]?.rows.forEach((r, i) => {
      if (!r) return;
      const q = practiceProblem(u, i);
      result.push(`### 第 ${UNITS.indexOf(u) + 1} 组 · ${q.title} · ${EDITIONS[i]}卷（${status(q, r)}）`,
        q.given, ...(q.table ? [q.table.map(row => row.join(' / ')).join('  \n')] : []));
      if (q.brief) {
        result.push(q.brief);
        if (r.plan?.trim()) result.push((r.opened ? '看到验算步骤前的初稿　' : '我的方案草稿　') + r.plan);
        if (!r.opened) return;
      }
      result.push(q.ask);
      if (u === 'U20' && r.dyeHelp?.some(Boolean)) {
        result.push('分步帮助　' + ['接线', '初测', '复测'].map((label, n) =>
          label + ['未用提示', '看过提示', '看过拆解'][r.dyeHelp![n]]).join(' / '));
      }
      if (r.firstDesign.length) result.push(`最早的反例与接线　${r.firstDesign.join(' / ')}。共试 ${r.designs} 次。`);
      if (r.prediction.length) result.push(`打开复测前的初测判断　[${r.prediction.join(', ')}]。`);
      if (u === 'U20' && r.connected && r.prediction.length) {
        const k = numericAnswer(r.draft[2])!;
        result.push(`同一副接线的初测、复测　${dyeInstrument(i, k).map(([z, e]) => z + ' ± ' + e).join(' / ')}。各自允许的初始峰值区间取交集。须返工记 1，可以放行记 0，仍不能定记 2。`);
      }
      if (r.last.length) {
        result.push(`${q.labels.join(' / ')}\n\n首次提交　${r.first.join(' / ')}`);
        if (r.tries > 1) result.push(`第 ${r.tries} 次　${r.last.join(' / ')}`);
      }
      if (r.why) result.push(`我的依据　${r.why}`);
      if (solved(q, r) || (u === 'U20' ? r.dyeHelp?.[2] : r.help) === 2) result.push(q.reflect);
    });
  }
  return result;
}
