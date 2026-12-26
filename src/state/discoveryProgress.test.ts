import { describe, expect, it } from 'vitest';
import { DISCOVERY_STEPS, discoveryStep } from '../data/discoveryPath';
import { searchTextbook } from '../data/searchIndex';
import { ACT_LABS, ACTS, CHAPTERS } from '../data/curriculum';
import { QUESTION_GUIDES, stepHash, guideHash } from '../data/questionGuides';
import { formatHashRoute, parseHashRoute, stepRoute, guideIndex } from './routes';
import { emptyProgress, pathNotes, restoreProgress } from './discoveryProgress';

describe('问题导学与进阶阅读分别导航', () => {
  it('首页默认打开 U00 序言。五幕问题导学各有入口，问题顺序覆盖所有步骤，手记独立', () => {
    expect(parseHashRoute('')).toEqual({ mode: 'reader', chapterId: 'U00', anchorId: null });
    expect(QUESTION_GUIDES.map(g => g.id)).toEqual(ACTS.map(a => a.id));
    const ids = QUESTION_GUIDES.flatMap(g => g.questions.flatMap(q => q.steps));
    expect(ids).toEqual(DISCOVERY_STEPS.filter(s => s.id !== 'notebook').map(s => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const guide of QUESTION_GUIDES) {
      expect(parseHashRoute(guideHash(guide))).toEqual(guideIndex(guide));
      expect(guide.questions[guide.questions.length - 1].topic).toBe('综合实验');
      for (const q of guide.questions) {
        expect(q.ask).toContain('？');
        expect(q.steps.length).toBeGreaterThan(0);
        for (const id of q.steps) {
          const url = '#/guide/' + guide.id + '/' + id;
          expect(stepHash(id)).toBe(url);
          expect(formatHashRoute(parseHashRoute(url))).toBe(url);
        }
      }
    }
    expect(stepHash('notebook')).toBe('#/notebook');
  });

  it('21 个正文入口直接读原文，旧的进阶地址与五个章末实验保留', () => {
    for (const chapterId of ['U00', ...CHAPTERS.map(ch => ch.id)]) {
      const page = { mode: 'reader', chapterId, anchorId: null };
      expect(discoveryStep(chapterId, null)).toBeUndefined();
      expect(parseHashRoute('#/' + chapterId)).toEqual(page);
      expect(parseHashRoute('#/' + chapterId + '/advanced')).toEqual(page);
      expect(searchTextbook(chapterId)[0]?.target).toEqual(page);
    }
    for (const { chapterId, anchorId } of ACT_LABS) {
      expect(parseHashRoute('#/' + chapterId + '/' + anchorId)).toEqual({ mode: 'reader', chapterId, anchorId });
      expect(discoveryStep(chapterId, anchorId)).toBeUndefined();
    }
    for (const url of ['#/U00/u00-lens-demo', '#/U01/u01-lab', '#/U15/live-mic-wavelet-lab']) {
      expect(formatHashRoute(parseHashRoute(url))).toBe(url);
    }
  });

  it('旧步骤书签转到独立的导学或手记地址，错幕链接回到本幕问题列表', () => {
    for (const s of DISCOVERY_STEPS) {
      expect(discoveryStep(s.chapter, s.id)).toBe(s);
      const legacy = parseHashRoute('#/' + s.chapter + '/' + s.id);
      expect(legacy).toEqual(stepRoute(s.id));
      expect(formatHashRoute(legacy)).toBe(stepHash(s.id));
    }
    expect(formatHashRoute(parseHashRoute('#/guide/1/shifts'))).toBe('#/guide/1');
    expect(formatHashRoute(parseHashRoute('#/guide/3/missing-step'))).toBe('#/guide/3');
    expect(formatHashRoute(parseHashRoute('#/U02/%XX'))).toBe('#/U02');
  });

  it('直接搜索问题导学能依次打开五幕入口，单个导学步骤不带正文章号', () => {
    expect(searchTextbook('问题导学', 5).map(hit => hit.target)).toEqual(QUESTION_GUIDES.map(guideIndex));
    expect(searchTextbook('手记')[0].target).toEqual({ mode: 'notebook' });
    for (const g of QUESTION_GUIDES) {
      for (const q of g.questions.filter(item => item.topic !== '综合实验')) {
        expect(searchTextbook(q.topic)[0]?.target, q.topic).toEqual(stepRoute(q.steps[0]));
      }
    }
    for (const query of ['辨认条纹', '找最长轴', '只发两数', '轮班记录']) {
      const found = searchTextbook(query)[0];
      expect(found.category).toEqual('问题导学');
      expect(found.title).not.toMatch(/U\d\d/);
      expect(found.target.mode).toBe('guide');
    }
  });

  it('搜索既能找到主线的手记、照片、反例，也能进入进阶原文', () => {
    for (const [word, anchor] of [['四格照片', 'photos'], ['2.2568', 'sine'], ['客流', 'audit']]) {
      expect(searchTextbook(word)[0]?.target.anchorId).toBe(anchor);
    }
    expect(searchTextbook('U01 Gibbs')[0]?.target).toEqual({ mode: 'reader', chapterId: 'U01', anchorId: null });
    for (const [word, id] of [['纸带', 'scan'], ['混光镜头', 'mix'], ['第一幕综合实验', 'send'], ['展柜', 'verify'], ['彩色图像通信链路', 'act1-capstone']]) {
      expect(searchTextbook(word)[0]?.target.anchorId).toBe(id);
    }
  });
});

describe('学习记录', () => {
  it('迁移前一版 U00、U01、U20 的记录，同时排除失效的第一幕成绩', () => {
    const p = restoreProgress({
      photo: 1, firstCopies: '8', copies: 2, calibrated: true, revision: '给原来手记的回答',
      stripeSigns: [-1, 1, -1, 0], stripesPassed: true, scanStart: 100, threshold: 12,
      noiseGuesses: [3, 90], tone: [-1, 0], axes: [1, 1, -1, -1], direction: [0, 9],
      blurGuess: 0, blurAnswers: ['4', '6'], blurPassed: true, shadePassed: true,
      sendRulers: [-2, 4], lastSent: 1, linkMode: 20, edgePassed: true, swapPassed: true, peakPassed: true, extraPeak: 1,
    });
    expect(p).toMatchObject({
      photo: 1, firstCopies: '8', calibrated: true, revision: '给原来手记的回答',
      stripesPassed: false, scanStart: 0, threshold: 3, noiseGuesses: [-1, -1], axes: [0, 0, 0, 0],
      tone: [3, 0], direction: [1, 0], blurPassed: false, shadePassed: false, lastSent: -1,
      sendRulers: [0, -1], linkMode: 0, edgePassed: false, swapPassed: false, peakPassed: false, extraPeak: -1,
    });
  });

  it('手记保留学生自己找到的两条方向、通过的反例和方法', () => {
    const p = restoreProgress({
      axes: [-2, 2, -1, -1], shadeFirst: 1, sent: [true, true], lastSent: 1,
      edgeSigns: [1, -1, -1, 1], edgeAnswers: ['5', '2'], edgePassed: true,
      swapBasis: 1, swapAnswers: ['5', '-2'], swapPassed: true,
      peakRow: ['8', '3', '3', '6'], peakPassed: true, extraPeak: 1, actReflection: '反例先于结论',
    });
    const notes = pathNotes(p).join(' ');
    expect(notes).toContain('(-2, 2) 和 (-1, -1)');
    expect(notes).toContain('(8, 3, 3, 6)');
    expect(notes).toContain('反例先于结论');
    expect(p.lastSent).toBe(1);
  });

  it('旧存档缺少主线字段时从空白开始，截断的进度不误报成功', () => {
    expect(restoreProgress(undefined)).toEqual(emptyProgress);
    const p = restoreProgress({
      photo: 9, signs: [1, 1, 0, 1], designed: true, calibrated: true, copies: 8,
      measured: [true], shiftDone: true, decisionsChecked: true, witnessDone: true, extra: 1,
      witnessCount: -1, shiftHints: NaN, audience: [1, 2, 3], reflection: '保留这句',
    });
    expect(p).toEqual({ ...emptyProgress, copies: 8, reflection: '保留这句' });
  });

  it('保留首次误判、提示记录和更正后的反例，不替读者填写反思', () => {
    const p = restoreProgress({
      firstPhoto: 0, photo: 1, firstCopies: '8', copies: 2, calibrated: true,
      weights: ['-2', '2', '-2', '2'], answers: ['16', '16', '1', '4'], shiftDone: true,
      firstDecision: '初判证据充分', decisions: [0, 2], decisionsChecked: true,
      audience: ['8', '15', '8', '9', '8', '12'], witnessCount: 2,
      witnessHints: 1, witnessAssisted: true, witnessDone: true, extra: 1,
    });
    const notes = pathNotes(p).join(' ');
    for (const word of ['甲更亮', '8 份', '2 份', '轮班题通过', '初判证据充分', '无法判定', '8, 15', '使用过提示', '标志']) {
      expect(notes).toContain(word);
    }
    expect(p.reflection).toBe('');
    expect(pathNotes(emptyProgress)).toEqual([]);
  });
});
