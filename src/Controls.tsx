import { ChevronDown, Gauge, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react'
import type { Player } from './player'
import { speeds } from './sorting/catalog'

export function Controls({player}: {player: Player}) {
  const {index, last, playing, seek, step, speed, toggle, setSpeed, reset} = player
  const playLabel = playing ? '暂停' : index === last ? '重新播放' : '播放'
  return <div className="controls" role="group" aria-label="播放控制">
    <div className="timeline">
      <label htmlFor="progress">步骤 <b>{index}</b> <span>/ {last}</span></label>
      <input id="progress" type="range" aria-label="动画进度" min="0" max={last}
        value={index} onChange={e=>seek(e.target.valueAsNumber)}
        style={{backgroundSize: `${index / last * 100}% 100%`}}/>
    </div>
    <div className="controller">
      <button className="reset" onClick={reset} aria-label="重置" title="重置 (R)"><RotateCcw size={17}/>重置</button>
      <div className="transport">
        <button className="transport-icon" onClick={()=>step(-1)} disabled={!index} aria-label="上一步" title="上一步 (←)"><SkipBack size={20}/></button>
        <button className="play" onClick={toggle} title={playLabel+' (空格)'} aria-label={playLabel}>
          {playing ? <Pause size={23}/> : <Play size={23}/>}
        </button>
        <button className="transport-icon" onClick={()=>step(1)} disabled={index === last} aria-label="下一步" title="下一步 (→)"><SkipForward size={20}/></button>
      </div>
      <label className="speed">
        <Gauge size={17}/>
        <select aria-label="播放速度" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>
          {speeds.map(s=><option key={s} value={s}>{s}×</option>)}
        </select>
        <ChevronDown size={14}/>
      </label>
    </div>
  </div>
}
