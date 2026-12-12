export type SearchId = 'linear'|'binary'
export const searchCode = {
  linear: [
    'for i in range(n):',
    '  if a[i] == target:',
    '    return i',
    'return -1',
  ],
  binary: [
    'lo, hi = 0, n - 1',
    'while lo <= hi:',
    '  mid = (lo + hi) // 2',
    '  if a[mid] == target:',
    '    return mid',
    '  if a[mid] < target:',
    '    lo = mid + 1',
    '  else:',
    '    hi = mid - 1',
    'return -1',
  ],
}

export function search(id: SearchId, input: number[], target: number) {
  const binary = id === 'binary'
  const values = binary ? [...input].sort((a,b) => a-b) : [...input]
  const probes:number[] = []
  let lo = 0, hi = values.length - 1
  function snapshot(tag:string, message:string, line:number, current=-1, found=-1) {
    return {tag, message, line, lo, hi, current, found, values, probes:[...probes]}
  }
  const frames = [snapshot('准备', binary ? `在升序数组中查找 ${target}，每轮检查区间中点` : `从左到右逐个检查，查找第一个 ${target}`,0)]
  while (lo <= hi) {
    const i = binary ? Math.floor((lo+hi)/2) : lo
    const v = values[i]
    if (binary) frames.push(snapshot('取中点', `中点为 ⌊(${lo} + ${hi}) / 2⌋ = ${i}`,3,i))
    probes.push(i)
    const rel = v===target ? '=' : v<target ? '<' : '>'
    frames.push(snapshot('比较',`a[${i}] = ${v}，${v} ${rel} ${target}`,binary ? 4 : 2,i))
    if (v === target) {
      frames.push(snapshot('找到',`目标 ${v} 位于下标 ${i}，共检查 ${probes.length} 个位置`,binary?5:3,i,i))
      return frames
    }
    if (!binary) {lo++; continue}
    if (v < target) {
      lo = i+1
      frames.push(snapshot('右移',`${v} 小于目标，左边界移至 ${lo}`,7))
    } else {
      hi = i-1
      frames.push(snapshot('左移',`${v} 大于目标，右边界移至 ${hi}`,9))
    }
  }
  frames.push(snapshot('未找到',`候选区间已空，数组中没有 ${target}，返回 −1`,binary?10:4))
  return frames
}
