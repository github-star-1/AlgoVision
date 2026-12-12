import {Transformer} from './extra/TransformerView'
import {AI} from './extra/AIView'
import {Brain} from 'lucide-react'
import {Extra} from './extra/Extra'
import {Cpu, Blocks, Repeat2} from 'lucide-react'
import {
  ChartNoAxesColumn, Columns2, Search, Layers, Waypoints, Table2, Undo2,
  ListOrdered, Link2, Network, GitFork, ScanSearch, LocateFixed, Compass, Route, Goal, Cable,
  Split, Backpack, AlignEndHorizontal, Binary, Crown, Grid3X3, Footprints, MapPin
} from 'lucide-react'
import { SearchLab } from './search'
import { Structures } from './structures'
import { GridLab } from './grid'
import { SpanningTree } from './spanning'
import { Dynamic } from './dynamic'
import { Puzzles } from './puzzles'

export const sections = [
  ['sorting', '排序演示', ChartNoAxesColumn],
  ['comparison', '算法对比', Columns2],
  ['search', '查找算法', Search],
  ['structures', '数据结构', Layers],
  ['graph', '图算法', Waypoints],
  ['dp', '动态规划', Table2],
  ['backtrack', '回溯算法', Undo2],
  ['advanced','进阶算法',Blocks],
  ['os','操作系统',Cpu],
  ['ai','人工智能',Brain],
] as const

export const catalog = {
  ai:[['ai0','机器学习',ChartNoAxesColumn],['ai1','神经网络与优化',Network],['ai2','智能搜索',Search],['ai3','计算机视觉',Grid3X3],['ai4','语言模型',Brain],['transformer','Transformer',Blocks]],
  advanced:[['ds0','进阶排序',ListOrdered],['ds1','树与索引',Network],['ds2','图论进阶',Waypoints],['ds3','字符串与递推',Table2],['ds4','贪心与递归',Undo2]],
  os:[['os0','进程调度',Cpu],['os1','页面置换',Repeat2],['os2','内存分配',Blocks],['os3','磁盘调度',LocateFixed],['os4','资源与同步',Link2]],
  search: [['linear','顺序查找',ScanSearch],['binary','二分查找',LocateFixed]],
  structures: [['stack','栈',Layers],['queue','队列',ListOrdered],['list','单链表',Link2],
    ['bst','二叉搜索树',Network],['avl','AVL 树',GitFork]],
  graph: [['bfs','BFS',Compass],['dfs','DFS',Route],['dijkstra','Dijkstra',MapPin],
    ['astar','A*',Goal],['prim','Prim',Cable],['kruskal','Kruskal',Split]],
  dp: [['knapsack','0/1 背包',Backpack],['lcs','最长公共子序列',AlignEndHorizontal],['fib','斐波那契数列',Binary]],
  backtrack: [['queens','八皇后',Crown],['sudoku','数独',Grid3X3],['maze','迷宫回溯',Footprints]],
} as const

export type Category = typeof sections[number][0]
export type Topic = typeof catalog[keyof typeof catalog][number][0]

export function Library({id}: {id:Topic}) {
  switch (id) {
    case 'transformer': return <Transformer/>
    case 'ai0': case 'ai1': case 'ai2': case 'ai3': case 'ai4': return <AI key={id} group={id}/>
    case 'ds0': case 'ds1': case 'ds2': case 'ds3': case 'ds4':
    case 'os0': case 'os1': case 'os2': case 'os3': case 'os4': return <Extra key={id} group={id}/>
    case 'linear': case 'binary': return <SearchLab id={id}/>
    case 'stack': case 'queue': case 'list': case 'bst': case 'avl': return <Structures id={id}/>
    case 'bfs': case 'dfs': case 'dijkstra': case 'astar': return <GridLab id={id}/>
    case 'prim': case 'kruskal': return <SpanningTree id={id}/>
    case 'knapsack': case 'lcs': case 'fib': return <Dynamic id={id}/>
    case 'queens': case 'sudoku': case 'maze': return <Puzzles id={id}/>
  }
}
