export type SortId = 'bubble' | 'selection' | 'insertion' | 'quick' | 'merge' | 'heap'

export type Item = { id: number; value: number }

export type SortFrame = {
  items: Item[]
  kind: 'start' | 'compare' | 'swap' | 'write' | 'mark' | 'done'
  active: number[]
  fixed: number[]
  pivot?: number
  range?: [number, number]
  line: number
  message: string
  comparisons: number
  swaps: number
  writes: number
  buffer?: { start: number; values: number[] }
}

// 帧的 line 指向下列伪代码中的行号，从 1 开始。0 代表还未执行或已经结束。
export const code: Record<SortId, string[]> = {
  bubble: [
    'for end in range(n-1, 0, -1):',
    '  changed = False',
    '  for i in range(end):',
    '    if a[i] > a[i+1]:',
    '      swap(i, i+1)',
    '      changed = True',
    '  if not changed:',
    '    break',
  ],
  selection: [
    'for i in range(n-1):',
    '  low = i',
    '  for j in range(i+1, n):',
    '    if a[j] < a[low]:',
    '      low = j',
    '  if low != i:',
    '    swap(i, low)',
  ],
  insertion: [
    'for i in range(1, n):',
    '  j = i',
    '  while j > 0:',
    '    if a[j-1] <= a[j]:',
    '      break',
    '    swap(j-1, j)',
    '    j -= 1',
  ],
  quick: [
    'def quick(lo, hi):',
    '  if lo >= hi: return',
    '  pivot = a[hi]',
    '  i = lo',
    '  for j in range(lo, hi):',
    '    if a[j] < pivot:',
    '      if i != j: swap(i, j)',
    '      i += 1',
    '  if i != hi: swap(i, hi)',
    '  quick(lo, i-1)',
    '  quick(i+1, hi)',
    'quick(0, n-1)',
  ],
  merge: [
    'def merge_sort(l, r):',
    '  if l >= r: return',
    '  m = (l+r) // 2',
    '  merge_sort(l, m)',
    '  merge_sort(m+1, r)',
    '  i, j, tmp = l, m+1, []',
    '  while i <= m and j <= r:',
    '    if a[i] <= a[j]:',
    '      tmp.append(a[i]); i += 1',
    '    else:',
    '      tmp.append(a[j]); j += 1',
    '  tmp += a[i:m+1] + a[j:r+1]',
    '  for k, x in enumerate(tmp):',
    '    a[l+k] = x',
  ],
  heap: [
    'def sink(i, end):',
    '  while 2*i+1 < end:',
    '    c = 2*i+1',
    '    if c+1 < end and a[c+1] > a[c]:',
    '      c += 1',
    '    if a[i] >= a[c]: break',
    '    swap(i, c)',
    '    i = c',
    'for i in range(n//2-1, -1, -1):',
    '  sink(i, n)',
    'for end in range(n-1, 0, -1):',
    '  swap(0, end)',
    '  sink(0, end)',
  ],
}

// 所有算法都通过同一个记录器生成快照。Item 创建后不原地改写，
// 因而历史帧可以共享元素对象，只需要复制元素的排列和操作状态。
class Recorder {
  items: Item[]
  frames: SortFrame[] = []
  fixed = new Set<number>()
  range: [number, number] | undefined
  pivot: number | undefined
  buffer: SortFrame['buffer']
  private comparisons = 0
  private swaps = 0
  private writes = 0

  constructor(values: number[]) {
    this.items = values.map((value, id) => ({ id, value }))
  }

  value(i: number) {
    return this.items[i]!.value
  }

  record(kind: SortFrame['kind'], line: number, active: number[], message: string) {
    if (kind === 'compare') this.comparisons++
    if (kind === 'swap') this.swaps++
    if (kind === 'write') this.writes++
    const frame: SortFrame = {
      items: this.items.slice(),
      kind, line, message, active,
      fixed: this.items.flatMap((_, i) => this.fixed.has(i) ? [i] : []),
      comparisons: this.comparisons,
      swaps: this.swaps,
      writes: this.writes + 2 * this.swaps,
    }
    if (this.pivot !== undefined) frame.pivot = this.pivot
    if (this.range) frame.range = [...this.range]
    if (this.buffer) frame.buffer = { start: this.buffer.start, values: this.buffer.values.slice() }
    this.frames.push(frame)
  }

