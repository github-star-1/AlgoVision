import { row, seq, graph, connect, letter, unique, layout, tape, type TreeNode, type Panel } from './core.ts'
export const groupsDS = [
  ['进阶排序', '希尔排序', '计数排序', '桶排序', '基数排序'],
  ['树与索引', '哈希表', '红黑树', 'B 树', 'B+ 树', '二叉堆', '并查集', '字典树', '跳表'],
  ['图论进阶', 'Floyd', 'Bellman-Ford', '拓扑排序', '最大流'],
  ['字符串与递推', 'KMP', 'BF 匹配', '最长递增子序列', '编辑距离', '完全背包'],
  ['贪心与递归', '哈夫曼编码', '活动选择', '汉诺塔', '递归调用栈'],
] as const
export function sorting(k: number, values: number[]) {
  const a = [...values]
  const { add, lesson } = tape(
    groupsDS[0][k + 1],
    ['Shell Sort', 'Counting Sort', 'Bucket Sort', 'Radix Sort'][k],
    [
      '按逐渐减半的间距做分组插入排序，最终用间距 1 完成排序。',
      '统计每种数值出现的次数，再按从小到大的顺序还原数组。图中省略计数为零的键。',
      '把 0–99 分到五个等宽桶，对各桶分别排序，再按桶号依次取出。',
      '先按个位、再按十位稳定分组，每轮按桶号顺序收集元素。',
    ][k],
    [
      'gap = n // 2|while gap > 0:|  for i in range(gap,n):|    j = i|    while j>=gap and a[j-gap] > a[j]:|      swap(j-gap,j); j -= gap|  gap //= 2|return a',
      'count = zeros(100)|for x in a:|  count[x] += 1|for x in range(100):|  while count[x] > 0:|    emit(x); count[x] -= 1|return a',
      'b = five_empty_lists()|for x in a:|  b[x//20].append(x)|for bucket in b:|  sort(bucket)|  emit_all(bucket)|return a',
      'for d in [1,10]:|  b = ten_empty_lists()|  for x in a:|    b[(x//d)%10].append(x)|  a = concatenate(b)|return a',
    ][k],
  )
  const bars = (active: number[] = []) => row('数组', a, active, [], 'bar')
  add(0, '准备', '从当前数组开始升序排列', { rows: [bars()] })
  if (!k) {
    for (let g = a.length >> 1; g; g >>= 1)
      for (let i = g; i < a.length; i++)
        for (let j = i; j >= g; j -= g) {
          const view = () =>
            ({
              rows: [
                bars([j - g, j]),
                row(
                  '组号',
                  a.map((_, i) => i % g),
                  [j - g, j],
                ),
              ],
              stats: [['间距', g]],
            }) as Panel
          add(5, '比较', '同组比较 ' + a[j - g] + ' 和 ' + a[j], view())
          if (a[j - g] <= a[j]) break
          ;[a[j - g], a[j]] = [a[j], a[j - g]]
          add(6, '交换', '较小值左移 ' + g + ' 个位置', view())
        }
  } else if (k === 1) {
    const counts = Array(100).fill(0) as number[],
      keys = seq(100).filter((i) => a.includes(i))
    const view = (x: number) => ({
      rows: [
        bars(),
        row('数值', keys, [keys.indexOf(x)]),
        row(
          '频次',
          keys.map((i) => counts[i]),
          [keys.indexOf(x)],
        ),
      ],
    })
    for (const x of values) {
      counts[x]++
      add(3, '计数', x + ' 出现 ' + counts[x] + ' 次', view(x))
    }
    let j = 0
    for (const x of seq(100))
      while (counts[x]) {
        a[j++] = x
        counts[x]--
        add(6, '写入', '把 ' + x + ' 写入下标 ' + (j - 1), {
          ...view(x),
          rows: [bars([j - 1]), ...view(x).rows.slice(1)],
        })
      }
  } else
    for (const d of k === 2 ? [20] : [1, 10]) {
      const b = seq(k === 2 ? 5 : 10).map(() => [] as number[])
      const view = (i: number) => ({
        rows: [
          bars(),
          row('桶号', seq(b.length), [i]),
          row(
            '桶内',
            b.map((v) => v.join(' · ') || '—'),
            [i],
          ),
        ],
      })
      for (const x of a) {
        const i = Math.floor(x / d) % 10
        b[i].push(x)
        add(
          k === 2 ? 3 : 4,
          '分桶',
          x + ' 放入 ' + i + ' 号桶' + (k === 2 ? '' : d === 1 ? '（个位）' : '（十位）'),
          view(i),
        )
      }
      let p = 0
      for (const [i, list] of b.entries())
        if (list.length) {
          if (k === 2) {
            list.sort((x, y) => x - y)
            add(5, '桶内排序', '对 ' + i + ' 号桶按升序排列', view(i))
          }
          for (const x of list) {
            a[p++] = x
            add(k === 2 ? 6 : 5, '收集', '取出 ' + x + '，写回下标 ' + (p - 1), view(i))
          }
        }
    }
  add(lesson.code.length, '完成', '数组已按升序排列', { rows: [row('结果', a, [], seq(a.length), 'bar')] })
  return lesson
}

