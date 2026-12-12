import { useState, type CSSProperties } from 'react'
import { ArrowLeftRight, Check, ChevronDown, CircleDot, Maximize2, Minimize2, PenLine, ScanSearch } from 'lucide-react'
import type { SortId, SortFrame } from './traces'
import { algorithms, sortIds } from './catalog'

const events = {
  start: { title: '准备', icon: CircleDot },
  compare: { title: '比较', icon: ScanSearch },
  swap: { title: '交换', icon: ArrowLeftRight },
  mark: { title: '标记', icon: CircleDot },
  write: { title: '写入', icon: PenLine },
  done: { title: '完成', icon: Check },
}

type StageProps = {
  id: SortId
  frames: SortFrame[]
  values: number[]
  index: number
  duration: number
  select?: (id: SortId) => void
  focus?: boolean
  onFocus?: () => void
}

function toneOf(f: SortFrame, i: number) {
  if (f.active.includes(i)) return f.kind === 'swap' || f.kind === 'write' ? 'pink' : 'orange'
  if (f.fixed.includes(i)) return 'green'
  if (f.pivot === i) return 'blue'
  return 'purple'
}

function Bars({id, frame, values, duration}: {
  id: SortId, frame: SortFrame, values: number[], duration: number
}) {
  // 以输入的极值固定整条时间轴的比例，归并写回时也不会缩放。
  const min = Math.min(0, ...values)
  const max = Math.max(...values)
  const count = values.length
  const [inspect, setInspect] = useState<number>()
  const merge = id === 'merge'
  const style = {'--count': count, '--motion': duration + 'ms'} as CSSProperties
  // DOM 节点始终按元素身份排列，只改变横坐标。移动 DOM 节点会让浏览器
  // 丢失它原先的几何位置，导致交换时一根柱子瞬移，另一根才有动画。
  const columns = frame.items.map((item, index) => ({...item, index}))
    .sort((a, b) => a.id - b.id)
  return <div className={'plot' + (merge ? ' has-buffer' : '')} style={style}>
    {merge && <div className="buffer">
      <span>辅助数组</span>
      <div>{frame.buffer?.values.length ? frame.buffer.values.join('  ·  ') : '—'}</div>
    </div>}
    <div className="graph">
      <div className="rulings" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <div className="slots" onPointerLeave={() => setInspect(undefined)}>
        {columns.map(({value, id: key, index: i}) => {
          const tone = toneOf(frame, i)
          const moving = frame.active.includes(i)
          const out = frame.range && (i < frame.range[0] || i > frame.range[1])
          const height = max === min ? 50 : 6 + 92 * (value - min) / (max - min)
          const lift = frame.kind === 'swap' && i === frame.active[0]
          return <div key={key} className={'column ' + tone + (out && tone === 'purple' ? ' muted' : '')}
            data-value={value} data-index={i}
            style={{transform: `translate3d(${100 * i}%,0,0)`, zIndex: lift ? 3 : moving ? 2 : 1}}
            onPointerEnter={() => setInspect(i)}
            aria-label={`下标 ${i}，值 ${value}`}>
            <div className={'bar' + (lift ? ' lift' : '') + (moving && frame.kind === 'write' ? ' writing' : '')} style={{height: height + '%'}}>
              <span className="number">{value}</span>
            </div>
          </div>
        })}
        <div className="subscripts">
          {frame.items.map((_, i) => <span key={i}
            className={(frame.active.includes(i) ? toneOf(frame, i) + ' active' : '')}>
            {frame.pivot === i ? <b title="基准元素">P</b> : i}
          </span>)}
        </div>
        {inspect !== undefined && frame.items[inspect] &&
          <div className="inspection" style={{left: `clamp(50px, ${(inspect + 0.5) * 100 / count}%, 100% - 50px)`}}>
            a[{inspect}] = {frame.items[inspect].value}
          </div>}
      </div>
    </div>
  </div>
}

export function Legend({hasPivot}: {hasPivot: boolean}) {
  return <div className="legend">
    <span><i className="purple"/>待排序</span>
    <span><i className="orange"/>比较 / 标记</span>
    <span><i className="pink"/>交换 / 写入</span>
    {hasPivot && <span><b>P</b>基准</span>}
    <span><i className="green"/>已就位</span>
  </div>
}

export function Stage({id, frames, values, index, duration, select, focus, onFocus}: StageProps) {
  const current = Math.min(index, frames.length - 1)
  const f = frames[current]
  const action = events[f.kind]
  const info = algorithms[id]
  return <section className="stage" aria-label={info.name + '动画'}>
    <div className="stage-head">
      {select ? <label className="choose-sort">
        <select aria-label={info.name+' 对比算法'} value={id} onChange={e=>select(e.target.value as SortId)}>
          {sortIds.map(key => <option key={key} value={key}>{algorithms[key].name}</option>)}
        </select>
        <ChevronDown size={17}/>
      </label> : <h1>{info.name} <span lang="en">{info.english}</span></h1>}
      <div className="counts">
        <span title="元素值的比较次数">比较 <b>{f.comparisons}</b></span>
        <span title="两个位置互换的次数">交换 <b>{f.swaps}</b></span>
        <span title="写入主数组的次数，交换一次计两次写入">写入 <b>{f.writes}</b></span>
        {onFocus && <button className="icon-button expand" title={focus?'退出专注模式 (F)':'专注模式 (F)'}
          aria-label={focus?'退出专注模式':'专注模式'} onClick={onFocus}>
          {focus ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}
        </button>}
      </div>
    </div>
    <Bars id={id} frame={f} values={values} duration={duration}/>
    {!select && <Legend hasPivot={id==='quick'}/>}
    <div className={'explain ' + f.kind}>
      <span className="action"><action.icon size={15}/>{action.title}</span>
      <span>{f.message}</span>
      {select && <span className="mini-count">{current} / {frames.length - 1}</span>}
    </div>
  </section>
}
