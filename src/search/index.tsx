import { useMemo, useState } from 'react'
import { ArrowDown, Crosshair, Shuffle, SlidersHorizontal } from 'lucide-react'
import { Lab } from '../Lab'
import { Dialog } from '../Dialogs'
import { search, searchCode, type SearchId } from './trace'
import { randomValues } from '../sorting/catalog'
import './search.css'

const defaults = [5, 11, 18, 24, 32, 39, 42, 53, 67, 72, 83, 96]
export function SearchLab({id}:{id:SearchId}) {
  const [query, setQuery] = useState({values:defaults, target:67})
  const [edit, setEdit] = useState(false)
  const [error, setError] = useState('')
  const binary = id === 'binary'
  const frames = useMemo(()=>search(id,query.values,query.target),[id,query])
  const reordered = frames[0].values.some((v,i)=>v!==query.values[i])
  const [title, english, detail] = binary
    ? ['二分查找','Binary Search','在升序数组里比较中间元素与目标值。若中间元素较小，舍弃左半段及中点，反之舍弃右半段及中点。遇到相等值即停止。']
    : ['顺序查找','Linear Search','从数组开头逐个检查元素，找到第一个等于目标的元素就返回下标。即使数据没有排序，这种方法也能工作。']
  return <Lab title={title} english={english} detail={detail}
    facts={[[ '最坏时间',binary?'O(log n)':'O(n)'],['辅助空间','O(1)'],['输入要求',binary?'升序':'不限']]}
    code={searchCode[id]} frames={frames} pace={850}>
    {(f,player) => <>
      <div className="lab-row">
        <span className="target-chip"><Crosshair size={17}/>目标值 <b>{query.target}</b></span>
        <button className="lab-btn push" onClick={()=>{
          const values = randomValues(query.values.length).sort((a,b)=>a-b)
          setQuery({values,target:values[Math.floor(Math.random()*values.length)]})
        }}><Shuffle/>随机生成</button>
        <button className="lab-btn" onClick={()=>{player.pause();setError('');setEdit(true)}}><SlidersHorizontal/>设置数据</button>
      </div>
      {edit && <Dialog title="查找设置" close={()=>setEdit(false)}>
        <form className="search-form" onSubmit={event=>{
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const tokens = String(data.get('values')).trim().split(/[\s,，、;；]+/)
          const target = String(data.get('target')).trim()
          if(tokens.length>16 || [...tokens,target].some(t=>!/^[-+]?\d{1,2}$/.test(t))) {
            setError('请输入 1 至 16 个数，数组和目标值均为 −99 至 99 的整数。')
            return
          }
          setQuery({values:tokens.map(Number),target:Number(target)})
          setEdit(false)
        }}>
          <label>数组（1 至 16 项）<textarea name="values" rows={3} defaultValue={query.values.join(', ')}/></label>
          <label>目标值 <input className="lab-input" name="target" defaultValue={query.target}/></label>
          <p className={error?'error':''}>{error || '用逗号或空格分隔。二分查找会对输入副本升序排列。'}</p>
          <footer><button className="primary">应用数据</button></footer>
        </form>
      </Dialog>}
      <div className="search-visual">
        <div className="search-strip" style={{'--n':f.values.length} as React.CSSProperties}>
          {f.values.map((n,i)=>{
            const within = i>=f.lo && i<=f.hi
            const active = f.current===i || (player.index===0 && i===(binary ? Math.floor(f.hi/2) : 0))
            const bounds = binary && within ? [i===f.lo?'L':'', i===f.hi?'R':''].filter(Boolean).join('/') : ''
            return <div key={i} className={'probe-cell '+(i===f.found?'hit':active?'looking':within && f.found<0?'':'passed')}>
              <span>{active && <ArrowDown size={17}/>}</span>
              <b>{n}</b>
              <small>{i}</small>
              <strong>{bounds}</strong>
            </div>
          })}
        </div>
        <div className="probe-history">检查顺序
          {f.probes.length ? f.probes.map(i=><b key={i}>{f.values[i]}</b>) : <span>尚未比较</span>}
        </div>
      </div>
      <div className="trace-info">
        <span>已检查 <b>{f.probes.length} 项</b></span>
        <span>{binary ? (reordered?'已升序排列 · ':'') + 'L / R 边界':'剩余待查'} <b>{binary ? `${f.lo} / ${f.hi}` : Math.max(0,f.values.length-f.probes.length)}</b></span>
        <span>结果下标 <b>{player.index===player.last?f.found:'—'}</b></span>
      </div>
    </>}
  </Lab>
}
