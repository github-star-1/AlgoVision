export type GridId = 'bfs' | 'dfs' | 'dijkstra' | 'astar'
export const gridIds: GridId[] = ['bfs', 'dfs', 'dijkstra', 'astar']
export type Terrain = 0 | 1 | 5
export type TerrainMap = {
  cols: number
  cells: Terrain[]
  start: number
  goal: number
}

export type SearchFrame = {
  line: number
  message: string
  tag: string
  // 标记 0 表示尚未发现，1 表示等待访问，2 表示已访问。
  marks: Uint8Array
  current: number | null
  visited: number
  steps: number | null
  cost: number | null
  path: number[]
}

export function readMap(rows: string[]): TerrainMap {
  const cols = rows[0]?.length
  const symbols = rows.join('')
  if (!cols || rows.some(row => row.length !== cols)
      || /[^.#5ST]/.test(symbols) || symbols.split('S').length !== 2 || symbols.split('T').length !== 2) {
    throw new Error('地图必须是矩形，且恰有一个起点和一个终点。')
  }
  return {
    cols,
    start: symbols.indexOf('S'),
    goal: symbols.indexOf('T'),
    cells: [...symbols].map(c => c === '#' ? 0 : c === '5' ? 5 : 1),
  }
}

export function demoMap() {
  return readMap([
    '.....#........#......',
    '..#..#..####..#..#...',
    '..#..#.....#.....#...',
    '..#....##..#..#..#...',
    '.S.....55555..#....T.',
    '...###..#.....#..#...',
    '...#....#..#.....#...',
    '......#.#..#####.#...',
    '..#...#..............',
  ])
}

export function neighbors(cols: number, total: number, v: number, stride = 1) {
  const list: number[] = []
  if (v % cols + stride < cols) list.push(v + stride)
  if (v + cols * stride < total) list.push(v + cols * stride)
  if (v % cols >= stride) list.push(v - stride)
  if (v >= cols * stride) list.push(v - cols * stride)
  return list
}

// 以偶数行、偶数列的格子为节点，随机深搜打通一棵生成树。
export function carveMaze(map: TerrainMap, rng = Math.random): TerrainMap {
  const {cols, start, goal} = map
  const cells: Terrain[] = map.cells.map(() => 0)
  const stack = [0]
  cells[0] = 1
  while (stack.length) {
    const cell = stack[stack.length - 1]
    const choices = neighbors(cols, cells.length, cell, 2).filter(i => cells[i] === 0)
    if (!choices.length) {
      stack.pop()
      continue
    }
    const next = choices[Math.floor(rng() * choices.length)]
    cells[(cell + next) / 2] = cells[next] = 1
    stack.push(next)
  }
  // 用户移过的端点可能落在新生成的墙上，沿相邻格连到最近的偶数行列。
  for (let v of [start, goal]) {
    cells[v] = 1
    if (v % cols % 2) cells[--v] = 1
    if (Math.floor(v / cols) % 2) cells[v - cols] = 1
  }
  return {...map, cells}
}

export type Brush = 'wall' | 'erase' | 'hill' | 'start' | 'goal'

export function paint(map: TerrainMap, brush: Brush, at: number): TerrainMap {
  if (at < 0 || at >= map.cells.length) return map
  if (map.start === at || map.goal === at) return map
  const cells = map.cells.slice()
  if (brush === 'start' || brush === 'goal') {
    cells[at] = 1
    return {...map, cells, [brush]: at}
  }
  const weight = brush === 'wall' ? 0 : brush === 'hill' ? 5 : 1
  if (weight === cells[at]) return map
  cells[at] = weight
  return {...map, cells}
}

// Dijkstra 和 A* 用最小堆。估价相同时优先选启发值小、入队时间早的节点。
type Entry = {node: number; parent: number; priority: number; h: number; order: number}
function before(a: Entry, b: Entry) {
  return (a.priority - b.priority || a.h - b.h || a.order - b.order) < 0
}

function pushMin(heap: Entry[], entry: Entry) {
  let i = heap.length
  while (i > 0) {
    const p = Math.floor((i - 1) / 2)
    if (!before(entry, heap[p])) break
    heap[i] = heap[p]
    i = p
  }
  heap[i] = entry
}

function popMin(heap: Entry[]) {
  const head = heap[0]
  const tail = heap.pop()!
  if (heap.length) {
    let i = 0
    while (2*i + 1 < heap.length) {
      let next = 2*i + 1
      if (next + 1 < heap.length && before(heap[next + 1], heap[next])) next++
      if (!before(heap[next], tail)) break
      heap[i] = heap[next]
      i = next
    }
    heap[i] = tail
  }
  return head
}

export function search(id: GridId, map: TerrainMap): SearchFrame[] {
  const {cells, cols, start, goal} = map
  const n = cells.length
  const frames: SearchFrame[] = []
  const marks = new Uint8Array(n)
  const parents = Array<number>(n).fill(-1)
  const costs = Array<number>(n).fill(Infinity)
  const steps = Array<number>(n).fill(0)
  const pending: Entry[] = []
  const weighted = id === 'dijkstra' || id === 'astar'
  let visited = 0
  let head = 0
  let order = 0

  function save(line: number, tag: string, message: string, current: number | null, path: number[] = []) {
    const v = path.length ? goal : current
    frames.push({line, tag, message, current, marks: marks.slice(), visited,
      steps: v === null ? null : steps[v], cost: v === null ? null : costs[v], path})
  }

  function enqueue(node: number, parent: number) {
    const h = id === 'astar' ? Math.abs(node % cols - goal % cols)
      + Math.abs(Math.floor(node / cols) - Math.floor(goal / cols)) : 0
    const entry = {node, parent, h, priority: costs[node] + h, order: order++}
    marks[node] = 1
    if (weighted) pushMin(pending, entry)
    else pending.push(entry)
  }

  save(0, '准备', '拖动绘制地形或移动起终点，点击播放开始寻路。', null)
  costs[start] = 0
  enqueue(start, -1)
  save(1, '起点', '从绿色起点出发，初始代价为 0。', start)
  while (pending.length > head) {
    const {node: u, parent, priority, h} = weighted ? popMin(pending)
      : id === 'dfs' ? pending.pop()! : pending[head++]
    // 同一格可以从不同入口进入栈或最小堆，只有首次取出时才确定路径。
    if (marks[u] === 2) continue
    marks[u] = 2
    visited++
    parents[u] = parent
    if (parent !== -1) {
      costs[u] = costs[parent] + cells[u]
      steps[u] = steps[parent] + 1
    }
    if (u === goal) {
      save(5, '到达', '找到终点，沿前驱指针反向还原路径。', goal)
      let v = goal
      const route = [goal]
      while (v !== start) {
        v = parents[v]
        route.push(v)
        save(6, '回溯', `从终点向起点回溯，已还原 ${route.length - 1} / ${steps[goal]} 步。`, v, route.slice())
      }
      save(7, '完成', `路径共 ${steps[goal]} 步，总代价 ${costs[goal]}，访问了 ${visited} 个格子。`,
        null, route.reverse())
      return frames
    }
    const adjacent = neighbors(cols, n, u)
    if (id === 'dfs') adjacent.reverse()
    let updated = 0
    for (const v of adjacent) {
      if (!cells[v] || marks[v] === 2) continue
      if (id === 'bfs' && marks[v]) continue
      if (weighted) {
        const alt = costs[u] + cells[v]
        if (alt >= costs[v]) continue
        costs[v] = alt
      }
      enqueue(v, u)
      updated++
    }
    const pos = `第 ${Math.floor(u / cols) + 1} 行第 ${u % cols + 1} 列`
    const detail = id === 'astar' ? `估价 ${costs[u]} + ${h} = ${priority}`
      : id === 'dijkstra' ? `确定最小代价 ${costs[u]}`
      : id === 'bfs' ? `距离起点 ${steps[u]} 步`
      : updated ? '沿当前分支继续深入' : '本分支走完，回到栈中寻找下一格'
    save(updated ? 11 : 8, '访问', `${pos}，${detail}。`, u)
  }
  save(12, '无解', '所有可达格子均已访问。请擦除部分墙壁，重新尝试。', null)
  return frames
}