export function hash(a: number[]) {
  if (a.length > 11) throw new RangeError('哈希表最多容纳 11 个元素')
  const { add, lesson } = tape(
    '哈希表',
    'Linear Probing',
    '使用 11 个槽位。哈希地址为键值对 11 取余，碰撞时向后探测，越过末尾回到起点。',
    'for key in keys:|  i = key % 11|  while occupied(i):|    i = (i+1) % 11|  slots[i] = key',
  )
  const slots = seq(11).map(() => -1)
  const view = (i = -1, j = -1) => ({
    rows: [
      row('待插入', a, [j]),
      row('地址', seq(11), [i]),
      row(
        '槽位',
        slots.map((v) => (v < 0 ? '·' : v)),
        [i],
      ),
    ],
  })
  add(0, '准备', '依次插入关键字，观察线性探测', view())
  a.forEach((v, j) => {
    let i = v % 11
    add(2, '定位', v + ' mod 11 = ' + i, view(i, j))
    while (slots[i] >= 0) {
      add(4, '冲突', '地址 ' + i + ' 已占用，探测下一格', view(i, j))
      i = (i + 1) % 11
    }
    slots[i] = v
    add(5, '写入', '将 ' + v + ' 写入地址 ' + i, view(i, j))
  })
  add(0, '完成', '成功插入 ' + a.length + ' 个元素', view())
  return lesson
}
export function heap(values: number[], max: boolean) {
  const { add, lesson } = tape(
    max ? '大顶堆' : '小顶堆',
    'Binary Heap',
    '按层存放节点。每插入一个元素，就与父节点比较，必要时交换并继续上浮。',
    'for x in input:|  append(x)|  while i > 0:|    p = (i-1)//2|    if ordered(p,i): break|    swap(p,i); i = p',
  )
  const a: number[] = []
  function view(i = -1) {
    const diagram = graph()
    a.forEach((v, j) => {
      const h = Math.floor(Math.log2(j + 1))
      diagram.nodes.push({
        id: '' + j,
        x: (720 * (j + 1.5 - 2 ** h)) / 2 ** h,
        y: 30 + h * 74,
        label: '' + v,
        tone: j === i ? 'hot' : '',
      })
      if (j) connect(diagram, '' + ((j - 1) >> 1), '' + j)
    })
    return { diagram, rows: [row('层序', a, [i])] }
  }
  add(0, '准备', '按给定次序建堆', { rows: [row('输入', values, [], [], 'bar')] })
  for (const x of values) {
    let i = a.length
    a.push(x)
    add(2, '插入', '将 ' + x + ' 放在末尾', view(i))
    while (i) {
      const p = (i - 1) >> 1
      add(5, '比较', '检查父节点 ' + a[p] + ' 与 ' + x, view(i))
      if (max ? a[p] >= x : a[p] <= x) break
      ;[a[i], a[p]] = [a[p], a[i]]
      i = p
      add(6, '上浮', x + ' 向上交换一层', view(i))
    }
  }
  add(0, '完成', '堆顶为 ' + a[0], view())
  return lesson
}
export function trees(k: number, input: number[]) {
  const vals = unique(input)
  const rb = k === 1,
    plus = k === 3
  const { add, lesson } = tape(
    groupsDS[1][k + 1],
    ['', 'Left-leaning Red-Black Tree', 'B-Tree', 'B+ Tree'][k],
    rb
      ? '左倾红黑树将新键插入为红色。递归返回时按需左旋、右旋或翻转颜色，最后根节点置黑。重复键仅保留一次。'
      : plus
        ? '三阶 B+ 树的记录都在叶层。叶子溢出时复制右叶的最小键到父层，叶节点间可顺序扫描。'
        : '三阶 B 树每个节点最多两个键。插入后若溢出，把中间键提升至父节点，再向上传播分裂。',
    rb
      ? 'insert_red(key)|if right.red and !left.red:|  rotate_left()|if left.red and left.left.red:|  rotate_right()|if both_red: flip_colors()|root.color = black'
      : 'leaf = descend(key)|leaf.insert_sorted(key)|while overflow(node):|  split(node)|  promote_separator()|  node = parent',
  )
  type Node = { keys: number[]; kids: Node[] }
  const make = (keys: number[], kids: Node[] = []): Node => ({ keys, kids })
  let root = make([]),
    at = 0
  function view() {
    const leaf: string[] = []
    function tree(t: Node, id: string): TreeNode {
      if (!t.kids.length) leaf.push(id)
      return {
        id,
        label: t.keys.join('·') || '∅',
        tone: !t.kids.length ? 'ok' : 'base',
        children: t.kids.map((c, j) => tree(c, id + j)),
      }
    }
    const diagram = layout(tree(root, 'r'))
    if (plus) leaf.slice(1).forEach((v, i) => connect(diagram, leaf[i], v, '', 'ok', true))
    return { diagram, rows: [row('插入次序', vals, [at], seq(at))] }
  }
  type R = { v: number; r: boolean; l?: R; b?: R }
  const top: { root?: R } = {}
  function redView() {
    const diagram = graph()
    const order: number[] = []
    function scan(t?: R) {
      if (t) {
        scan(t.l)
        order.push(t.v)
        scan(t.b)
      }
    }
    scan(top.root)
    function draw(t?: R, d = 0) {
      if (!t) return
      diagram.nodes.push({
        id: String(t.v),
        label: String(t.v),
        tone: t.r ? 'red' : 'black',
        x: (720 * (order.indexOf(t.v) + 0.5)) / order.length,
        y: 24 + Math.min(54, 225 / Math.max(1, depth(top.root) - 1)) * d,
      })
      for (const c of [t.l, t.b])
        if (c) {
          connect(diagram, '' + t.v, '' + c.v)
          draw(c, d + 1)
        }
    }
    function depth(t?: R): number {
      return t ? 1 + Math.max(depth(t.l), depth(t.b)) : 0
    }
    draw(top.root)
    return { diagram, rows: [row('插入次序', vals, [at], seq(at))] }
  }
  function insert(t: R | undefined, put: (n: R) => void, v: number) {
    if (!t) {
      put({ v, r: true })
      add(1, '插入', '插入红节点 ' + v, redView())
      return
    }
    let h = t
    if (v < h.v) insert(h.l, (c) => (h.l = c), v)
    else insert(h.b, (c) => (h.b = c), v)
    if (h.b?.r && !h.l?.r) {
      const x = h.b
      h.b = x.l
      x.l = h
      x.r = h.r
      h.r = true
      put(x)
      h = x
      add(3, '左旋', '消除向右倾斜的红链接', redView())
    }
    if (h.l?.r && h.l.l?.r) {
      const x = h.l
      h.l = x.b
      x.b = h
      x.r = h.r
      h.r = true
      put(x)
      h = x
      add(5, '右旋', '消除连续的左红链接', redView())
    }
    if (h.l?.r && h.b?.r) {
      h.r = !h.r
      h.l.r = false
      h.b.r = false
      add(6, '变色', '翻转 ' + h.v + ' 和两个子节点的颜色', redView())
    }
  }
  add(0, '准备', '按给定次序插入，重复键仅保留一次', { rows: [row('插入次序', vals, [], [], 'bar')] })
  for (const v of vals) {
    if (rb) {
      insert(top.root, (t) => (top.root = t), v)
      top.root!.r = false
      add(7, '根置黑', '完成插入 ' + v, redView())
    } else {
      let t = root
      const stack: Node[] = []
      while (t.kids.length) {
        stack.push(t)
        const idx = t.keys.filter((x) => x < v).length
        add(1, '下降', '选择第 ' + (idx + 1) + ' 个子树', view())
        t = t.kids[idx]
      }
      t.keys.push(v)
      t.keys.sort((a, b) => a - b)
      add(2, '插入', '将 ' + v + ' 插入叶节点', view())
      while (t.keys.length === 3) {
        const p = stack.pop(),
          mid = t.keys[1]
        const right = make(t.keys.slice(plus && !t.kids.length ? 1 : 2), t.kids.slice(2))
        t.keys = t.keys.slice(0, 1)
        t.kids = t.kids.slice(0, 2)
        if (!p) {
          root = make([mid], [t, right])
          t = root
        } else {
          const j = p.kids.indexOf(t)
          p.keys.splice(j, 0, mid)
          p.kids.splice(j + 1, 0, right)
          t = p
        }
        add(5, '分裂', '以 ' + mid + ' 分隔两侧，将分隔键写入父节点', view())
      }
    }
    at++
  }
  add(0, '完成', '已插入 ' + at + ' 个互异键', rb ? redView() : view())
  return lesson
}
export function disjoint(other: boolean) {
  const { add, lesson } = tape(
    '并查集',
    'Union–Find',
    '沿父指针寻找集合根。合并时把较小树挂到较大树上，查找后把路径上的节点直接接到根。',
    'parent = range(n)|for a,b in pairs:|  x,y = find(a),find(b)|  if x != y: union_by_size(x,y)|for i in range(n):|  compress_path(i)',
  )
  const p = seq(8),
    size = p.map(() => 1)
  const root = (i: number): number => (p[i] === i ? i : root(p[i]))
  function view(i = -1) {
    function branch(x: number): TreeNode {
      return {
        id: '' + x,
        label: letter(x),
        tone: p[x] === x ? 'ok' : '',
        children: seq(8)
          .filter((y) => p[y] === x && y !== x)
          .map(branch),
      }
    }
    const diagram = layout(
      {
        label: '',
        id: 'r',
        children: seq(8)
          .filter((x) => p[x] === x)
          .map(branch),
      },
      '' + i,
    )
    diagram.links = diagram.links.filter((l) => l.a !== 'r')
    diagram.nodes = diagram.nodes.filter((n) => n.id !== 'r')
    const min = Math.min(...diagram.nodes.map((n) => n.y))
    diagram.nodes.forEach((n) => (n.y = min === 254 ? 140 : 30 + ((n.y - min) * 220) / (254 - min)))
    return { diagram, rows: [row('父指针', p.map(letter), [i])] }
  }
  add(1, '初始化', '每个元素初始都是独立集合', view())
  for (const [a, b] of [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [4, 6],
    [0, 4],
  ]) {
    const x = root(other ? b : a),
      y = root(other ? a : b)
    add(3, '查根', '合并 ' + letter(x) + ' 与 ' + letter(y) + ' 所在集合', view(x))
    p[y] = x
    size[x] += size[y]
    add(4, '连接', letter(y) + ' 指向 ' + letter(x) + '，集合大小 ' + size[x], view(y))
  }
  for (const i of seq(8))
    if (p[i] !== root(i)) {
      p[i] = root(i)
      add(6, '压缩', letter(i) + ' 直接指向根 ' + letter(p[i]), view(i))
    }
  add(0, '完成', '所有元素都在同一个集合中', view())
  return lesson
}
export function trie(alt: boolean) {
  const { add, lesson } = tape(
    '字典树',
    'Trie',
    '沿单词的字符逐层向下，没有对应分支时才创建新节点。绿色节点表示一个完整单词的结尾。',
    'for word in words:|  p = root|  for c in word:|    p = child_or_create(p,c)|  p.end = True',
  )
  const words = alt ? ['to', 'tea', 'ten', 'in', 'inn'] : ['car', 'cat', 'can', 'do', 'dog']
  const root: TreeNode = { id: 'r', label: '∅', children: [] }
  const view = (s = '', i = -1) => ({ diagram: layout(root, s), rows: [row('单词', words, [i])] })
  add(0, '准备', '依次插入单词，观察公共前缀', view())
  words.forEach((w, i) => {
    let t = root
    for (const c of w) {
      let x: TreeNode | undefined = t.children!.find((n) => n.label === c)
      const tag = x ? '复用' : '新建'
      if (!x) {
        x = { id: t.id + c, label: c, children: [] }
        t.children!.push(x)
      }
      t = x
      add(4, tag, '当前前缀 ' + t.id.slice(1), view(t.id, i))
    }
    t.tone = 'ok'
    add(5, '标记', '单词 ' + w + ' 插入完成', view('', i))
  })
  return lesson
}
export function skip(values: number[]) {
  const { add, lesson } = tape(
    '跳表',
    'Skip List',
    '示例固定节点层高，顶部稀疏，底层包含所有键。以输入最后一个数为目标，从最高层开始向右或向下移动。',
    'p = head|for level from top to 0:|  while next.key < key:|    p = next|  if next.key == key: return next|  p = down(p)',
  )
  const a = unique(values).sort((a, b) => a - b),
    target = values.at(-1)!
  let pos = -1
  function view(level: number) {
    const diagram = graph()
    for (let l = 0; l < 3; l++) {
      let prev = ''
      for (const i of [-1, ...seq(a.length)])
        if ((i + 1) % 2 ** l === 0) {
          const id = l + '/' + i
          diagram.nodes.push({
            id,
            label: i < 0 ? 'H' : String(a[i]),
            x: 38 + ((i + 1) * 640) / a.length,
            y: 233 - l * 94,
            tone: level === l && i === pos ? 'hot' : '',
          })
          if (prev) connect(diagram, prev, id, '', '', true)
          if (l) connect(diagram, id, l - 1 + '/' + i, '', 'ok')
          prev = id
        }
    }
    return {
      diagram,
      stats: [
        ['目标值', target],
        ['当前层', level],
      ],
    } as Panel
  }
  add(1, '准备', '从头节点 H 开始，查找 ' + target, view(2))
  for (let l = 2; l >= 0; l--) {
    const step = 2 ** l
    while (a[pos + step] < target) {
      pos += step
      add(4, '右移', '跳至 ' + a[pos], view(l))
    }
    if (a[pos + step] === target) {
      pos += step
      add(5, '找到', '在第 ' + l + ' 层找到 ' + target, view(l))
      break
    }
    add(6, '下降', '右移将越过目标，转下一层', view(l - 1))
  }
  return lesson
}