  swap(i: number, j: number, line: number, message: string) {
    const item = this.items[i]!
    this.items[i] = this.items[j]!
    this.items[j] = item
    this.record('swap', line, [i, j], message)
  }
}

function bubble(t: Recorder) {
  for (let end = t.items.length - 1; end > 0; end--) {
    t.range = [0, end]
    let changed = false
    for (let i = 0; i < end; i++) {
      const a = t.value(i), b = t.value(i + 1)
      const reversed = a > b
      t.record('compare', 4, [i, i + 1], reversed
        ? `${a} > ${b}，需要交换相邻元素`
        : `${a} ≤ ${b}，保持原有顺序`)
      if (reversed) {
        t.swap(i, i + 1, 5, `交换 ${a} 和 ${b}，较大的 ${a} 向右移动`)
        changed = true
      }
    }
    t.fixed.add(end)
    if (!changed) {
      for (let i = 0; i < end; i++) t.fixed.add(i)
      t.record('mark', 8, [], '本轮没有交换，整个数组已有序，提前结束')
      break
    }
    t.record('mark', 7, [], `本轮最大值 ${t.value(end)} 已就位`)
  }
}

function selection(t: Recorder) {
  const n = t.items.length
  for (let i = 0; i < n - 1; i++) {
    t.range = [i, n - 1]
    let low = i
    t.record('mark', 2, [low], `先把 ${t.value(low)} 作为本轮最小值`)
    for (let j = i + 1; j < n; j++) {
      const a = t.value(j), b = t.value(low)
      const smaller = a < b
      t.record('compare', 4, [low, j], smaller
        ? `${a} < ${b}，发现更小的元素`
        : `${a} ≥ ${b}，最小值仍为 ${b}`)
      if (smaller) {
        low = j
        t.record('mark', 5, [low], `本轮最小值更新为 ${a}`)
      }
    }
    t.fixed.add(i)
    if (i !== low) {
      t.swap(i, low, 7, `交换 ${t.value(i)} 和 ${t.value(low)}，本轮最小值就位`)
    } else {
      t.record('mark', 6, [], `${t.value(i)} 已在正确位置，无需交换`)
    }
  }
}

function insertion(t: Recorder) {
  for (let i = 1; i < t.items.length; i++) {
    t.range = [0, i]
    const key = t.value(i)
    t.record('mark', 2, [i], `准备将 ${key} 插入左侧有序区`)
    for (let j = i; j > 0; j--) {
      const left = t.value(j - 1)
      const fits = left <= key
      t.record('compare', 4, [j - 1, j], fits
        ? `${left} ≤ ${key}，${key} 可以留在这里`
        : `${left} > ${key}，${key} 还要向左移动`)
      if (fits) break
      t.swap(j - 1, j, 6, `交换 ${left} 和 ${key}，${key} 左移一位`)
    }
  }
}

function quick(t: Recorder) {
  function partition(lo: number, hi: number) {
    if (lo > hi) return
    t.range = [lo, hi]
    if (lo === hi) {
      t.fixed.add(lo)
      t.record('mark', 2, [], `区间只剩 ${t.value(lo)}，位置已确定`)
      return
    }
    let i = lo
    const pivot = t.value(hi)
    t.pivot = hi
    t.record('mark', 3, [], `选择区间末尾的 ${pivot} 作为基准`)
    for (let j = lo; j < hi; j++) {
      const value = t.value(j)
      const smaller = value < pivot
      t.record('compare', 6, [j, hi], smaller
        ? `${value} < ${pivot}，归入左侧分区`
        : `${value} ≥ ${pivot}，留在右侧分区`)
      if (smaller) {
        if (i !== j) {
          t.swap(i, j, 7, `交换 ${t.value(i)} 和 ${value}，扩大左侧分区`)
        }
        i++
      }
    }
    t.pivot = i
    t.fixed.add(i)
    if (i !== hi) {
      t.swap(i, hi, 9, `交换 ${t.value(i)} 和基准 ${pivot}，基准就位`)
    } else {
      t.record('mark', 9, [], `基准 ${pivot} 已在正确位置`)
    }
    t.pivot = undefined
    partition(lo, i - 1)
    partition(i + 1, hi)
  }
  partition(0, t.items.length - 1)
}

