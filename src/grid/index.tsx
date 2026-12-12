import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { BrickWall, Eraser, Flag, Mountain, Play, Shuffle, Table2, Trash2, X } from 'lucide-react'
import { Lab } from '../Lab'
import {
  carveMaze, demoMap, gridIds, paint, search,
  type Brush, type GridId, type SearchFrame, type TerrainMap,
} from './pathfinding'
import './grid.css'

const algorithms = {
  bfs: {
    title: '广度优先搜索', english: 'BFS', priority: '先进先出', target: '最少步数',
    detail: '用队列逐层向外扩展。第一次到达终点时，经过的格子数最少。高地也只算一步，因此最短的路径可能更费力。',
  },
  dfs: {
    title: '深度优先搜索', english: 'DFS', priority: '后进先出', target: '可行路径',
    detail: '用栈沿一个方向不断深入，遇到死路再退回分岔口。先尝试向右，再向下、向左和向上。找到的第一条路径未必最短。',
  },
  dijkstra: {
    title: 'Dijkstra 最短路径', english: 'Dijkstra',
    priority: '累计代价', target: '最低代价',
    detail: '优先访问从起点到达代价最小的格子。每进入普通格消耗 1，进入高地消耗 5。若发现更省力的路线，就更新该格的代价和前驱。',
  },
  astar: {
    title: 'A* 启发式搜索', english: 'A-Star', priority: '估计总代价', target: '最低代价',
    detail: '把已走过的代价与到终点的曼哈顿距离相加，优先探索估价较小的格子。每一步至少消耗 1，这个估计不会高估剩余代价。',
  },
}

function pseudocode(id: GridId) {
  const bfs = id === 'bfs', dfs = id === 'dfs'
  const [init, take, check, update, add] = bfs
    ? ['Q = queue(S); seen = {S}', 'u = Q.pop_front()', 'if v in seen: continue', 'seen.add(v); prev[v] = u', 'Q.push(v)']
    : dfs
    ? ['Q = stack((S, null))', 'u, p = pop_unvisited(Q)', 'if visited(v): continue', '# 入栈时记录候选前驱', 'Q.push((v, u))']
    : ['Q = min_heap(S); g[S] = 0', 'u = pop_unvisited(Q)', 'if g[u]+w(v) >= g[v]: continue', 'g[v] = g[u]+w(v); prev[v] = u', id === 'astar' ? 'Q.push(v, g[v]+h(v,T))' : 'Q.push(v, g[v])']
  return [
    init,
    'while has_unvisited(Q):',
    '  ' + take,
    dfs ? '  prev[u] = p; visit(u)' : '  visit(u)',
    '  if u == T:',
    '    path = backtrack(prev, T)',
    '    return reverse(path)',
    dfs ? '  for v in reversed(adj[u]):' : '  for v in adj[u]:',
    '    ' + check,
    '    ' + update,
    '    ' + add,
    'return no_path',
  ]
}

const brushes = [
  ['wall', '墙壁', BrickWall], ['hill', '高地 ×5', Mountain], ['erase', '擦除', Eraser],
  ['start', '起点', Play], ['goal', '终点', Flag],
] as const
const names = {bfs:'BFS', dfs:'DFS', dijkstra:'Dijkstra', astar:'A*'}

function Comparison({map, id, close}: {map: TerrainMap; id: GridId; close: () => void}) {
  const results = useMemo(() => gridIds.map(key => {
    const frames = search(key, map)
    return {key, ...frames[frames.length - 1]}
  }), [map])
  return <dialog className="pf-dialog" aria-labelledby="pf-heading"
    ref={element => {if (element && !element.open) element.showModal()}}
    onCancel={close} onClick={e => {if (e.target === e.currentTarget) close()}}>
    <div className="dialog-inner">
      <header>
        <h2 id="pf-heading"><Table2/>同图对比</h2>
        <button className="icon-button" onClick={close} aria-label="关闭"><X size={19}/></button>
      </header>
      <table>
        <thead><tr><th>算法</th><th>访问格数</th><th>路径步数</th><th>总代价</th></tr></thead>
        <tbody>{results.map(({key, visited, steps, cost}) =>
          <tr key={key} className={key === id ? 'pf-selected' : undefined}>
            <th scope="row">{names[key]}</th><td>{visited}</td>
            <td>{steps ?? '无路'}</td><td>{cost ?? '—'}</td>
          </tr>)}</tbody>
      </table>
      <p>在当前地图上分别运行到结束。上下左右移动一步，普通格代价为 1，高地为 5，起点不计代价。</p>
      <p>{results[0].cost === null ? '终点不可达，请移开墙壁或移动端点。'
        : 'BFS 找步数最少的路径，Dijkstra 和 A* 找代价最低的路径。DFS 找到第一条可行路径就停止。'}</p>
    </div>
  </dialog>
}

type EditorProps = {
  map: TerrainMap
  frame: SearchFrame
  brush: Brush
  edit: (op: (prev: TerrainMap) => TerrainMap) => void
}

// 拖动快速经过多个格子时补齐路径，避免墙体断开。
function stroke(map: TerrainMap, tool: Brush, from: number, to: number) {
  if (tool === 'start' || tool === 'goal') return paint(map, tool, to)
  const x = from % map.cols, y = Math.floor(from / map.cols)
  const dx = to % map.cols - x, dy = Math.floor(to / map.cols) - y
  const n = Math.max(Math.abs(dx), Math.abs(dy))
  let result = map
  for (let i = 1; i <= n; i++) {
    result = paint(result, tool, Math.round(y+i*dy/n)*map.cols + Math.round(x+i*dx/n))
  }
  return result
}

