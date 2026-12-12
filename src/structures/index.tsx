import { useState, type CSSProperties } from 'react'
import { ArrowDownLeft, ArrowUpRight, ArrowRight, ChevronDown, RotateCcw } from 'lucide-react'
import { Lab } from '../Lab'
import {
  capacity, cleared, factor, height, operate, sample, snippets,
  type Command, type Step, type StructureId, type Tree,
} from './model'
import './structure.css'

const info = {
  stack: {
    title:'栈', english:'Stack',
    detail:'新元素从栈顶压入，也从栈顶取出。像一摞放好的盘子，最后放上去的会最先被拿走。查看栈顶不会删除元素。',
    facts:[['入栈','O(1)'],['出栈','O(1)'],['顺序','后进先出']],
  },
  queue: {
    title:'队列', english:'Queue',
    detail:'从队尾加入，从队首取出。图中按逻辑顺序排列元素，实际可用循环数组更新首尾指针，无需搬移所有元素。',
    facts:[['入队','O(1)'],['出队','O(1)'],['顺序','先进先出']],
  },
  list: {
    title:'单链表', english:'Singly Linked List',
    detail:'每个节点用 next 指针指向后继。插入时先找到前驱，再连接新节点。查找和删除均从头部开始，遇到第一个匹配值即停止。',
    facts:[['按值查找','O(n)'],['按位插入','O(n)'],['已知前驱','O(1)']],
  },
  bst: {
    title:'二叉搜索树', english:'Binary Search Tree',
    detail:'每个节点的左子树键值更小，右子树键值更大。删除有两个孩子的节点时，用右子树的最小节点接替它。本示例不插入重复值。',
    facts:[['查找','O(h)'],['最坏高度','n'],['中序','升序']],
  },
  avl: {
    title:'AVL 树', english:'AVL Tree',
    detail:'平衡因子等于左子树高度减去右子树高度。插入和删除后，由下向上检查祖先。因子的绝对值超过 1 时，通过单旋或双旋恢复平衡。',
    facts:[['查找','O(log n)'],['插入与删除','O(log n)'],['平衡因子','−1 至 1']],
  },
} as const

function color(f:Step,key:number) {
  if(f.hot.includes(key)) return ['插入','入队','入栈','找到','访问'].includes(f.tag)?'ds-ok':'ds-hot'
  return f.trail.includes(key)?'ds-seen':''
}

function Chain({id,f}:{id:StructureId; f:Step}) {
  const stack=id==='stack'
  const list=id==='list'
  const n=f.cells.length
  const slots=stack ? Math.max(n,5) : n
  if (!n) return <div className="ds-empty">暂无元素，可输入数值后点击{stack?'入栈':list?'插入':'入队'}</div>
  return <div className={'ds-chain ds-'+id}
    style={{'--slots':slots} as CSSProperties}>
    {stack && Array.from({length:slots},(_,i)=><span key={'slot'+i} className="ds-place" style={{bottom:`${i*100/slots}%`}}/>)}
    {f.cells.map(({key,value},i)=>({key,value,i})).sort((a,b)=>a.key-b.key).map(({key,value,i})=>{
      const first=i===0, last=i===n-1
      const prefix=stack ? last ? '栈顶' : '' : first ? list?'头节点':'队首' : ''
      const suffix=stack ? first ? '栈底' : '' : last ? list?'尾节点':'队尾' : ''
      const pos=stack ? {bottom:`${i*100/slots}%`} : {left:`${i*100/n}%`}
      return <div key={key} style={pos} className={'ds-cell '+color(f,key)}>
        {prefix && <span className="ds-prefix">{prefix}</span>}
        <div className="ds-block">{value}
          {list && <span className="ds-link">{last?'∅':'•'}</span>}
        </div>
        {list && !last && <span className="ds-arrow"><ArrowRight/></span>}
        {suffix && <span className="ds-suffix">{suffix}</span>}
        {list && !last && <span className="ds-index">{i}</span>}
      </div>
    })}
  </div>
}

