import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Keyboard, Moon, Repeat2, Shuffle, SlidersHorizontal, Sun,
} from 'lucide-react'
import { Controls } from './Controls'
import { DataDialog, KeysDialog } from './Dialogs'
import { usePlayer, useShortcuts } from './player'
import { AppMode } from './Lab'
import { Library, sections, catalog, type Category, type Topic } from './Library'
import { algorithms, initialValues, randomValues, sortIds } from './sorting/catalog'
import { trace, type SortId } from './sorting/traces'
import { Legend, Stage } from './sorting/Stage'
import { Notes } from './sorting/Notes'
import './style.css'
import './lab.css'
import './extra/extra.css'
import './extra/ai.css'

function Logo() {
  return <div className="brand" aria-label="AlgoVision">
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="url(#brand)"/>
      <path d="M9.5 25V18" stroke="#fff" strokeWidth="4.6" strokeLinecap="round"/>
      <path d="M18 25V9" stroke="#fff" strokeWidth="4.6" strokeLinecap="round"/>
      <path d="M26.5 25V14" stroke="#c9c6ff" strokeWidth="4.6" strokeLinecap="round"/>
      <defs><linearGradient id="brand" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop stopColor="#8978ff"/><stop offset="1" stopColor="#5236e6"/>
      </linearGradient></defs>
    </svg>
    <span>Algo<span>Vision</span></span>
  </div>
}

// 每个图标展示一种排序的特征。
function SortIcon({id}: {id: SortId}) {
  return <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor"
    fill="none" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {{
      bubble: <><circle cx="7.5" cy="15.5" r="4.7"/><circle cx="16.6" cy="7.2" r="3.6"/><circle cx="18" cy="18.5" r="1.8"/></>,
      selection: <path d="M8 3H5a2 2 0 0 0-2 2v3 M13 3h3a2 2 0 0 1 2 2v3 M3 13v3a2 2 0 0 0 2 2h3 M10 10l4 11 1.9-4.9L21 14z"/>,
      insertion: <path d="M3.5 8v12m17-9v9m-8.5-17v13m-4-4 4 4 4-4 M9 20h6"/>,
      quick: <path d="m13 2-10 12h8l-1 8 11-13h-9z"/>,
      merge: <path d="M4 20v-3c0-5 8-4 8-9V3m8 17v-3c0-5-8-4-8-9M8 7l4-4 4 4"/>,
      heap: <><circle cx="12" cy="5" r="2.7"/><circle cx="5" cy="18" r="2.7"/><circle cx="19" cy="18" r="2.7"/><path d="M12 8v3m-7 4v-4h14v4"/></>,
    }[id]}
  </svg>
}

