import { useMemo, useState, type CSSProperties } from 'react'
import { ChevronDown, Crown, CornerUpLeft, Flag, MapPin, Shuffle, X } from 'lucide-react'
import { Lab } from '../Lab'
import {
  coordinates, mazeSize, mazeTrace, puzzleCode, queenTrace, sudokuBoards, sudokuTrace,
  type PuzzleFrame, type PuzzleId,
} from './solver'
import './puzzles.css'

const mazeSeeds = [46,86,118,194,284]
const settings = {
  queens: {
    english: 'N-Queens', pace: 150,
    detail: '每行只放一个皇后。用列号、行列之差与行列之和，排除同列或斜线相交的格子。若下一行无处可放，就撤销上一次选择。',
    facts: [['约束', '列与斜线'], ['搜索顺序', '逐行'], ['终点', '首个解']],
  },
  sudoku: {
    english: 'Sudoku', pace: 285,
    detail: '检查每个空格所在的行、列和九宫格，优先填候选数最少的格子。若某格没有可选数字，就撤销此前的尝试，直至出现其他选择。',
    facts: [['棋盘', '9 × 9'], ['候选数', '1 至 9'], ['选择', '最少优先']],
  },
  maze: {
    english: 'Maze Backtracking', pace: 340,
    detail: '每深入一格，就把坐标压入路径栈。走到死路时弹出栈顶，保留访问标记。到达出口后，栈中剩下的坐标依次组成一条通路。',
    facts: [['移动方向', '四邻域'], ['时间', 'O(V+E)'], ['目标', '找到通路']],
  },
} as const

function Queens({f,n}: {f:PuzzleFrame; n:number}) {
  const row = Math.floor(f.focus/n)
  return <div className="pz-board pz-queens" role="img" aria-label={`${n} 皇后棋盘，已放 ${f.path.length} 个`}>
    {f.cells.map((queen,i) => {
      const r = Math.floor(i/n), c = i%n
      const selecting = ['start','next','dead'].includes(f.action) && row === r
      const safe = selecting && f.choices.includes(c)
      const current = i===f.focus
      const undo = current && f.action==='undo'
      const cls = selecting ? safe ? 'safe' : 'blocked' : undo ? 'undo' : current ? 'now' : ''
      return <span key={i} className={cls || ((r+c)%2===0 ? 'light' : 'shade')} title={coordinates(i,n)}
        data-row={!c ? r+1 : ''} data-col={!r ? c+1 : ''}>
        {queen ? <Crown size="63%" strokeWidth={1.9}/> :
          undo || (selecting && !safe) ? <X size="40%"/> : safe ? <i/> : null}
      </span>
    })}
  </div>
}

function Sudoku({f,board}: {f:PuzzleFrame; board:string}) {
  const r = Math.floor(f.focus/9), c = f.focus%9
  return <div className="pz-board pz-sudoku" role="img" aria-label={`数独棋盘，已试填 ${f.path.length} 个数字`}>
    {f.cells.map((digit,i) => {
      const row = Math.floor(i/9), col = i%9
      const given = board[i]!=='0'
      const nearby = r===row || c===col || (Math.floor(row/3)===Math.floor(r/3) && Math.floor(col/3)===Math.floor(c/3))
      const active = f.focus === i
      const bad = active && (f.action==='undo' || f.action==='dead')
      const cls = active ? bad ? 'undo' : 'now' : nearby ? 'nearby' : ''
      return <span key={i} title={coordinates(i,9)} className={cls+(given?' given':'')}
        data-row={!col ? row+1 : ''} data-col={!row ? col+1 : ''}>
        {digit || (bad ? <X size="50%"/> : null)}
      </span>
    })}
  </div>
}

function Maze({f}: {f:PuzzleFrame}) {
  const n = mazeSize
  const start = n+1, end = n*n-n-2
  const points = f.path.map(p => [p%n+0.5, Math.floor(p/n)+0.5].join(',')).join(' ')
  return <div className="pz-board pz-maze" role="img" aria-label={`迷宫，当前路径含 ${f.path.length} 格`}>
    {f.cells.map((cell,i) =>
      <span key={i} className={cell===-1?'wall':cell===2?'past':cell===1?'path':''} title={coordinates(i,n)}>
        {i===start ? <MapPin size="95%"/> : i===end ? <Flag size="84%"/> : null}
      </span>)}
    <svg className="pz-route" viewBox={`0 0 ${n} ${n}`} aria-hidden="true">
      <polyline points={points} stroke="currentColor" strokeWidth=".22" fill="none"
        strokeLinecap="round" strokeLinejoin="round"/>
      {f.focus>=0 && f.action!=='done' && <circle cx={f.focus%n+0.5} cy={Math.floor(f.focus/n)+0.5}
        r=".31" fill={f.action==='undo'||f.action==='dead'?'var(--pz-red)':'var(--pz-orange)'}/>}
    </svg>
  </div>
}

