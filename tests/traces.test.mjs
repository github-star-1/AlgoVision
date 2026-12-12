import assert from 'node:assert/strict'
import test from 'node:test'
import { code, trace } from '../src/sorting/traces.ts'

const algorithms = ['bubble', 'selection', 'insertion', 'quick', 'merge', 'heap']
const stable = new Set(['bubble', 'insertion', 'merge'])
const sample = [6, -2, 4, 6, 0, 1, -2, 4]
const itemsOf = values => values.map((value, id) => ({ id, value }))

// 穷举四个元素、三种取值的全部输入，覆盖相等元素在不同位置的组合。
const smallInputs = Array.from({ length: 3 ** 4 }, (_, n) =>
  Array.from({ length: 4 }, (_, i) => Math.floor(n / 3 ** i) % 3 - 1)
)
const cases = [
  [], [7], [2, 1], [4, 4, 4], [-4, -1, 0, 2, 3], [9, 7, 5, 3, 1],
  sample, [7, 2, 3, 8, 6, 1, 5, 4, 0], ...smallInputs,
]

function checkFrames(id, frames, sorted) {
  const validIndex = i => Number.isInteger(i) && i >= 0 && i < sorted.length
  let comparisons = 0, swaps = 0, writes = 0
  for (const [step, frame] of frames.entries()) {
    const { items, active, fixed, pivot, range, kind, line } = frame
    const label = `${id} 第 ${step} 帧 (${kind})`
    assert.equal(items.length, sorted.length, label)
    assert.equal(new Set(items.map(item => item.id)).size, items.length, label)
    assert.ok(active.every(validIndex) && fixed.every(validIndex), label)
    for (const i of fixed) assert.equal(items[i].value, sorted[i].value, label)
    if (pivot !== undefined) assert.ok(validIndex(pivot), label)
    if (range) assert.ok(range.every(validIndex) && range[0] <= range[1], label)
    assert.ok(frame.message.trim(), label)
    if (line !== 0 || (kind !== 'start' && kind !== 'done')) {
      assert.ok(code[id][line - 1]?.trim(), label)
    }

    if (kind === 'compare') comparisons++
    if (kind === 'write') writes++
    if (kind === 'swap') {
      swaps++
      writes += 2
      const [a, b] = active
      assert.equal(active.length, 2, label)
      assert.notEqual(a, b, label)
      const expected = [...frames[step - 1].items]
      const tmp = expected[a]
      expected[a] = expected[b]
      expected[b] = tmp
      assert.deepEqual(items, expected, label)
    } else if (step > 0 && kind !== 'write') {
      assert.deepEqual(items, frames[step - 1].items, label)
    }
    assert.equal(frame.comparisons, comparisons, label)
    assert.equal(frame.swaps, swaps, label)
    assert.equal(frame.writes, writes, label)
  }
}

for (const id of algorithms) {
  test(`${id}：边界输入、重复值、升序结果与逐帧不变量`, () => {
    for (const values of cases) {
      const input = Object.freeze([...values])
      const frames = trace(id, input)
      const expected = itemsOf(values).sort((a, b) => a.value - b.value)
      assert.equal(frames[0].kind, 'start')
      assert.deepEqual(frames[0].items, itemsOf(values))
      const last = frames.at(-1)
      assert.equal(last.kind, 'done')
      assert.deepEqual(last.items.map(x => x.value), expected.map(x => x.value))
      if (stable.has(id)) assert.deepEqual(last.items, expected)
      if (values.length > 1) assert.ok(last.comparisons > 0)
      checkFrames(id, frames, expected)
    }
  })

  test(`${id}：重放相同输入时逐帧一致，切换数据不污染已有快照`, () => {
    const frames = trace(id, sample)
    const replay = structuredClone(frames)
    trace(id, [3, 2, 1])
    assert.deepEqual(frames, replay)
    assert.deepEqual(trace(id, sample), replay)
  })
}

test('冒泡排序：有序数组在一轮后停止，逆序数组的每对元素交换一次', () => {
  const sorted = trace('bubble', [1, 2, 3, 4, 5]).at(-1)
  assert.equal(sorted.comparisons, 4)
  assert.equal(sorted.swaps, 0)
  const reversed = trace('bubble', [5, 4, 3, 2, 1]).at(-1)
  assert.equal(reversed.comparisons, 10)
  assert.equal(reversed.swaps, 10)
})