type Point = { t: Tree; x:number; y:number; parent: Point | null }
function Branches({avl,f}:{avl:boolean; f:Step}) {
  const nodes:Point[]=[]
  const levels = height(f.root)
  if(!f.root) return <div className="ds-empty">空树，插入的第一个节点将成为根</div>
  // 横轴取中序序号，纵轴取深度。旋转时按节点值保持 DOM 身份稳定。
  function walk(t:Tree|null,depth:number,parent:Point|null) {
    if(!t) return
    const pt:Point={t,parent,x:0,y:100*(depth+.5)/levels}
    walk(t.left,depth+1,pt)
    pt.x=nodes.length+.5
    nodes.push(pt)
    walk(t.right,depth+1,pt)
  }
  walk(f.root,0,null)
  for (const p of nodes) p.x=100*p.x/nodes.length
  nodes.sort((a,b)=>a.t.key-b.t.key)
  return <div className="ds-branches" style={{minWidth:nodes.length*41,minHeight:levels*55}}>
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      {nodes.map(({t,parent,x,y})=>parent &&
        <path key={t.key} className={color(f,t.key)} vectorEffect="non-scaling-stroke" fill="none"
          d={`M${parent.x} ${parent.y}L${x} ${y}`}/>)}
    </svg>
    {nodes.map(({t,x,y})=>
      <div key={t.key} style={{left:x+'%',top:y+'%'}} className={'ds-node '+color(f,t.key)}
        title={`值 ${t.key}，高度 ${t.h}${avl?`，平衡因子 ${factor(t)}`:''}`}>
        {t.key}
        {avl && <small className={Math.abs(factor(t))>1?'ds-unbalanced':''}>{factor(t)}</small>}
      </div>)}
  </div>
}

function StructureDemo({id}:{id:StructureId}) {
  const [run,setRun] = useState(()=>({frames:sample(id),auto:false}))
  const [input,setInput] = useState('42')
  const [position,setPosition] = useState('tail')
  const [error,setError]=useState('')
  const tree=id==='bst'||id==='avl'
  const stack=id==='stack'
  const list=id==='list'
  const queue=id==='queue'
  const add=stack?'入栈':queue?'入队':'插入'
  const remove=stack?'出栈':queue?'出队':'删除'
  const find=stack?'查看栈顶':queue?'查看队首':'查找'
  function change(frames:Step[],auto:boolean) {
    setError('')
    setRun({frames,auto})
    setPosition('tail')
  }
  return <Lab {...info[id]} frames={run.frames} code={snippets[id]} autoPlay={run.auto}>
    {(f,player)=>{
      const command = (op:Command) => {
        if(f.locked || player.playing) return
        if ((op==='add'||((tree||list)&&op!=='inorder')) && !/^[+-]?\d{1,2}$/.test(input.trim())) {
          setError('请输入 −99 到 99 之间的整数')
          return
        }
        change(operate(id,f,op,Number(input),position==='tail'?undefined:Number(position)),true)
      }
      const limit=capacity[id]
      const inactive=player.playing||f.locked
      return <div className="ds" style={{'--ds-motion':player.duration+'ms'} as CSSProperties}>
        <div className="ds-tools">
          <input aria-label="元素值" placeholder="数值" className="lab-input" value={input} maxLength={4}
            onKeyDown={e=>{if(e.key==='Enter')command('add')}}
            onFocus={e=>e.target.select()} onChange={e=>{setInput(e.target.value);setError('')}}/>
          {list && <label className="ds-pick">
            <select className="lab-input" aria-label="插入位置" disabled={inactive} value={position}
              onChange={e=>setPosition(e.target.value)}>
              <option value="tail">末尾</option>
              {f.cells.map((_,i)=><option key={i} value={i}>下标 {i}</option>)}
            </select><ChevronDown size={13}/>
          </label>}
          <button className="lab-btn primary" disabled={inactive} onClick={()=>command('add')}>{add}</button>
          <button className="lab-btn" disabled={inactive} onClick={()=>command('remove')}>{remove}</button>
          <button className="lab-btn" disabled={inactive} onClick={()=>command('find')}>{find}</button>
          {tree && <button className="lab-btn" disabled={inactive} onClick={()=>command('inorder')}>中序遍历</button>}
          <button className="lab-btn" onClick={()=>change(cleared(),false)}>清空</button>
          <button className="lab-btn" title="恢复初始样例" onClick={()=>change(sample(id),false)}><RotateCcw size={14}/>示例</button>
        </div>
        {error && <span role="alert" className="ds-error">{error}</span>}
        <div className="ds-board">
          {tree ? <Branches avl={id==='avl'} f={f}/> : <Chain id={id} f={f}/>}
        </div>
        <div className="ds-summary">
          {f.order.length ? <span>中序输出　<b>{f.order.join(' → ')}</b></span> : tree ? <>
            <span>树高 <b>{height(f.root)}</b></span>
            <span>根节点 <b>{f.root?.key ?? '∅'}</b></span>
            {id==='avl' && <span><i>0</i> 角标为平衡因子</span>}
          </> : <>
            <span>元素 <b>{f.cells.length} / {limit}</b></span>
            {stack ? <><span><ArrowDownLeft/>从栈顶压入</span><span><ArrowUpRight/>从栈顶弹出</span></>
              : queue ? <><span><ArrowDownLeft/>队首出队</span><span><ArrowUpRight/>队尾入队</span></>
              : <span>∅ 表示空指针</span>}
          </>}
        </div>
      </div>
    }}
  </Lab>
}

export function Structures({id}:{id:StructureId}) {
  return <StructureDemo key={id} id={id}/>
}