function StackInfo({id, f, n}: {id:PuzzleId; f:PuzzleFrame; n:number}) {
  const column = (p:number)=>String(p%n+1)
  const candidates = f.choices.map(value => id==='queens' ? value+1 : value).join(' · ')
  let label = id==='queens' ? '可选列' : '候选数'
  let value = candidates || '无'
  if (id==='maze' || f.action==='undo') {
    label = '当前栈顶'
    value = f.path.length ? coordinates(f.path.at(-1)!,n) : '空栈'
  } else if (f.action==='done' || f.action==='fail') {
    label = '搜索结果'
    value = f.action==='done' ? '找到解' : '无解'
  } else if (id==='sudoku' && f.action==='start') value='待筛选'
  return <>
    <dl className="pz-stats">
      <div><dt>尝试</dt><dd>{f.attempts}</dd></div>
      <div><dt>撤销</dt><dd>{f.undos}</dd></div>
      <div><dt>栈深</dt><dd>{f.path.length}</dd></div>
    </dl>
    <div className="pz-inspect">
      <div>{label}<strong>{value}</strong></div>
      <div>{id==='queens'?'各行列号':'路径栈'}
        <span>
          {f.path.length===0 ? '空栈' : id==='queens'
            ? f.path.map(column).join(' · ')
            : (f.path.length>2 ? '… ' : '') + f.path.slice(-2).map(p=>coordinates(p,n)).join(' → ')}
        </span>
      </div>
    </div>
  </>
}

export function Puzzles({id}: {id:PuzzleId}) {
  const [size,setSize] = useState(8)
  const [sudoku,setSudoku] = useState(0)
  const [maze,setMaze] = useState(0)
  const n = id==='queens' ? size : id==='sudoku' ? 9 : mazeSize
  const title = id==='queens' ? n===8 ? '八皇后' : n+' 皇后' : id==='maze' ? '迷宫回溯' : '数独'
  const frames = useMemo(() => id==='queens' ? queenTrace(size) :
    id==='sudoku' ? sudokuTrace(sudoku) : mazeTrace(mazeSeeds[maze]), [id,size,sudoku,maze])
  const legend = {
    queens: ['安全位置','已放置','撤销位置'],
    sudoku: ['题面数字','试填数字','冲突 / 撤销'],
    maze: ['当前位置','路径栈','已撤回'],
  }[id]
  return <Lab title={title} {...settings[id]} code={puzzleCode[id]} frames={frames}>
    {(f,player) => {
      const next = frames.findIndex((frame,i)=>i>player.index && frame.action==='undo')
      return <div className={'pz-root pz-'+id+'-lab'} style={{'--n':n} as CSSProperties}>
        <div className={'pz-visual pz-'+f.action}>
          {id==='queens' ? <Queens f={f} n={n}/> : id==='sudoku'
            ? <Sudoku f={f} board={sudokuBoards[sudoku]}/> : <Maze f={f}/>}
          <div className="pz-legend">{legend.map(label=><span key={label}>{label}</span>)}</div>
        </div>
        <div className="pz-side">
          <div className="pz-tools">
            {id==='queens' ? <label className="pz-size">
              <select aria-label="棋盘大小" className="lab-input" value={n}
                onChange={e=>setSize(Number(e.target.value))}>
                {[3,4,5,6,7,8,9,10].map(k=><option value={k} key={k}>{k} × {k}</option>)}
              </select>
              <ChevronDown size={14}/>
            </label> : <button className="lab-btn" onClick={()=> id==='sudoku' ?
              setSudoku((sudoku+1)%sudokuBoards.length) : setMaze((maze+1)%mazeSeeds.length)}>
              <Shuffle size={14}/>{id==='sudoku'?'换题':'换迷宫'}
            </button>}
            <button className="lab-btn" title="跳到下一次撤销操作" disabled={next<0} onClick={()=>player.seek(next)}>
              <CornerUpLeft size={14}/>下一次回溯
            </button>
          </div>
          <StackInfo id={id} f={f} n={n}/>
        </div>
      </div>
    }}
  </Lab>
}
