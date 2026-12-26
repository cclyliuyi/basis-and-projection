import { useMemo, useState } from 'react';
import { MathTex } from '../../MathTex';
import { bump, driverA, driverB, EPOCHS, fitHinge, hinge, KERNEL_FITS, BEST_WIDTH, slopeStep, STARTS, TRAIN_X, TRAIN_Y, trainingLoss } from '../../../math/featureDiscovery';
import { sameNumeric } from '../../../math/shiftDiscovery';
import { GATE_SITES } from '../../../state/act5Progress';
import { fmt } from '../ActOneElements';
import { Choices, Feedback, withCell } from '../Elements';
import { Lesson, Slider, useLesson } from '../second/Bench';
import { Question, TryNumbers } from '../third/Tools';
import { Readings, Strip } from '../fourth/Instruments';
import { Curve, Grid } from './Desk';

export function Hinge() {
  const [p, set] = useLesson();
  const t = p.hingeT, a = p.hingeA;
  const predict = (x: number) => hinge(x, t, a);
  const loss = trainingLoss(t, a);
  return <Lesson title="这五个点，能用一把会拐弯的尺量吗？"
    intro="调光器有五次标定。把输入从 0 逐次加到 4，读到的亮度依次是 0、0、0、2、4。想象一个有空程的旋钮，转过某个位置才带动灯。把这个位置和后面的斜率交给你。"
    bench={<>
      <Curve fn={predict} x={t} caption="橙线是开始起作用的位置，蓝线是你的预测" mark={p.hingePassed ? [4.5, 5] : undefined} />
      <Slider label="折点 t" max={5} value={t} onChange={hingeT => set({ hingeT, hingePassed: false })} />
      <Slider label="斜率 a" max={4} value={a} onChange={hingeA => set({ hingeA, hingePassed: false })} />
      <Grid label="五个已知点" heads={['输入', '实测', '预测', '预测减实测']} rows={TRAIN_X.map((x, i) => [x, TRAIN_Y[i], predict(x), predict(x) - TRAIN_Y[i]])} />
      <Readings rows={[['五点均方误差', fmt(loss), loss ? 'amber' : 'green']]} />
    </>}>
    <h2>先定什么时候动，再定动多快</h2>
    <p>一条直线穿过最前两个零，只能继续走平。现在允许拐一次。把每个输入先减去折点，小于零就当成零，最后乘斜率。</p>
    <div className="a5-card"><strong>试一个输入 3</strong>
      <p>3 − {t} = {3 - t}。负数归零，留下 {Math.max(0, 3 - t)}。再乘 {a}，得到 {predict(3)}。</p>
      <p><MathTex tex="\hat y=a\,\max(0,x-t)" /></p>
    </div>
    {!p.hingePassed ? <TryNumbers labels={['预测输入 4.5 时的调光量']} values={p.hingeValue} edit={hingeValue => set({ hingeValue })} text="提交形状，打开新测量"
      submit={() => {
        set({ firstHinge: p.firstHinge || `折点 ${t}，斜率 ${a}，预报 ${p.hingeValue[0]}。` });
        if (loss) return '先让五个训练点同时对上。找出最后一次调光量为零的位置，再看输入每多 1，输出多多少。';
        if (!sameNumeric(p.hingeValue, [5])) return '五点已经全对。新输入比折点大 2.5，再乘斜率。';
        set({ hingePassed: true }); return '';
      }} /> : <>
      <Feedback tone="good">新测量是 5。你先定了一种形状，再从数据定出折点 2 和斜率 2。上一页选出的核在此处预测约 {fmt(KERNEL_FITS[BEST_WIDTH].predict(4.5))}。这一次，折线更贴合控制器。</Feedback>
      <p>把负数截为零的动作叫 <strong>ReLU</strong>。这就是只有一个隐藏单元的小网络。若连折点都要让机器自己找，该往哪边推？</p>
    </>}
    <details><summary>一个单元怎样变成网络？</summary>
      <p>不同的单元各看一次加权和，加上自己的偏置，再通过 ReLU。把这些响应按不同份数相加，就能造出多个折角。例如 |d| = ReLU(d) + ReLU(−d)，恰好能做刚才的验灯判断。</p>
      <p>若把非线性都拿掉，几层加权求和与偏置仍会合成一次仿射变换。学出的特征可能重复或相关，不能保证构成正交基。</p>
    </details>
  </Lesson>;
}

const firstStep = slopeStep(1, 1, 4, 4, .1);