function merge(t: Recorder) {
  function divide(l: number, r: number) {
    if (l >= r) return
    const m = Math.floor((l + r) / 2)
    t.range = [l, r]
    t.record('mark', 3, [m, m + 1], `在 ${t.value(m)} 和 ${t.value(m + 1)} 之间拆分区间`)
    divide(l, m)
    divide(m + 1, r)

    t.range = [l, r]
    const tmp: { source: number; item: Item }[] = []
    const buffer: number[] = []
    t.buffer = { start: l, values: buffer }
    let i = l, j = m + 1
    function append(source: number, line: number) {
      const item = t.items[source]!
      tmp.push({ source, item })
      buffer.push(item.value)
      const action = line === 12 ? '将余下的' : '将'
      t.record('mark', line, [source], `${action} ${item.value} 放入辅助数组`)
    }
    while (i <= m && j <= r) {
      const a = t.value(i), b = t.value(j)
      const takeLeft = a <= b
      t.record('compare', 8, [i, j], takeLeft
        ? `${a} ≤ ${b}，先取左侧的 ${a}`
        : `${a} > ${b}，先取右侧的 ${b}`)
      if (takeLeft) append(i++, 9)
      else append(j++, 11)
    }
    while (i <= m) append(i++, 12)
    while (j <= r) append(j++, 12)

    tmp.forEach(({ item, source }, k) => {
      const dest = l + k
      // 原值若尚留在后面的格子里，暂用临时 id 显示副本，保持每帧的键唯一。
      if (source > dest) t.items[source] = { id: t.items.length + source, value: item.value }
      t.items[dest] = item
      if (l === 0 && r === t.items.length - 1) t.fixed.add(dest)
      t.record('write', 14, [dest], `把辅助数组中的 ${item.value} 写回下标 ${dest}`)
    })
    t.buffer = undefined
  }
  divide(0, t.items.length - 1)
}

function heap(t: Recorder) {
  // end 是堆的右开边界，画面中的 range 是闭区间。
  function sink(i: number, end: number) {
    while (2 * i + 1 < end) {
      let c = 2 * i + 1
      if (c + 1 < end) {
        const left = t.value(c), right = t.value(c + 1)
        const takeRight = right > left
        t.record('compare', 4, [c, c + 1], takeRight
          ? `${right} > ${left}，选择右子节点 ${right}`
          : `${right} ≤ ${left}，选择左子节点 ${left}`)
        if (takeRight) c++
      }
      const parent = t.value(i), child = t.value(c)
      const ordered = parent >= child
      t.record('compare', 6, [i, c], ordered
        ? `父节点 ${parent} ≥ ${child}，停止下沉`
        : `父节点 ${parent} < ${child}，需要下沉`)
      if (ordered) break
      t.swap(i, c, 7, `交换父节点 ${parent} 和子节点 ${child}`)
      i = c
    }
  }
  const n = t.items.length
  if (n < 2) return
  t.range = [0, n - 1]
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    t.record('mark', 10, [i], `构建大顶堆，检查父节点 ${t.value(i)}`)
    sink(i, n)
  }
  for (let end = n - 1; end > 0; end--) {
    t.fixed.add(end)
    t.swap(0, end, 12, `交换堆顶 ${t.value(0)} 和堆尾 ${t.value(end)}，最大值就位`)
    t.range = [0, end - 1]
    sink(0, end)
  }
}

const sorts: Record<SortId, (t: Recorder) => void> = {
  bubble, selection, insertion, quick, merge, heap,
}

export function trace(id: SortId, values: number[]): SortFrame[] {
  const t = new Recorder(values)
  const firstPair = id === 'bubble' && values.length > 1
  t.record('start', 0, firstPair ? [0, 1] : [], firstPair
    ? `从左向右，先比较 ${values[0]} 和 ${values[1]}`
    : `准备对 ${values.length} 个元素进行升序排序`)
  sorts[id](t)
  t.range = undefined
  t.items.forEach((_, i) => t.fixed.add(i))
  t.record('done', 0, [], '排序完成，所有元素已按升序排列')
  return t.frames
}
