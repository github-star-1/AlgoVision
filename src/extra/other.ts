import { seq, row, tape, layout, type TreeNode, type Panel } from './core.ts'
export function match(kmp: boolean, s: string, p: string) {
  const { add, lesson } = tape(
    kmp ? 'KMP 匹配' : 'BF 匹配',
    'String Matching',
    kmp
      ? '用前缀表记录最长相等真前缀与后缀的长度。发生失配时保留已匹配的前缀，文本指针不后退。'
      : '逐个尝试模式串的起始位置。出现不相等的字符时，起始位置向右移动一位，从模式串开头重新比较。',
    kmp
      ? 'lps = prefix_table(pattern)|i = j = 0|while i < n:|  if text[i] == pattern[j]:|    i++; j++|  elif j: j = lps[j-1]|  else: i++|  if j == m: return i-m|return -1'
      : 'for start in range(n-m+1):|  j = 0|  while text[start+j] == p[j]:|    j += 1|    if j == m: return start|return -1',
  )
  const lps = seq(p.length).map(() => 0)
  let count = 0
  function view(i: number, j: number, found = -1) {
    const pad = Math.max(0, i - j)
    const rows = [
      row('文本', s.split(''), found >= 0 ? [] : [i], found >= 0 ? seq(p.length).map((k) => k + found) : []),
      row('模式', [...seq(pad).map(() => ''), ...p.split('')], found >= 0 ? [] : [i]),
    ]
    if (kmp) rows.push(row('前缀表', lps, [j]))
    return {
      rows,
      stats: [
        ['文本比较', count],
        ['匹配下标', found < 0 ? '—' : found],
      ],
    } as Panel
  }
  add(0, '准备', '下标从 0 开始，查找第一个匹配位置', view(0, 0))
  if (kmp)
    for (let i = 1, j = 0; i < p.length; i++) {
      while (j && p[i] !== p[j]) j = lps[j - 1]
      if (p[i] === p[j]) j++
      lps[i] = j
      add(1, '前缀', '前 ' + (i + 1) + ' 个字符的最长相等真前后缀长度为 ' + j, view(0, i))
    }
  let i = 0,
    j = 0
  while (i < s.length && i - j <= s.length - p.length) {
    count++
    add(kmp ? 4 : 3, '比较', s[i] + ' 与 ' + p[j] + (s[i] === p[j] ? ' 相等' : ' 不相等'), view(i, j))
    if (s[i] === p[j]) {
      i++
      j++
      if (j === p.length) {
        add(kmp ? 8 : 5, '找到', '首次匹配的起始下标为 ' + (i - j), view(i, j, i - j))
        return lesson
      }
    } else {
      const fallback = kmp && j > 0
      if (fallback) j = lps[j - 1]
      else {
        i = i - j + 1
        j = 0
      }
      add(kmp ? (fallback ? 6 : 7) : 1, '移动', '模式串起点移到下标 ' + (i - j), view(i, j))
    }
  }
  add(kmp ? 9 : 6, '未匹配', '文本中没有完整的模式串', view(0, 0))
  return lesson
}
export function lis(a: number[]) {
  const { add, lesson } = tape(
    '最长递增子序列',
    'LIS',
    '以每个下标为结尾，寻找左边更小的数中能接出的最长序列。记录前驱，从最大长度处反向还原。',
    'dp = ones(n)|for i in range(n):|  for j in range(i):|    if a[j]<a[i] and dp[j]>=dp[i]:|      dp[i] = dp[j]+1; prev[i]=j|trace_back(argmax(dp))',
  )
  const dp = a.map(() => 1),
    prev = a.map(() => -1),
    path: number[] = []
  const view = (hot: number[] = []) => ({
    rows: [
      row('数组', a, hot, path, 'bar'),
      row('长度', dp, hot),
      row(
        '前驱',
        prev.map((i) => (i < 0 ? '—' : i)),
      ),
    ],
  })
  add(1, '初始化', '每个元素自身构成长度为 1 的序列', view())
  for (let i = 1; i < a.length; i++)
    for (let j = 0; j < i; j++) {
      const improve = a[j] < a[i] && dp[j] >= dp[i]
      if (improve) {
        dp[i] = dp[j] + 1
        prev[i] = j
      }
      add(
        improve ? 5 : 4,
        improve ? '延长' : '比较',
        a[j] + ' → ' + a[i] + (improve ? '，长度更新为 ' + dp[i] : '，保持原长度'),
        view([j, i]),
      )
    }
  for (let i = dp.indexOf(Math.max(...dp)); i >= 0; i = prev[i]) {
    path.unshift(i)
    add(6, '回溯', '子序列 ' + path.map((p) => a[p]).join(' → '), view())
  }
  add(6, '完成', '最长严格递增子序列长度为 ' + path.length, view())
  return lesson
}
export function matrixDP(edit: boolean, s: string, p: string, cap: number) {
  const { add, lesson } = tape(
    edit ? '编辑距离' : '完全背包',
    edit ? 'Edit Distance' : 'Unbounded Knapsack',
    edit
      ? '行表示源串前缀，列表示目标串前缀。取插入、删除或替换的最小代价；若字符相同，沿用左上方的代价。'
      : '三种物品的重量为 2、3、5，价值为 3、5、9。容量从小到大更新，取同一行较小容量的值，允许重复装入。',
    edit
      ? 'D[i,0]=i; D[0,j]=j|for i,j in cells:|  d = int(s[i-1]!=p[j-1])|  D[i,j] = min(up+1, left+1,|               diagonal+d)|return D[m,n]'
      : 'D[0,:] = 0|for item in items:|  for j in 1..capacity:|    best = D[i-1,j]|    if j >= weight:|      best = max(best,D[i,j-w]+v)|    D[i,j] = best|return D[n,W]',
  )
  const m = edit ? s.length : 3,
    n = edit ? p.length : cap,
    D = seq(m + 1).map((_, i) => seq(n + 1).map((j) => (!i || !j ? (edit ? i + j : 0) : -1)))
  const view = (i = -1, j = -1) => ({
    table: [
      [edit ? '∅' : '重/值', ...(edit ? ['∅', ...p] : seq(n + 1))],
      ...D.map((r, t) => [
        edit ? s[t - 1] || '∅' : ['—', '2/3', '3/5', '5/9'][t],
        ...r.map((v) => (v < 0 ? '·' : v)),
      ]),
    ],
    selected: i,
    column: j + 1,
  })
  add(1, '初始化', '先填入边界条件', view())
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const w = [2, 3, 5][i - 1],
        v = [3, 5, 9][i - 1]
      D[i][j] = edit
        ? Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + Number(s[i - 1] !== p[j - 1]))
        : Math.max(D[i - 1][j], j >= w ? D[i][j - w] + v : 0)
      add(
        edit ? 4 : 7,
        '递推',
        (edit ? s.slice(0, i) + ' → ' + p.slice(0, j) : '前 ' + i + ' 类物品，容量 ' + j) +
          '，当前最优值 ' +
          D[i][j],
        view(i, j),
      )
    }
  add(lesson.code.length, '完成', (edit ? '最少编辑次数为 ' : '最大价值为 ') + D[m][n], view(m, n))
  return lesson
}
export function huffman(weights: number[]) {
  const { add, lesson } = tape(
    '哈夫曼编码',
    'Huffman Coding',
    '每轮合并频率最低的两棵树。左边记作 0，右边记作 1，沿根到叶的路径读出无前缀冲突的编码。',
    'forest = leaves(weights)|while size > 1:|  a,b = two_minimum()|  push(parent(a,b))|read_codes(root)',
  )
  const a = weights.map((w, i) => ({
    w,
    t: {
      id: String.fromCharCode(65 + i),
      label: String.fromCharCode(65 + i) + ' ' + w,
      tone: 'ok',
    } as TreeNode,
  }))
  const codes: string[] = []
  function view(hot = false) {
    const diagram = layout(a.length === 1 ? a[0].t : { id: 'root', label: '', children: a.map((x) => x.t) })
    diagram.nodes = diagram.nodes.filter((p) => p.id !== 'root')
    diagram.links = diagram.links.filter((l) => l.a !== 'root')
    if (hot)
      diagram.nodes.forEach((p) => {
        if (a.slice(0, 2).some((x) => x.t.id === p.id)) p.tone = 'hot'
      })
    return {
      diagram,
      rows: [
        row(codes.length ? '编码' : '权重', codes.length ? codes : a.map((x) => x.w), hot ? [0, 1] : []),
      ],
    }
  }
  add(1, '准备', '将每种字符视为一棵树', view())
  while (a.length > 1) {
    a.sort((x, y) => x.w - y.w)
    add(3, '选取', '取权重最小的 ' + a[0].w + ' 和 ' + a[1].w, view(true))
    const [x, y] = a.splice(0, 2),
      w = x.w + y.w
    a.push({
      w,
      t: {
        id: x.t.id + y.t.id,
        label: '' + w,
        children: [
          { ...x.t, edge: '0' },
          { ...y.t, edge: '1' },
        ],
      },
    })
    add(4, '合并', '生成权重为 ' + w + ' 的父节点', view())
  }
  function read(t: TreeNode, bits = '') {
    if (t.children) t.children.forEach((c, i) => read(c, bits + i))
    else {
      codes.push(t.id + ' ' + bits)
      add(5, '编码', t.id + ' 的编码为 ' + bits, view())
    }
  }
  read(a[0].t)
  return lesson
}
export function activity(alt: boolean) {
  const { add, lesson } = tape(
    '活动选择',
    'Interval Scheduling',
    '将活动按结束时间升序排列。若下一个活动不早于上个已选活动的结束时间开始，就接受它。',
    'sort_by_finish()|end = 0|for a in activities:|  if a.start >= end:|    choose(a); end = a.finish|return chosen',
  )
  const a = alt
    ? [
        [1, 2],
        [2, 4],
        [0, 5],
        [5, 6],
        [6, 8],
        [8, 10],
      ]
    : [
        [1, 4],
        [3, 5],
        [0, 6],
        [5, 7],
        [3, 9],
        [8, 11],
        [11, 12],
      ]
  const picked: string[] = []
  const view = (i = -1) => ({
    table: [
      ['活动', ...seq(12)],
      ...a.map(([s, e], j) => [
        String.fromCharCode(65 + j),
        ...seq(12).map((t) =>
          t >= s && t < e ? (picked.includes(String.fromCharCode(65 + j)) ? '●' : '━') : '',
        ),
      ]),
    ],
    selected: i,
    rows: [row('已选择', picked)],
  })
  let end = 0
  add(1, '准备', '按结束时刻从早到晚查看活动', view())
  a.forEach(([s, e], i) => {
    const ok = s >= end,
      name = String.fromCharCode(65 + i)
    if (ok) {
      end = e
      picked.push(name)
    }
    add(
      ok ? 5 : 4,
      ok ? '选择' : '冲突',
      name + ' 占用 [' + s + ', ' + e + ')，' + (ok ? '可以安排' : '与已选活动重叠'),
      view(i),
    )
  })
  add(6, '完成', '最多安排 ' + picked.length + ' 场活动', view())
  return lesson
}
export function recursive(hanoi: boolean, n: number) {
  const { add, lesson } = tape(
    hanoi ? '汉诺塔' : '递归调用栈',
    hanoi ? 'Hanoi' : 'Factorial',
    hanoi
      ? '先把上面的盘子移到辅助柱，再把最大的盘子移到目标柱，最后将辅助柱上的盘子递归搬回。'
      : '用阶乘展示递归。每次调用保留当前参数，等到最深层返回，再从栈顶向下逐层相乘。',
    hanoi
      ? 'def move(n,a,b,c):|  if n == 0: return|  move(n-1,a,c,b)|  move_one(a,c)|  move(n-1,b,a,c)'
      : 'def fact(n):|  if n == 1: return 1|  return n * fact(n-1)',
  )
  const rods = [seq(n).map((i) => n - i), [], []],
    stack: string[] = []
  let count = 0
  const view = () =>
    ({
      rods: hanoi ? rods : undefined,
      rows: [row('调用栈', stack, [stack.length - 1], [], hanoi ? '' : 'stack')],
      stats: [[hanoi ? '移动次数' : '返回值', count || '—']],
    }) as Panel
  add(0, '准备', hanoi ? '将 ' + n + ' 个圆盘从 A 移至 C' : '计算 ' + n + ' 的阶乘', view())
  function go(m: number, a = 0, b = 1, c = 2) {
    if (!m) return
    stack.push(hanoi ? m + '盘 ' + 'ABC'[a] + '→' + 'ABC'[c] : 'fact(' + m + ')')
    if (hanoi) {
      go(m - 1, a, c, b)
      rods[c].push(rods[a].pop()!)
      count++
      add(4, '移动', '圆盘 ' + m + ' 从 ' + 'ABC'[a] + ' 移至 ' + 'ABC'[c], view())
      go(m - 1, b, a, c)
    } else {
      add(1, '入栈', '调用 fact(' + m + ')', view())
      if (m > 1) go(m - 1)
      count = m === 1 ? 1 : m * count
      add(m === 1 ? 2 : 3, '返回', 'fact(' + m + ') 返回 ' + count, view())
    }
    stack.pop()
  }
  go(n)
  add(0, '完成', hanoi ? '共移动 ' + count + ' 次' : n + '! = ' + count, view())
  return lesson
}
