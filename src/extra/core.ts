export type Value = number | string
export type Point = { id: string; x: number; y: number; label: string; tone?: string }
export type Link = { a: string; b: string; label?: string; tone?: string; arrow?: boolean }
export type Diagram = { nodes: Point[]; links: Link[] }
export type Row = { label: string; items: Value[]; active: number[]; good: number[]; style: string }
export type Band = { name: string; size: number; tone?: string }
export type Panel = {
  rows?: Row[]
  diagram?: Diagram
  table?: Value[][]
  selected?: number
  column?: number
  band?: Band[]
  plot?: number[]
  rods?: number[][]
  stats?: [string, Value][]
}
export type Shot = Panel & { message: string; tag: string; line: number }
export type Lesson = { title: string; english: string; detail: string; code: string[]; frames: Shot[] }
export const row = (
  label: string,
  items: Value[],
  active: number[] = [],
  good: number[] = [],
  style = '',
): Row => ({ label, items, active, good, style })
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
export function tape(title: string, english: string, detail: string, script: string) {
  const frames: Shot[] = []
  const code = script.split('|')
  function add(line: number, tag: string, message: string, panel: Panel) {
    frames.push(structuredClone({ ...panel, line, tag, message }))
  }
  const lesson: Lesson = { title, english, detail, code, frames }
  return { add, lesson }
}
export const letter = (i: number) => String.fromCharCode(65 + i)
export const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
export const unique = (values: number[]) => [...new Set(values)]
export const graph = (): Diagram => ({ nodes: [], links: [] })
export const connect = (d: Diagram, a: string, b: string, label = '', tone = '', arrow = false) =>
  d.links.push({ a, b, label, tone, arrow })
export function layout(root: TreeNode, hot = '', height = 0): Diagram {
  const d = graph()
  let leaves = 0,
    max = 0
  function visit(v: TreeNode, depth: number): number {
    const next = v.children || []
    const xx = next.map((child) => {
      connect(d, v.id, child.id, child.edge, child.id === hot ? 'hot' : '', !!child.edge)
      return visit(child, depth + 1)
    })
    max = Math.max(max, depth)
    const x = xx.length ? (xx[0] + xx[xx.length - 1]) / 2 : leaves++
    d.nodes.push({ id: v.id, label: v.label, x, y: depth, tone: v.id === hot ? 'hot' : v.tone })
    return x
  }
  visit(root, 0)
  for (const p of d.nodes) {
    p.x = ((p.x + 0.5) * 720) / leaves
    p.y = max ? 26 + (p.y * 228) / Math.max(max, height) : 140
  }
  return d
}
export type TreeNode = { id: string; label: string; tone?: string; edge?: string; children?: TreeNode[] }
