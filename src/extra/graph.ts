import { tape, row, seq, letter, connect, graph, type Panel } from './core.ts'
export function network(k: number, alt: boolean) {
  const { add, lesson } = tape(
    ['Floyd 全源最短路', 'Bellman-Ford', '拓扑排序', '最大流'][k],
    ['Floyd–Warshall', 'Single Source', 'Kahn', 'Edmonds–Karp'][k],
    [
      '逐一允许中间顶点，尝试通过它缩短每一对顶点的距离。表格中的行表示起点，列表示终点，∞ 表示不可达。',
      '从 A 出发反复松弛有向边，最多五轮。如果此后还有可达边能继续缩短距离，就存在可达负环。',
      '每次取出一个入度为 0 的顶点，移除它的出边。若队列为空仍有顶点未输出，图中存在有向环。',
      '从 A 到 F 在残量图中用广度优先搜索寻找增广路，按最小剩余容量增加流量。边上显示流量与容量，反向边可撤回之前的流。',
    ][k],
    [
      'D = initial_distances()|for k in vertices:|  for i,j in pairs:|    via = D[i,k]+D[k,j]|    D[i,j] = min(D[i,j], via)|return D',
      'd[A] = 0|repeat n-1 times:|  for u,v,w in edges:|    if d[u]+w < d[v]:|      d[v] = d[u]+w|if relaxable(): report_cycle()|return d',
      'Q = sources()|while Q:|  u = Q.pop_front()|  output(u)|  for v in adj[u]:|    deg[v] -= 1|    if deg[v] == 0: Q.push(v)|check_count()',
      'flow = 0|while path = bfs(residual):|  delta = min_capacity(path)|  for u,v in path:|    update_residual(u,v,delta)|  flow += delta|return flow',
    ][k],
  )
  const edges = [
    [0, 1, 7],
    [0, 2, 4],
    [1, 2, 3],
    [1, 3, 5],
    [2, 3, 2],
    [2, 4, 4],
    [3, 4, 2],
    [3, 5, 4],
    [4, 5, 6],
  ]
  if (k === 1) {
    edges[2][2] = -4
    if (alt) edges.push([4, 1, -4])
  } else if (k === 2 && alt) edges.push([4, 1, 1])
  else if (alt) edges.forEach((e, i) => (e[2] = ((i * 3 + 7) % 9) + 1))
  const V = seq(6),
    labels = V.map(letter),
    flow = edges.map(() => 0)
  const matrix = () => V.map(() => V.map(() => 0))
  function view(active: number[] = [], hot = -1, ok: number[] = []) {
    const d = graph()
    ;[
      [43, 147],
      [242, 34],
      [242, 242],
      [474, 34],
      [474, 242],
      [675, 147],
    ].forEach(([x, y], i) =>
      d.nodes.push({
        id: '' + i,
        x,
        y,
        label: letter(i),
        tone: i === hot ? 'hot' : ok.includes(i) ? 'ok' : '',
      }),
    )
    edges.forEach(([u, v, w], i) =>
      connect(
        d,
        '' + u,
        '' + v,
        k === 2 ? '' : k === 3 ? flow[i] + '/' + w : '' + w,
        active.includes(i) ? 'hot' : flow[i] || ok.includes(u) ? 'ok' : '',
        true,
      ),
    )
    return d
  }
  const fmt = (n: number) => (Number.isFinite(n) ? n : '∞')
  if (k === 0) {
    const D = V.map((i) => V.map((j) => (i === j ? 0 : Infinity)))
    edges.forEach(([u, v, w]) => (D[u][v] = w))
    const panel = (mid = -1, selected = -1) => ({
      diagram: view([], mid),
      table: [['→', ...labels], ...D.map((r, i) => [letter(i), ...r.map(fmt)])],
      selected,
    })
    add(1, '初始化', '设置有向边的权重与对角线', panel())
    for (const m of V) {
      add(2, '中转', '尝试经过 ' + letter(m), panel(m))
      for (const i of V)
        for (const j of V)
          if (D[i][m] + D[m][j] < D[i][j]) {
            D[i][j] = D[i][m] + D[m][j]
            add(
              5,
              '缩短',
              letter(i) + ' 经 ' + letter(m) + ' 到 ' + letter(j) + '，距离更新为 ' + D[i][j],
              panel(m, i),
            )
          }
    }
    add(6, '完成', 'A 到 F 的最短距离为 ' + D[0][5], panel())
  } else if (k === 1) {
    const d = V.map((i) => (i ? Infinity : 0))
    const panel = (e = -1) => ({
      diagram: view([e]),
      rows: [
        row(
          '从 A 出发',
          labels.map((s, i) => s + ' ' + fmt(d[i])),
          [edges[e]?.[1]],
        ),
      ],
    })
    add(1, '起点', '从顶点 A 出发，其他顶点的距离为 ∞', panel())
    for (let t = 1; t <= 5; t++) {
      let change = false
      edges.forEach(([u, v, w], i) => {
        if (d[u] + w < d[v]) {
          change = true
          d[v] = d[u] + w
          add(
            5,
            '松弛',
            '第 ' + t + ' 轮，经过 ' + letter(u) + ' 到 ' + letter(v) + ' 的距离为 ' + d[v],
            panel(i),
          )
        }
      })
      if (!change) break
    }
    const e = edges.findIndex(([u, v, w]) => d[u] + w < d[v])
    add(
      e < 0 ? 7 : 6,
      e < 0 ? '完成' : '负环',
      e < 0 ? '最短距离已收敛' : '仍可松弛，存在从 A 可达的负环，表中距离不是最终解',
      panel(e),
    )
  } else if (k === 2) {
    const deg = V.map((i) => edges.filter((e) => e[1] === i).length),
      q = V.filter((i) => !deg[i]),
      done: number[] = []
    const panel = (u = -1) => ({
      diagram: view([], u, done),
      rows: [
        row(
          '入度',
          labels.map((v, i) => v + ' ' + deg[i]),
        ),
        row('就绪', q.map(letter)),
        row('输出', done.map(letter)),
      ],
    })
    add(1, '准备', '把入度为零的顶点加入队列', panel())
    while (q.length) {
      const u = q.shift()!
      done.push(u)
      add(4, '输出', '输出 ' + letter(u), panel(u))
      for (const [a, b] of edges)
        if (a === u) {
          if (--deg[b] === 0) q.push(b)
          add(6, '移除边', letter(b) + ' 的入度变为 ' + deg[b], panel(b))
        }
    }
    add(
      8,
      done.length === 6 ? '完成' : '有环',
      done.length === 6 ? '拓扑序为 ' + done.map(letter).join(' → ') : '剩余顶点形成依赖环，无法完成排序',
      panel(),
    )
  } else {
    const r = matrix()
    let total = 0
    edges.forEach(([a, b, w]) => (r[a][b] = w))
    const panel = (hot: number[] = []) =>
      ({
        diagram: view(hot),
        stats: [
          ['源点', 'A'],
          ['汇点', 'F'],
          ['流量', total],
        ],
      }) as Panel
    add(1, '准备', '初始流量为 0，寻找第一条增广路', panel())
    while (true) {
      const prev = V.map(() => -1),
        q = [0]
      prev[0] = 0
      while (q.length) {
        const u = q.shift()!
        for (const v of V)
          if (r[u][v] && prev[v] < 0) {
            prev[v] = u
            q.push(v)
          }
      }
      if (prev[5] < 0) break
      const path = [5],
        hot: number[] = []
      let delta = Infinity
      for (let v = 5; v; v = prev[v]) {
        const u = prev[v]
        delta = Math.min(delta, r[u][v])
        path.unshift(u)
        hot.push(edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u)))
      }
      add(3, '增广', path.map(letter).join(' → ') + '，瓶颈容量 ' + delta, panel(hot))
      for (let v = 5; v; v = prev[v]) {
        r[prev[v]][v] -= delta
        r[v][prev[v]] += delta
      }
      edges.forEach(([a, b, w], i) => (flow[i] = w - r[a][b]))
      total += delta
      add(6, '更新', '累计流量 ' + total, panel())
    }
    add(7, '完成', '残量图中不再有增广路，最大流为 ' + total, panel())
  }
  return lesson
}
