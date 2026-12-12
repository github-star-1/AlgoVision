import { useMemo, useState } from 'react'
import { Lab } from '../Lab'
import { trace, inputs, names, stages, vocab, type Snapshot, type Matrix } from './transformer'
import './transformer.css'

const settings = [
  ['起始位置', [0, 5, 50]],
  ['可见范围', [0, 1]],
  ['温度', [0.5, 1, 2]],
  ['堆叠层数', [1, 2]],
] as const
function Heat({ m, f, index }: { m: Matrix; f: Snapshot; index: number }) {
  const labels = f.stage === 8 && f.tokens.length === m.length ? f.tokens : f.source
  const att = f.tag === '归一化' || f.tag === '分头'
  return (
    <section className="tf-heat">
      <strong>
        {f.labels?.[index] ?? '隐藏状态'}　{m.length} × {m[0].length}
      </strong>
      <table>
        <thead>
          <tr>
            <th />
            {m[0].map((_, j) => (
              <th key={j}>{att ? f.source[j] : 'd' + j}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {m.map((r, i) => (
            <tr key={i} className={f.row === i ? 'tf-focus' : ''}>
              <th>{labels[i]}</th>
              {r.map((v, j) => {
                const a = Number.isFinite(v)
                  ? Math.min(0.97, 0.07 + Math.abs(v) * (f.tag === '归一化' ? 0.94 : 0.48))
                  : 0
                return (
                  <td
                    key={j}
                    title={String(v)}
                    style={{
                      background: 'rgba(' + (v < 0 ? '12,132,134,' : '104,76,219,') + a + ')',
                      color: a > 0.6 ? 'white' : 'var(--ink)',
                    }}
                  >
                    {Number.isNaN(v) ? '·' : v === -Infinity ? '−∞' : v.toFixed(2)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
function Bars({ f }: { f: Snapshot }) {
  const values = f.values!,
    max = Math.max(...values.map(Math.abs), 1)
  return (
    <div className="tf-bars">
      {vocab.map((w, i) => (
        <div key={w} className={i === f.chosen ? 'tf-win' : ''}>
          <span>{w}</span>
          <div>
            <b
              style={{
                width: (Math.abs(values[i]) * 100) / max + '%',
                background: values[i] < 0 ? '#188984' : undefined,
              }}
            />
          </div>
          <strong>{f.stage === 12 ? values[i].toFixed(2) : (values[i] * 100).toFixed(2) + '%'}</strong>
        </div>
      ))}
    </div>
  )
}
function MapView({ f, depth }: { f: Snapshot; depth: number }) {
  const s = f.stage
  const box = (i: number, x: number, y: number, w = 176) => (
    <g key={i} className={s === i ? 'tf-live' : i < s ? 'tf-past' : ''}>
      <rect x={x} y={y} width={w} height={29} rx={7} />
      <text x={x + w / 2} y={y + 19}>
        {stages[i]}
      </text>
    </g>
  )
  return (
    <svg className="tf-flow" viewBox="0 0 680 328" aria-label="编码器与解码器数据流">
      <defs>
        <marker id="tf-tip" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill="context-stroke" />
        </marker>
      </defs>
      <text x="111" y="19">
        编码器 · {s < 5 ? f.layer : depth}/{depth}
      </text>
      <text x="368" y="19">
        解码器 · {s >= 5 ? f.layer : 1}/{depth}
      </text>
      <text x="588" y="19">
        第 {f.tokens.length - (f.tag === '追加' ? 1 : 0)} 轮
      </text>
      <g fill="none" stroke="var(--muted)" strokeWidth="1.6" markerEnd="url(#tf-tip)">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={'M111 ' + (62 + 40 * i) + 'v11'} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={'M368 ' + (62 + 40 * i) + 'v11'} />
        ))}
        <path d="M199 207H239V167H280" className={s === 8 ? 'tf-link' : ''} />
        <path d="M456 287H490V87H514" className={s === 12 ? 'tf-link' : ''} />
        <path d="M589 102V132" />
        <path d="M589 162V192" />
        <path
          d="M664 207H674V314H265V47H280"
          strokeDasharray="5 4"
          className={f.tag === '追加' ? 'tf-link' : ''}
        />
        {[0, 2, 5, 7, 9].map((i) => (
          <path
            key={i}
            d={'M' + (i < 5 ? 23 : 280) + ' ' + (47 + 40 * (i < 5 ? i : i - 5)) + 'h-10v80h10'}
            strokeDasharray="3 3"
          />
        ))}
      </g>
      <text x="238" y="154">
        K / V
      </text>
      {[0, 1, 2, 3, 4].map((i) => box(i, 23, 33 + i * 40))}
      {[5, 6, 7, 8, 9, 10, 11].map((i) => box(i, 280, 33 + (i - 5) * 40))}
      {[12, 13, 14].map((i) => box(i, 514, 73 + (i - 12) * 60, 150))}
      <text x="111" y="256">
        虚线 · 残差连接
      </text>
      <text x="588" y="252">
        非 EOS 时
      </text>
      <text x="588" y="272">
        回填目标前缀
      </text>
    </svg>
  )
}
export function Transformer() {
  const [mode, select] = useState(0),
    [sample, change] = useState(0),
    [option, set] = useState(0)
  const lesson = useMemo(() => trace(mode, sample, option), [mode, sample, option])
  const [label, choices] = settings[mode]
  return (
    <Lab
      {...lesson}
      pace={850}
      facts={[
        ['隐藏维度', '8'],
        ['注意力头', '2 × 4 维'],
        ['模型', '教学示例'],
      ]}
    >
      {(f) => (
        <div className={'tf tf-mode-' + mode}>
          <div className="lab-row">
            {names.map((n, i) => (
              <button
                className="lab-btn"
                key={n}
                aria-pressed={mode === i}
                onClick={() => {
                  if (mode !== i) {
                    select(i)
                    set([0, 0, 1, 2][i])
                  }
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="lab-row tf-tools">
            <label>
              输入
              <select
                className="lab-input"
                style={{ appearance: 'auto' }}
                value={sample}
                onChange={(e) => change(+e.target.value)}
              >
                {inputs.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {label}
              <select
                className="lab-input"
                style={{ appearance: 'auto' }}
                value={option}
                onChange={(e) => set(+e.target.value)}
              >
                {choices.map((v) => (
                  <option key={v} value={v}>
                    {mode === 1 ? (v ? '因果掩码' : '双向') : v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {mode >= 2 && (
            <div className="tf-tokens">
              <span>目标前缀</span>
              {f.tokens.map((w, i) => (
                <b key={i}>{w}</b>
              ))}
              {f.tag === '停止' && f.chosen === 7 && <b>EOS</b>}
            </div>
          )}
          <div className="tf-body">
            {mode === 3 && (
              <div className="tf-scroll">
                <MapView f={f} depth={option} />
              </div>
            )}
            {mode !== 3 && f.matrices && (
              <div className="tf-scroll">
                <div className="tf-mats">
                  {f.matrices.map((m, i) => (
                    <Heat key={i} m={m} f={f} index={i} />
                  ))}
                </div>
              </div>
            )}
            {mode === 0 && f.row != null && (
              <div className="tf-caption">位置 {option + f.row}　·　偶数列 sin　·　奇数列 cos</div>
            )}
            {mode === 2 && f.stage <= 0 && (
              <div className="tf-words">
                {f.source.map((w, i) => (
                  <b key={i}>
                    {w}
                    <small>{f.values ? 'ID ' + f.values[i] : '词元 ' + (i + 1)}</small>
                  </b>
                ))}
              </div>
            )}
            {mode === 2 && f.stage === 5 && <div className="tf-caption">{f.tokens.join('　→　')}　→　？</div>}
            {mode === 2 && f.stage >= 12 && f.values && <Bars f={f} />}
            {mode === 2 && f.stage === 14 && !f.values && (
              <div className="tf-caption">
                {f.tokens.slice(1).join(' ')} {f.tag === '停止' ? '✓' : '…'}
              </div>
            )}
            {mode === 3 && (
              <div className="tf-caption">
                {f.matrices
                  ? '当前张量　' +
                    f.matrices[0].length +
                    ' × 8　·　末行前四维　' +
                    f.matrices[0]
                      .at(-1)!
                      .slice(0, 4)
                      .map((v) => v.toFixed(2))
                      .join('　')
                  : f.values
                    ? '最高分词元　' +
                      vocab[f.values.indexOf(Math.max(...f.values))] +
                      '　·　' +
                      (f.stage === 12
                        ? 'Logit ' + Math.max(...f.values).toFixed(2)
                        : (100 * Math.max(...f.values)).toFixed(1) + '%')
                    : f.tokens.slice(1).join(' ')}
              </div>
            )}
          </div>
        </div>
      )}
    </Lab>
  )
}
