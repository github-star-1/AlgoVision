export type Matrix = number[][]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const dot = (x: number[], y: number[]) => x.reduce((s, a, i) => s + a * y[i], 0)
const transpose = (m: Matrix) => m[0].map((_, i) => m.map((r) => r[i]))
const mm = (a: Matrix, b: Matrix) => {
  const cols = transpose(b)
  return a.map((r) => cols.map((c) => dot(r, c)))
}
const plus = (a: Matrix, b: Matrix) => a.map((r, i) => r.map((x, j) => x + b[i][j]))
const soft = (x: number[]) => {
  const a = x.map((v) => Math.exp(v - Math.max(...x)))
  const s = a.reduce((a, b) => a + b)
  return a.map((v) => v / s)
}
function weights(seed: number, n = 8, m = 8) {
  let state = seed * 7919
  return range(n).map(() =>
    range(m).map(() => {
      state = (state * 16807) % 2147483647
      return (state / 2147483647 - 0.5) * 2 * Math.sqrt(2 / n)
    }),
  )
}
export const inputs = ['我 喜欢 机器 学习', '我 喜欢 学习 算法']
export const vocab = ['I', 'like', 'machine', 'learning', 'algorithms', 'to', 'learn', 'EOS']
const lexicon = ['我', '喜欢', '机器', '学习', '算法', 'BOS', ...vocab]
const embeddings = weights(45, lexicon.length).map((r) => r.map((x) => 3 * x))
export const embed = (words: string[]) => words.map((w) => embeddings[lexicon.indexOf(w)])
export const position = (n: number, start = 0) =>
  range(n).map((i) =>
    range(8).map((j) => (j % 2 ? Math.cos : Math.sin)((start + i) / 10000 ** ((2 * Math.floor(j / 2)) / 8))),
  )