function App() {
  const [first, firstSet] = useState<SortId>('bubble')
  const [second, secondSet] = useState<SortId>('quick')
  const [category, setCategory] = useState<Category>('sorting')
  const [choices, setChoices] = useState<{[K in keyof typeof catalog] : typeof catalog[K][number][0]}>({
    ai:'ai0', advanced:'ds0', os:'os0', search:'linear', structures:'stack', graph:'bfs', dp:'knapsack', backtrack:'queens',
  })
  const compare = category === 'comparison'
  const special = category === 'sorting' || compare ? null : category
  const [values, setValues] = useState(initialValues)
  const [focus, setFocus] = useState(false)
  const [modal, setModal] = useState<'data'|'keys'|null>(null)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('av-theme') === 'dark' } catch { return false }
  })
  const a = useMemo(()=>trace(first,values), [first,values])
  const b = useMemo(()=>compare ? trace(second,values) : [], [second,values,compare])
  const player = usePlayer(Math.max(a.length, b.length) - 1)
  const {index, duration, reset} = player

  function select(id: SortId, left = true) {
    if (id === (left ? first : second)) return
    if (left) {
      if (id === second) secondSet(first)
      firstSet(id)
    } else {
      if (id === first) firstSet(second)
      secondSet(id)
    }
    reset()
  }
  function changeMode(next: Category) {
    if (category === next) return
    setCategory(next)
    reset()
  }
  function choose(id: Topic) {
    if (special) setChoices(prev => ({...prev, [special]: id}))
  }
  function toggleFocus(value?: boolean) {
    if (!compare) setFocus(prev => value ?? !prev)
  }
  function changeData(next: number[]) {
    setValues(next)
    setModal(null)
    reset()
  }
  function show(dialog: 'data'|'keys') {
    player.pause()
    setModal(dialog)
  }
  useEffect(()=>{
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {localStorage.setItem('av-theme', dark?'dark':'light')} catch { /* 本地浏览可禁用存储 */ }
  },[dark])

  useShortcuts(player, !modal && !special, toggleFocus)

  const playback = {index, duration, values}
  return <div className={focus ? 'app focus' : 'app'}>
    {!focus && <header className="top">
      <div className="shell">
        <Logo/>
        <nav aria-label="演示模式">
          {sections.map(([key, label, Icon])=>
            <button key={key} aria-pressed={key===category} onClick={()=>changeMode(key)}>
              <Icon/>{label}
            </button>)}
        </nav>
        <div className="utilities">
          <button onClick={()=>show('keys')} aria-label="快捷键" className="help"><Keyboard size={19}/><span>快捷键</span></button>
          <button className="icon-button" aria-label={dark?'切换浅色模式':'切换深色模式'}
            title={dark?'切换浅色模式':'切换深色模式'} onClick={()=>setDark(!dark)}>
            {dark ? <Sun size={19}/> : <Moon size={19}/>}
          </button>
        </div>
      </div>
    </header>}
    <main className="shell">
      {special ? <AppMode.Provider value={{focus, modalOpen: !!modal, toggleFocus}}>
        {!focus && <div className="toolbar topic-bar">
          <div className="topics" role="group" aria-label="选择演示">
            {catalog[special].map(([key,label,Icon]) =>
              <button key={key} aria-pressed={choices[special]===key} onClick={()=>choose(key)}><Icon/>{label}</button>)}
          </div>
        </div>}
        <Library id={choices[special]}/>
      </AppMode.Provider> : <>
      {!focus && <div className="toolbar">
        {!compare ? <div className="sorts" role="group" aria-label="选择排序算法">
          {sortIds.map(id=><button key={id} aria-pressed={id===first} onClick={()=>select(id)}>
            <SortIcon id={id}/>{algorithms[id].name}
          </button>)}
        </div> : <div className="compare-intro"><h1>算法对比</h1><span>同一组数据，每次各推进一步</span></div>}
        <div className="tools">
          <button onClick={()=>changeData(randomValues(values.length))}><Shuffle/>随机生成</button>
          <button onClick={()=>show('data')}><SlidersHorizontal/>自定义数据</button>
        </div>
      </div>}
      {compare ? <div className="duet paper">
        <div className="pair">
          <Stage key={first} {...playback} id={first} frames={a} select={id=>select(id)}/>
          <button className="flip icon-button" title="交换左右算法" aria-label="交换左右算法"
            onClick={()=>{firstSet(second);secondSet(first)}}><Repeat2 size={18}/></button>
          <Stage key={second} {...playback} id={second} frames={b} select={id=>select(id,false)}/>
        </div>
        <Legend hasPivot={first==='quick'||second==='quick'}/>
        <Controls player={player}/>
      </div> : <div className="workspace">
        <div className="paper studio">
          <Stage {...playback} id={first} frames={a} focus={focus} onFocus={()=>setFocus(!focus)}/>
          <Controls player={player}/>
        </div>
        {!focus && <Notes key={first} id={first} line={a[index].line}/>}
      </div>}
      </>}
    </main>
    {modal==='data' && <DataDialog values={values} close={()=>setModal(null)} apply={changeData}/>}
    {modal==='keys' && <KeysDialog close={()=>setModal(null)}/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
