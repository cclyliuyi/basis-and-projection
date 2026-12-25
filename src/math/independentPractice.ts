import type { DiscoveryStep, StepId } from '../data/discoveryPath';

export type Unit = DiscoveryStep['chapter'];
export interface PracticeProblem {
  title: string;
  given: string;
  ask: string;
  brief?: string;
  labels: string[];
  /** A witness for checking the construction, never used as a list of all correct answers. */
  sample: number[];
  hint: string;
  explain: string;
  reflect: string;
  table?: (number | string)[][];
  accepts?: (answer: number[]) => boolean;
}
type MakeProblem = (index: number) => PracticeProblem;
const pair = (xs: number[]) => `(${xs.join('，')})`;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const square = (xs: number[]) => sum(xs.map(v => v * v));
const integer = (xs: number[]) => xs.every(Number.isInteger);

export const PRACTICE_STOPS: Record<Unit, StepId> = {
  U00: 'measure', U01: 'residual', U02: 'noise', U03: 'verify',
  U04: 'modes', U05: 'prefix', U06: 'budget', U07: 'independent',
  U08: 'pluck', U09: 'surge', U10: 'commission', U11: 'missing',
  U12: 'refine', U13: 'band', U14: 'squeeze', U15: 'lamps',
  U16: 'width', U17: 'unseen', U18: 'query', U19: 'law', U20: 'notebook',
};
export const UNITS = Object.keys(PRACTICE_STOPS) as Unit[];
export const EDITIONS = ['甲', '乙', '丙'] as const;