const encode = (words: string[]) => plus(embed(words), position(words.length))
export function attention(x: Matrix, memory = x, masked = false, seed = 1) {
  const [q, k, v] = [x, memory, memory].map((m, i) => mm(m, weights(seed + i)))
  const heads = [0, 4].map((offset) => {
    const split = (a: Matrix) => a.map((r) => r.slice(offset, offset + 4))
    const scores = mm(split(q), transpose(split(k))).map((row, i) =>
      row.map((s, j) => (masked && j > i ? -Infinity : s / 2)),
    )
    const a = scores.map(soft)
    return { scores, a, z: mm(a, split(v)) }
  })
  const concat = x.map((_, i) => heads[0].z[i].concat(heads[1].z[i]))
  return { heads, concat, out: mm(concat, weights(seed + 3)), q, k, v }
}
export function norm(x: Matrix) {
  return x.map((r) => {
    const center = r.reduce((a, b) => a + b) / 8,
      delta = r.map((v) => v - center)
    return delta.map((v) => v / Math.sqrt(dot(delta, delta) / 8 + 1e-5))
  })
}
function stack(words: string[], depth: number, memory?: Matrix) {
  let h = encode(words)
  const states = [h]
  for (let i = 0; i < depth; i++) {
    const seed = 1 + 20 * i + (memory ? 100 : 0)
    const residual = (y: Matrix) => {
      states.push(y)
      h = norm(plus(h, y))
      states.push(h)
    }
    residual(attention(h, h, !!memory, seed).out)
    if (memory) residual(attention(h, memory, false, seed + 4).out)
    const hidden = mm(h, weights(seed + 8, 8, 16)).map((r) => r.map((x) => Math.max(0, x)))
    residual(mm(hidden, weights(seed + 9, 16, 8)))
  }
  return { states, h }
}
// 仅拟合读出层。使用固定前缀的交叉熵梯度学习线性权重和偏置。
const targets = [
  ['I', 'like', 'machine', 'learning', 'EOS'],
  ['I', 'like', 'to', 'learn', 'algorithms', 'EOS'],
]
const features = (r: number[]) => [1, ...r]
function fit(depth: number) {
  const X: Matrix = [],
    Y: Matrix = []
  inputs.forEach((s, i) => {
    const { h } = stack(s.split(' '), depth)
    targets[i].forEach((word, t) => {
      const r = stack(['BOS', ...targets[i].slice(0, t)], depth, h).h.at(-1)!
      X.push(features(r))
      Y.push(vocab.map((v) => (v === word ? 1 : 0)))
    })
  })
  const cols = vocab.map(() => range(9).map(() => 0))
  for (let epoch = 0; epoch < 160; epoch++) {
    X.forEach((x, i) => {
      const p = soft(cols.map((w) => dot(w, x)))
      cols.forEach((w, j) => {
        for (let c = 0; c < x.length; c++) w[c] += 0.08 * (Y[i][j] - p[j]) * x[c]
      })
    })
  }
  return transpose(cols)
}
const cache = new Map<number, Matrix>()
export const names = ['位置编码', '多头注意力', 'Token 生成全过程', 'Transformer 架构']
export const stages = [
  '源词嵌入 + 位置',
  '多头自注意力',
  '残差 + 层归一化',
  '前馈网络',
  '残差 + 层归一化',
  '目标嵌入 + 位置',
  '掩码自注意力',
  '残差 + 层归一化',
  '交叉注意力',
  '残差 + 层归一化',
  '前馈网络',
  '残差 + 层归一化',
  '输出映射',
  'Softmax',
  '追加 / 停止',
]
export type Snapshot = {
  line: number
  tag: string
  message: string
  stage: number
  layer: number
  source: string[]
  tokens: string[]
  matrices?: Matrix[]
  labels?: string[]
  row?: number
  values?: number[]
  chosen?: number
}
export function trace(mode: number, sample: number, option: number) {
  const source = inputs[sample].split(' '),
    tokens = ['BOS']
  const frames: Snapshot[] = []
  let layer = 1
  const add = (line: number, stage: number, tag: string, message: string, extra: Partial<Snapshot> = {}) =>
    frames.push(structuredClone({ line, stage, tag, message, layer, source, tokens, ...extra }))
  const finish = (english: string, detail: string, script: string) => ({
    title: names[mode],
    english,
    detail,
    code: script.split('|'),
    frames,
  })
  if (!mode) {
    const x = embed(source),
      pe = position(4, option),
      sum = plus(x, pe)
    add(1, 0, '嵌入', '查表得到每个词的 8 维向量', { matrices: [x], labels: ['词嵌入 E'] })
    source.forEach((w, i) => {
      const partial = pe.map((r, j) => r.map((v, c) => (j > i || (j === i && c % 2) ? NaN : v)))
      add(2, 0, '正弦', w + ' 的位置为 ' + (option + i) + '，偶数维使用正弦', {
        matrices: [partial],
        labels: ['位置编码 PE'],
        row: i,
      })
      partial[i] = pe[i]
      add(3, 0, '余弦', '奇数维使用同频率的余弦', { matrices: [partial], labels: ['位置编码 PE'], row: i })
    })
    add(4, 0, '相加', '逐元素相加，序列长度和维度都保持不变', {
      matrices: [sum],
      labels: ['模型输入 E + PE'],
    })
    return finish(
      'Sinusoidal',
      '位置从 0 开始。第 2i 和 2i+1 维共用角度 pos / 10000^(2i/8)。改变起始位置即可比较同一词的编码。',
      'E = lookup(ids)|PE[pos,2i] = sin(angle)|PE[pos,2i+1] = cos(angle)|X = E + PE',
    )
  }
  if (mode === 1) {
    const x = encode(source),
      a = attention(x, x, !!option)
    add(1, 1, '投影', '输入乘以三组权重，得到查询、键和值', { matrices: [a.q], labels: ['查询 Q'] })
    for (const [name, m] of [
      ['键 K', a.k],
      ['值 V', a.v],
    ] as const)
      add(1, 1, '投影', name + ' 的前后四列分属两个头', { matrices: [m], labels: [name] })
    const show = (key: 'scores' | 'a' | 'z', row?: number) => ({
      matrices: a.heads.map((h) => h[key]),
      labels: ['头 1', '头 2'],
      row,
    })
    add(
      2,
      1,
      '分头',
      '按列拆成两个 4 维头，分别计算 QKᵀ / √4' + (option ? '，屏蔽未来位置' : ''),
      show('scores'),
    )
    source.forEach((w, i) =>
      add(3, 1, '归一化', '比较两个头中“' + w + '”对各词分配的权重，每行总和为 1', show('a', i)),
    )
    add(4, 1, '聚合', '两个头分别使用各自的权重对 V 加权求和', show('z'))
    add(5, 1, '拼接', '沿特征维拼接两个头的输出', { matrices: [a.concat], labels: ['Concat · 4 + 4 维'] })
    add(6, 1, '输出', '乘以输出矩阵 Wᴼ，将两个头的信息混合', {
      matrices: [a.out],
      labels: ['多头注意力输出'],
    })
    return finish(
      'Multi-Head Attention',
      '每行对应一个查询词。两个头使用不同的投影。双向模式与架构中第一层编码器的注意力计算相同。',
      'Q,K,V = project(X)|S = split(Q) @ split(K)ᵀ / 2|A = softmax(mask_if_needed(S))|H = A @ split(V)|Z = concat(H1,H2)|return Z @ Wᴼ',
    )
  }
  const arch = mode === 3,
    depth = arch ? option : 2,
    temp = arch ? 1 : option
  const src = stack(source, depth)
  if (!cache.has(depth)) cache.set(depth, fit(depth))
  const comment = [
    '源词向量叠加位置编码',
    '每个源词读取所有源位置',
    '加回子层输入，再按行标准化',
    '逐位置执行 8 → 16 → 8 的两次线性变换，中间使用 ReLU',
    '输出传到下一层，最后一层作为解码器的记忆',
    '从 BOS 和已生成的前缀构造目标输入',
    '只能关注当前及之前的目标位置',
    '保留目标输入的残差信息',
    '查询来自解码器，键和值来自编码器末层',
    '融合源序列信息后进行残差相加与归一化',
    '相同的前馈网络应用于每个位置',
    '将最后一个位置的表示送往输出层',
  ]
  function visit(states: Matrix[], base: number, width: number) {
    states.forEach((matrix, t) => {
      const s = base + (t === 0 ? 0 : 1 + ((t - 1) % width))
      layer = t === 0 ? 1 : 1 + Math.floor((t - 1) / width)
      add(s + 1, s, stages[s], s === 11 && layer < depth ? '输出传到下一层解码器' : comment[s], {
        matrices: [matrix],
      })
    })
  }
  if (arch) visit(src.states, 0, 4)
  else {
    add(1, 0, '分词', '按教学词表切分输入，得到 ' + source.length + ' 个词元')
    add(2, 0, '编号', '查询词表编号，再查找对应的词向量', { values: source.map((w) => lexicon.indexOf(w)) })
    add(3, 1, '编码', '叠加位置编码并经过两层编码器，保存源序列表示', { matrices: [src.h] })
  }
  for (let t = 0; t < 8; t++) {
    const d = stack(tokens, depth, src.h)
    if (arch) visit(d.states, 5, 6)
    else {
      add(4, 5, '前缀', '第 ' + (t + 1) + ' 轮，将当前前缀嵌入并加入位置编码')
      add(5, 8, '解码', '掩码自注意力读取前缀，交叉注意力读取源序列', { matrices: [d.h] })
    }
    const logits = mm([features(d.h.at(-1)!)], cache.get(depth)!)[0],
      p = soft(logits.map((z) => z / temp))
    const chosen = p.indexOf(Math.max(...p)),
      word = vocab[chosen]
    add(arch ? 13 : 6, 12, '打分', '取最后一个位置，通过教学读出层得到词表分数', { values: logits })
    add(arch ? 14 : 7, 13, '概率', '温度 ' + temp + '，归一化得到下一个词的概率', { values: p })
    add(
      arch ? 15 : 8,
      14,
      '贪心选择',
      '选择最高概率词元 ' + word + '，概率 ' + (p[chosen] * 100).toFixed(1) + '%',
      { values: p, chosen },
    )
    if (word === 'EOS') {
      add(arch ? 15 : 9, 14, '停止', '读到 EOS，译文为 ' + tokens.slice(1).join(' '), { chosen })
      break
    }
    tokens.push(word)
    add(arch ? 15 : 10, 14, '追加', '将 ' + word + ' 追加到前缀，下一轮重新解码', { chosen })
    if (t === 7) add(arch ? 15 : 11, 14, '停止', '到达 8 个词元的长度上限')
  }
  return arch
    ? finish(
        'Encoder–Decoder',
        '经典编码器—解码器结构的缩小版。每层采用后归一化，残差连接绕过各子层。固定隐藏层，仅用两句样例拟合输出映射。',
        'x = embed(src) + PE|a = MHA(x,x,x)|x = norm(x+a)|z = FFN(x)|memory = x = norm(x+z)|y = embed(prefix) + PE|a = causal_MHA(y,y,y)|y = norm(y+a)|a = MHA(y,memory,memory)|y = norm(y+a)|z = FFN(y)|y = norm(y+z)|logits = linear(y[-1])|p = softmax(logits)|emit_or_stop(argmax(p))',
      )
    : finish(
        'Autoregressive Decoding',
        '从 BOS 开始，每轮只取最后位置的预测。温度改变概率分布，贪心选择的排序保持不变。教学模型只拟合两条示例。',
        'words = tokenize(source)|ids = lookup(words)|memory = encoder(ids)|while length < limit:|  h = decoder(prefix,memory)|  logits = readout(h[-1])|  p = softmax(logits/T)|  next = argmax(p)|  if next == EOS: break|  prefix.append(next)|return prefix',
      )
}
