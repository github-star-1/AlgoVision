import test from 'node:test'
import assert from 'node:assert/strict'
import { menu, build, example } from '../src/extra/menu.ts'
import { sorting, trees, disjoint, heap, trie } from '../src/extra/structures.ts'
import { network } from '../src/extra/graph.ts'
import { match, matrixDP, huffman, recursive, lis, activity } from '../src/extra/other.ts'
import { cpu, pages, memory, disk, bank, producer, diners } from '../src/extra/os.ts'
const last = (l) => l.frames.at(-1)
const stat = (l, i = 0) => last(l).stats[i][1]
test('45 项 × 双样例的帧、伪代码行号与图端点', () => {
  let count = 0
  for (const [g, [, ...names]] of Object.entries(menu))
    names.forEach((name, k) => {
      count++
      for (const alt of [false, true]) {
        const { list, param, text } = example(g, k, alt)
        const { code, frames } = build(g, k, alt, list?.values || [], param?.value || 0, text || [])
        assert.ok(frames.length > 1, name)
        for (const f of frames) {
          assert.ok(f.line >= 0 && f.line <= code.length && f.message, name + ' ' + f.line)
          if (!f.diagram) continue
          const ids = new Set(f.diagram.nodes.map((n) => n.id))
          assert.equal(ids.size, f.diagram.nodes.length)
          for (const e of f.diagram.links) assert.ok(ids.has(e.a) && ids.has(e.b), name)
        }
      }
    })
  assert.equal(count, 45)
})
test('四种排序与原始快照', () => {
  for (let k = 0; k < 4; k++)
    for (const a of [
      [99, 2, 0, 19, 20, 2, 80],
      [0, 0, 0],
      [4, 3, 2, 1],
    ]) {
      const l = sorting(k, a)
      assert.deepEqual(l.frames[0].rows[0].items, a)
      assert.deepEqual(
        last(l).rows[0].items,
        a.toSorted((x, y) => x - y),
      )
    }
})
test('红黑树黑高、B 树有序性与 B+ 叶层', () => {
  for (const a of [
    [10, 20, 30, 15, 12, 40, 50, 35, 45],
    [9, 8, 7, 6, 5, 4, 3, 2, 1],
    [2, 2, 4, 7, 6, 1],
  ]) {
    const sorted = [...new Set(a)].sort((x, y) => x - y)
    for (const k of [1, 2, 3]) {
      const { links, nodes } = last(trees(k, a)).diagram
      const children = (n) =>
        links.filter((e) => e.a === n.id && !e.arrow).map((e) => nodes.find((m) => m.id === e.b))
      const root = nodes.find((n) => !links.some((e) => e.b === n.id))
      if (k === 1) {
        assert.equal(root.tone, 'black')
        function height(n) {
          if (!n) return 0
          const ch = children(n)
          if (n.tone === 'red') assert.ok(ch.every((c) => c.tone === 'black'))
          const h = height(ch[0])
          assert.equal(h, height(ch[1]))
          return h + Number(n.tone === 'black')
        }
        height(root)
      } else assert.equal(new Set(nodes.filter((n) => !children(n).length).map((n) => n.y)).size, 1)
      const keys = nodes
        .filter((n) => k !== 3 || !children(n).length)
        .flatMap((n) => n.label.split('·').map(Number))
      assert.deepEqual(
        keys.sort((x, y) => x - y),
        sorted,
      )
    }
  }
  assert.equal(new Set(last(disjoint(false)).rows[0].items).size, 1)
  assert.equal(last(trie(false)).diagram.nodes.filter((n) => n.tone === 'ok').length, 5)
  assert.match(last(heap([5, 9, 1], false)).message, /1$/)
})
test('最短路、负环、拓扑排序与最大流', () => {
  assert.equal(last(network(0, false)).table[1][6], 10)
  assert.equal(last(network(1, true)).tag, '负环')
  assert.equal(last(network(2, false)).rows[2].items.length, 6)
  assert.ok(last(network(2, true)).rows[2].items.length < 6)
  assert.match(last(network(3, false)).message, /10$/)
})
test('字符串匹配、动态规划、贪心与递归', () => {
  for (const s of ['AAAAAB', 'ABABABC', 'AB'])
    for (const p of ['AAAB', 'ABA', 'BC', 'BCD'])
      for (const k of [true, false]) {
        const i = s.indexOf(p)
        assert.equal(stat(match(k, s, p), 1), i < 0 ? '—' : i)
      }
  assert.equal(
    last(matrixDP(true, 'kitten', 'sitting', 0))
      .table.at(-1)
      .at(-1),
    3,
  )
  assert.equal(
    last(matrixDP(false, '', '', 10))
      .table.at(-1)
      .at(-1),
    18,
  )
  assert.match(last(lis([1, 2, 2, 4])).message, /3$/)
  const codes = last(huffman([5, 9, 12, 13, 16, 45])).rows[0].items.map((x) => x.split(' ')[1])
  codes.forEach((x, i) => assert.ok(codes.every((y, j) => i === j || !y.startsWith(x))))
  assert.equal(last(activity(false)).rows[0].items.length, 4)
  assert.equal(stat(recursive(false, 5)), 120)
  assert.equal(stat(recursive(true, 5)), 31)
})
test('六种调度保留每个进程的总运行时间，抢占及轮转次序', () => {
  const a = [8, 4, 2, 5]
  for (let k = 0; k < 6; k++) {
    const l = cpu(k, a, 2)
    a.forEach((v, i) =>
      assert.equal(
        last(l)
          .band.filter((b) => b.name === 'P' + (i + 1))
          .reduce((s, b) => s + b.size, 0),
        v,
      ),
    )
    assert.equal(stat(l), 19)
  }
  assert.deepEqual(
    last(cpu(2, a, 2))
      .table.slice(1)
      .map((r) => r.at(-1)),
    [19, 7, 4, 12],
  )
  assert.deepEqual(
    last(cpu(3, [3, 2, 1], 2)).band.map((b) => b.name),
    ['P1', 'P2', 'P3', 'P1'],
  )
})
test('Belady 异常、内存分配与磁头移动', () => {
  const r = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
  assert.equal(stat(pages(0, r, 3)), 9)
  assert.equal(stat(pages(0, r, 4)), 10)
  assert.deepEqual(
    [1, 2, 3].map((k) => stat(pages(k, r, 3))),
    [10, 7, 9],
  )
  assert.deepEqual(
    [0, 1, 2].map((k) => stat(memory(k, [212, 417, 112, 426]))),
    [959, 533, 959],
  )
  assert.deepEqual(
    [0, 1, 2, 3].map((k) => stat(disk(k, [98, 183, 37, 122, 14, 124, 65, 67], 53), 1)),
    [640, 236, 331, 382],
  )
})
test('资源安全、互斥和死锁', () => {
  assert.equal(last(bank(true)).tag, '安全')
  assert.equal(last(bank(false)).tag, '不安全')
  assert.equal(last(diners(false)).tag, '死锁')
  assert.equal(last(diners(true)).tag, '完成')
  for (const f of producer([0, 1, 1, 1, 0, 0, 0], 2).frames) {
    const [empty, full, mutex] = f.stats.map((x) => x[1])
    assert.ok(empty >= 0 && full >= 0)
    assert.equal(empty + full + 1 - mutex, 2)
  }
})
