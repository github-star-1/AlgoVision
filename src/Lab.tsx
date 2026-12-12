import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import { CircleCheck, Maximize2, Minimize2, ScanLine } from 'lucide-react'
import { usePlayer, useShortcuts, type Player } from './player'
import { Controls } from './Controls'
import { Explanation } from './sorting/Notes'

export const AppMode = createContext({
  focus: false, modalOpen: false, toggleFocus: (_?: boolean) => {},
})

export type Frame = {line:number; message:string; tag?:string}

interface LabProps<F extends Frame> {
  title: string
  english: string
  detail: string
  facts: readonly (readonly [string, string, string?])[]
  code: readonly string[]
  frames: readonly F[]
  pace?: number
  autoPlay?: boolean
  children: (frame:F, player:Player) => ReactNode
}

// 非排序演示共用此壳。帧是只读快照，控件和伪代码始终读取同一个帧号。
export function Lab<F extends Frame>({title, english, detail, facts, code, frames, pace, children, autoPlay}: LabProps<F>) {
  const {focus, modalOpen, toggleFocus} = useContext(AppMode)
  const player = usePlayer(frames.length - 1, pace)
  const previous = useRef(frames)
  const index = previous.current === frames ? player.index : 0
  const frame = frames[index]
  const done = index === frames.length - 1
  useLayoutEffect(() => {
    if (previous.current !== frames) {
      previous.current = frames
      if (autoPlay) player.replay()
      else player.reset()
    }
    if (modalOpen && player.playing) player.pause()
  }, [frames, autoPlay, modalOpen, player])
  useShortcuts(player, !modalOpen, toggleFocus)
  return <div className="workspace lab-workspace">
    <div className="paper studio">
      <section className="stage" aria-label={title+'动画'}>
        <div className="stage-head">
          <h1>{title} <span lang="en">{english}</span></h1>
          <button className="icon-button expand" aria-label={focus?'退出专注模式':'专注模式'}
            title={focus?'退出专注模式 (F)':'专注模式 (F)'} onClick={()=>toggleFocus()}>
            {focus ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}
          </button>
        </div>
        <div className="lab-canvas">{children(frame,player)}</div>
        <div className={'explain' + (done ? ' done' : '')}>
          <span className="action">{done ? <CircleCheck size={16}/> : <ScanLine size={16}/>}{frame.tag || (done?'完成':index?'执行':'准备')}</span>
          <span>{frame.message}</span>
        </div>
      </section>
      <Controls player={player}/>
    </div>
    {!focus && <Explanation key={title} line={frame.line} detail={detail} facts={facts} lines={code}/>}
  </div>
}