const make: Record<Unit, MakeProblem> = {
  U00(i) {
    const m = [6, 5, 7][i], high = [9, 8, 10][i];
    return {
      title: '两袋豆子，秤只报平均',
      given: `每袋有 0 到 12 颗豆子，秤只显示两袋平均 ${m} 颗。助手说，两袋都少于 ${high} 颗。`,
      ask: '填一对实际颗数，让秤的显示不变，又能推翻助手的保证。',
      labels: ['第一袋', '第二袋'], sample: [high, 2 * m - high],
      accepts: a => integer(a) && a.every(n => n >= 0 && n <= 12) && sum(a) === 2 * m && Math.max(...a) >= high,
      hint: '从两袋一样多开始。第一袋每拿走一颗，第二袋就多一颗。',
      explain: `例如 ${high} 和 ${2 * m - high}，加起来是 ${2 * m}，平均仍为 ${m}。其中一袋已经达到 ${high}。一个反例就够推翻“两袋都少于”。`,
      reflect: '如果顾客只问一共买了多少颗，刚才的秤还够用吗？',
    };
  },
  U01(i) {
    const k = [2, 3, 2][i], c = [3, -1, -2][i], m = [9, 8, 7][i];
    const v = [-k, k, -k, k], x = v.map((w, j) => m + c * w + (j < 2 ? -1 : 1));
    const norm = square(v);
    return {
      title: '同一块布换了刻度',
      given: `四针的松紧记录为 ${pair(x)}，用模板 ${pair(v)} 量交替起伏。拼布时可以先铺一层四针相同的底色。`,
      ask: `求出机器的读数、要用几份模板，以及只拼底色和这个模板时第一针的值。底色取四针的平均 ${m}。`,
      labels: ['读数', '模板份数', '拼出的第一针'], sample: [norm * c, c, m - k * c],
      hint: '让机器量一份模板本身，看看一份就能贡献多少读数。',
      explain: `逐针乘加读到 ${norm * c}。一份模板读 ${k}² × 4 = ${norm}，所以用 ${c} 份。第一针从 ${m} 出发，加上 (−${k}) × (${c})，得到 ${m - k * c}。`,
      reflect: '剩下的一点误差是机器算错了吗？用原来的模板再量一次残差。',
    };
  },
  U02(i) {
    const low = [1, 2, 3][i], hi = [3, 4, 5][i], base = [4, 7, 6][i];
    const diffs = [[hi, -hi - low, low], [-hi - low, hi, low], [low, -hi - low, hi]][i];
    const data = [base];
    for (const v of diffs) data.push(data[data.length - 1] + v);
    return {
      title: '找一个不怕底色的标记',
      given: `印刷条上相邻两格里，后格减前格达到门槛才报告。从第 1 格开始，每次挪一格。标记条是 ${pair(data)}，空白条上的最大正差为 ${low}。`,
      ask: '标记条上哪一对的正差最大？报起点的格号和最大差。再给一个最小的整数门槛，只让标记条报警。',
      labels: ['起始格号', '最大正差', '最低整数门槛'], sample: [i + 1, hi, low + 1],
      hint: '先写三个带符号的差。差值等于门槛也会报，空白条必须低于门槛。',
      explain: `三个差依次是 ${diffs.join('、')}。负的那次绝对值虽大，方向却反了。门槛取 ${low + 1} 就能挡住空白条。`,
      reflect: '如果标记允许反着印，哪一步要改？再拿一批新底纹怎样复核？',
    };
  },
  U03(i) {
    if (i === 2) return {
      title: '同样两张旧表，明天会怎样',
      given: '四个水位计围成环。甲读 (6, 4, 9, 5)，乙读 (3, 7, 6, 8)。只记录总和与右两格和减左两格和。明天水位图整体往左移一格，最左格绕到最右边。',
      ask: '两份旧表有相同的左右差吗？先写甲原来的左右差，再写明天甲和乙各自的左右差。',
      labels: ['甲原来的读数', '甲左移后', '乙左移后'], sample: [4, -2, -2],
      hint: '把甲写成 (4, 9, 5, 6)。同样移动乙。两张表今天一样，不代表你可以免去明天的计算。',
      explain: '甲乙原来的左右差都是 4。左移后，甲是 5 + 6 − 4 − 9 = −2，乙是 8 + 3 − 7 − 6 = −2。这里恰好仍一样，两次吻合不能保证任何两份记录都如此。',
      reflect: '只交换乙的前两格。旧表会变吗？明天的预报会变吗？',
    };
    const m = 6 + i, d = [2, 3][i], other = [1, 2][i];
    return {
      title: '提前一格的机器',
      given: `四只表围成环。记录甲 ${pair([m, m, m, m])}，乙 ${pair([m + d, m - d, m - other, m + other])}。程序只存总和和“右两格和减左两格和”。`,
      ask: '先算乙原来的左右读数。再把每份记录都循环右移一格，分别算甲、乙的新左右读数。最后一格从左边绕回来。',
      labels: ['乙原来的读数', '甲右移后', '乙右移后'], sample: [0, 0, -2 * (d + other)],
      hint: '不要移动尺子。先把原来的最后一格抄在第一格。',
      explain: `起初两份记录的总和都是 ${4 * m}，左右都读 0。甲怎样移动都读 0。乙右移后是 ${pair([m + other, m + d, m - d, m - other])}，读 ${-2 * (d + other)}。旧记录相同，新答案却不同。`,
      reflect: '如果明天还要预报右移后的读数，今天应当多记哪一组差？',
    };
  },
  U04(i) {
    const a = [2, 1, 3][i], b = [1, 3, 2][i], v = [3, 2, 4][i], w = [1, 4, 2][i];
    return {
      title: '只做过一次的传送带试验',
      given: `四个位置连成环。装置线性，先右移再处理与先处理再右移完全一样。只试过输入 (1,0,0,0)，输出是 ${pair([a, b, 0, 0])}。`,
      ask: `这次输入 ${pair([v, 0, 0, w])}。依次写四个位置的输出。`,
      labels: ['第一格', '第二格', '第三格', '第四格'], sample: [a * v + b * w, b * v, 0, a * w],
      hint: '把输入拆成只在第一格和只在第四格有数的两次试验。先只想第四格的 1 会影响谁。',
      explain: `首格给出 ${pair([a * v, b * v, 0, 0])}。末格的一份给出 ${pair([b, 0, 0, a])}，乘 ${w} 后逐格相加，得到 ${pair([a * v + b * w, b * v, 0, a * w])}。`,
      reflect: '哪一步用到了平移不变的规则？哪一步还需要线性？',
    };
  },
  U05(i) {
    const [x, y] = [[2, 3], [-2, 1], [1, -4]][i], n = [1, 2, 3][i];
    const [u, v] = [[y, -x], [-x, -y], [-y, x]][i];
    return {
      title: '不动模板，改动份数',
      given: `环上四格。转一圈的模板依次朝右、上、左、下。它的份数是一根横向 ${x}、纵向 ${y} 的指针。`,
      ask: `把整条信号循环右移 ${n} 格，模板仍钉在原处。新的份数指向哪里？右、上为正。`,
      labels: ['新的横向', '新的纵向'], sample: [u, v],
      hint: '右移一步，第一格接到原来朝下的针。试着在纸上给原指针也这样转一步。',
      explain: `右移一格相当于顺时针转 90°，(横,纵) 变为 (纵,−横)。做 ${n} 次，得到 ${pair([u, v])}。长度的平方仍是 ${x * x + y * y}。`,
      reflect: '如果改成移动尺子，信号钉住不动，转向还一样吗？',
    };
  },
  U06(i) {
    if (i === 2) return {
      title: '两张近似图都留下了误差',
      given: '四格为 (4, 6, 8, 10)。底色尺是 (1, 1, 1, 1)，只许再加一项。甲加 (−1, −1, 1, 1)，乙加 (−1, 1, −1, 1)。',
      ask: '求底色的份数，再分别求甲、乙各自最小的误差平方和。四格同样重要。',
      labels: ['底色的份数', '甲的误差平方和', '乙的误差平方和'], sample: [7, 4, 16],
      hint: '留心这次每把尺量自己读几。各自拼好再比较四格。',
      explain: '每把尺自测为 4。底色 7 份，甲另取 2 份，拼成 (5, 5, 9, 9)。乙另取 1 份，拼成 (6, 8, 6, 8)。每格分别差 1 和 2，代价是 4 和 16。',
      reflect: '若只需分清奇数格和偶数格，误差较大的那个方案会不会更有用？',
    };
    const m = [5, 7][i], a = [1, 2][i], x = i === 1 ? [m + a, m + a, m - a, m - a] : [m - a, m + a, m - a, m + a];
    return {
      title: '给两项的预算结账',
      given: `样品 ${pair(x)}。只能再保留底色以外的一项。方案甲用 (−½, −½, ½, ½)，方案乙用 (−½, ½, −½, ½)。两个方案的底色尺都是 (½, ½, ½, ½)。`,
      ask: '分别算出底色尺的份数、两个方案各自最好的重建误差平方和。四格一样重要。',
      labels: ['底色的份数', '甲的误差平方和', '乙的误差平方和'], sample: [2 * m, i === 1 ? 0 : 4 * a * a, i === 1 ? 4 * a * a : 0],
      hint: '这三个模板量自己都得到 1。先拼出底色，再看剩下四格像哪把尺。',
      explain: `底色要 ${2 * m} 份，每格才是 ${m}。${i === 1 ? '乙' : '甲'}的第二把尺读 0，留下四个大小为 ${a} 的差，代价 ${4 * a * a}。${i === 1 ? '甲' : '乙'}用 ${(i === 1 ? -2 : 2) * a} 份对应的第二把尺，恰好拼回。`,
      reflect: '把任务改成“只看左右两半的平均差”，还该选同样的尺吗？',
    };
  },
  U07(i) {
    const rows = [[[5, 5], [7, 5], [3, 9]], [[7, 2], [6, 6], [4, 5]], [[2, 3], [1, 5], [6, 8]]][i];
    const gaps = rows.map(([a, b]) => Math.abs(a - b));
    const gap = Math.max(...gaps), best = gaps.indexOf(gap);
    return {
      title: '两张同样合格的热图',
      given: '圆盘边缘的读数完全相同。甲、乙两种解释对盘内的预测如下。只能再量一处，各点仪器的绝对误差都不超过 1。',
      table: [['位置', '甲预测', '乙预测'], ...rows.map((r, j) => [j + 1, ...r])],
      ask: '选预测分得最开的点，写出点号和差的大小。若甲是真的，在这里最小可能读到多少？',
      labels: ['位置编号', '两预测相差', '甲的最低可能读数'], sample: [best + 1, gap, rows[best][0] - 1],
      hint: '问哪一行最能让两个模型说出不同的话。预测还要给仪器留一点余量。',
      explain: `三处的差分别为 ${gaps.join('、')}。在第 ${best + 1} 处，甲最低读 ${rows[best][0] - 1}。两种预测各向外放宽 1，区间也没有重叠。`,
      reflect: '如果一圈从头到尾都必须为零，怎样挑一条能排除某个形状的圆环？',
    };
  },

  U08(i) {
    const n = [2, 3, 4][i], left = [3, 4, 2][i], right = [-1, 2, 6][i];
    return {
      title: '换了支架，换了测点',
      given: `左端固定，右端自由滑动。形状按半波数从小到大排列。现在只激发前两种形状。探头标定表列出各自一份时的读数。`,
      table: [['探头', '第一种', '第二种', '实测'], ['甲', 1, 1, left], ['乙', 1, -1, right]],
      ask: `第 ${n} 种允许的形状有几段半波？再按表求这次实际激发的两种份数。`,
      labels: ['半波数', '第一种份数', '第二种份数'], sample: [n - .5, (left + right) / 2, (left - right) / 2],
      hint: '右端要水平。再看表格，把两行相加，哪个形状的贡献会消失？',
      explain: `允许半波数是 0.5、1.5、2.5……第 ${n} 种有 ${n - .5} 段。两行相加只剩两份第一种贡献，相减只剩两份第二种贡献。各除以 2，得 ${(left + right) / 2} 和 ${(left - right) / 2}。`,
      reflect: '如果另有第三种形状也在振动，这两个数还能保证是哪两种的份数吗？',
    };
  },
  U09(i) {
    if (i === 2) return {
      title: '换一台每三拍亮一次的表',
      given: '无外力。份数每拍都乘同一个实数。第 0 拍为 8，第 1 拍为 −10。新表只记第 0、3、6……拍。',
      ask: '原来每拍乘几？新表两次记录之间相当于乘几？第 3 拍会记下多少？',
      labels: ['每拍乘数', '每三拍的乘数', '第 3 拍的份数'], sample: [-1.25, -1.953125, -15.625],
      hint: '写出每一步的正负号。先从 −10 往后算两次，再和 8 比。',
      explain: '每拍乘 −10 ÷ 8 = −1.25。连乘三次是 −125/64。第 3 拍记下 −15.625。这次保留了每拍乘数的正负号。',
      reflect: '若改成每四拍记一次，哪个结论会失去依据？',
    };
    const a = [2, 4][i], b = [-1, 3][i], m = b / a;
    return {
      title: '隔拍记录丢了负号吗',
      given: `装置没有外来输入，某一模式的份数每拍都乘同一个实数。第 0 拍为 ${a}，第 1 拍为 ${b}。换一台只在偶数拍记数的仪器。`,
      ask: '原来每拍乘几？新仪器每次记录相当于乘几？第 2 拍的份数是多少？',
      labels: ['一拍乘数', '两拍乘数', '第 2 拍的份数'], sample: [m, m * m, b * m],
      hint: '从第 0 拍到第 2 拍，原来的规则连续用了几次？',
      explain: `${b} ÷ ${a} = ${m}，连乘两次为 ${m * m}。第 2 拍是 ${b * m}。只看偶数拍，正负相反的两个乘数无法区分。`,
      reflect: '只能看偶数拍时，还能判断大小在变强还是变弱吗？',
    };
  },
  U10(i) {
    const x = [4, 2, 1][i], y = [-2, 3, -3][i], a = x - y, b = x + 2 * y;
    return {
      title: '混在一起的两路信号',
      given: `只允许甲、乙两种模式。仪表一读“甲减乙”，仪表二读“甲加两倍乙”。现在分别读到 ${a} 和 ${b}。另一台独立仪表读“两倍甲加乙”，尚未拆封。`,
      ask: '反推两个模式的份数，并预报第三台仪表应该读几。',
      labels: ['甲有几份', '乙有几份', '第三台预报'], sample: [x, y, 2 * x + y],
      hint: '先把两个仪表的读数相减，留意相同的那一项。',
      explain: `第二行减第一行得到三倍乙，${b} − (${a}) = ${3 * y}。乙为 ${y}，代回第一行得甲为 ${x}。第三台应读 ${2 * x + y}，恰好是前两个读数之和。`,
      reflect: '若第三种模式恰好使三台仪表依次多读 1、1、2，核对还能查到它吗？',
    };
  },
  U11(i) {
    const f = [5, 7, 9][i], rate = [8, 11, 13][i];
    return {
      title: '一段转速记录',
      given: `传感器每秒均匀记 ${rate} 点。两条余弦都从最高处出发，其中一条每秒转 ${f} 圈，另一条更慢，采样处却完全一样。`,
      ask: `另一条每秒转几圈？若以后要覆盖从静止到 ${f} Hz 的所有正弦和余弦，初相不限，每秒至少取多少个等间隔点才稳妥？用整数。`,
      labels: ['较慢频率（Hz）', '最低整数采样率'], sample: [rate - f, 2 * f + 1],
      hint: '每步正转一段，和反向转完剩下那一段，水平影子相同。再想想恰好半圈的问题。',
      explain: `每步转 ${f}/${rate} 圈相当于反转 ${rate - f}/${rate} 圈。余弦只看横向，故较慢者是 ${rate - f} Hz。每秒 ${2 * f} 点会漏掉从零起步的最高频正弦，所以至少 ${2 * f + 1} 点。`,
      reflect: '若事先确认只有这两条候选，必须把整个频带都保住吗？',
    };
  },
  U12(i) {
    const start = [2, 3, 5][i], initial = [8, 16, 4][i], rounds = [2, 3, 1][i];
    const limit = initial / 4 ** rounds;
    return {
      title: '加密仿真，不加传感器',
      given: `两端高度固定。一段已知二次曲线用 ${start} 段等长折线逼近，最大误差 ${initial}。这条曲线有一个已证明的规律，每次把段数翻倍，最大误差变为原来的四分之一。`,
      ask: `只按翻倍加密。误差要不超过 ${limit}。最少几段？这时要算几个内部高度？实际新增多少次测量？`,
      labels: ['总段数', '内部高度数', '新增实测次数'], sample: [start * 2 ** rounds, start * 2 ** rounds - 1, 0],
      hint: '把段数、误差列成两行，先只翻一次。两端的高度不用求。',
      explain: `翻倍 ${rounds} 次，段数为 ${start * 2 ** rounds}，误差 ${limit}。内点比段数少一个。算出了更多数，仍没有多得到一次实测。`,
      reflect: '如果载荷换了，谁来检验原来的误差规律还能不能用？',
    };
  },
  U13(i) {
    const g = [.5, .25, -.1][i], z = [1, -.5, .4][i], r = [.25, .25, .1][i];
    const lo = z / g - r / Math.abs(g), hi = z / g + r / Math.abs(g);
    return {
      title: '弱信号还能保证到哪一位',
      given: `仪表把真差值乘 ${g}，再叠加一个绝对值不超过 ${r} 的误差。本次显示 ${z}。真差值有正负，除此之外没有别的限制。`,
      ask: '这一次所有可能的真差值，最小和最大各是多少？',
      labels: ['最小真值', '最大真值'], sample: [lo, hi],
      hint: '先把误差调到正端和负端，分别算仪表加误差前的数。',
      explain: `加误差前最小是 ${+(z - r).toFixed(4)}，最大是 ${+(z + r).toFixed(4)}。各除以 ${g}，${g < 0 ? '负倍率会把两端顺序颠倒，' : ''}得到 ${+lo.toFixed(4)} 到 ${+hi.toFixed(4)}。`,
      reflect: '如果仪器的倍率变成零，显示零还说明真差值是零吗？',
    };
  },
  U14(i) {
    const f = [2, 4, .5][i], minTime = Math.ceil(1000 / (4 * Math.PI * f));
    return {
      title: '为短响选一个时间尺度',
      given: `可连续调节的理想高斯窗，时间和频率宽度均按能量标准差计。频率宽度最多 ${f} Hz。可用常数 1/(4π) ≈ 0.07958。`,
      ask: '时间宽度最小能选多少整毫秒？若把这个整毫秒数再减 1，仍坚持原来的频率要求，两个宽度的乘积最多是多少？乘积用秒乘赫兹。',
      labels: ['最短整毫秒数', '少 1 毫秒时的乘积上限'], sample: [minTime, (minTime - 1) * f / 1000],
      hint: '高斯窗能贴到下界。先用秒求时间，再选满足要求的整数毫秒。1 秒等于 1000 毫秒。',
      explain: `最短时间约 0.07958 ÷ ${f} 秒，约 ${(79.58 / f).toFixed(2)} 毫秒，向上取整为 ${minTime}。少 1 毫秒，最多只有 ${(minTime - 1) * f / 1000}，落到下界以下。`,
      reflect: '这个结论约束同一扇窗。若轮流用两扇不同的窗，能各自完成什么？',
    };
  },
  U15(i) {
    const mean = [6, 8, 5][i], d = [-3, 1, 4][i], gain = [.5, .25, .5][i], error = .25;
    const low = mean + Math.abs(d) - error / gain, high = mean + Math.abs(d) + error / gain;
    return {
      title: '两箱颜料，哪一箱更多',
      given: `两箱的平均质量为 ${mean} kg。半差按“第一箱减第二箱，再除以 2”算。秤把半差乘 ${gain} 再加上误差，显示 ${d * gain}。误差的绝对值不超过 ${error}。`,
      ask: '如果误差为零，第一箱多重？允许误差后，较重一箱的最低和最高可能质量是多少？',
      labels: ['零误差下第一箱', '较重一箱下界', '较重一箱上界'], sample: [mean + d, low, high],
      hint: '先求出半差能落在哪个区间。半差的正负告诉你哪一箱更重，大小告诉你比平均多多少。',
      explain: `半差中心值 ${d}，可向两边各偏 ${error / gain}。无误差时第一箱 ${mean + d} kg。平均加上半差的绝对值，较重一箱可能为 ${low} 到 ${high} kg。`,
      reflect: '如果两箱交换顺序，哪一个答案可能变，哪两个界保持不变？',
    };
  },

  U16(i) {
    const m = [6, 5, 7][i], threshold = [8, 9, 10][i], d = threshold - m;
    const left = [2, 0, 1][i], right = [4, 2, 5][i];
    return {
      title: '一条直线的极限',
      given: `两次读数的均值为 ${m}。只要有一次达到 ${threshold} 就报警。一条直线按半差 d 打分，在 d = −${d} 处打 ${left} 分，在 d = ${d} 处打 ${right} 分。分数不小于零就报警。`,
      ask: '这条直线在 d = 0 时打几分？若改用 d² 直接和一个门槛比较，d² 达到多少就该报警？规则要适用于所有实数半差。',
      labels: ['直线的中点分数', '平方的报警门槛'], sample: [(left + right) / 2, d * d],
      hint: '沿直线走到正中，分数也走到正中。再算较高的一次至少比均值高多少。',
      explain: `直线在中间得 ${(left + right) / 2} 分，会误报。较高一次为 ${m} + |d|，所以 |d| 至少 ${d}，即平方至少 ${d * d}。`,
      reflect: '如果只存过均值，事后再对均值平方，能补出半差吗？',
    };
  },
  U17(i) {
    if (i === 2) return {
      title: '还有误差，按钮会动吗',
      given: '调光器越过折点后，输出为“斜率 × (输入 − 折点)”。没越过就输出 0。斜率为 2，折点为 4。给输入 3，标定值是 2。',
      ask: '损失是误差平方的一半，步长 0.1。只用这条记录，同时做一次梯度更新。算出更新前的预测和两个新参数。',
      labels: ['更新前的预测', '新斜率', '新折点'], sample: [0, 2, 4],
      hint: '分别试试把斜率或折点提高 0.01。输出有变吗？降低 0.01 呢？',
      explain: '输入 3 留在平段。两个参数单独挪动一点，输出仍是 0，损失也仍是 2。两个梯度都是 0，参数还在 2 和 4。误差大也可能走不动。',
      reflect: '换一个输入，还是换一个起点？设计一次能让两种解释分开的试验。',
    };
    const threshold = [2, 1][i], slope = [2, 3][i], step = [1, 2][i], target = slope * step + [1, -2][i];
    const gap = slope * step - target;
    const newSlope = slope - .1 * gap * step, newThreshold = threshold + .1 * gap * slope;
    return {
      title: '两次调节要用哪份旧记录',
      given: `调光器越过折点后，输出为“斜率 × (输入 − 折点)”，没越过就输出 0。原斜率 ${slope}，折点 ${threshold}。给输入 ${threshold + step}，标定值是 ${target}。`,
      ask: '损失取误差平方的一半，步长 0.1。只用这一条标定，同时更新两个参数一次。算出更新前的预测和两个新参数。',
      labels: ['更新前的预测', '新斜率', '新折点'], sample: [slope * step, newSlope, newThreshold],
      hint: '先算“预测减标定”。斜率的梯度是这个误差乘越过的距离，折点的梯度是误差乘负的旧斜率。新参数等于旧值减 0.1 倍梯度。',
      explain: `原来报 ${step * slope}，带符号误差 ${gap}。用同一个起点，斜率梯度 ${gap * step}，折点梯度 ${-gap * slope}。分别减去梯度的十分之一，得到 ${+newSlope.toFixed(3)} 和 ${+newThreshold.toFixed(3)}。`,
      reflect: '在这条记录上变准了，还要把下一次标定放在哪里？',
    };
  },
  U18(i) {
    const v = [[9, 7, 1], [4, 8, 6], [3, 5, 9]][i];
    const delta = v[1] - (v[0] + v[2]) / 2;
    return {
      title: '一条亮边，还是一个亮点',
      given: `三扇窗从左到右亮度为 ${pair(v)}。程序以“中心减去两邻平均”打分，负数归零。巡检员却要求中心严格比每个邻居都亮才标记。`,
      ask: '分别算出程序的响应值、巡检员的标记和调换左右后的程序响应值。标记用 1，未标记用 0。',
      labels: ['程序响应', '人的标记', '交换后响应'], sample: [Math.max(0, delta), +(v[1] > Math.max(v[0], v[2])), Math.max(0, delta)],
      hint: '两邻的平均和其中更大的一个，相等吗？',
      explain: `邻居平均 ${(v[0] + v[2]) / 2}，响应 ${Math.max(0, delta)}。较亮的邻居是 ${Math.max(v[0], v[2])}，中心${v[1] > Math.max(v[0], v[2]) ? '超过' : '没有超过'}它。交换两邻不改变平均。`,
      reflect: '若题目要求识别“右边更亮”，这把左右对称的尺会漏掉什么？',
    };
  },
  U19(i) {
    const masks = [[1, 1, -1, -1], [1, -1, 1, -1], [1, -1, -1, 1]][i];
    const sample = [[1, -1, 1, -1], [1, 1, -1, -1], [-1, 1, -1, 1]][i];
    const active = [2, 3, 0][i], level = [-3, 2, -4][i];
    return {
      title: '给故障箱自己接一路',
      given: `四个插槽至多一个有非零偏差，正负都可能。第一路把偏差全加，第二路用 ${pair(masks)}。工程师允许你再接一路，每格权重只能为 1 或 −1。`,
      ask: `让每个可能的故障都能被定位。写四个权重。再预测若只有第 ${active + 1} 格偏差为 ${level}，你这一路会读到多少。`,
      labels: ['权重 1', '权重 2', '权重 3', '权重 4', '新读数'], sample: [...sample, level * sample[active]],
      accepts: a => a.slice(0, 4).every(n => Math.abs(n) === 1) &&
        new Set(masks.map((v, j) => `${v},${a[j]}`)).size === 4 && a[4] === a[active] * level,
      hint: '把每一格先单独设为 1，看哪两格在第二路同号。第三路必须把这两格分开。',
      explain: `例如 ${pair(sample)}。把第二、三路同一位置的符号竖着读，四对都不同。第一路给出偏差本身，再由后两路确认位置。示例故障用这副接线读到 ${level * sample[active]}。其他接线也可能通过。`,
      reflect: '若允许两个插槽同时变化，哪两组故障可能给出同样的三路读数？',
    };
  },
  U20: dyeProblem,
};

