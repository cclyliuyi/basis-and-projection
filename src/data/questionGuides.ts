import { DISCOVERY_STEPS, type DiscoveryStep, type StepId } from './discoveryPath';

export type GuideStepId = Exclude<StepId, 'notebook'>;

export interface GuideQuestion {
  topic: string;
  ask: string;
  steps: GuideStepId[];
}

export interface QuestionGuide {
  id: number;
  name: string;
  subject: string;
  title: string;
  lead: string;
  questions: GuideQuestion[];
}

// 问题按情境组织，和章节目录分开。每个步骤只在一处出现，不随答题记录改变归属。
export const QUESTION_GUIDES: QuestionGuide[] = [
  {
    id: 1, name: '第一幕', subject: '四格照片',
    title: '一张四格照片，能用两个数说清吗？',
    lead: '有人想看哪边亮，有人要查条纹印反了没有。你会给他们发同样的两个数吗？',
    questions: [
      { topic: '发现问题', ask: '照片缩成一格，还看得出哪边更亮吗？', steps: ['photos', 'measure'] },
      { topic: '算出投影', ask: '想用一深一浅的图案拼回照片，该放几份？', steps: ['copies', 'residual', 'sine'] },
      { topic: '选择测量', ask: '条纹印反了，量左右亮度的尺子能发现吗？', steps: ['stripes', 'scan', 'noise'] },
      { topic: '学会换基', ask: '想让整张图一起变亮，能不能只拧一个旋钮？', steps: ['coordinates', 'mix', 'shade'] },
      { topic: '综合实验', ask: '只发两个数，怎样验收对方收到的照片？', steps: ['send', 'channel', 'verify'] },
    ],
  },
  {
    id: 2, name: '第二幕', subject: '移动与对称',
    title: '照片移了一格，读数跑到哪儿去了？',
    lead: '把最右边一格绕回左边，四个亮度一个没少。试着找一组尺子，让你不用重算整张照片，就能预报下一次读数。',
    questions: [
      { topic: '平移对称', ask: '能把移一格造成的变化，变成指针转一个角度吗？', steps: ['translate', 'machines', 'turns', 'modes'] },
      { topic: '循环对称', ask: '绕一圈要回到原位，哪些指针能一起拼回照片？', steps: ['coeffs', 'rebuild', 'prefix'] },
      { topic: '镜像对称', ask: '照片两头接不上，把它照镜子再拼会怎样？', steps: ['seam', 'cosine', 'budget'] },
      { topic: '旋转对称', ask: '沿着圆周找到的规律，放到鼓面和球面还管用吗？', steps: ['circle', 'disk', 'sphere'] },
      { topic: '综合实验', ask: '直灯带和环形窑，应该用同一种办法量吗？', steps: ['compare', 'relay', 'independent'] },
    ],
  },
  {
    id: 3, name: '第三幕', subject: '鼓面与声场',
    title: '同一面鼓，固定一圈会改变什么？',
    lead: '先找出鼓面还能怎么振动，再跟着声音走进礼堂。看不出对称规律时，就给装置送进不同信号，观察它放大了什么。',
    questions: [
      { topic: '振动模式', ask: '给鼓面加一道固定圈，原来的振动还能保留吗？', steps: ['brace', 'ends', 'pluck'] },
      { topic: '振幅演化', ask: '声音最后会消失，下一拍就一定更轻吗？', steps: ['echo', 'poles', 'surge'] },
      { topic: '寻找好基', ask: '看不出对称性，怎样试出装置最容易放大的方向？', steps: ['stretch', 'frames', 'rank', 'cloud'] },
      { topic: '综合实验', ask: '礼堂里有声音，话筒却没听见，应该把它挪到哪儿？', steps: ['hall', 'listen', 'beacon', 'commission'] },
    ],
  },
  {
    id: 4, name: '第四幕', subject: '采样与复原',
    title: '只量几个点，能知道中间发生了什么吗？',
    lead: '从礼堂里加一支话筒开始。遇到缺失的一拍、模糊的灯和短促的声响，试着分清哪些细节能算回来，哪些需要再量一次。',
    questions: [
      { topic: '设计采样', ask: '多出一种振动，第三支话筒该放在哪儿？', steps: ['thirdmic', 'separate', 'clock', 'missing'] },
      { topic: '网格选基', ask: '穿过同一批测点的曲线有很多，凭什么选这一条？', steps: ['connect', 'balance', 'refine'] },
      { topic: '恢复极限', ask: '两盏灯糊在一起，把读数放大就能分清吗？', steps: ['contrast', 'restore', 'band'] },
      { topic: '时频取舍', ask: '想听清音高，又想知道响在哪一刻，能同时做到多准？', steps: ['window', 'squeeze'] },
      { topic: '发现小波', ask: '怎样既记住一路的起伏，又留下最后那一下颠簸？', steps: ['pairing', 'haar', 'offset'] },
      { topic: '综合实验', ask: '车上的记录看起来很平稳，能排除漏掉的危险吗？', steps: ['radar', 'sign', 'impact', 'lamps'] },
    ],
  },
  {
    id: 5, name: '第五幕', subject: '学习与检验',
    title: '机器给出了答案，凭什么相信它？',
    lead: '先给一盏忽明忽暗的灯设计警报，再试着让机器自己学规则。最后换你去验收一张修复图，给星点仪设计测量。',
    questions: [
      { topic: '升维与核', ask: '两拍里有一拍过亮就报警，一条直线够用吗？', steps: ['alarm', 'lift', 'kernel', 'width'] },
      { topic: '学习特征', ask: '能让机器自己学会该在哪里拐弯吗？', steps: ['hinge', 'train', 'unseen'] },
      { topic: '设计结构', ask: '找亮斑和查日志，什么时候要记住位置和顺序？', steps: ['share', 'boundary', 'query'] },
      { topic: '检验先验', ask: '只量三次就想找出四格中哪一格变了，要先知道什么？', steps: ['encode', 'sparse', 'twins', 'law'] },
      { topic: '独立应用', ask: '拿到陌生的轮班表和客流报告，你会先核对什么？', steps: ['shifts', 'audit', 'diagnose'] },
      { topic: '综合实验', ask: '看起来修得很像，你能设计一次独立验收吗？', steps: ['blind', 'leak', 'wire', 'signoff'] },
    ],
  },
];

export const STEP_BY_ID = Object.fromEntries(DISCOVERY_STEPS.map(s => [s.id, s])) as Record<StepId, DiscoveryStep>;

interface GuidePosition {
  guide: QuestionGuide;
  question: GuideQuestion;
  number: number;
}

const positions = new Map<string, GuidePosition>();
for (const guide of QUESTION_GUIDES) {
  guide.questions.forEach((question, i) => {
    for (const id of question.steps) positions.set(id, { guide, question, number: i + 1 });
  });
}

export function guidePosition(id: GuideStepId) {
  return positions.get(id)!;
}

export function isGuideStep(id: string): id is GuideStepId {
  return positions.has(id);
}

export function guideHash(guide: QuestionGuide) {
  return `#/guide/${guide.id}`;
}

export function stepHash(id: StepId) {
  return id === 'notebook' ? '#/notebook' : `${guideHash(guidePosition(id).guide)}/${id}`;
}
