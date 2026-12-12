export type PuzzleId = 'queens' | 'sudoku' | 'maze'

export type PuzzleFrame = {
  cells: number[]
  path: number[]
  focus: number
  choices: number[]
  line: number
  message: string
  tag: string
  attempts: number
  undos: number
  action: 'start' | 'next' | 'enter' | 'dead' | 'undo' | 'done' | 'fail'
}

export const puzzleCode: Record<PuzzleId, string[]> = {
  queens: [
    'def place(row):',
    '  if row == n: return True',
    '  cols = safe_columns(row)',
    '  if not cols: return False',
    '  for col in cols:',
    '    put(row, col)',
    '    if place(row+1): return True',
    '    remove(row, col)',
    '  return False',
    'place(0)',
  ],
  sudoku: [
    'def solve():',
    '  if full(): return True',
    '  p = fewest_choices()',
    '  if empty_options(p):',
    '    return False',
    '  for x in options(p):',
    '    board[p] = x',
    '    if solve(): return True',
    '    board[p] = 0',
    '  return False',
    'solve()',
  ],
  maze: [
    'def visit(p):',
    '  seen.add(p)',
    '  path.append(p)',
    '  if p == goal: return True',
    '  for q in neighbors(p):',
    '    if open(q) and q not in seen:',
    '      if visit(q): return True',
    '  path.pop()',
    '  return False',
    'visit(start)',
  ],
}

export const tags = {
  start: '准备', next: '筛选', enter: '尝试', dead: '受阻',
  undo: '回溯', done: '完成', fail: '无解',
}

// path 是当前仍然有效的选择。撤销后栈中不再含原选择，focus 仍指向它。
function recorder(cells: number[]) {
  const path: number[] = []
  const frames: PuzzleFrame[] = []
  let attempts = 0, undos = 0
  function record(action: PuzzleFrame['action'], line: number, message: string, focus = -1, choices: number[] = []) {
    if (action === 'enter') attempts++
    if (action === 'undo') undos++
    frames.push({
      cells: [...cells], path: [...path], focus, choices: [...choices],
      action, tag: tags[action], message, line, attempts, undos,
    })
  }
  return {path, frames, record}
}

export function queenTrace(n: number): PuzzleFrame[] {
  if (!Number.isInteger(n) || n < 2 || n > 10) throw new RangeError('棋盘大小应在 2 到 10 之间')
  const cells = Array(n*n).fill(0)
  const {record, path, frames} = recorder(cells)
  const columns = Array.from({length:n}, (_,i)=>i)
  const used = new Set<number>(), left = new Set<number>(), right = new Set<number>()
  record('start', 0, `从第一行开始，每行放一个皇后。试着避开同列和两条斜线。`, 0, columns)
  function place(row: number): boolean {
    if (row === n) {
      record('done', 2, `已放好 ${n} 个皇后，任意两个都不在同一行、列或斜线上。`)
      return true
    }
    const safe = columns.filter(c => !used.has(c) && !left.has(row - c) && !right.has(row + c))
    record('next',3,`第 ${row+1} 行有 ${safe.length} 个安全位置。`,row*n,safe)
    if (!safe.length) {
      record('dead',4,`第 ${row+1} 行没有安全位置，返回上一行。`,row*n)
      return false
    }
    for (const col of safe) {
      const p = row*n+col
      cells[p] = 1
      used.add(col)
      left.add(row-col)
      right.add(row+col)
      path.push(p)
      record('enter',6,`在第 ${row+1} 行、第 ${col+1} 列放置皇后。`,p,safe)
      if (place(row+1)) return true
      path.pop()
      cells[p] = 0
      used.delete(col)
      left.delete(row-col)
      right.delete(row+col)
      record('undo',8,`撤回第 ${row+1} 行、第 ${col+1} 列的皇后，继续搜索。`,p)
    }
    return false
  }
  if (!place(0)) record('fail',9,`已尝试全部分支，${n} × ${n} 棋盘无解。`)
  return frames
}

// 从随机变换的完整数独中挖空，选取确实会发生回溯的唯一解题面。
export const sudokuBoards = [
  '002079000006000800340080060280460013500928047604053000060005970000040000008000006',
  '150703080030000005000190063603007002874002030900000807002009406090070008460020300',
  '000700000157408390600093000405000000090071005010500008501002700006900401300000280',
]

