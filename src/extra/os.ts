import { row, tape, seq, sum, graph, connect, type Band } from './core.ts'

export const groupsOS = [
  ['进程调度', '先来先服务', '短作业优先', '最短剩余时间', '时间片轮转', '优先级调度', '多级反馈队列'],
  ['页面置换', 'FIFO', 'LRU', 'OPT', 'CLOCK'],
  ['内存分配', '首次适应', '最佳适应', '最坏适应'],
  ['磁盘调度', '磁盘 FCFS', 'SSTF', 'SCAN', 'C-SCAN'],
  ['资源与同步', '银行家算法', '生产者与消费者', '哲学家进餐'],
] as const

export function cpu(k: number, durations: number[], q: number) {
  const names = ['FCFS', 'SJF', 'SRTF', 'RR', 'Priority', 'MLFQ']
  const policy = [
    '按到达顺序执行，每个进程运行到结束。',
    '每次从已到达的进程中选运行时间最短的一个，运行至结束。',
    '每个时刻重新比较剩余时间。新进程更短时，可以抢占 CPU。',
    '使用先进先出队列。时间片用完仍未结束的进程排到队尾，先处理同一时刻的新到达。',
    '数值越小优先级越高。进程开始后运行至结束，同优先级按到达先后执行。',
    '三层队列的时间片逐层加倍。新任务从最高层开始，高层抢占低层，耗尽配额则降级，最低层轮转。',
  ]
  const select = [
    'front(ready)',
    'min(ready, burst)',
    'min(ready, remaining)',
    'front(ready)',
    'min(ready, priority)',
    'first_nonempty(Q)',
  ][k]
  const { add, lesson } = tape(
    groupsOS[0][k + 1],
    names[k],
    policy[k] + ' 示例按编号依次到达。',
    'while unfinished:|  enqueue_arrivals(t)|  p = ' +
      select +
      '|  run(p, 1); t += 1|  if finished: record(t)|  if quota_used: requeue(p)|return averages',
  )
  const a = durations.map((burst, i) => ({
    name: 'P' + (i + 1),
    arrival: i,
    burst,
    rem: burst,
    priority: [3, 1, 4, 2, 1, 2][i % 6],
    level: 0,
    used: 0,
    finish: 0,
  }))
  type Job = (typeof a)[number]
  const ready: Job[] = [],
    band: Band[] = []
  let t = 0,
    ptr = 0
  let active: Job | undefined
  const panel = () => ({
    band,
    rows: [
      row(
        '就绪队列',
        ready.map((p) => p.name + (k === 5 ? '·Q' + p.level : '')),
      ),
    ],
    table: [
      ['进程', '到达', '服务', k === 5 ? '层级' : '优先级', '剩余', '完成'],
      ...a.map((p) => [
        p.name,
        p.arrival,
        p.burst,
        k === 5 ? 'Q' + p.level : p.priority,
        p.rem,
        p.finish || '—',
      ]),
    ],
    selected: active ? a.indexOf(active) : -1,
    stats: [
      ['时刻', t],
      ['已完成', a.filter((p) => p.finish).length],
      ['CPU', active?.name || '空闲'],
    ] as [string, string | number][],
  })
  const enqueue = () => {
    while (ptr < a.length && a[ptr].arrival <= t) ready.push(a[ptr++])
  }
  enqueue()
  add(0, '准备', '进程从时刻 0 起每隔 1 个单位到达，观察 CPU 如何选择进程', panel())
  while (ptr < a.length || active || ready.length) {
    enqueue()
    if (k === 2 && active) {
      ready.push(active)
      active = undefined
    }
    if (k === 5 && active && ready.some((p) => p.level < active!.level)) {
      ready.unshift(active)
      active = undefined
    }
    if (k === 1 || k === 2 || k === 4 || k === 5) {
      const score = (p: Job) => (k === 5 ? p.level : k === 4 ? p.priority : p.rem)
      ready.sort((p, b) => score(p) - score(b) || (k === 5 ? 0 : p.arrival - b.arrival))
    }
    if (!active) active = ready.shift()!
    const p: Job = active
    if (!t || band.at(-1)?.name !== p.name || !p.used)
      add(3, '调度', '选择 ' + p.name + '，剩余运行时间 ' + p.rem, panel())
    const prev = band.at(-1)
    if (prev && prev.name === p.name) prev.size++
    else band.push({ name: p.name, size: 1, tone: String(a.indexOf(p)) })
    p.rem--
    p.used++
    t++
    enqueue()
    if (!p.rem) {
      p.finish = t
      add(5, '完成', p.name + ' 执行结束，周转时间 ' + (t - p.arrival), panel())
      active = undefined
    } else if ((k === 3 || k === 5) && p.used >= q * 2 ** p.level) {
      p.used = 0
      if (k === 5) p.level = Math.min(p.level + 1, 2)
      ready.push(p)
      active = undefined
      add(
        6,
        '轮转',
        p.name + ' 用完时间片，排入' + (k === 5 ? ' Q' + p.level : '就绪队列') + ' 队尾',
        panel(),
      )
    } else add(4, '执行', p.name + ' 占用 CPU，剩余 ' + p.rem + ' 个时间单位', panel())
  }
  const turn = sum(a.map((p) => p.finish - p.arrival))
  add(
    7,
    '完成',
    '平均周转时间 ' +
      (turn / a.length).toFixed(2) +
      '，平均等待时间 ' +
      ((turn - sum(durations)) / a.length).toFixed(2),
    panel(),
  )
  return lesson
}

