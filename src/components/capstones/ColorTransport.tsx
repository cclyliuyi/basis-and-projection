import { useMemo, useState } from 'react';
import {
  colorSource, encodeImage, I_WAVE, Q_WAVE, qamPoint, SOURCES, transmitImage, type Source,
} from '../../math/act1Transport';
import { ImageCompareCurtain } from '../../viz/MediaCompare';
import './colorTransport.css';

type Reception = ReturnType<typeof transmitImage>;
type Frame = ReturnType<typeof encodeImage>;
const numberText = (x: number) => String(+x.toFixed(3)).replace('-', '−');
const db = (x: number) => x === 99 ? '误差近零' : x.toFixed(1) + ' dB';
const bits = (n: number) => n.toString(2).padStart(4, '0');
const viewNames = ['全程', '只看压缩', '只看线路'];
const labels = [['上排红', '上排绿', '上排蓝', '下排红', '下排绿', '下排蓝'],
  ['左上亮度', '右上亮度', '左下亮度', '右下亮度', '蓝色差', '红色差']];

function Constellation({ link, index }: { link: Reception; index: number }) {
  // 用固定间隔抽取接收点。误符号率使用全部符号，避免显示抽样影响计数。
  const count = Math.min(337, link.points.length);
  const sample = Array.from({ length: count }, (_, i) => link.points[Math.floor(i * link.points.length / count)]);
  const x = (i: number) => 122 + 55 * i;
  const y = (q: number) => 95 - 55 * q;
  const z = link.points[index];
  return (
    <figure className="ct-plot">
      <svg viewBox="0 0 244 190" role="img" aria-label={`16-QAM 星座，显示 ${count} 个接收符号，全部符号错误率 ${link.ser.toFixed(2)}%`}>
        {[-2 / Math.sqrt(10), 0, 2 / Math.sqrt(10)].map(t => (
          <g key={t} stroke={t === 0 ? '#98a8bc' : '#d4dce7'} strokeDasharray={t ? '3 3' : undefined}>
            <path d={`M29 ${y(t)}h186 M${x(t)} 6v178`} />
          </g>
        ))}
        <text x={226} y={99}>I</text>
        <text x={128} y={15}>Q</text>
        {sample.map((point, i) => (
          <circle key={i} cx={x(point.i)} cy={y(point.q)} r={1.65} fillOpacity={.64}
            fill={point.expected === point.code ? '#167762' : '#c63828'} />
        ))}
        {Array.from({ length: 16 }, (_, i) => {
          const ideal = qamPoint(i);
          return <rect key={i} x={x(ideal.i) - 3} y={y(ideal.q) - 3} width={6} height={6} fill="none" stroke="#102740" />;
        })}
        <circle cx={x(z.i)} cy={y(z.q)} r={5.6} fill="none" stroke="#1f54bd" strokeWidth={2} />
      </svg>
      <figcaption>黑框为理想点，蓝圈为所选符号。抽样显示 {count} 点，红点为判错或错位。</figcaption>
    </figure>
  );
}

function TraceSymbol({ frame, link, index, select }: {
  frame: Frame; link: Reception; index: number; select: (index: number) => void;
}) {
  const pixel = index >> 1;
  const point = link.points[index];
  const name = labels[Number(frame.ycc)][pixel % 6];
  const first = link.points[2 * pixel];
  const second = link.points[2 * pixel + 1];
  const dotText = (u: number[]) => point.wave.map((v, k) => '(' + numberText(v * u[k]) + ')').join(' + ');
  return (
    <details className="ct-trace">
      <summary>跟踪一个数 · 从四个采样算回第 {index + 1} 个符号</summary>
      <p>每个数用 8 位记录。前 4 位和后 4 位各选一个星座点。每个点的横坐标 I、纵坐标 Q 分别乘上两条正交波形，再相加发出。</p>
      <label className="ct-label" htmlFor="ct-index">查看符号 <b>{index + 1} / {frame.codes.length}</b></label>
      <input className="styled-range" id="ct-index" type="range" min={1} max={frame.codes.length} value={index + 1}
        onChange={e => select(+e.target.value - 1)} />
      {link.firstError >= 0 &&
        <button className="lab-btn" type="button" onClick={() => select(link.firstError)}>跳到第一个错误符号</button>}
      <p>从上到下、从左到右数，第 {Math.floor(pixel / 6) + 1} 块的{name}记录为 {frame.bytes[pixel]}。
        现在看它的{index % 2 ? '后' : '前'}四位 <code>{bits(point.expected)}</code>。</p>
      <div className="ct-array">
        {[
          ['采样值', ...point.wave.map(numberText)],
          ['I 波形', ...I_WAVE.map(numberText)],
          ['Q 波形', ...Q_WAVE.map(numberText)],
        ].map(row => <div key={row[0]}>{row.map((v, k) => <span key={k}>{v}</span>)}</div>)}
      </div>
      <p>两条波形都除过 2，量自己得到 1。四格分别相乘再相加，就是份数。下面按原始精度计算，显示三位小数。</p>
      <div className="ct-mono">I ≈ {dotText(I_WAVE)} ≈ {numberText(point.i)}<br />Q ≈ {dotText(Q_WAVE)} ≈ {numberText(point.q)}</div>
      <p>两轴从低到高的四档是 −3、−1、1、3 各除以 √10，依次记作 00、01、11、10。横、纵各取最近一档，合在一起判为 <code>{bits(point.code)}</code>。</p>
      <p>前后两次的结果拼成 <code>{bits(first.code)} {bits(second.code)}</code>，接收端写入 <b>{link.received[pixel]}</b>。{link.offset ? '当前时刻错了，即使落在理想点上，也可能读到别的符号。' : '再除以 255，就能按约定恢复这一块的颜色。'}</p>
    </details>
  );
}

