import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Lab } from '../Lab'
import { Scene } from './Scene'
import { menu, build, example, type Group } from './menu'

export function Extra({ group: g }: { group: Group }) {
  const [k, choose] = useState(0)
  const [alt, toggle] = useState(false)
  const [custom, setCustom] = useState<{ key: string; values: number[]; param: number; text: string[] }>()
  const [edit, setEdit] = useState(false)
  const [error, setError] = useState('')
  const { list, param, text } = example(g, k, alt)
  const key = g + (['os0', 'os1', 'os2', 'os3', 'ds0'].includes(g) ? '' : g === 'ds3' && k < 2 ? 'match' : k)
  const current = custom?.key === key ? custom : undefined
  const values = current?.values ?? list?.values ?? []
  const strings = current?.text ?? text ?? []
  const n = current?.param || param?.value || 0
  const lesson = useMemo(() => build(g, k, alt, values, n, strings), [g, k, alt, current])
  const variant =
    g === 'os4' && k !== 1
      ? k === 0
        ? ['安全', '不安全']
        : ['有序取叉', '循环等待']
      : g === 'ds2' && (k === 1 || k === 2)
        ? ['无环', k === 1 ? '带负环' : '存在环']
        : g === 'ds1' && k === 4
          ? ['大顶堆', '小顶堆']
          : ['示例一', '示例二']
  return (
    <Lab
      {...lesson}
      pace={650}
      facts={[
        ['所属专题', menu[g][0]],
        ['动画帧数', String(lesson.frames.length)],
        ['当前输入', current ? '自定义' : variant[+alt]],
      ]}
    >
      {(f, player) => (
        <>
          <div className="lab-row ex-tabs">
            {menu[g].slice(1).map((name, i) => (
              <button
                className="lab-btn"
                key={name}
                aria-pressed={i === k}
                onClick={() => {
                  choose(i)
                  setEdit(false)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="lab-row ex-tools">
            <span>{current ? '自定义' : variant[+alt]}</span>
            {param && (
              <strong>
                {param.label} {n}
              </strong>
            )}
            <button
              className="lab-btn push"
              onClick={() => {
                toggle(!alt)
                if (g !== 'ds1' || k !== 4) setCustom(undefined)
                setEdit(false)
              }}
            >
              <RefreshCw />
              {variant[0] === '示例一' ? '换一组' : '切换至' + variant[+!alt]}
            </button>
            {(list || param || text) && (
              <button
                className="lab-btn"
                onClick={() => {
                  player.pause()
                  setError('')
                  setEdit(!edit)
                }}
              >
                {edit ? '收起' : '设置输入'}
              </button>
            )}
          </div>
          {edit && (
            <form
              className="lab-row ex-form"
              onSubmit={(e) => {
                e.preventDefault()
                const data = new FormData(e.currentTarget)
                const a = list
                  ? String(data.get('values'))
                      .trim()
                      .split(/[，,\s]+/)
                      .map((v) => (/^\d+$/.test(v) ? Number(v) : NaN))
                  : []
                if (
                  list &&
                  (a.length < list.least ||
                    a.length > list.limit ||
                    a.some((v) => !Number.isInteger(v) || v < list.min || v > list.max))
                ) {
                  setError(
                    '请输入 ' +
                      list.least +
                      '–' +
                      list.limit +
                      ' 个 ' +
                      list.min +
                      '–' +
                      list.max +
                      ' 的整数，用空格或逗号分隔',
                  )
                  return
                }
                setCustom({
                  key,
                  values: a,
                  param: Number(data.get('n')),
                  text: data.getAll('text').map(String),
                })
                setEdit(false)
              }}
            >
              {list && (
                <label>
                  {list.label}
                  <input
                    className="lab-input"
                    required
                    name="values"
                    defaultValue={values.join(' ')}
                    maxLength={100}
                  />
                </label>
              )}
              {text &&
                strings.map((s, i) => (
                  <label key={i}>
                    {(k === 3 ? ['源串', '目标串'] : ['文本', '模式'])[i]}
                    <input
                      className="lab-input"
                      name="text"
                      required
                      pattern="[a-zA-Z0-9]+"
                      title="请输入英文字母或数字"
                      maxLength={k === 3 ? 8 : 14}
                      defaultValue={s}
                    />
                  </label>
                ))}
              {param && (
                <label>
                  {param.label}
                  <input
                    className="lab-input"
                    name="n"
                    required
                    type="number"
                    min={param.min}
                    max={param.max}
                    defaultValue={n}
                  />
                </label>
              )}
              <button className="lab-btn primary">应用</button>
              {error && <span role="alert">{error}</span>}
            </form>
          )}
          <Scene f={f} />
        </>
      )}
    </Lab>
  )
}