function TestSlope() {
  const [size, select] = useState(0);
  const h = [.1, .01, .001][size];
  const loss = (a: number, t: number) => (hinge(4, t, a) - 4) ** 2 / 2;
  const estimate = (a: number, t: number) => fmt((loss(a, t) - loss(1, 1)) / h, 5);
  return <details><summary>没学过导数，能用计算器试出这两个数吗？</summary>
    <p>起点损失是 (3 − 4)² ÷ 2 = 0.5。只调一个参数，看看每增加一小步，损失改了多少，再除以步长。注意这次两个参数都往大试。</p>
    <Choices compact label="试探步长" options={['0.1', '0.01', '0.001']} value={size} onChange={select} />
    <Readings rows={[
      ['只把 a 增到 ' + (1 + h), '损失 ' + fmt(loss(1 + h, 1), 7)],
      ['(新损失 − 0.5) ÷ ' + h, estimate(1 + h, 1), 'blue'],
      ['只把 t 增到 ' + (1 + h), '损失 ' + fmt(loss(1, 1 + h), 7)],
      ['(新损失 − 0.5) ÷ ' + h, estimate(1, 1 + h), 'amber'],
    ]} />
    <p>把步子缩小，两个比值各靠近几？这给了我们往哪边改的依据。试探完还在原地，真正更新时再选一步走多远。</p>
  </details>;
}
export function Train() {
  const [p, set] = useLesson();
  const [msg, say] = useState('');
  const m = p.trainStart, epoch = EPOCHS[p.trainTime];
  const model = useMemo(() => fitHinge(m, epoch), [m, epoch]);
  const inspect = () => {
    if (epoch < 200) return say('先让它走到第 200 步。把三次实验停在相同的一步再比较。');
    if (epoch > 200) return say('可以继续观察到 800 步。记录时统一退回第 200 步。');
    say(''); set({ trainSeen: withCell(p.trainSeen, m, true) });
  };
  return <Lesson title="算错了，折点和斜率各该往哪边动？"
    intro="先把折点 t 和斜率 a 都放在 1。只用输入 4、实测 4 这一条记录。现在算出 3，少了 1。增大斜率能补一点，把开始起作用的位置往左挪，也能补一点。"
    bench={!p.gradPassed ? <>
      <Curve caption="先只看最右边的空心点" fn={x => hinge(x, 1, 1)} x={4} />
      <Grid label="两次单独试探" heads={['动一处', '新预测', '比原来多']} rows={[
        ['a 增 0.1', '1.1 × 3', '0.3'], ['t 减 0.1', '1 × 3.1', '0.1']]} />
      <p>眼下把斜率增大一点，输出会增加三倍于这点改动的量。把折点减小一点，输出只增加同样的量。</p>
    </> : <>
      <Choices label="训练方式" compact options={STARTS} value={m} onChange={trainStart => { say(''); set({ trainStart }); }} />
      <Curve caption="蓝线是当前网络，圆点是五条标定记录" fn={model.predict} x={model.t} />
      <Choices label="训练步数" compact options={EPOCHS.map(String)} value={p.trainTime} onChange={trainTime => { say(''); set({ trainTime }); }} />
      <Readings rows={[['斜率 a', fmt(model.a, 5)], ['折点 t', fmt(model.t, 5)], ['训练均方误差', fmt(model.loss, 6), model.loss > .01 ? 'amber' : 'green']]} />
      {!p.trainSeen.every(Boolean) && <button type="button" className="ds-btn primary" disabled={p.trainSeen[m]} onClick={inspect}>{p.trainSeen[m] ? '已记录，换一种训练方式' : '记录第 200 步'}</button>}
      {msg && <Feedback tone="retry">{msg}</Feedback>}
    </>}>
    {!p.gradPassed ? <>
      <h2>让影响大的参数多动一点</h2>
      <p>误差是预测减实测，现在是 −1。把误差平方再除以 2 作为损失。预测每增加很小的一点，损失怎样变？</p>
      <p>把误差从 −1 变成 −1 + h，损失从 0.5 变成 0.5 − h + h²/2。多出的量除以 h，得到 −1 + h/2。步子越小，越接近 −1。</p>
      <TestSlope />
      <p>现在把两段路连起来。a 每增加一点，预测增加三点。t 每增加一点，预测减少一点。把这两个变化率分别乘上刚得到的 −1。</p>
      <Readings rows={[['对 a', '−1 × 3 = −3'], ['对 t', '−1 × (−1) = 1']]} />
      <p>沿着损失下降的方向走。每个旧值减去自己的变化率乘 0.1。两项都从旧值算，算完一起改。</p>
      <TryNumbers labels={['新斜率 a', '新折点 t']} values={p.gradNumbers} edit={gradNumbers => set({ gradNumbers })} text="只走一步"
        submit={() => {
          if (!sameNumeric(p.gradNumbers, [firstStep.a, firstStep.t])) return '留意两个负号。a 从 1 减去 −0.3，t 从 1 减去 0.1。';
          set({ gradPassed: true }); return '';
        }} />
    </> : <>
      <Feedback tone="good">新预测是 1.3 × 3.1 = {fmt(firstStep.after)}。误差从 −1 变为 0.03。这次沿各条计算路径把误差往回传，叫<strong>反向传播</strong>。用结果改参数叫梯度下降。</Feedback>
      <h2>改用五条数据，比较三次起步</h2>
      <p>三次都重新开始，斜率从 1 起。第一种锁住折点 1，第二种放开它，第三种从折点 5 起步。每步取五条梯度的平均，步长 0.15。先看第 1 步，再比第 200 步。</p>
      <Grid label="第 200 步的训练记录" heads={['方式', '折点', '均方误差']} rows={STARTS.map((s, j) => {
        const run = fitHinge(j, 200);
        return [s, p.trainSeen[j] ? fmt(run.t, 4) : '—', p.trainSeen[j] ? fmt(run.loss, 5) : '—'];
      })} />
      {p.trainSeen.every(Boolean) && <Question title="第三次为什么一直没动？" label="训练停滞" options={['样本一定不够多', '五个输入全在平段，梯度传不过去', 'ReLU 永远学不会折点']}
        value={p.trainRule} choose={trainRule => set({ trainRule })} answer={1}
        responses={['第二次用了同样五条记录。比较起点。', '斜率和折点收到的梯度全为零。把起点挪进数据范围才重新有信号。训练得动以后，五个点都对，能保证两点之间也对吗？', '看一起学习那一档，折点已经接近 2。']} />}
    </>}
    <details><summary>把误差沿计算路径传回去</summary>
      <p>在 x&gt;t 的一侧，记 <MathTex tex="e=a(x-t)-y" />。链式法则给出</p>
      <MathTex tex="\partial_a(e^2/2)=e(x-t),\quad \partial_t(e^2/2)=-ea" />
      <p>在 x&lt;t 的平段，两项导数都为零。恰在折点时，本实验约定反传为零。损失值显示的是均方误差，求梯度时用它的一半。</p>
    </details>
  </Lesson>;
}

