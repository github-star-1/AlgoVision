import type { SortId } from './traces'

interface Description {
  name: string
  english: string
  detail: string
  time: string
  space: string
  stable: boolean
}

export const algorithms: Record<SortId, Description> = {
  bubble: {
    name: '冒泡排序', english: 'Bubble Sort',
    detail: '从左到右比较相邻的两个元素，若左边较大就交换位置。每轮把未排序区的最大值移到最右端。若整轮没有交换，排序就结束。',
    time: 'O(n²)', space: 'O(1)', stable: true,
  },
  selection: {
    name: '选择排序', english: 'Selection Sort',
    detail: '在未排序区中寻找最小的元素，将它与未排序区的首个元素交换。每轮确定一个位置，有序区从左向右扩展。',
    time: 'O(n²)', space: 'O(1)', stable: false,
  },
  insertion: {
    name: '插入排序', english: 'Insertion Sort',
    detail: '从第二个元素开始，把当前元素逐个向左交换，直到左侧没有更大的元素。每轮结束后，左侧的有序区都多一个元素。',
    time: 'O(n²)', space: 'O(1)', stable: true,
  },
  quick: {
    name: '快速排序', english: 'Quick Sort',
    detail: '选取区间末尾的元素作为基准，把较小的元素移到左侧，再将基准放到分界处。对左右两个子区间分别重复这个过程。',
    time: 'O(n log n)', space: 'O(log n)', stable: false,
  },
  merge: {
    name: '归并排序', english: 'Merge Sort',
    detail: '把数组对半拆分，直到每段只剩一个元素。合并时依次取两个有序段中较小的首元素放进辅助数组，再按顺序写回。',
    time: 'O(n log n)', space: 'O(n)', stable: true,
  },
  heap: {
    name: '堆排序', english: 'Heap Sort',
    detail: '先将数组建成大顶堆，再把堆顶的最大值与堆尾交换。缩小堆的范围，从根节点向下调整，直到所有元素都就位。',
    time: 'O(n log n)', space: 'O(1)', stable: false,
  },
}

export const sortIds = Object.keys(algorithms) as SortId[]
export const initialValues = [64, 32, 78, 45, 90, 56, 23, 71, 40, 85, 52, 16]
export const minSize = 2
export const maxSize = 24
export const speeds = [0.25, 0.5, 1, 1.5, 2, 4, 8]

export function randomValues(size: number) {
  return Array.from({length: size}, () => 10 + Math.floor(Math.random() * 90))
}

export function parseValues(text: string): number[] {
  const tokens = text.trim().split(/[\s,，、;；]+/u)
  if (tokens.length < minSize || tokens.length > maxSize) {
    throw new Error(`请输入 ${minSize} 至 ${maxSize} 个整数。`)
  }
  if (tokens.some(t => !/^[+-]?\d+$/u.test(t) || Math.abs(Number(t)) > 99)) {
    throw new Error('每个数必须是 −99 到 99 之间的整数。')
  }
  return tokens.map(Number)
}