export function pages(k: number, refs: number[], n: number) {
  const name = groupsOS[1][k + 1]
  const { add, lesson } = tape(
    name + ' 页面置换',
    name,
    [
      '按页面装入的先后顺序淘汰。命中时装入时间不变。',
      '淘汰最长时间没有被访问的页面。每次命中都刷新访问时间。',
      '已知完整访问序列时，淘汰下次使用时间最远的页面。之后不再访问记为 ∞。',
      '命中时置访问位为 1。缺页时指针逐格检查，遇到 1 清零并前进，遇到 0 就替换。',
    ][k],
    'for page in requests:|  if hit: refresh(page)|  else: faults += 1|    slot = ' +
      ['oldest()', 'least_recent()', 'farthest_future()', 'scan_and_clear()'][k] +
      '|    load(slot, page)|return faults',
  )
  const slots = Array<number>(n).fill(-1),
    stamp = slots.slice(),
    bits = slots.map(() => 0)
  let faults = 0,
    hand = 0
  const result: string[] = []
  function view(i: number, s = -1) {
    return {
      rows: [
        row('访问序列', refs, [i]),
        row('命中记录', result),
        row(
          '物理页框',
          slots.map((v) => (v === -1 ? '—' : v)),
          [s],
        ),
        row(
          ['装入时刻', '访问时刻', '下次访问', '访问位'][k],
          slots.map((v, j) => {
            if (v === -1 || (k === 2 && i < 0)) return '—'
            const next = refs.indexOf(v, i + 1)
            return k === 3 ? bits[j] : k === 2 ? (next < 0 ? '∞' : next + 1) : stamp[j]
          }),
          k === 3 ? [hand] : [s],
        ),
      ],
      stats: [
        ['缺页', faults],
        ['命中', result.length - result.filter((r) => r === '缺').length],
        ['已访问', result.length],
      ] as [string, number][],
    }
  }
  add(0, '准备', '物理内存有 ' + n + ' 个页框，从空内存开始', view(-1))
  refs.forEach((v, i) => {
    let s = slots.indexOf(v)
    if (s >= 0) {
      if (k === 1) stamp[s] = i + 1
      bits[s] = 1
      result.push('中')
      add(2, '命中', '页 ' + v + ' 已在页框 ' + s, view(i, s))
      return
    }
    faults++
    add(3, '缺页', '访问页 ' + v + '，需要装入内存', view(i))
    s = slots.indexOf(-1)
    if (k === 3) {
      while (bits[hand]) {
        bits[hand] = 0
        add(4, '第二次机会', '清除页框 ' + hand + ' 的访问位，继续扫描', view(i, hand))
        hand = (hand + 1) % n
      }
      s = hand
      hand = (hand + 1) % n
    } else if (s === -1) {
      if (k === 2) {
        const next = slots.map((p) => (refs.indexOf(p, i + 1) < 0 ? Infinity : refs.indexOf(p, i + 1)))
        s = next.indexOf(Math.max(...next))
      } else s = stamp.indexOf(Math.min(...stamp))
    }
    const old = slots[s]
    slots[s] = v
    stamp[s] = i + 1
    bits[s] = 1
    result.push('缺')
    add(
      5,
      '装入',
      (old === -1 ? '使用空页框' : '淘汰页 ' + old) + '，将页 ' + v + ' 装入页框 ' + s,
      view(i, s),
    )
  })
  add(
    6,
    '完成',
    '缺页 ' + faults + ' 次，缺页率 ' + ((faults * 100) / refs.length).toFixed(1) + '%',
    view(-1),
  )
  return lesson
}