export function ColorTransport() {
  const [source, setSource] = useState<Source>('stripeBoard');
  const [ycc, setYcc] = useState(true);
  const [noise, setNoise] = useState(false);
  const [snr, setSnr] = useState(14);
  const [sync, setSync] = useState(true);
  const [view, setView] = useState(0);
  const [selected, setSelected] = useState(0);
  const frames = useMemo(() => {
    const img = colorSource(source);
    return [encodeImage(img, false), encodeImage(img, true)];
  }, [source]);
  const frame = frames[Number(ycc)];
  const link = useMemo(() => transmitImage(frame, noise ? snr : null, sync), [frame, noise, snr, sync]);
  const first = view === 2 ? frame.encoded : frame.img;
  const last = view === 1 ? frame.encoded : link.finalImg;
  return (
    <div className="lab-body ct-body">
      <p>四格实验里，每张图只发两个数。现在每个 2 × 2 彩色小块原有 12 个数，只许发 6 个。先关掉噪声，猜猜哪种存法能留下明暗竖线。再换成等亮色行，检验刚才的选择。</p>
      <div className="ct-scenes" role="group" aria-label="待发送的图像">
        {(Object.keys(SOURCES) as Source[]).map(value => (
          <button key={value} type="button" className="lab-btn" aria-pressed={source === value}
            onClick={() => setSource(value)}>{SOURCES[value]}</button>
        ))}
      </div>
      <div className="pipeline-strip">
        <div className="pipeline-step-card">
          <span className="pipeline-step-tag">1　U03 · 六个数给谁用</span>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${!ycc ? 'active' : ''}`} aria-pressed={!ycc} onClick={() => setYcc(false)}>RGB</button>
            <button type="button" className={`seg-btn ${ycc ? 'active' : ''}`} aria-pressed={ycc} onClick={() => setYcc(true)}>YCbCr 4:2:0</button>
          </div>
          <p>{ycc ? '逐格存 4 个亮度，全块共用 2 个平均色差。' : '每行两个像素共用一组红、绿、蓝均值，上下各 3 个。'}</p>
        </div>
        <div className="pipeline-step-card">
          <span className="pipeline-step-tag">2　U01 · 用两条波形发数</span>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${!noise ? 'active' : ''}`} aria-pressed={!noise} onClick={() => setNoise(false)}>无噪声</button>
            <button type="button" className={`seg-btn ${noise ? 'active' : ''}`} aria-pressed={noise} onClick={() => setNoise(true)}>叠加噪声</button>
          </div>
          {noise ? (
            <>
              <label htmlFor="ct-snr" className="ct-label">参考信噪比 <b>{snr} dB</b></label>
              <input className="styled-range" id="ct-snr" type="range" min={6} max={26} step={1}
                value={snr} onChange={e => setSnr(+e.target.value)} />
            </>
          ) : <p>每个数写成 8 位，分成两个 16-QAM 符号。</p>}
        </div>
        <div className="pipeline-step-card">
          <span className="pipeline-step-tag">3　U02 · 用标记找起点</span>
          <div className="seg-group">
            <button type="button" className={`seg-btn ${sync ? 'active' : ''}`} aria-pressed={sync} onClick={() => setSync(true)}>按峰对齐</button>
            <button type="button" className={`seg-btn ${!sync ? 'active' : ''}`} aria-pressed={!sync} onClick={() => setSync(false)}>晚一格</button>
          </div>
          <p>相关峰在第 {link.scan.start + 1} 格。当前从第 {link.start + 1} 格读，{link.offset ? `偏了 ${Math.abs(link.offset)} 个符号。` : '与发送起点一致。'}</p>
        </div>
      </div>
      <div className="ct-results" aria-live="polite">
        <div><span>压缩后 · 对比原图</span><strong>{db(frame.sourcePsnr)}</strong></div>
        <div><span>误符号率 · 共 {link.points.length} 个</span><strong>{link.errors} 个错 · {link.ser.toFixed(2)}%</strong></div>
        <div><span>接收后 · 对比原图</span><strong>{db(link.finalPsnr)}</strong></div>
      </div>
      <div className="ct-panels">
        <div>
          <div className="seg-group" role="group" aria-label="选择比较阶段">
            {viewNames.map((v, i) => <button key={v} type="button" aria-pressed={view === i}
              className={`seg-btn ${view === i ? 'active' : ''}`} onClick={() => setView(i)}>{v}</button>)}
          </div>
          <ImageCompareCurtain before={first} after={last} beforeLabel={view === 2 ? '压缩图' : '原图'}
            afterLabel={view === 1 ? '压缩图' : '接收图'} height={254} diffGain={4}
            caption={view === 2 && link.errors === 0 ? '没有判错，压缩图与接收图完全相同。再看压缩前后。'
              : '拖动分割线，或看误差图。越亮的地方，两个阶段相差越大。'} />
        </div>
        <div>
          <h5>接收端 · 16-QAM 星座</h5>
          <Constellation link={link} index={selected} />
          <p>{link.offset ? '试着关掉噪声。点即使聚得很齐，顺序一错，照片还原得出来吗？'
            : link.errors ? '拖高信噪比，观察判错的点有没有减少。再检查照片的损失还有多少。'
            : '每个符号都收对了。可原图还原了吗？先检查发出的六个数。'}</p>
        </div>
      </div>
      <details>
        <summary>核对两种存法，为什么同样的预算会有不同结果？</summary>
        <p>每块都是 6 × 8 = 48 位有效数据。对比的是同一张 64 × 64 图片。下表只计选择和取整造成的损失，数字是相对原图的 RGB 峰值信噪比（PSNR），越高表示逐分量平方误差越小。</p>
        <table className="ct-table">
          <thead><tr><th>存法</th><th>只做降采样</th><th>再取整到 8 位</th></tr></thead>
          <tbody>{frames.map(f => (
            <tr key={String(f.ycc)}>
              <th>{f.ycc ? 'YCbCr' : 'RGB'}</th>
              <td>{db(f.samplingPsnr)}</td><td>{db(f.sourcePsnr)}</td>
            </tr>
          ))}</tbody>
        </table>
        <p>明暗竖线在同一行里交替，RGB 横向平均会把它们混掉。等亮色行只有色差在上下交替，整块平均色差就看不到它们。这两种方案也用了不同的空间取样方法，结果不能单独归因于换基。</p>
        <p>单独做颜色坐标变换，可以换回原色。真正丢信息的是共用均值、取整等操作。若关心某一种细节，应当直接去量它，不能只看总分。</p>
      </details>
      <TraceSymbol frame={frame} link={link} index={selected} select={setSelected} />
      <details>
        <summary>同步怎么算？实验还做了哪些简化？</summary>
        <p>并行标记带上有四格已知标记 (−1, 1, −1, 1)，它和数据都从第 3 格开始。每格对应一个数据符号，前后各留两格。用 U02 的移动尺子量标记带，读数依次为 {link.scan.scores.map(numberText).join('，')}。</p>
        <p>“按峰对齐”从最高读数处开始接收。“晚一格”固定从第 4 格开始。标记和保护间隔不算在图像有效数据内，两方案开销相同。这里已知标记存在，只估计它的位置。</p>
        <p>每个数据符号由四个实采样组成。噪声是固定随机种子的独立高斯样本，信噪比以等概率星座的平均符号能量为参考。没有额外纠错编码、射频硬件或实际网络。PSNR 用解码后的图像计算，分贝差不能直接当作两笔平方误差相加。</p>
      </details>
    </div>
  );
}