function Board({map, frame, brush, edit}: EditorProps) {
  const {cols, cells, start, goal} = map, rows = cells.length / cols
  const drag = useRef<{at: number; tool: Brush; pointer: number} | null>(null)
  const [focus, setFocus] = useState(start)
  function locate(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor((e.clientX - rect.left) * cols / rect.width)
    const y = Math.floor((e.clientY - rect.top) * rows / rect.height)
    return x >= 0 && x < cols && y >= 0 && y < rows ? y*cols + x : -1
  }
  function begin(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return
    const at = locate(e)
    if (at < 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const tool = at === start ? 'start' : at === goal ? 'goal'
      : brush === 'wall' && !cells[at] ? 'erase' : brush
    drag.current = {at, tool, pointer: e.pointerId}
    setFocus(at)
    edit(prev => paint(prev, tool, at))
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const prev = drag.current
    if (!prev || e.pointerId !== prev.pointer) return
    const at = locate(e)
    if (at < 0 || at === prev.at) return
    drag.current = {...prev, at}
    setFocus(at)
    edit(old => stroke(old, prev.tool, prev.at, at))
  }
  function cancel(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointer === e.pointerId) drag.current = null
  }
  function key(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const steps: Record<string, number> = {ArrowUp: -cols, ArrowDown: cols, ArrowLeft: -1, ArrowRight: 1}
    const delta = steps[e.key]
    if (!delta) return
    e.preventDefault()
    const next = i + delta
    if (next < 0 || next >= cells.length) return
    if (Math.abs(delta) === 1 && Math.floor(i/cols) !== Math.floor(next/cols)) return
    setFocus(next)
    const target = e.currentTarget.parentElement?.children[next] as HTMLButtonElement
    target?.focus()
  }
  const path = new Set(frame.path)
  const coordinates = frame.path.map(v => `${v%cols+.5},${Math.floor(v/cols)+.5}`).join(' ')
  return <div className="pf-board" role="group" aria-label="可编辑地图，方向键移动，回车应用画笔"
    onPointerDown={begin} onPointerMove={move} onPointerCancel={cancel} onPointerUp={cancel}
    onLostPointerCapture={cancel}
    style={{gridTemplateColumns: `repeat(${cols},1fr)`, gridTemplateRows: `repeat(${rows},1fr)`}}>
    {cells.map((terrain, i) => {
      const isStart = i === start, isGoal = i === goal
      const status = isStart ? 'start' : isGoal ? 'goal' : !terrain ? 'wall' : path.has(i) ? 'path'
        : frame.marks[i] === 2 ? 'visited' : frame.marks[i] === 1 ? 'pending' : 'free'
      const type = isStart ? '起点' : isGoal ? '终点' : !terrain ? '墙壁' : terrain === 5 ? '高地，代价 5' : '普通格，代价 1'
      const description = `第 ${1+Math.floor(i/cols)} 行第 ${1+i%cols} 列，${type}`
      return <button type="button" key={i} className={'pf-cell pf-'+status + (frame.current===i?' pf-current':'')}
        aria-label={description} title={description} tabIndex={focus === i ? 0 : -1}
        onKeyDown={e=>key(e,i)} onClick={e=>{if (!e.detail) edit(prev => paint(prev, brush, i))}}>
        {isStart ? <Play fill="currentColor"/> : isGoal ? <Flag fill="currentColor"/> : terrain===5 ? <b>5</b> : null}
      </button>
    })}
    {frame.path.length>1 && <svg className="pf-route" viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={coordinates} stroke="currentColor" strokeWidth=".14" fill="none" strokeLinejoin="round" strokeLinecap="round"/>
    </svg>}
  </div>
}

export function GridLab({id}: {id: GridId}) {
  const [map, setMap] = useState(demoMap)
  const [brush, setBrush] = useState<Brush>('wall')
  const [comparing, compare] = useState(false)
  const frames = useMemo(() => search(id, map), [map, id])
  const info = algorithms[id]
  const weighted = id === 'astar' || id === 'dijkstra'
  return <Lab title={info.title} english={info.english} detail={info.detail}
    facts={[[ '选择依据', info.priority ],['网格时间', weighted ? 'O(V log V)' : 'O(V)', 'V 为地图格数，暂不计回放快照开销'],['搜索目标', info.target]]}
    code={pseudocode(id)} frames={frames} pace={140}>
    {(frame, player) => <div className="pf-map">
      <div className="pf-edits">
        <div role="group" aria-label="地图画笔">
          {brushes.map(([key,label,Icon]) => <button key={key} aria-pressed={brush === key}
            onClick={() => setBrush(key)} className={'pf-tool pf-tool-' + key}><Icon/>{label}</button>)}
        </div>
        <div>
          <button className="pf-tool" onClick={() => setMap(carveMaze(map))}><Shuffle/>随机迷宫</button>
          <button className="pf-tool" onClick={() => setMap({...map, cells:map.cells.map(()=>1)})}><Trash2/>清空</button>
          <button className="pf-tool pf-results" onClick={() => {player.pause();compare(true)}}><Table2/>同图对比</button>
        </div>
      </div>
      <Board map={map} frame={frame} brush={brush} edit={op=>{player.pause();setMap(op)}}/>
      <div className="pf-foot">
        <div className="pf-legend">
          <span><i className="pf-pending"/>待访问</span>
          <span><i className="pf-visited"/>已访问</span>
          <span><i className="pf-current"/>当前</span>
          <span><i className="pf-path"/>路径</span>
        </div>
        <div className="pf-stats">
          <span>访问 <b>{frame.visited}</b></span>
          <span>步数 <b>{frame.steps ?? '—'}</b></span>
          <span>代价 <b>{frame.cost ?? '—'}</b></span>
        </div>
      </div>
      {comparing && <Comparison map={map} id={id} close={() => compare(false)}/>}
    </div>}
  </Lab>
}
