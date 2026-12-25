import { isChapterId } from '../data/curriculum';
import { discoveryStep, type StepId } from '../data/discoveryPath';
import {
  QUESTION_GUIDES, guideHash, guidePosition, isGuideStep, stepHash,
  type GuideStepId, type QuestionGuide,
} from '../data/questionGuides';

const TOOLS = ['cards', 'playbook', 'graph', 'theater', 'ai-lab', 'notebook'] as const;
export type ToolMode = typeof TOOLS[number];
export type StudyRoute =
  | { mode: 'reader'; chapterId: string; anchorId: string | null }
  | { mode: 'guide'; guide: QuestionGuide; anchorId: GuideStepId | null }
  | { mode: ToolMode; anchorId?: never };

export function guideIndex(guide: QuestionGuide): StudyRoute {
  return { mode: 'guide', guide, anchorId: null };
}

export function stepRoute(id: StepId): StudyRoute {
  return id === 'notebook' ? { mode: 'notebook' }
    : { mode: 'guide', guide: guidePosition(id).guide, anchorId: id };
}

// 只有带明确步骤名的旧书签才转入导学。U 编号、原实验锚点和 /advanced 全部读正文。
export function chapterRoute(chapter: string, anchor: string | null = null): StudyRoute {
  const chapterId = isChapterId(chapter) ? chapter.toUpperCase() : 'U00';
  const legacy = discoveryStep(chapterId, anchor);
  if (legacy) return stepRoute(legacy.id);
  return { mode: 'reader', chapterId, anchorId: anchor === 'advanced' ? null : anchor };
}

export function parseHashRoute(raw: string): StudyRoute {
  const [first, second, third] = raw.replace(/^#\/?/, '').trim().split('/').filter(Boolean);
  if (!first) return guideIndex(QUESTION_GUIDES[0]);
  if (first === 'guide') {
    const guide = QUESTION_GUIDES.find(g => String(g.id) === second) ?? QUESTION_GUIDES[0];
    if (third && isGuideStep(third) && guidePosition(third).guide === guide) return stepRoute(third);
    return guideIndex(guide);
  }
  const tool = TOOLS.find(name => name === (first === 'mode' ? second : first));
  if (tool) return { mode: tool };
  if (!second || first === 'mode') return chapterRoute(first);
  try {
    return chapterRoute(first, decodeURIComponent(second));
  } catch {
    return chapterRoute(first);
  }
}

export function formatHashRoute(route: StudyRoute): string {
  if (route.mode === 'guide') return route.anchorId ? stepHash(route.anchorId) : guideHash(route.guide);
  if (route.mode !== 'reader') return `#/${route.mode}`;
  return `#/${route.chapterId}` + (route.anchorId ? '/' + encodeURIComponent(route.anchorId) : '');
}