const digits = [1,2,3,4,5,6,7,8,9]
const peers = Array.from({length:81}, (_,p) => {
  const r = Math.floor(p/9), c = p%9
  const box = 27*Math.floor(r/3)+3*Math.floor(c/3)
  const indices = new Set<number>()
  for (let i=0;i<9;i++) {
    indices.add(r*9+i)
    indices.add(c+9*i)
    indices.add(box+9*Math.floor(i/3)+i%3)
  }
  indices.delete(p)
  return [...indices]
})

export function coordinates(p: number, n: number) {
  return `(${Math.floor(p/n)+1}, ${p%n+1})`
}

export function sudokuTrace(index: number): PuzzleFrame[] {
  if (!sudokuBoards[index]) throw new RangeError('找不到该题面')
  const cells = Array.from(sudokuBoards[index], Number)
  const {frames,record,path} = recorder(cells)
  record('start',0,'每次选择候选数最少的空格，同一行、列和宫内的数字不能重复。')
  function solve(): boolean {
    let target = -1, options: number[] = []
    for (let p=0;p<81;p++) {
      if (cells[p]) continue
      const legal = digits.filter(d => peers[p].every(i => cells[i] !== d))
      if (target<0 || legal.length < options.length) {
        target = p
        options = legal
        if (!options.length) break
      }
    }
    if (target<0) {
      record('done',2,'所有空格均已填好，每行、每列和每个宫都含 1 至 9。')
      return true
    }
    const label = coordinates(target,9)
    record('next',3,`选中 ${label}，当前有 ${options.length} 个候选数。`,target,options)
    if (!options.length) {
      record('dead',5,`${label} 没有候选数，返回上一层。`,target)
      return false
    }
    for (const d of options) {
      cells[target] = d
      path.push(target)
      record('enter',7,`在 ${label} 填入 ${d}，检查剩余空格。`,target,options)
      if (solve()) return true
      cells[target] = 0
      path.pop()
      record('undo',9,`撤销 ${label} 的 ${d}，继续搜索其他候选数。`,target)
    }
    return false
  }
  if (!solve()) record('fail',10,'所有候选数均已尝试，题面无解。')
  return frames
}

export const mazeSize = 13

// 奇数行、列上的房间组成一棵生成树。相邻房间间只开一扇门，保证入口与出口连通。
function carve(seed: number) {
  const n = mazeSize
  const cells = Array(n*n).fill(-1)
  function visit(p: number) {
    cells[p] = 0
    const dirs = [1,n,-1,-n]
    for (let i=3;i>0;i--) {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
      const j = Math.floor((seed/4294967296)*(i+1))
      const t = dirs[i]
      dirs[i] = dirs[j]
      dirs[j] = t
    }
    for (const d of dirs) {
      const q = p+2*d
      if (q<=n || q>=n*(n-1) || Math.abs(q%n-p%n)>2 || cells[q]!==-1) continue
      cells[p+d] = 0
      visit(q)
    }
  }
  visit(seed % 2 ? n+1 : n*(n-2)+1)
  return cells
}

export function mazeTrace(seed: number): PuzzleFrame[] {
  const n = mazeSize, start = n+1, end = n*n-2-n
  const cells = carve(seed)
  const {frames,record,path} = recorder(cells)
  record('start',0,'按右、下、左、上的顺序探索。遇到死路，沿原路逐格撤回。')
  function visit(p: number): boolean {
    path.push(p)
    cells[p] = 1
    record('enter',3,`进入 ${coordinates(p,n)}，将当前位置压入路径栈。`,p)
    if (p===end) {
      record('done',4,`到达出口。保留栈中的路径，共走 ${path.length-1} 步。`,end)
      return true
    }
    for (const d of [1,n,-1,-n]) {
      if (cells[p+d]===0 && visit(p+d)) return true
    }
    record('dead',6,`${coordinates(p,n)} 没有可走的新格子，准备回溯。`,p)
    path.pop()
    cells[p] = 2
    record('undo',8,`弹出 ${coordinates(p,n)}，退回上一层，并保留访问标记。`,p)
    return false
  }
  if (!visit(start)) record('fail',9,'所有可达格都已尝试，没有通路。')
  return frames
}