export const practiceProblem = (unit: Unit, edition: number) => make[unit](edition);

/** A new commission. A pair of coded readings becomes available only after designing the probe. */
function dyeCase(i: number) {
  const m = [6, 7, 8][i], first = [1, -1, 1][i], second = [1.125, -.875, .9375][i];
  return { m, first, second, cut: m + 2 };
}

export function dyeInstrument(i: number, k: number) {
  const { first, second } = dyeCase(i);
  return [[k * first, Math.abs(k) * .25], [k * second, Math.abs(k) * .0625]];
}

export function dyeDesign(i: number, a: number[]) {
  const { m, cut } = dyeCase(i);
  const [x, y, w, v] = a;
  return x >= 0 && y >= 0 && Math.abs(x + y - 2 * m) < 1e-7 && Math.max(x, y) >= cut &&
    integer([w, v]) && w !== 0 && Math.abs(w) <= 3 && w === -v;
}

function dyeProblem(i: number): PracticeProblem {
  const { m, cut, second } = dyeCase(i);
  const peak = m + Math.abs(second) * 2;
  // Both measurements constrain the same starting pair. Equality at the threshold counts as rework.
  const bounds = [cut - .5, cut + .5, Math.max(cut - .5, peak - .125), Math.min(cut + .5, peak + .125)];
  const verdict = bounds[2] >= cut ? 1 : bounds[3] < cut ? 0 : 2;
  const reason = [
    '上界仍低于返工线，可以放行。',
    '下界已达到返工线，必须返工。',
    `上界恰好是返工线。比如 (${bounds[2]}, ${2 * m - bounds[2]}) 可以放行，(${bounds[3]}, ${2 * m - bounds[3]}) 要返工。两种都符合两次测量，还不能签字。`,
  ][verdict];
  return {
    title: '染坊的两只调色桶',
    given: `甲、乙两桶等量染料，浓度用每升含多少克色料表示。起初的浓度均值为 ${m}。只要任一桶起初的浓度达到 ${cut} 就要返工。助手把起初两桶都填成 ${m}，说可以放行。两桶分别搅匀后交换了两轮。每轮同时将各自体积的四分之一给对方，再各自混匀。体积可相加，没有损耗。`,
    brief: '现在只能测交换后的染料。两只探头可能同时偏高或偏低相同的量。仪表能把两个探头的数各乘一个 −3 到 3 的整数再相加，最后只保存这个和，并报告误差上限。你会怎么接线、怎么判断这一批能否放行？',
    ask: '先举出一组起初的非负浓度反驳助手。再设计一个能测出两桶差别、且两桶同时增加相同浓度时读数不变的加权和。两个权重都用 −3 到 3 的整数。仪表只接触交换两轮后的桶。',
    labels: ['原浓度甲', '原浓度乙', '甲的权重', '乙的权重', '初测下界', '初测上界', '复测后下界', '复测后上界', '是否须返工'],
    sample: [cut, m - 2, 1, -1, ...bounds, verdict],
    accepts: a => dyeDesign(i, a) && bounds.every((b, j) => equal(a[j + 4], b)) && a[8] === verdict,
    hint: '造反例时只管均值。每轮交换保住了什么？试把两桶的新浓度相减。先还原两轮前的差，再检查误差能否跨过返工线。',
    explain: `例如起初为 (${cut}, ${m - 2})，均值没变却要返工。可用 (1,−1) 或它的非零倍数。每轮甲减乙只剩原来一半，两轮剩四分之一。先用实际读数除以甲的权重，误差除以权重的绝对值。得到交换后的差。起初较浓一桶 = ${m} + 2 × |交换后的差|。初测给 [${bounds[0]}, ${bounds[1]}]，跨过门槛。再与复测允许的范围取交集，得到 [${bounds[2]}, ${bounds[3]}]，${reason}`,
    reflect: '如果两轮交换的比例只是助手猜的，你愿意保留哪条结论？还能独立测什么来检查这个假设？',
  };
}

const equal = (a: number, b: number) => Math.abs(a - b) < 1e-7;

export function numericAnswer(s: string): number | undefined {
  const parts = s.trim().replace(/[−－]/g, '-').replace(/／/g, '/').split('/').map(t => t.trim());
  if (parts.length > 2 || parts.some(t => !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t))) return;
  const n = Number(parts[0]) / (parts[1] === undefined ? 1 : Number(parts[1]));
  if (Number.isFinite(n) && Math.abs(n) <= 1e7) return n;
}

export function acceptsAnswer(q: PracticeProblem, a: number[]) {
  if (a.length !== q.labels.length || !a.every(Number.isFinite)) return false;
  return q.accepts ? q.accepts(a) : q.sample.every((v, j) => equal(v, a[j]));
}