export function memory(k: number, requests: number[]) {
  const { add, lesson } = tape(
    groupsOS[2][k + 1],
    ['First Fit', 'Best Fit', 'Worst Fit'][k],
    '空闲分区按地址顺序排列，色带下方为累计容量（KB），省略分区之间的占用区。每次找出' +
      ['首个能容纳请求', '能容纳请求且剩余最少', '容量最大且能容纳请求'][k] +
      '的分区，从开头划出请求大小，余下部分可继续使用。',
    'for job in requests:|  for hole in free_blocks:|    if fits: update_choice()|  if none: skip(job)|  else: split(choice, job)|return free_blocks',
  )
  const free = [100, 500, 200, 300, 600],
    alloc: Band[][] = free.map(() => []),
    record: string[] = []
  const view = (i: number, j = -1) => ({
    rows: [row('请求 KB', requests, [i]), row('目标分区', record), row('剩余 KB', free, [j])],
    band: free
      .flatMap((s, t) => [...alloc[t], { name: '区' + (t + 1), size: s, tone: j === t ? '1' : 'free' }])
      .filter((v) => v.size),
    stats: [
      ['空闲总量', sum(free)],
      ['最大空闲块', Math.max(...free)],
    ] as [string, number][],
  })
  add(0, '准备', '五个独立空闲分区，按顺序处理内存请求', view(-1))
  requests.forEach((v, i) => {
    let pick = -1
    for (const j of seq(free.length)) {
      const fits = free[j] >= v
      if (fits && (pick === -1 || (k === 1 ? free[j] < free[pick] : free[j] > free[pick]))) pick = j
      add(
        fits ? 3 : 2,
        '检查',
        '区 ' +
          (j + 1) +
          ' 剩余 ' +
          free[j] +
          ' KB，' +
          (fits ? '能满足' : '不足以满足') +
          ' ' +
          v +
          ' KB 请求',
        view(i, j),
      )
      if (k === 0 && fits) break
    }
    if (pick < 0) {
      record.push('失败')
      add(4, '跳过', '没有足够大的连续分区', view(i))
      return
    }
    free[pick] -= v
    alloc[pick].push({ name: 'J' + (i + 1), size: v, tone: String(i % 6) })
    record.push('区' + (pick + 1))
    add(5, '分配', '分给 J' + (i + 1) + ' 共 ' + v + ' KB', view(i, pick))
  })
  add(
    6,
    '完成',
    '成功分配 ' + record.filter((v) => v !== '失败').length + ' 个请求，剩余 ' + sum(free) + ' KB',
    view(-1),
  )
  return lesson
}

