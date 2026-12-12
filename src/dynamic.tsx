import {useMemo,useState} from 'react'
import {SlidersHorizontal} from 'lucide-react'
import {Dialog} from './Dialogs'
import {Lab} from './Lab'
import {compute, example, programs, type Mode} from './dynamicTrace'
import './matrix.css'

const config={
  knapsack:['0/1 背包','Knapsack','每个格子记录给定容量下的最大价值。选取当前物品时从上一行扣除相应容量，再加上它的价值。填完表后沿最优决策还原选择。','O(nW)'],
  lcs:['最长公共子序列','LCS','比较两个前缀的末字符。相同就从左上角加一，否则取上方和左侧的较大值。沿表反向追踪可以得到一个最长公共子序列。','O(mn)'],
  fib:['斐波那契数列','Fibonacci','从 0、1 开始，把前两项相加得到新的一项。每一项只计算一次，使用表格保留完整数列。','O(n)']
}
export function Dynamic({id}:{id:Mode}){
  const [params,set]=useState(example)
  const [edit,open]=useState(false)
  const [error,warn]=useState('')
  const frames=useMemo(()=>compute(id,params),[id,params])
  const [title,english,detail,cost]=config[id]
  const bag=id==='knapsack',fib=id==='fib'
  const rows=fib?['F']:bag?['∅',...params.weights.map((_,i)=>String(i+1))]:['∅',...params.x]
  const cols=bag||fib?Array.from({length:(bag?params.cap:params.n)+1},(_,j)=>String(j)):['∅',...params.y]
  const fields=bag?[['weights','重量（1–6 件，空格分隔）'],['prices','对应价值'],['cap','容量（1–10）']]:fib?[['n','目标项（1–12）']]:[['x','字符串 X（1–8 个字符）'],['y','字符串 Y（1–8 个字符）']]
  return <Lab title={title} english={english} detail={detail} frames={frames} code={programs[id]} pace={490}
    facts={[[ '时间',cost ],['空间',cost],['状态',fib?'一维':'二维']]}>
    {(f,p)=><>
      <div className="lab-row">
        <strong>{bag?'容量 '+params.cap:fib?'目标 F('+params.n+')':params.x+' / '+params.y}</strong>
        <button className="lab-btn push" onClick={()=>{p.pause();warn('');open(true)}}><SlidersHorizontal/>调整输入</button>
        <button className="lab-btn" onClick={()=>set({...params,...(bag?{cap:example.cap,weights:example.weights,prices:example.prices}:fib?{n:example.n}:{x:example.x,y:example.y})})}>恢复示例</button>
      </div>
      {edit&&<Dialog title={title} close={()=>open(false)}>
        <form className="dp-edit" onSubmit={e=>{
          e.preventDefault()
          const fd=new FormData(e.currentTarget)
          const field=(k:string)=>String(fd.get(k)).trim()
          const numeric=(v:number,max:number)=>Number.isInteger(v)&&v>=1&&v<=max
          const list=(k:string)=>field(k).split(/[，,\s]+/).map(Number)
          if(bag){
            const weights=list('weights'),prices=list('prices'),cap=+field('cap')
            if(!numeric(cap,10)||weights.length>6||weights.length!==prices.length||![...weights,...prices].every(v=>numeric(v,99)))
              return warn('重量与价值各填 1 至 6 个整数，数量相同，范围 1–99。容量为 1–10。')
            set({...params,weights,prices,cap})
          }else if(fib){
            if(!numeric(+field('n'),12))return warn('请输入 1 至 12 的整数。')
            set({...params,n:+field('n')})
          }else{
            const x=field('x'),y=field('y')
            if(![x,y].every(v=>numeric([...v].length,8)&&!(/\s/.test(v))))return warn('每个字符串含 1 至 8 个非空白字符。')
            set({...params,x,y})
          }
          open(false)
        }}>
          {fields.map(([key,label])=><label key={key}>{label}<input className="lab-input" name={key} defaultValue={String(params[key as keyof typeof params]).replaceAll(',',' ')}/></label>)}
          <p className="error">{error}</p><footer><button className="primary">应用数据</button></footer>
        </form></Dialog>}
      {bag&&<div className="dp-bag">{params.weights.map((w,i)=><span key={i} className={f.solution.split('、').includes(String(i+1))?'picked':''}>{i+1} 号 · 重 {w} / 值 {params.prices[i]}</span>)}</div>}
      <div className="dp-wrap">
        <table className={'dp-table '+id}>
          <thead><tr><th>{bag?'编号':fib?'n':'X/Y'}</th>{cols.map((v,i)=><th key={i}>{v}</th>)}</tr></thead>
          <tbody>{rows.map((r,i)=><tr key={i}><th>{r}</th>{cols.map((_,j)=>{
            const k=i*cols.length+j, v=f.table[k]
            return <td key={k} className={f.at===k?'dp-now':f.refs.includes(k)?'dp-ref':f.path.includes(k)?'dp-path':v<0?'dp-blank':''}>{v<0?'·':v}</td>
          })}</tr>)}</tbody>
        </table>
      </div>
      <div className="lab-legend"><span><i style={{background:'#ffb848'}}/>当前状态</span><span><i/>依赖项</span>{!fib&&<span><i style={{background:'#13aa8a'}}/>回溯路径</span>}</div>
    </>}
  </Lab>
}
