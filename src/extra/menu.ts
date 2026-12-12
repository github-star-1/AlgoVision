import { groupsDS, sorting, hash, trees, heap, disjoint, trie, skip } from './structures.ts'
import { network } from './graph.ts'
import { match, lis, matrixDP, huffman, activity, recursive } from './other.ts'
import { groupsOS, cpu, pages, memory, disk, bank, producer, diners } from './os.ts'

export const menu = {
  ds0: groupsDS[0],
  ds1: groupsDS[1],
  ds2: groupsDS[2],
  ds3: groupsDS[3],
  ds4: groupsDS[4],
  os0: groupsOS[0],
  os1: groupsOS[1],
  os2: groupsOS[2],
  os3: groupsOS[3],
  os4: groupsOS[4],
}
export type Group = keyof typeof menu
export function example(g: Group, k: number, alt: boolean) {
  const a = alt ? [38, 12, 27, 6, 81, 75, 44, 12] : [32, 21, 43, 9, 14, 65, 8, 54]
  const pair = (label: string, value: number, min: number, max: number) => ({ label, value, min, max })
  const array = (values: number[], max = 99, limit = 10, min = 0, least = 3, label = '数列') => ({
    values,
    max,
    limit,
    min,
    least,
    label,
  })
  const text = alt ? ['ABCABABCAB', 'ABCD'] : ['ABABABCABA', 'ABABC']
  switch (g) {
    case 'ds0':
      return { list: array(a) }
    case 'ds1':
      if (k === 5 || k === 6) return {}
      return {
        list: array(
          k === 0 || k === 4 ? a : alt ? [15, 8, 5, 12, 10, 9, 11, 7] : [10, 20, 30, 15, 12, 40, 50, 35, 45],
          99,
          9,
        ),
      }
    case 'ds2':
      return {}
    case 'ds3':
      if (k === 2) return { list: array(a) }
      if (k === 4) return { param: pair('容量', alt ? 11 : 8, 3, 12) }
      return { text: k === 3 ? (alt ? ['HORSE', 'ROS'] : ['KITTEN', 'SITTING']) : text }
    case 'ds4':
      if (!k) return { list: array(alt ? [4, 5, 6, 7, 9] : [5, 9, 12, 13, 16, 45], 99, 6, 1, 3, '权重') }
      return k === 1 ? {} : { param: pair(k === 2 ? '盘数' : '阶乘', alt ? 5 : 4, 2, k === 2 ? 5 : 8) }
    case 'os0':
      return {
        list: array(alt ? [6, 4, 2, 1, 3] : [8, 4, 2, 5], 10, 6, 1, 3, '服务时间'),
        param: k === 3 || k === 5 ? pair('时间片', alt ? 1 : 2, 1, 4) : undefined,
      }
    case 'os1':
      return {
        list: array(
          alt ? [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5] : [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2],
          9,
          16,
          0,
          3,
          '访问串',
        ),
        param: pair('页框', alt ? 4 : 3, 2, 5),
      }
    case 'os2':
      return { list: array(alt ? [100, 240, 80, 410, 320] : [212, 417, 112, 426], 800, 7, 1, 2, '申请量') }
    case 'os3':
      return {
        list: array(
          alt ? [12, 89, 157, 40, 120, 21] : [98, 183, 37, 122, 14, 124, 65, 67],
          199,
          10,
          0,
          2,
          '磁道',
        ),
        param: pair('初始磁头', alt ? 90 : 53, 0, 199),
      }
    case 'os4':
      return k === 1 ? { param: pair('缓冲区', alt ? 2 : 3, 2, 5) } : {}
  }
}
export function build(g: Group, k: number, alt: boolean, a: number[], n: number, [s, p]: string[]) {
  switch (g) {
    case 'ds0':
      return sorting(k, a)
    case 'ds1':
      return k === 0
        ? hash(a)
        : k < 4
          ? trees(k, a)
          : k === 4
            ? heap(a, !alt)
            : k === 5
              ? disjoint(alt)
              : k === 6
                ? trie(alt)
                : skip(a)
    case 'ds2':
      return network(k, alt)
    case 'ds3':
      return k < 2 ? match(!k, s, p) : k === 2 ? lis(a) : matrixDP(k === 3, s, p, n)
    case 'ds4':
      return !k ? huffman(a) : k === 1 ? activity(alt) : recursive(k === 2, n)
    case 'os0':
      return cpu(k, a, n)
    case 'os1':
      return pages(k, a, n)
    case 'os2':
      return memory(k, a)
    case 'os3':
      return disk(k, a, n)
    case 'os4':
      return !k
        ? bank(!alt)
        : k === 1
          ? producer(alt ? [0, 1, 1, 0, 1, 0, 0, 0] : [1, 1, 1, 1, 0, 0, 1, 0, 0, 0], n)
          : diners(!alt)
  }
}