export function disk(k: number, requests: number[], head: number) {
  const { add, lesson } = tape(
    groupsOS[3][k + 1],
    'Disk Scheduling',
    [
      '磁头按请求到达顺序移动，不重新安排访问次序。',
      '每次寻找离当前位置最近的待访问磁道。距离相同时先服务更早到达的请求。',
      '先向大磁道号移动。若仍有较小请求，到达 199 后折返。最后一个请求完成即停止。',
      '只在增大方向服务。到达 199 后直接回到 0，跳转距离也计入总移动量。',
    ][k],
    'pos = head|while pending:|  dest = ' +
      ['first()', 'nearest(pos)', 'next_scan(pos)', 'next_cscan(pos)'][k] +
      '|  total += abs(dest-pos)|  pos = dest; serve()|return total',
  )
  let pos = head,
    total = 0
  const plot = [head],
    pending = [...requests],
    served: number[] = []
  const view = () => ({
    plot,
    rows: [row('待访问', pending), row('已服务', served)],
    stats: [
      ['磁头位置', pos],
      ['累计移动', total],
      ['完成', served.length],
    ] as [string, number][],
  })
  add(0, '准备', '磁道范围 0–199，初始位置 ' + pos, view())
  function move(to: number, serve = true) {
    const d = Math.abs(to - pos)
    pos = to
    total += d
    plot.push(to)
    if (serve) {
      pending.splice(pending.indexOf(to), 1)
      served.push(to)
    }
    add(serve ? 5 : 4, serve ? '服务' : '边界', '移动 ' + d + ' 条磁道，到达 ' + to, view())
  }
  if (k < 2)
    while (pending.length) {
      move(k ? pending.reduce((u, v) => (Math.abs(pos - v) < Math.abs(pos - u) ? v : u)) : pending[0])
    }
  else {
    const ordered = [...requests].sort((a, b) => a - b)
    for (const v of ordered.filter((v) => v >= head)) move(v)
    const left = ordered.filter((v) => v < head)
    if (left.length) {
      if (pos !== 199) move(199, false)
      if (k === 3) move(0, false)
      for (const v of k === 2 ? left.reverse() : left) move(v)
    }
  }
  add(6, '完成', '磁头共移动 ' + total + ' 条磁道，平均每次 ' + (total / requests.length).toFixed(1), view())
  return lesson
}
export function bank(safe: boolean) {
  const { add, lesson } = tape(
    '银行家算法',
    'Safety Check',
    '比较每个进程尚需的三种资源与当前可用量。若能满足，就模拟它运行完成后释放已分配资源。没有安全序列表示不安全，不能据此断定已死锁。',
    'work = available|while unfinished:|  if need[p] <= work:|    work += allocation[p]|    finish(p)|  if no_progress: return unsafe|return safe',
  )
  const allot = [
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2],
    [2, 1, 1],
    [0, 0, 2],
  ]
  const need = [
    [7, 4, 3],
    [1, 2, 2],
    [6, 0, 0],
    [0, 1, 1],
    [4, 3, 1],
  ]
  const work = safe ? [3, 3, 2] : [0, 0, 0],
    finished: number[] = []
  const view = (p = -1) => ({
    table: [
      ['进程', '已分配', '最大需求', '尚需', '状态'],
      ...need.map((a, i) => [
        'P' + i,
        allot[i].join(' '),
        a.map((v, j) => v + allot[i][j]).join(' '),
        a.join(' '),
        finished.includes(i) ? '完成' : '等待',
      ]),
    ],
    selected: p,
    rows: [
      row('可用 A/B/C', work),
      row(
        '安全序列',
        finished.map((i) => 'P' + i),
      ),
    ],
  })
  add(1, '准备', '按 A、B、C 顺序逐项比较资源向量', view())
  while (finished.length < 5) {
    const old = finished.length
    for (const i of seq(5)) {
      if (finished.includes(i)) continue
      const fits = need[i].every((v, j) => v <= work[j])
      add(3, '检查', 'P' + i + (fits ? ' 所需资源均可满足' : ' 仍需等待资源'), view(i))
      if (!fits) continue
      allot[i].forEach((v, j) => (work[j] += v))
      finished.push(i)
      add(5, '释放', 'P' + i + ' 完成，归还 ' + allot[i].join('、'), view(i))
    }
    if (old === finished.length) break
  }
  const ok = finished.length === 5
  add(
    ok ? 7 : 6,
    ok ? '安全' : '不安全',
    ok ? '存在安全序列，所有进程均可完成' : '剩余进程均无法推进，不存在安全序列',
    view(),
  )
  return lesson
}
export function producer(req: number[], n: number) {
  const { add, lesson } = tape(
    '生产者与消费者',
    'Bounded Buffer',
    '用互斥锁保护环形缓冲区。生产与消费分别申请空槽和产品信号量。本例使用非阻塞尝试，条件不满足则放弃本次操作。',
    'for task in events:|  if !try_wait(token): skip|  lock(mutex)|  put_or_get(); unlock()|  signal(other)|return buffer',
  )
  const buf = Array<string>(n).fill('—')
  let p = 0,
    c = 0,
    count = 0,
    num = 0
  const view = (i: number, lock = 0) => ({
    rows: [
      row(
        '请求',
        req.map((v) => (v ? '产' : '消')),
        [i],
      ),
      row('缓冲区', buf, [req[i] ? p : c]),
      row('写 / 读指针', [p, c]),
    ],
    stats: [
      ['空槽', n - count - (req[i] && lock ? 1 : 0)],
      ['产品', count - (!req[i] && lock ? 1 : 0)],
      ['互斥量', 1 - lock],
    ] as [string, number][],
  })
  add(0, '准备', '缓冲区容量为 ' + n + '，读写指针均从 0 开始', view(-1))
  req.forEach((v, i) => {
    if (v ? count === n : count === 0) {
      add(2, '等待', v ? '缓冲区满，本次不生产' : '缓冲区空，本次不消费', view(i))
      return
    }
    add(3, '加锁', v ? '已申请空槽并获得互斥锁' : '已申请产品并获得互斥锁', view(i, 1))
    const msg = v ? '写入产品 ' + (num + 1) : '取出产品 ' + buf[c]
    if (v) {
      buf[p] = String(++num)
      p = (p + 1) % n
      count++
    } else {
      buf[c] = '—'
      c = (c + 1) % n
      count--
    }
    add(5, '释放', msg + '，释放互斥锁并通知另一方', view(i))
  })
  add(6, '完成', '缓冲区剩余 ' + count + ' 件产品', view(-1))
  return lesson
}
export function diners(safe: boolean) {
  const { add, lesson } = tape(
    '哲学家进餐',
    'Dining Philosophers',
    safe
      ? '演示一种安全调度。按编号从小到大获取两把叉子，用餐后归还，避免循环等待。'
      : '五人按同一方向同时拿起左叉，随后都在等待邻座的叉子。切换样例可看按资源编号取叉的方案。',
    'for each philosopher:|  acquire(first)|  acquire(second)|  eat()|  release_both()|detect_cycle()',
  )
  const owner = seq(5).map(() => -1),
    states = seq(5).map(() => '思考')
  const view = () => {
    const diagram = graph()
    seq(10).forEach((i) => {
      const a = (Math.PI * i) / 5 - Math.PI / 2,
        j = Math.floor(i / 2),
        fork = i % 2 === 1
      diagram.nodes.push({
        id: '' + i,
        x: 360 + 208 * Math.cos(a),
        y: 140 + 111 * Math.sin(a),
        label: (fork ? '叉' : 'P') + j,
        tone: fork
          ? owner[j] < 0
            ? ''
            : 'hot'
          : states[j] === '进餐'
            ? 'ok'
            : states[j] === '等待'
              ? 'red'
              : 'base',
      })
      if (fork && owner[j] >= 0) connect(diagram, '' + i, '' + owner[j] * 2, '', 'hot')
    })
    return { diagram, rows: [row('P0–P4', states)] }
  }
  add(0, '准备', '每位哲学家需要身边的两把叉子', view())
  function take(i: number, f: number, line: number) {
    owner[f] = i
    states[i] = '持叉'
    add(line, '取叉', 'P' + i + ' 拿起叉 ' + f, view())
  }
  if (safe)
    for (const i of [0, 2, 4, 1, 3]) {
      const j = (i + 4) % 5
      take(i, Math.min(i, j), 2)
      take(i, Math.max(i, j), 3)
      states[i] = '进餐'
      add(4, '进餐', 'P' + i + ' 正在进餐', view())
      states[i] = '完成'
      owner[i] = owner[j] = -1
      add(5, '归还', 'P' + i + ' 归还两把叉子', view())
    }
  else {
    seq(5).forEach((i) => take(i, i, 2))
    seq(5).forEach((i) => {
      states[i] = '等待'
      add(3, '等待', 'P' + i + ' 等待 P' + ((i + 4) % 5) + ' 手中的叉子', view())
    })
  }
  add(6, safe ? '完成' : '死锁', safe ? '五人均已完成进餐' : '五人相互等待形成环，无法继续', view())
  return lesson
}
