import {test} from 'node:test'
import assert from 'node:assert/strict'
import {search} from '../src/search/trace.ts'
import {compute,example} from '../src/dynamicTrace.ts'
import {mst,weights} from '../src/spanningTrace.ts'
import {sample,operate,inorder,empty} from '../src/structures/model.ts'
import {search as route,readMap,demoMap,gridIds} from '../src/grid/pathfinding.ts'
import {sudokuTrace,sudokuBoards,queenTrace,mazeTrace,mazeSize} from '../src/puzzles/solver.ts'

test('顺序与二分查找保留原输入，重复和缺失目标返回合法下标',()=>{
  const input=Object.freeze([3,0,7,-1,0])
  for(const mode of ['linear','binary'])for(const target of [-2,-1,0,3,7,9]){
    const {found,values}=search(mode,input,target).at(-1)
    if(!input.includes(target))assert.equal(found,-1)
    else assert.equal(values[found],target)
    if(mode==='linear')assert.equal(found,input.indexOf(target))
    else assert.deepEqual(values,[-1,0,0,3,7])
  }
})
test('四种寻路算法处理不可达和带权绕行',()=>{
  for(const id of gridIds){
    assert.equal(route(id,readMap(['S#T'])).at(-1).cost,null)
    const f=route(id,readMap(['S5T','...'])).at(-1)
    assert.equal(f.cost,id==='bfs'||id==='dfs'?6:4)
    const m=demoMap(),r=route(id,m).at(-1)
    assert.equal(r.path[0],m.start)
    assert.equal(r.path.at(-1),m.goal)
    assert.equal(r.path.length-1,r.steps)
    assert.equal(r.path.slice(1).reduce((s,p)=>s+m.cells[p],0),r.cost)
    if(id==='astar'||id==='dijkstra')assert.equal(r.cost,26)
  }
})
test('Prim 与 Kruskal 在不同边权、起点下给出相同最小权重',()=>{
  assert.equal(mst(false,weights,0).at(-1).total,19)
  for(let k=1;k<=25;k++){
    const w=weights.map((v,i)=>(v*k+i)%12+1)
    const a=mst(true,w,k%7).at(-1),b=mst(false,w,0).at(-1)
    assert.equal(a.total,b.total)
    assert.equal(a.chosen.length,6)
    assert.equal(b.seen.length,7)
  }
})
test('栈、队列和链表的出入顺序',()=>{
  for(const id of ['stack','queue','list']){
    let state=empty
    for(const n of [3,5,7])state=operate(id,state,'add',n).at(-1)
    const result=operate(id,state,'remove',5).at(-1)
    assert.deepEqual(result.cells.map(c=>c.value),id==='stack'?[3,5]:id==='queue'?[5,7]:[3,7])
    assert.equal(state.cells.length,3)
  }
})
test('二叉搜索树和 AVL 树插入、删除、中序与旋转',()=>{
  function check(t){
    if(!t)return 0
    const l=check(t.left),r=check(t.right)
    assert.ok(Math.abs(l-r)<=1)
    assert.equal(t.h,Math.max(l,r)+1)
    return t.h
  }
  for(const id of ['bst','avl']){
    let state=empty
    const set=new Set()
    for(const op of ['add','remove'])for(const val of (op==='add'?[4,1,2,7,8,6,3,5]:[4,5,2,8,6,3,7,1])){
      state=operate(id,state,op,val).at(-1)
      if(op==='add')set.add(val)
      else set.delete(val)
      assert.deepEqual(inorder(state.root),[...set].sort((a,b)=>a-b))
      if(id==='avl')check(state.root)
    }
    assert.ok(sample(id).length>2)
  }
})
test('背包与枚举结果一致，公共子序列和斐波那契数值正确',()=>{
  for(let cap=1;cap<=10;cap++){
    let best=0
    for(let mask=0;mask<16;mask++){
      const sum=arr=>arr.reduce((s,v,i)=>s+((mask>>i)&1)*v,0)
      if(sum(example.weights)<=cap)best=Math.max(best,sum(example.prices))
    }
    assert.equal(compute('knapsack',{...example,cap}).at(-1).table.at(-1),best)
  }
  assert.equal(compute('lcs',example).at(-1).solution,'BCBA')
  assert.equal(compute('lcs',{...example,x:'A',y:'B'}).at(-1).solution,'')
  assert.equal(compute('fib',{...example,n:12}).at(-1).table.at(-1),144)
})
test('三皇后无解，4 至 10 皇后列和对角线无冲突',()=>{
  assert.equal(queenTrace(3).at(-1).action,'fail')
  for(let n=4;n<=10;n++){
    const path=queenTrace(n).at(-1).path
    for(const slope of [-1,0,1])assert.equal(new Set(path.map((p,i)=>p%n+i*slope)).size,n)
  }
})
test('所有数独题面保持初值，每行每列每宫包含 1 至 9',()=>{
  sudokuBoards.forEach((board,k)=>{
    const f=sudokuTrace(k).at(-1)
    assert.equal(f.action,'done')
    f.cells.forEach((v,i)=>{if(+board[i])assert.equal(+board[i],v)})
    for(let i=0;i<9;i++)for(const idx of [j=>9*i+j,j=>9*j+i,j=>27*Math.floor(i/3)+3*(i%3)+9*Math.floor(j/3)+j%3]){
      assert.equal(Array.from({length:9},(_,j)=>f.cells[idx(j)]).sort().join(''),'123456789')
    }
  })
})
test('迷宫出现撤销，终态路径连通且不穿墙',()=>{
  for(const seed of [46,86,118,194,284]){
    const t=mazeTrace(seed),f=t.at(-1)
    assert.ok(f.undos>0)
    assert.equal(f.action,'done')
    f.path.forEach((v,i)=>{
      assert.notEqual(t[0].cells[v],-1)
      if(i)assert.ok([1,mazeSize].includes(Math.abs(v-f.path[i-1])))
    })
  }
})
