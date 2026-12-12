import { useMemo,useState } from 'react'
import { Shuffle } from 'lucide-react'
import { Lab } from './Lab'
import { points,edges,weights,node,edge,mst } from './spanningTrace'

export function SpanningTree({id}:{id:'prim'|'kruskal'}) {
  const prim=id==='prim'
  const [w,setW]=useState(weights)
  const [root,setRoot]=useState(0)
  const frames=useMemo(()=>mst(prim,w,root),[prim,w,root])
  return <Lab title={(prim?'Prim':'Kruskal')+' 最小生成树'} english="MST" frames={frames}
    detail={prim?'从一个顶点出发，每轮找出一条权重最小、恰好一端在树内的边。把新顶点接进树中，直到覆盖所有顶点。':'从小到大查看所有边，使用并查集判断两端是否已经连通。只加入连接两个不同分量的边，直到选满六条边。'}
    facts={[[ '图类型','无向带权'],['选边策略','贪心'],['判定方法',prim?'是否跨界':'并查集']]}
    code={prim?['S = {root}, T = []','while len(S) < n:', '  e = lightest_crossing(S)','  S.add(outside(e))','  T.append(e)','return T']:['T = [], init_sets(V)','for e in sorted_edges:', '  u, v = ends(e)','  if find(u) == find(v): continue','  union(u,v); T.append(e); if len(T)==n-1: break','return T']}>
    {f=><>
      <div className="lab-row">
        {prim && <label>起点<select aria-label="起点" className="lab-input" value={root} onChange={e=>setRoot(+e.target.value)}>{points.map((_,i)=><option key={i} value={i}>{node(i)}</option>)}</select></label>}
        <button className="lab-btn push" onClick={()=>setW(w.map(()=>1+Math.floor(Math.random()*12)))}><Shuffle/>随机权重</button>
        <button className="lab-btn" onClick={()=>{setRoot(0);setW([...weights])}}>恢复示例</button>
      </div>
      <svg className="mst" viewBox="0 0 714 310" aria-label="无向带权图">
        {edges.map(([a,b],i)=>{
          const [x,y]=points[a], [u,v]=points[b]
          const chosen=f.chosen.includes(i), drop=f.rejected.includes(i)
          const color=chosen?'#10ad8c':drop?'#e46c88':i===f.current?'#fc9a28':'var(--muted)'
          return <g key={i}>
            <line x1={x} y1={y} x2={u} y2={v} stroke={color} strokeWidth={chosen||i===f.current?6:2.6} strokeDasharray={drop?'7 6':undefined}/>
            <circle cx={(x+u)/2} cy={(y+v)/2} r="18" fill="var(--paper)" stroke={color} strokeWidth={2}/>
            <text x={(x+u)/2} y={(y+v)/2+7} fill="var(--ink)" fontSize="20">{w[i]}</text>
          </g>
        })}
        {points.map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="26" fill={f.seen.includes(i)?'var(--brand)':'var(--wash)'} stroke="var(--theme)" strokeWidth={2}/><text x={x} y={y+8} fontSize="23" fill={f.seen.includes(i)?'white':'var(--theme)'}>{node(i)}</text></g>)}
      </svg>
      <div className="lab-legend"><span><i style={{background:'#fc9a28'}}/>当前候选</span><span><i style={{background:'#10ad8c'}}/>已选边</span>{!prim&&<span><i style={{background:'#e46c88'}}/>形成环</span>}</div>
      <div className="trace-info"><span>选边顺序 <b>{f.chosen.map(edge).join(' → ')||'—'}</b></span><span>总权重 <b>{f.total}</b></span></div>
    </>}
  </Lab>
}
