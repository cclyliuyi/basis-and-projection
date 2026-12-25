import { useState } from 'react';
import { MathTex } from '../../MathTex';
import { hallFrame, HALL_LABELS, hallMatrix, micTest, pressureRow, testAngle } from '../../../math/act3Transfer';
import { bestSites } from '../../../state/act3Progress';
import { behavior } from '../../../math/modeDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { Choices, Feedback, withCell } from '../Elements';
import { fmt } from '../ActOneElements';
import { Cols, Lesson, Slider, useLesson } from '../second/Bench';
import { amber, blue, History, Matrix, Profile, Question, tuple } from './Tools';
import { CircleMap } from './Frames';

const modeNames = ['第一种', '第二种', '两种都听得到'];
export function Hall() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const [n, seek] = useState(0);
  const site = p.hallSite, ratio = p.hallLocated ? p.hallScale / 10 : 1;
  const frames = Array.from({ length: 7 }, (_, i) => hallFrame(i, ratio));
  const series = frames.map(f => f.mics[site]);
  const frame = frames[n];
  const check = () => {
    set({ firstHall: p.firstHall || `¼ 处漏听“${modeNames[p.hallMode]}”，补测选${HALL_LABELS[site]}，估计乘数 ${p.hallGain}。` });
    if (p.hallMode !== 1) { show('看 ¼ 处两条模板的高度。哪一条恰好过零，哪一条仍有起伏？'); return; }
    if (site !== 2) { show('试找一个位置，只让第一种的读数归零，第二种还有读数。这样才可以直接算第二种的乘数。'); return; }
    if (!sameNumeric([p.hallGain], [-1.25])) { show('这里第一拍与起初异号。第 1 拍的数除以第 0 拍的数，别丢掉负号。'); return; }
    show(''); set({ hallLocated: true, hallScale: 10 });
  };
  const fix = () => {
    if (p.hallScale >= 8) { show(p.hallScale === 8 ? '每次只是翻面，大小没有下降。请让它严格变小。' : '第二种每拍还在放大，再少留一点。'); return; }
    if (p.hallScale < 7) { show('确实会衰减，但能不能再保留一档？委托人希望干预尽量小。'); return; }
    set({ hallFixed: true }); show('');
  };
  return (
    <Lesson title="前排说已经安静了，礼堂另一处为什么还在响？"
      intro="第三幕综合实验。你在调试礼堂的反馈装置。停掉外来声音，离左墙 ¼ 厅长的话筒每拍只剩一半。有人据此断定，整个厅的振动都在消失。你能设计一次补测来核对吗？"
      bench={<>
        <Profile name="沿厅长的两种声压形状，第一种在中央过零，第二种在四分之一和四分之三处过零"
          wave={u => pressureRow(u)[0]} guide={u => pressureRow(u)[1]} legend={['第一种声压', '第二种声压']}
          marks={[{ u: .25, hollow: true }, { u: site / 4, color: blue }]} left="左墙" right="右墙" />
        <div className="ds-small">空心标记是原话筒，蓝色竖线是补测点。两端是硬墙，限制的是声压曲线的斜率。每支话筒量到两种声压的和。</div>
        {!p.hallLocated && <Choices compact label="补测位置" options={HALL_LABELS} value={site}
          onChange={hallSite => { show(''); set({ hallSite }); }} />}
        <div className="ds-line">{HALL_LABELS[site]} · 两种形状的权重<strong>{tuple(pressureRow(site / 4))}</strong></div>
        <History curves={[series, frames.map(f => f.mics[1])]} names={[HALL_LABELS[site] + '补测', '¼ 处原记录']} selected={n} bound={8} />
        <div>
          <div className="ds-cap">{HALL_LABELS[site]} · 第 0、1、2 拍的读数</div>
          <Cols entries={series.slice(0, 3).map(v => fmt(v, 5))} />
        </div>
        {p.hallLocated && <>
          <Profile name={`第 ${n} 拍总声压`} wave={frame.at} legend={[`第 ${n} 拍 · 叠加后的总声压`]} max={8}
            marks={[{ u: .25, hollow: true }, { u: .5, color: blue }]} left="左墙" right="右墙" />
          <Slider label="查看第几拍" max={6} value={n} onChange={seek} />
          <div className="ds-line">模式的真实份数<strong>{tuple(frame.modes, 4)}</strong></div>
        </>}
      </>}>
      {!p.hallLocated ? <>
        <h2>原话筒漏掉了哪一种？</h2>
        <p>这座简化的厅只考虑图上的两种形状。每种都有自己的带符号乘数。每过一拍，各自的份数乘一次，彼此不串入。</p>
        <Choices label="原话筒漏掉谁" value={p.hallMode} options={modeNames} onChange={hallMode => { show(''); set({ hallMode }); }} />
        <h2>选择只听见漏掉那一种的位置</h2>
        <p>移动补测点，避开另一种的干扰。从第 0、1 拍算出漏听那一路的乘数，第 2 拍用来复核。</p>
        <form className="ds-stack" onSubmit={e => { e.preventDefault(); check(); }}>
          <label className="ds-line">每拍乘多少
            <input type="number" inputMode="decimal" required step="any" value={p.hallGain}
              onChange={e => { show(''); set({ hallGain: e.target.value }); }} />
          </label>
          <div className="ds-line">
            <button type="submit" className="ds-btn primary" disabled={p.hallMode < 0}>核验补测</button>
            <button type="button" className="ds-link" onClick={() => { if (p.hallGain) { show(''); set({ hallGain: String(-Number(p.hallGain)) }); } }}>乘数变号</button>
          </div>
        </form>
        {issue && <Feedback tone="retry">{issue}</Feedback>}
        <details><summary>为什么硬墙处的声压可以很大？</summary>
          <p>墙不让空气穿过。理想声学模型中，墙面法向的声压变化率为零。沿长度比例 u 的两条模板分别是 <MathTex tex="\cos(\pi u)" /> 和 <MathTex tex="\cos(2\pi u)" />。跟弦一样，先问究竟是哪个物理量受约束。</p>
        </details>
      </> : <>
        <Feedback tone="good">¼ 处完全看不见第二种。中央只听见它，补测从 −1 到 1.25 再到 −1.5625。每步乘 −1.25，原来的判断漏了一路增长。</Feedback>
        <h2>只改第二路反馈，尽量少衰减</h2>
        <p>每档相差 10%。挑出能使两路最终都趋零的最高保留比例。改变后从第 0 拍重新计算，试试临界那一档。</p>
        <Slider label="第二路反馈保留" value={p.hallScale} valueText={`${p.hallScale * 10}%`} min={5} max={10}
          onChange={hallScale => { show(''); set({ hallScale, hallFixed: false }); }} />
        <div className="ds-line">第二路新乘数<strong>{fmt(-1.25 * ratio)} · {behavior(-1.25 * ratio)}</strong></div>
        <button type="button" className="ds-btn primary" onClick={fix}>验收反馈</button>
        {issue && <Feedback tone="retry">{issue}</Feedback>}
        {p.hallFixed && <Feedback tone="good">保留 80% 时乘数为 −1，翻面却不减弱。保留 70% 时变成 −0.875，两路都衰减。若测点本身有误差，两支话筒怎样放才更稳妥？</Feedback>}
        <button type="button" className="ds-link" onClick={() => { show(''); seek(0); set({ hallLocated: false, hallFixed: false, hallMode: -1, hallSite: 1, hallGain: '', hallScale: 10 }); }}>还原反馈，重新补测</button>
      </>}
    </Lesson>
  );
}

