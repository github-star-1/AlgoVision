import { row, seq, letter, sum, graph, connect, type Panel } from './core.ts'
export const topics = {
  ai0: ['机器学习', 'K 近邻', 'K-Means', 'DBSCAN', '线性回归'],
  ai1: ['神经网络与优化', '感知机', '逻辑回归', '反向传播', '梯度下降'],
  ai2: ['智能搜索', '极大极小', 'α-β 剪枝', '爬山法', '模拟退火'],
  ai3: ['计算机视觉', '卷积', '最大池化', '平均池化', 'Sobel 边缘检测'],
  ai4: ['语言模型', 'BPE 分词', '自注意力', 'Top-K 采样', 'Top-P 采样'],
} as const
export type Group = keyof typeof topics
type XY = number[]
export type Frame = Panel & {
  message: string
  line: number
  tag: string
  points?: XY[]
  colors?: number[]
  centers?: XY[]
  links?: number[]
  focus?: number
  radius?: number
  curve?: XY[]
  pixels?: number[][]
  out?: number[][]
  window?: number[]
  heat?: number[][]
}
const round = (x: number) => +x.toFixed(3)
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
const mean = (xs: number[]) => sum(xs) / xs.length
const softmax = (xs: number[]) => {
  const e = xs.map((x) => Math.exp(x - Math.max(...xs)))
  return e.map((x) => x / sum(e))
}
const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1])
export function generate(group: Group, k: number, alt: boolean, level: number) {
  const title = topics[group][k + 1]
  const frames: Frame[] = []
  function add(line: number, tag: string, message: string, panel: Omit<Frame, 'line' | 'tag' | 'message'>) {
    frames.push(structuredClone({ ...panel, line, tag, message }))
  }
  function done(english: string, detail: string, code: string) {
    return { title, english, detail, code: code.split('|'), frames }
  }
  const points = [
    [1, 2],
    [2, 3],
    [1.6, 1],
    [3, 2],
    [6, 7],
    [7, 6],
    [8, 7],
    [7, 8],
    [5, 3],
    [2, 8],
  ]
  const ids = seq(points.length)
  if (group === 'ai0' && k < 3) {
    const colors = ids.map((i) => (k === 0 ? +(i >= 4 && i !== 9) : -1))
    const centers =
      k === 0 ? [alt ? [6, 4] : [4, 3]] : k === 1 ? [points[0], points[3], points[6]].slice(0, level) : []
    const view = (focus = -1, links: number[] = []) => ({
      points,
      colors,
      centers,
      focus,
      links,
      rows: [
        row('样本', ids.map(letter), [focus], links),
        row(
          '类别',
          colors.map((c) => (c === -2 ? '噪声' : c < 0 ? '·' : c + 1)),
          [focus],
        ),
      ],
    })
    if (k === 0) {
      const d = points.map((p) => dist(p, centers[0])),
        order = [...ids].sort((a, b) => d[a] - d[b])
      const near: number[] = []
      add(1, '查询', '十字为待分类点，比较它与各样本的欧氏距离', view())
      for (const i of order.slice(0, level)) {
        near.push(i)
        add(2, '近邻', letter(i) + ' 距离为 ' + round(d[i]) + '，加入投票', view(i, near))
      }
      const votes = sum(near.map((i) => colors[i]))
      add(
        3,
        '投票',
        '第 1 类 ' +
          (level - votes) +
          ' 票，第 2 类 ' +
          votes +
          ' 票，预测为第 ' +
          (votes * 2 > level ? 2 : 1) +
          ' 类',
        view(-1, near),
      )
      return done(
        'KNN',
        '按欧氏距离选最近的奇数个样本，多数票决定类别。等距按字母顺序选取。',
        'd = distances(query, X)|neighbors = argsort(d)[:k]|return majority(labels[neighbors])',
      )
    }
    if (k === 1) {
      if (alt) centers.splice(0, level, ...[points[9], points[5], points[2]].slice(0, level))
      add(1, '初始化', '十字标出初始质心', view())
      for (let t = 1; t <= 30; t++) {
        let changed = false
        for (const i of ids) {
          const ds = centers.map((c) => dist(c, points[i])),
            j = ds.indexOf(Math.min(...ds))
          if (colors[i] !== j) {
            changed = true
            colors[i] = j
            add(2, '分配', letter(i) + ' 最接近质心 ' + (j + 1), view(i))
          }
        }
        if (!changed) break
        centers.forEach((c, j) => {
          const members = points.filter((_, i) => colors[i] === j)
          centers[j] = members.length ? [0, 1].map((h) => mean(members.map((p) => p[h]))) : c
        })
        add(3, '更新', '第 ' + t + ' 轮，移动质心至各簇均值', view())
      }
      add(
        4,
        '收敛',
        '分组不再变化，簇内平方和为 ' + round(sum(points.map((p, i) => dist(p, centers[colors[i]]) ** 2))),
        view(),
      )
      return done(
        'K-Means',
        '先分配最近的质心，再用各簇的均值更新质心。切换初始点观察局部解。',
        'C = seeds(k)|assign_to_nearest(C)|C = cluster_means()|repeat until labels unchanged',
      )
    }
    const eps = level / 10,
      min = alt ? 4 : 3,
      seen = new Set<number>()
    let cluster = -1
    const around = (i: number) => ids.filter((j) => dist(points[i], points[j]) <= eps)
    add(1, '准备', '半径 ' + eps + '，核心点邻域至少含 ' + min + ' 点（含自身）', view())
    for (const i of ids) {
      if (seen.has(i)) continue
      const q = new Set([i])
      for (const j of q) {
        if (!seen.has(j)) {
          seen.add(j)
          const ns = around(j)
          add(2, '邻域', letter(j) + ' 的邻域含 ' + ns.length + ' 点', { ...view(j, ns), radius: eps })
          if (ns.length >= min) {
            if (j === i) cluster++
            ns.forEach((v) => q.add(v))
          } else if (j === i) {
            colors[j] = -2
            add(3, '噪声', letter(j) + ' 暂标为噪声', view(j))
            continue
          }
        }
        if (colors[j] < 0) {
          colors[j] = cluster
          add(4, '扩展', letter(j) + ' 加入簇 ' + (cluster + 1), view(j))
        }
      }
    }
    add(
      5,
      '完成',
      '得到 ' + (cluster + 1) + ' 个簇，噪声点 ' + colors.filter((c) => c === -2).length + ' 个',
      view(),
    )
    return done(
      'DBSCAN',
      '圆圈表示邻域。核心点继续扩展，边界点只加入簇，暂定噪声也可能成为边界点。',
      'for p in unvisited:|  N = radius_query(p)|  if small(N): mark_noise(p)|  else: expand_cluster(N)|return labels',
    )
  }
  if (group === 'ai0' || (group === 'ai1' && k < 2)) {
    const regression = group === 'ai0',
      per = !regression && k === 0,
      rate = level / 10
    const pts = seq(9).map((i) => [
      i + 1,
      regression
        ? (alt ? 9 - i * 0.8 : 1 + i * 0.8) + [0.4, -0.5, 0.2][i % 3]
        : +(i >= (alt ? 3 : 5)) * 8 + 1,
    ])
    const x = pts.map((p) => (p[0] - 5) / 4),
      y = pts.map((p) => (regression ? p[1] : +(p[1] > 5)))
    let w = 0,
      b = regression ? 5 : 0
    const predict = (v: number) => (regression ? w * v + b : per ? +(w * v + b >= 0) : sigmoid(w * v + b))
    const view = (focus = -1) => {
      const pred = x.map(predict)
      const loss = mean(
        pred.map((v, i) =>
          regression ? (v - y[i]) ** 2 : per ? +(v !== y[i]) : -Math.log(y[i] ? v : 1 - v),
        ),
      )
      return {
        points: pts,
        colors: y.map((v) => (regression ? 0 : v)),
        focus,
        curve: seq(101).map((i) => [
          i / 10,
          (regression ? 0 : 1) + (regression ? 1 : 8) * predict((i / 10 - 5) / 4),
        ]),
        stats: [
          ['权重', round(w)],
          ['偏置', round(b)],
          [regression ? '均方误差' : per ? '错分率' : '交叉熵', round(loss)],
        ],
      } as Panel & { points: XY[]; curve: XY[] }
    }
    add(1, '初始化', '从水平预测线开始，学习率为 ' + rate, view())
    for (let t = 1; t <= 24; t++) {
      if (per) {
        let changed = false
        for (const i of seq(x.length)) {
          const delta = y[i] - predict(x[i])
          if (delta) {
            add(2, '错分', '样本 ' + letter(i) + ' 预测错误', view(i))
            w += rate * delta * x[i]
            b += rate * delta
            changed = true
            add(3, '纠正', '按误差修正权重和偏置', view(i))
          }
        }
        if (!changed) break
      } else {
        const e = x.map((v, i) => (predict(v) - y[i]) * (regression ? 2 : 1))
        const dw = mean(e.map((v, i) => v * x[i])),
          db = mean(e)
        add(2, '梯度', '权重梯度 ' + round(dw) + '，偏置梯度 ' + round(db), view())
        w -= rate * dw
        b -= rate * db
        add(3, '更新', '完成第 ' + t + ' 次批量更新', view())
      }
    }
    add(4, '完成', per ? '训练结束，检查错分率' : '完成 24 次更新，观察拟合曲线和损失', view())
    return done(
      regression ? 'Linear Regression' : per ? 'Perceptron' : 'Logistic Regression',
      '横坐标先按 (x−5)/4 缩放。' +
        (regression
          ? '通过均方误差梯度拟合直线。'
          : '纵轴上下两排表示标签 1 和 0。' +
            (per ? '阶跃函数分类，只在错分时更新。' : '用 Sigmoid 将线性输出转为概率，最小化交叉熵。')),
      per
        ? 'w,b = 0,0|for each mistake: d = y - pred|  w += η*d*x; b += η*d|stop when no mistakes'
        : 'initialize(w,b)|dw,db = grad(loss)|w,b = w-η*dw,b-η*db|return model',
    )
  }
  if (group === 'ai1' && k === 2) {
    let w = 0.6,
      v = -0.5
    const x = alt ? -0.8 : 1,
      target = alt ? 0 : 1
    for (let t = 0; t <= 12; t++) {
      const h = sigmoid(x * w),
        p = sigmoid(h * v),
        dv = (p - target) * h,
        dw = (p - target) * v * h * (1 - h) * x
      function view(i: number): Panel {
        const diagram = graph()
        ;['x ' + x, 'h ' + round(h), 'ŷ ' + round(p)].forEach((label, j) =>
          diagram.nodes.push({ id: '' + j, label, x: 105 + 255 * j, y: 140, tone: i === j ? 'hot' : 'base' }),
        )
        connect(diagram, '0', '1', 'w ' + round(w), '', true)
        connect(diagram, '1', '2', 'v ' + round(v), '', true)
        return {
          diagram,
          stats: [
            ['目标', target],
            ['轮次', t],
            ['交叉熵', round(-Math.log(target ? p : 1 - p))],
          ],
        }
      }
      add(1, t === 12 ? '完成' : '前向', '隐藏层与输出层依次使用 Sigmoid', view(2))
      if (t === 12) break
      add(2, '输出层', '输出权重梯度为 ' + round(dv), view(2))
      add(3, '隐藏层', '链式法则给出输入权重梯度 ' + round(dw), view(1))
      w -= (level / 10) * dw
      v -= (level / 10) * dv
      add(4, '更新', '同时更新两个权重，重新计算输出', {
        ...view(0),
        diagram: undefined,
        rows: [row('新权重', ['w ' + round(w), 'v ' + round(v)])],
        stats: undefined,
      })
    }
    return done(
      'Backpropagation',
      '单输入、单隐藏单元，无偏置。对二元交叉熵求导，用同一轮旧权重计算两个梯度。',
      'h = σ(wx); p = σ(vh)|dv = (p-y)h|dw = (p-y)v h(1-h)x|w -= η dw; v -= η dv',
    )
  }
  if (group === 'ai1' || (group === 'ai2' && k >= 2)) {
    const gd = group === 'ai1',
      anneal = !gd && k === 3
    const f = (x: number) => (gd ? (x - 5) ** 2 / 3 + 1 : [1, 3, 5, 6, 5, 4, 6, 8, 9, 6, 3][x])
    let x = alt ? 9 : 1,
      best = x,
      seed = 13
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const view = (t: number): Panel & { points: XY[]; curve: XY[] } => ({
      points: [[x, f(x)]],
      curve: seq(gd ? 101 : 11).map((i) => {
        const u = gd ? i / 10 : i
        return [u, f(u)]
      }),
      stats: [
        ['位置', round(x)],
        ['函数值', round(f(x))],
        anneal ? ['温度', round(level * 0.87 ** t)] : ['迭代', t],
      ],
    })
    add(1, '起点', gd ? '寻找曲线最低点' : '寻找曲线最高点', view(0))
    for (let t = 0; t < (anneal ? 36 : 20); t++) {
      if (gd) {
        const d = (2 * (x - 5)) / 3
        x -= (level / 10) * d
        add(2, '下降', '沿负梯度移动，更新前斜率 ' + round(d), view(t + 1))
        if (Math.abs(d) < 0.001) break
        continue
      }
      const neighbors = [x - 1, x + 1].filter((i) => i >= 0 && i <= 10)
      const next = anneal
        ? neighbors[Math.floor(rand() * neighbors.length)]
        : neighbors.sort((a, b) => f(b) - f(a))[0]
      const delta = f(next) - f(x)
      if (!anneal && delta <= 0) break
      const prob = anneal ? Math.min(1, Math.exp(delta / (level * 0.87 ** t))) : 1
      const accept = rand() < prob
      if (accept) x = next
      if (f(x) > f(best)) best = x
      add(accept ? 3 : 2, accept ? '接受' : '拒绝', '尝试位置 ' + next + '，接受概率 ' + round(prob), view(t))
    }
    if (!gd) x = best
    add(
      4,
      '完成',
      gd ? '当前参数为 ' + round(x) : '访问过的最高点位于 ' + best + '，高度 ' + f(best),
      view(anneal ? 36 : 20),
    )
    return done(
      gd ? 'Gradient Descent' : anneal ? 'Simulated Annealing' : 'Hill Climbing',
      gd
        ? '最小化 (x−5)²/3 + 1，学习率控制每一步移动幅度。'
        : anneal
          ? '随机尝试相邻位置，允许按概率下坡。每轮降温至 87%，固定随机种子 13 方便回放。'
          : '每次选择较高的邻居，没有更高的邻居就停止。试试另一侧的起点。',
      gd
        ? 'initialize x|x -= η * 2*(x-5)/3|repeat until small gradient|return x'
        : anneal
          ? 'T = T0|p = min(1, exp(Δ/T))|if random()<p: move(); track_best()|return best'
          : 'initialize x|j = best_neighbor(x)|if f(j)>f(x): x = j|else: return x',
    )
  }
  if (group === 'ai2') {
    const prune = k === 1,
      leaves = alt ? [2, 7, 6, 9, 5, 8, 1, 3] : [3, 5, 6, 9, 1, 2, 0, -1]
    const scores = Array<number | undefined>(15).fill(undefined),
      cut = new Set<number>()
    let visits = 0
    function view(hot: number): Panel {
      const diagram = graph()
      for (const i of seq(15)) {
        const d = Math.floor(Math.log2(i + 1)),
          x = ((i + 1.5 - 2 ** d) * 720) / 2 ** d
        diagram.nodes.push({
          id: '' + i,
          label: cut.has(i) ? '×' : String(scores[i] ?? (d === 3 ? leaves[i - 7] : d === 1 ? 'MIN' : 'MAX')),
          x,
          y: 30 + d * 73,
          tone: hot === i ? 'hot' : cut.has(i) ? 'red' : scores[i] != null ? 'ok' : 'base',
        })
        if (i) connect(diagram, '' + ((i - 1) >> 1), '' + i)
      }
      return {
        diagram,
        stats: [
          ['评估叶子', visits],
          ['剪去叶子', [...cut].filter((i) => i >= 7).length],
        ],
      }
    }
    function skip(i: number) {
      cut.add(i)
      if (i < 7) {
        skip(2 * i + 1)
        skip(2 * i + 2)
      }
    }
    function solve(i: number, max: boolean, a: number, b: number): number {
      if (i >= 7) {
        visits++
        scores[i] = leaves[i - 7]
        add(1, '评估', '叶子得分 ' + scores[i], view(i))
        return scores[i]!
      }
      let v = max ? -Infinity : Infinity
      for (const j of [2 * i + 1, 2 * i + 2]) {
        const s = solve(j, !max, a, b)
        v = max ? Math.max(v, s) : Math.min(v, s)
        scores[i] = v
        if (max) a = Math.max(a, v)
        else b = Math.min(b, v)
        add(
          3,
          '回传',
          (max ? 'MAX 取大' : 'MIN 取小') + '，当前值 ' + v + (prune ? '，α = ' + a + '，β = ' + b : ''),
          view(i),
        )
        if (prune && a >= b && j === 2 * i + 1) {
          skip(j + 1)
          add(4, '剪枝', 'α ≥ β，跳过剩余分支', view(i))
          break
        }
      }
      return v
    }
    add(0, '准备', '根节点求最大值，对手求最小值', view(0))
    const result = solve(0, true, -Infinity, Infinity)
    add(5, '完成', '根节点最优得分 ' + result + '，共评估 ' + visits + ' 个叶子', view(0))
    return done(
      prune ? 'Alpha–Beta' : 'Minimax',
      '在同一棵博弈树上从左向右搜索。' +
        (prune
          ? '当下界不小于上界，剩余分支无法改善祖先选择。'
          : '双方都按对自己最有利的方式选择，从叶节点向上回传。'),
      'if leaf: return score|for child in children:|  update_best(child) |' +
        (prune ? '  if α >= β: break' : '  continue') +
        '|return best',
    )
  }
  if (group === 'ai3') {
    const size = k === 1 || k === 2 ? 2 : 3,
      stride = size === 2 ? 2 : 1
    const pixels = seq(6).map((i) => seq(6).map((j) => (alt ? +(i >= j) * 9 : (j >= 3 ? 8 : 1) + (i % 2))))
    const kernel =
      k === 0
        ? [
            [1, 1, 1],
            [1, 1, 1],
            [1, 1, 1],
          ]
        : [
            [-1, 0, 1],
            [-2, 0, 2],
            [-1, 0, 1],
          ]
    const m = size === 2 ? 3 : 4,
      out = seq(m).map(() => [] as number[])
    add(1, '输入', '行优先扫描，不补边，步长 ' + stride, { pixels, out })
    for (const i of seq(m))
      for (const j of seq(m)) {
        const y = i * stride,
          x = j * stride,
          window = [y, x, size, i, j]
        const patch = pixels.slice(y, y + size).flatMap((r) => r.slice(x, x + size))
        const dot = (transpose: boolean) =>
          sum(
            patch.map(
              (v, t) => v * (transpose ? kernel[t % 3][Math.floor(t / 3)] : kernel[Math.floor(t / 3)][t % 3]),
            ),
          )
        const val = round(
          k === 0
            ? dot(false) / 9
            : k === 1
              ? Math.max(...patch)
              : k === 2
                ? mean(patch)
                : Math.hypot(dot(false), dot(true)),
        )
        add(2, '取窗', '读取第 ' + (y + 1) + ' 行、第 ' + (x + 1) + ' 列起的窗口', { pixels, out, window })
        out[i].push(val)
        add(
          3,
          '写入',
          (k === 3 ? 'Gx = ' + dot(false) + '，Gy = ' + dot(true) + '，梯度幅值' : '窗口结果') + '为 ' + val,
          { pixels, out, window },
        )
      }
    add(4, '完成', '得到 ' + m + ' × ' + m + ' 特征图', { pixels, out })
    return done(
      ['Convolution', 'Max Pooling', 'Average Pooling', 'Sobel'][k],
      [
        '3×3 均值卷积核，每个权重为 1/9。',
        '每个不重叠的 2×2 窗口保留最大值。',
        '每个不重叠的 2×2 窗口取算术平均。',
        '水平核为 [−1,0,1]、[−2,0,2]、[−1,0,1]，转置得到垂直核。亮度变化越快，幅值越高。',
      ][k],
      'for y,x in windows:|  patch = crop(image,y,x)|  out[i,j] = ' +
        ['sum(patch)/9', 'max(patch)', 'mean(patch)', 'hypot(Gx,Gy)'][k] +
        '|return out',
    )
  }
  if (k === 0) {
    let tokens = Array.from(alt ? '香蕉香蕉苹果香蕉苹果' : '低温低温高温低温高温')
    const merges: string[] = []
    const view = (active: number[] = []) => ({ rows: [row('词元', tokens, active), row('合并表', merges)] })
    add(1, '初始化', '从单个汉字开始', view())
    for (let t = 0; t < level; t++) {
      const pairs = tokens.slice(1).map((s, i) => tokens[i] + ' + ' + s)
      if (!pairs.length) break
      const count = (p: string) => pairs.filter((v) => v === p).length
      const best = pairs.reduce((a, b) => (count(a) >= count(b) ? a : b))
      const hot = seq(pairs.length)
        .filter((i) => pairs[i] === best)
        .flatMap((i) => [i, i + 1])
      add(2, '统计', best + ' 出现 ' + count(best) + ' 次，频次最高', view(hot))
      const next: string[] = []
      for (let i = 0; i < tokens.length; i++) {
        if (pairs[i] === best) {
          next.push(tokens[i] + tokens[i + 1])
          i++
        } else next.push(tokens[i])
      }
      tokens = next
      merges.push(best.replace(' + ', ''))
      add(3, '合并', '从左至右合并互不重叠的相邻词元', view())
    }
    add(4, '完成', '剩下 ' + tokens.length + ' 个词元', view())
    return done(
      'Byte Pair Encoding',
      '用汉字作为初始符号，演示 BPE 训练的频次合并规则。并列时选择最先出现的一对。',
      'tokens = characters(text)|pair = most_frequent_pair(tokens)|merge_non_overlapping(pair)|return vocabulary',
    )
  }
  if (k === 1) {
    const words = ['我', '喜欢', '机器', '学习'],
      vectors = [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
      ]
    const heat: number[][] = [],
      outputs: string[] = []
    const view = (i = -1) => ({
      selected: i,
      heat,
      rows: [
        row('词元', words, [i]),
        row(
          '输入',
          vectors.map((v) => v.join(',')),
          [i],
        ),
        row('输出', outputs, [i]),
      ],
    })
    add(1, '准备', '每个词使用二维向量，行是查询，列是键', view())
    vectors.forEach(([x, y], i) => {
      const scores = vectors.map(([a, b], j) => (!alt && j > i ? -Infinity : (a * x + b * y) / Math.sqrt(2)))
      add(2, '打分', words[i] + ' 与所有键做缩放点积', {
        ...view(i),
        stats: [['得分', scores.map((v) => (v === -Infinity ? '遮挡' : round(v))).join(' / ')]],
      })
      const weights = softmax(scores)
      heat.push(weights)
      add(3, '归一化', '颜色越深，注意力权重越大。每行权重之和为 1', view(i))
      outputs.push([0, 1].map((h) => round(sum(weights.map((w, j) => w * vectors[j][h])))).join(','))
      add(4, '聚合', '按权重加权求和，得到 ' + words[i] + ' 的新向量', view(i))
    })
    return done(
      'Self-Attention',
      '单头教学示例，Q、K、V 均为同一组手设向量。' +
        (alt ? '双向注意力可访问整个序列。' : '因果掩码屏蔽未来位置。'),
      'Q = K = V = X|scores = QKᵀ/√2' + (alt ? '' : ' + mask') + '|A = softmax(scores, axis=1)|return A @ V',
    )
  }
  const words = ['算法', '模型', '数学', '编程', '语言', '物理'],
    p = [0.34, 0.23, 0.18, 0.12, 0.08, 0.05],
    u = alt ? 0.82 : 0.31
  const keep: number[] = []
  const view = (good: number[] = []) => ({
    rows: [
      row('候选词', words, [], good),
      row(
        '概率 %',
        p.map((x) => round(x * 100)),
        [],
        good,
        'bar',
      ),
    ],
  })
  add(1, '排序', '示例上下文为“我喜欢学习”，候选词按手设概率降序排列', view())
  let total = 0
  for (const i of seq(p.length)) {
    keep.push(i)
    total += p[i]
    add(2, '保留', '累计保留概率 ' + round(total), view(keep))
    if (k === 2 ? keep.length >= level : total + 1e-10 >= level / 100) break
  }
  const probs = p.map((v, i) => (keep.includes(i) ? v / total : 0))
  const norm = (i = -1) => ({
    rows: [
      row('候选词', words, [i], keep),
      row(
        '新概率 %',
        probs.map((v) => round(v * 100)),
        [i],
        keep,
        'bar',
      ),
    ],
  })
  add(3, '归一化', '保留集合的概率重新缩放到总和为 1', norm())
  let acc = 0
  const pick = probs.findIndex((v) => (acc += v) > u)
  add(4, '抽样', '固定抽样值 ' + u + ' 落入“' + words[pick] + '”的累计概率区间', norm(pick))
  return done(
    k === 2 ? 'Top-K' : 'Nucleus Sampling',
    (k === 2 ? '只保留概率最高的 K 个词。' : '保留累计概率首次达到 P 的最短前缀。') +
      '使用固定抽样值对比策略。',
    'sort_by_probability()|' +
      (k === 2 ? 'keep first K' : 'keep until cumulative >= P') +
      '|p = normalize(kept)|return inverse_cdf(p,u)',
  )
}