export function Unseen() {
  const [p, set] = useLesson();
  const [msg, say] = useState('');
  const x = GATE_SITES[p.networkPoint];
  return <Lesson title="两个网络都考了满分。下一次测哪里？"
    intro="换一台新控制器，只拿到同样五个整数位置的标定表。甲沿用刚才的折线，乙又学出一段小凸起。先选一个新输入，写下两台模型各自会报多少，再打开新机的实测。"
    bench={<>
      <Curve caption="蓝实线甲，绿虚线乙。橙线是你的补测点" fn={driverA} other={driverB} x={x} mark={p.networkTest ? [x, driverB(x)] : undefined} />
      <Strip title="甲、乙在五个训练点的输出" values={TRAIN_X.map(driverA)} compare={TRAIN_X.map(driverB)} />
      {!p.networkTest && <Choices label="新机补测位置" options={GATE_SITES.map(v => `x = ${v}`)} compact value={p.networkPoint}
        onChange={networkPoint => { say(''); set({ networkPoint }); }} />}
      <div className="a5-card"><strong>乙多加了多少？</strong>
        <p>从 2 到 2.5 直线上升，从 2.5 到 3 直线下降，其他地方加零。</p>
        <p>x = {x} 时，多加 {fmt(bump(x))}。</p>
      </div>
      {msg && <Feedback tone="retry">{msg}</Feedback>}
    </>}>
    <h2>一次有用的补测应让两份预测分叉</h2>
    {!p.networkTest ? <TryNumbers labels={['甲预报', '乙预报']} values={p.networkVotes} edit={networkVotes => { say(''); set({ networkVotes }); }} text="提交预报再揭晓"
      submit={() => {
        if (p.firstNetwork < 0) set({ firstNetwork: p.networkPoint });
        if (driverA(x) === driverB(x)) { say('这里两条线重合。换到凸起最高的地方试试。'); return '即使测得很准，也没法在这两台模型之间做选择。'; }
        if (!sameNumeric(p.networkVotes, [driverA(x), driverB(x)])) return '甲先减 2，取正部，再乘 2。乙还要加上凸起。';
        say(''); set({ networkTest: true }); return '';
      }} /> : <>
      <Feedback tone="good">新机在 2.5 处实测为 3。甲报 1，乙报 3。换了一台机器，原来那条看起来更简单的曲线被这次测量推翻了。</Feedback>
      <Question title="现在能保证什么？" label="检验的范围" options={['乙在所有输入上都正确', '多加神经元总会更准', '乙通过这次检查，选定后还要另留数据评估']}
        value={p.networkRule} choose={networkRule => set({ networkRule })} answer={2}
        responses={['还可以在另一对整数之间再造一个凸起。', '若新机没有凸起，多出的单元反而制造了误差。', '下一批输入若只是把亮斑挪了一格，任务应该怎样跟着变？能不能事先把这条规律写进网络？']} />
    </>}
    <details><summary>三个神经元怎样造出这个凸起？</summary>
      <p>把三个 ReLU 分别放在 2、2.5、3，输出权重取 4、−8、4。起初斜率是 0，随后是 4、−4，最后又回到 0。</p>
      <p><MathTex tex="4[x-2]_+-8[x-2.5]_++4[x-3]_+" />。在五个整数点，这个函数永远不出声。这和第四幕只改变缺失那一拍的办法相同。</p>
    </details>
  </Lesson>;
}