export function Listen() {
  const [p, set] = useLesson();
  const [issue, show] = useState('');
  const [a, b] = p.micSites;
  const A = hallMatrix(a, b);
  const { peak, floor } = micTest(A);
  const { input, output, length } = testAngle(A, p.micAngle);
  const confirm = () => {
    if (!p.micNull) {
      if (a !== 1 || b !== 3) { show('先把两支话筒放回 ¼ 和 ¾ 处，排查原来的布置。'); return; }
      if (length > 1e-8) { show('看两行权重里，哪一列全为 0？把一份输入全部分给那一列。'); return; }
      set({ micNull: true }); show(''); return;
    }
    if (!bestSites(p.micSites)) {
      show(floor < 1e-8 ? '最弱读数仍为零，有一种组合完全漏掉了。检查两支话筒的权重是否在同一条直线上。'
        : '已经能分开两路了。能不能让每路都在话筒上留下更强的痕迹？找两处权重绝对值都尽量大，又能区分两种形状的位置。');
      return;
    }
    show(''); set({ micBest: true });
  };
  return (
    <Lesson title="有两支话筒，就能听清两种振动吗？"
      intro="还是刚才的礼堂。安装员把话筒对称地放在 ¼ 和 ¾ 处。先把两种声压的份数组成一个长度为 1 的输入，找出两支话筒都听不见的组合。再重新布置，让最难听见的组合也尽量清楚。"
      bench={<>
        <Profile name={`两支话筒在${HALL_LABELS[a]}和${HALL_LABELS[b]}，读到 ${tuple(output)}`}
          wave={u => { const [x, y] = pressureRow(u); return input[0] * x + input[1] * y; }}
          max={1.6} legend={['这份输入产生的声压']} left="左墙" right="右墙"
          marks={[{ u: a / 4, color: amber }, { u: b / 4, color: blue, hollow: true }]} />
        {p.micSites.map((site, i) => <div key={i}>
          <div className="ds-cap"><span className={i ? 'ds-blue' : 'ds-amber'}>{i ? '乙话筒 · 空心' : '甲话筒 · 实心'}</span><strong>读到 {fmt(output[i])}</strong></div>
          <Choices compact label={i ? '乙话筒位置' : '甲话筒位置'} options={HALL_LABELS} value={site}
            onChange={v => { show(''); set({ micSites: withCell(p.micSites, i, v) }); }} />
        </div>)}
        <Slider label="把两种份数组成的指针转动" max={180} step={5} value={p.micAngle} valueText={p.micAngle + '°'}
          onChange={micAngle => { show(''); set({ micAngle }); }} />
        <div className="ds-evidence">
          <div>输入 · 两种模式的份数<strong>{tuple(input)}</strong></div>
          <div>输出 · 两个读数的长度<strong>{fmt(length)}</strong></div>
        </div>
        <div className="ds-line">
          <button type="button" className="ds-btn primary" onClick={confirm}>{p.micNull ? '检验这个布置' : '提交听不见的输入'}</button>
          <button type="button" className="ds-link" onClick={() => { show(''); set({ micSites: [1, 3], micAngle: 0 }); }}>回到原布置</button>
        </div>
        {issue && <Feedback tone="retry">{issue}</Feedback>}
      </>}>
      <h2>{p.micNull ? '换布置，比较最弱的一路' : '转动输入，先让两个读数同时为零'}</h2>
      <p>矩阵每行放一支话筒的两项权重。上下两行相当于给同一份输入做了两次测量。这里只比较同刻度、同噪声水平的装置，两种声压模板按相同峰值标定。</p>
      <Matrix title="两列分别量第一、第二种" matrix={A} />
      {p.micNull && <>
        <Feedback tone="good">你找到了盲点。原来两个位置的第二列全是零。把输入指针转一圈，输出可能画出椭圆、一条线，或一个圆。</Feedback>
        <div className="a3-chart"><CircleMap A={A} degrees={p.micAngle} size={2.05} /></div>
        <div className="ds-evidence">
          <div>最长输出 · 最大奇异值<strong>{fmt(peak)}</strong></div>
          <div>最短输出 · 最小奇异值<strong className="ds-green">{fmt(floor)}</strong></div>
        </div>
        <p>选两个位置。先猜哪一组输入最难听清，转一圈核对。只挪一支话筒，再比较两次的最短输出。找出五个位置里最好的组合，点“检验这个布置”提交。</p>
      </>}
      {p.micBest && <Question title="为什么两面墙各放一支，比全放左墙可靠？" label="话筒布置理由" value={p.micRule}
        choose={micRule => set({ micRule })} answer={1}
        options={['只要最大读数很大就够了', '一支量和，一支量反向的差，两列垂直且一样长', '因为几何对称一定能消掉盲点']}
        responses={['两支都在左墙，最强输出长 2，另一个方向却能消失。', '两列都是 √2 长，所以任何单位组合的输出都一样长。每支话筒的权重绝对值至多为 1，单独送第一种就知道最短输出不可能超过 √2。下一步去看同一场演出的画面。', '¼ 和 ¾ 的布置也很对称。对称不能保证两次测量提供了不同的信息。']} />}
      {p.micNull && <details><summary>如果读数混在一起，怎样倒算两份？</summary>
        <p>另取两支探头。第一支量 2x + y，读到 8。第二支量 x − y，读到 1。直接相加，+y 和 −y 抵消，剩下 3x = 9，所以 x = 3。再放回第二行，3 − y = 1，得 y = 2。</p>
        <p>把 (3, 2) 代回两行，能重新读到 8、1。如果第二行量的是 x − 2y，就先把第一行整行乘 2，读数也得乘 2，再相加。关键是让一个未知量在两行里正好反号。</p>
        <p>这只能核对算术。若要检验这两种形状是否足够，还得去预测没用过的一支探头。</p>
      </details>}
      <details><summary>这里的“最差”指哪种误差？</summary>
        <p>设测量矩阵为 H。对任意两组系数，输出距离至少是原距离乘最小奇异值。若它为正，线性求逆时，单位长度的读数误差引起的系数误差至多是它的倒数。真实话筒的带宽、噪声与安装条件可能不同，需要重新定标。</p>
      </details>
    </Lesson>
  );
}
