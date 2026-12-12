import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Keyboard, SlidersHorizontal, X } from 'lucide-react'
import { maxSize, minSize, parseValues, randomValues, initialValues } from './sorting/catalog'

export function Dialog({title, close, children}: {title: ReactNode; close: () => void; children: ReactNode}) {
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = modal.current!
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={modal} aria-labelledby="dialog-title" onCancel={close}
    onClick={e => {if (e.target === e.currentTarget) close()}}>
    <div className="dialog-inner">
      <header><h2 id="dialog-title">{title}</h2>
        <button className="icon-button" onClick={close} aria-label="关闭"><X size={20}/></button>
      </header>
      {children}
    </div>
  </dialog>
}

export function DataDialog({values, close, apply}: {
  values: number[]; close: () => void; apply: (v:number[]) => void
}) {
  const [text, setText] = useState(values.join(', '))
  const [size, setSize] = useState(values.length)
  const [error, setError] = useState('')
  function update(list: number[]) {
    setText(list.join(', '))
    setSize(list.length)
    setError('')
  }
  function rearrange(direction: number) {
    try {
      update(parseValues(text).sort((a, b) => direction * (a - b)))
    } catch (e) { setError((e as Error).message) }
  }
  return <Dialog title={<><SlidersHorizontal/>自定义数据</>} close={close}>
    <form onSubmit={e=>{
      e.preventDefault()
      try { apply(parseValues(text)) } catch (err) { setError((err as Error).message) }
    }}>
      <div className="size-row">
        <label htmlFor="size">随机生成</label>
        <input type="range" id="size" min={minSize} max={maxSize} value={size}
          onChange={e=>update(randomValues(e.target.valueAsNumber))}/>
        <output htmlFor="size">{size} 个</output>
      </div>
      <div className="presets">
        <button type="button" onClick={()=>update(randomValues(size))}>换一组</button>
        <button type="button" onClick={()=>rearrange(1)}>升序</button>
        <button type="button" onClick={()=>rearrange(-1)}>逆序</button>
        <button type="button" onClick={()=>update(initialValues)}>默认数据</button>
      </div>
      <label htmlFor="numbers">输入数组</label>
      <textarea id="numbers" value={text} rows={3} spellCheck={false} placeholder="例如 12, 8, 15, 3"
        onChange={e=>{
          setText(e.target.value)
          setError('')
          try {setSize(parseValues(e.target.value).length)} catch { /* 提交时校验 */ }
        }}/>
      <p role="status" className={error?'error':''}>{error || `输入 ${minSize}–${maxSize} 个 −99 到 99 之间的整数，用逗号或空格分隔。`}</p>
      <footer><button type="button" onClick={close}>取消</button><button className="primary">应用数据</button></footer>
    </form>
  </Dialog>
}

export function KeysDialog({close}:{close:()=>void}) {
  return <Dialog title={<><Keyboard/>键盘快捷键</>} close={close}>
    <dl className="keys">
      {[
        ['播放 / 暂停','空格'], ['上一步 / 下一步','←','→'], ['回到起点','R'],
        ['跳到演示结果','End'], ['专注模式（单算法）','F'], ['退出专注模式 / 关闭窗口','Esc'],
      ].map(([label,...keys])=><div key={label}><dt>{label}</dt>
        <dd>{keys.map(k=><kbd key={k}>{k}</kbd>)}</dd>
      </div>)}
    </dl>
  </Dialog>
}
