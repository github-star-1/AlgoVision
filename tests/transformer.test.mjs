import test from 'node:test'
import assert from 'node:assert/strict'
import { position, attention, embed, trace, norm, vocab } from '../src/extra/transformer.ts'
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9)
test('正余弦位置编码与词嵌入逐元素相加', () => {
  assert.deepEqual(position(1)[0], [0, 1, 0, 1, 0, 1, 0, 1])
  close(position(1, 5)[0][2], Math.sin(0.5))
  for (const start of [0, 5, 50]) {
    const { frames } = trace(0, 0, start),
      p = position(4, start)
    frames
      .at(-1)
      .matrices[0].forEach((r, i) => r.forEach((v, j) => close(v, frames[0].matrices[0][i][j] + p[i][j])))
  }
})
test('双头缩放、因果掩码和拼接，前缀不读取未来', () => {
  const x = embed(['我', '喜欢', '机器', '学习']),
    a = attention(x, x, true)
  a.heads.forEach((h, n) => {
    h.a.forEach((r, i) => {
      close(
        r.reduce((v, w) => v + w),
        1,
      )
      assert.ok(r.slice(i + 1).every((v) => v === 0))
      close(
        h.scores[i][0],
        a.q[i].slice(4 * n, 4 * n + 4).reduce((s, v, j) => s + v * a.k[0][4 * n + j], 0) / 2,
      )
      assert.deepEqual(h.z[i], a.concat[i].slice(n * 4, n * 4 + 4))
    })
  })
  assert.deepEqual(a.out.slice(0, 2), attention(x.slice(0, 2), x.slice(0, 2), true).out)
  assert.notDeepEqual(a.heads[0].a, a.heads[1].a)
  norm(x).forEach((r) =>
    close(
      r.reduce((a, b) => a + b),
      0,
    ),
  )
})
test('温度改变概率，贪心选择和 EOS 保持一致', () => {
  for (const s of [0, 1]) {
    const peaks = []
    for (const temp of [0.5, 1, 2]) {
      const { frames } = trace(2, s, temp)
      assert.deepEqual(frames, trace(2, s, temp).frames)
      const picks = frames.filter((f) => f.tag === '贪心选择')
      peaks.push(Math.max(...picks[2].values))
      picks.forEach((f, i) => {
        close(
          f.values.reduce((a, b) => a + b),
          1,
        )
        assert.equal(f.values[f.chosen], Math.max(...f.values))
        assert.equal(f.tokens.length, i + 1)
      })
      assert.equal(vocab[picks.at(-1).chosen], 'EOS')
      assert.deepEqual(frames.at(-1).tokens, [
        'BOS',
        ...(s ? 'I like to learn algorithms' : 'I like machine learning').split(' '),
      ])
    }
    assert.ok(peaks[0] > peaks[1] && peaks[1] > peaks[2])
  }
})
test('完整架构经过所有子层，交叉注意力匹配目标长度，两层模型与逐词动画一致', () => {
  for (const sample of [0, 1])
    for (const layers of [1, 2]) {
      const { frames, code } = trace(3, sample, layers)
      assert.equal(new Set(frames.map((f) => f.stage)).size, 15)
      assert.ok(frames.every((f) => f.line > 0 && f.line <= code.length))
      const cross = frames.filter((f) => f.stage === 8)
      assert.equal(cross.length, layers * frames.at(-1).tokens.length)
      assert.ok(cross.every((f) => f.matrices[0].length === f.tokens.length))
      const gen = trace(2, sample, 1).frames
      assert.deepEqual(frames.at(-1).tokens, gen.at(-1).tokens)
      const distributions = (a) => a.filter((f) => f.stage === 13).map((f) => f.values)
      if (layers === 2) assert.deepEqual(distributions(frames), distributions(gen))
    }
})
