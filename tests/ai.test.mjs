import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, topics } from '../src/extra/ai.ts'
const cases = [
  [1, 3, 5, 7],
  [2, 3],
  [14, 18, 24, 32],
  ...[3, 4, 5, 6, 7].map(() => [1, 4, 8]),
  [0],
  [0],
  [0],
  [1, 4, 9],
  [0],
  [0],
  [0],
  [0],
  [2, 3, 4, 5],
  [0],
  [1, 3, 5, 6],
  [50, 75, 90, 95],
]
const run = (id, alt = false, v = cases[id][1] ?? 0) => generate(Object.keys(topics)[id >> 2], id % 4, alt, v)
const end = (...args) => run(...args).frames.at(-1)
test('人工智能全部选项能稳定重放、伪代码行号有效', () => {
  for (const [id, levels] of cases.entries())
    for (const alt of [false, true])
      for (const v of levels) {
        const l = run(id, alt, v)
        assert.deepEqual(l, run(id, alt, v))
        assert.ok(l.frames.length > 1)
        for (const f of l.frames) assert.ok(f.line >= 0 && f.line <= l.code.length && f.message, l.title)
      }
})
test('近邻、聚类、回归、神经网络和梯度下降', () => {
  assert.match(end(0).message, /第 1 类$/)
  const c = end(1)
  c.centers.forEach((p, i) => {
    const pts = c.points.filter((_, j) => c.colors[j] === i)
    p.forEach((v, d) => assert.equal(v, pts.reduce((a, b) => a + b[d], 0) / pts.length))
  })
  assert.deepEqual(end(2).colors, [0, 0, 0, 0, 1, 1, 1, 1, -2, -2])
  for (const i of [3, 4, 5, 6])
    for (const alt of [true, false]) {
      const frames = run(i, alt).frames
      assert.ok(frames.at(-1).stats[2][1] < frames[0].stats[2][1], frames[0].message)
    }
  assert.ok(Math.abs(end(7).points[0][0] - 5) < 0.01)
})
test('剪枝不影响最优值，比较局部峰和固定种子的退火路径', () => {
  for (const alt of [false, true])
    assert.equal(end(8, alt).diagram.nodes[0].label, end(9, alt).diagram.nodes[0].label)
  assert.equal(end(9).stats[0][1], 5)
  assert.equal(end(10).points[0][1], 6)
  assert.equal(end(11).points[0][1], 9)
})
test('视觉算子首窗和边缘响应', () => {
  assert.equal(end(12).out[0][0], 1.333)
  assert.equal(end(13).out[0][0], 2)
  assert.equal(end(14).out[0][0], 1.5)
  assert.deepEqual(end(15).out[0], [0, 28, 28, 0])
})
test('BPE 保留文本，掩码严格屏蔽未来，归一化后采样', () => {
  const b = run(16).frames
  assert.equal(b[0].rows[0].items.join(''), b.at(-1).rows[0].items.join(''))
  for (const alt of [false, true])
    end(17, alt).heat.forEach((r, i) => {
      assert.ok(Math.abs(r.reduce((x, y) => x + y, 0) - 1) < 1e-10)
      assert.ok(r.slice(i + 1).every((v) => (alt ? v > 0 : v === 0)))
    })
  for (const id of [18, 19])
    for (const level of cases[id]) {
      const p = end(id, false, level).rows[1].items
      assert.ok(Math.abs(p.reduce((x, y) => x + y, 0) - 100) < 0.01)
      assert.equal(p.filter(Boolean).length, id === 18 ? level : [2, 3, 5, 5][cases[id].indexOf(level)])
    }
})
