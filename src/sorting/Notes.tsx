import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, CodeXml, Copy } from 'lucide-react'
import { code, type SortId } from './traces'
import { algorithms } from './catalog'

function highlight(line: string) {
  const token = /(\b(?:for|in|if|else|while|break|return|def|not|and|False|True|range|enumerate|swap|quick|merge_sort|sink|append)\b|\b\d+\b)/gu
  return line.split(token).map((word, i) => {
    if (i % 2 === 0) return word
    const syntax = /^(range|swap|enumerate|quick|merge_sort|sink|append)$/.test(word) ? 'function'
      : /^(True|False|\d+)$/.test(word) ? 'literal' : 'keyword'
    return <span key={i} className={syntax}>{word}</span>
  })
}

export function Notes({id, line}: {id: SortId; line: number}) {
  const details = algorithms[id]
  return <Explanation line={line} lines={code[id]} detail={details.detail} facts={[
    ['平均时间', details.time],
    ['平均空间', details.space, id === 'quick' ? '平均递归栈空间，最坏为 O(n)' : '不含动画快照'],
    ['稳定性', details.stable ? '稳定' : '不稳定', '相同数值的元素排序后是否保持原有相对顺序'],
  ]}/>
}

type Info = {
  detail: string
  facts: readonly (readonly [string, string, string?])[]
  lines: readonly string[]
  line: number
}

export function Explanation({detail, facts, lines, line}: Info) {
  const [feedback, setFeedback] = useState('')
  const block = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const area = block.current
    if (!area) return
    if (!line || line > lines.length) { area.scrollTop = 0; return }
    const row = area.children[line - 1] as HTMLElement
    const top = row.offsetTop - area.scrollTop
    if (top < 0 || top + row.clientHeight > area.clientHeight) {
      area.scrollTop = row.offsetTop - (area.clientHeight - row.clientHeight) / 2
    }
  }, [line, lines])

  useEffect(() => {
    if (!feedback) return
    const timeout = window.setTimeout(() => setFeedback(''), 1900)
    return () => clearTimeout(timeout)
  }, [feedback])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setFeedback('已复制')
    } catch {
      setFeedback('请选中代码手动复制')
    }
  }

  return <aside className="notes">
    <section className="paper theory">
      <h2><BookOpen/>算法原理</h2>
      <p>{detail}</p>
      <dl>
        {facts.map(([label, value, hint]) => <div key={label} title={hint}>
          <dt>{label}</dt>
          <dd className={value === '稳定' ? 'stable' : value === '不稳定' ? 'unstable' : ''}>{value}</dd>
        </div>)}
      </dl>
    </section>
    <section className="paper source">
      <header>
        <h2><CodeXml/>伪代码</h2>
        <span role="status">{feedback}</span>
        <button className="icon-button" title="复制伪代码" aria-label="复制伪代码" onClick={copyCode}>
          {feedback === '已复制' ? <Check size={17}/> : <Copy size={17}/>}
        </button>
      </header>
      <div ref={block} className="source-body" tabIndex={0} aria-label="伪代码，随动画高亮">
        {lines.map((text, i) =>
          <div key={i} className={'code-row' + (line === i+1 ? ' current' : '')}>
            <span className="line-num" aria-hidden>{i + 1}</span>
            <code>{highlight(text)}</code>
          </div>)}
      </div>
    </section>
  </aside>
}
