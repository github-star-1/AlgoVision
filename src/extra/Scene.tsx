import type { Diagram, Shot } from './core'
const palette = ['#7254dc', '#148a89', '#ca7136', '#3274be', '#b54276', '#62763a']
function Network({ nodes, links }: Diagram) {
  const points = new Map(nodes.map((n) => [n.id, n]))
  const wide = (s: string) => Math.max(40, s.length * 10 + 14)
  return (
    <svg className="ex-map" viewBox="0 0 720 280">
      <defs>
        <marker id="ex-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill="context-stroke" />
        </marker>
      </defs>
      {links.map(({ a, b, label, tone, arrow }, i) => {
        const u = points.get(a)!,
          v = points.get(b)!
        const x = v.x - u.x,
          y = v.y - u.y,
          len = Math.hypot(x, y) || 1
        const gap =
          wide(v.label) === 40 ? 21 / len : Math.min((wide(v.label) / 2 + 1) / Math.abs(x), 21 / Math.abs(y))
        return (
          <g key={i}>
            <line
              x1={u.x}
              y1={u.y}
              x2={v.x - gap * x}
              y2={v.y - gap * y}
              stroke={tone === 'hot' ? '#ef872d' : tone === 'ok' ? '#17a586' : '#96a2b8'}
              strokeWidth={tone ? 3 : 2}
              markerEnd={arrow ? 'url(#ex-arrow)' : undefined}
            />
            {label && (
              <text
                x={u.x + x * 0.5}
                y={u.y + y * 0.5}
                stroke="var(--paper)"
                strokeWidth="7"
                paintOrder="stroke"
              >
                {label}
              </text>
            )}
          </g>
        )
      })}
      {nodes.map(({ id, x, y, label, tone }) => (
        <g key={id} className={'ex-node ' + tone} style={{ transform: 'translate(' + x + 'px,' + y + 'px)' }}>
          <rect x={-wide(label) / 2} y="-20" width={wide(label)} height="40" rx={wide(label) > 40 ? 9 : 20} />
          <text y="1">{label}</text>
        </g>
      ))}
    </svg>
  )
}
export function Scene({ f }: { f: Shot }) {
  let end = 0
  const x = (v: number) => 24 + v * 3.36
  return (
    <div className="ex-scene">
      {f.stats && (
        <div className="ex-stats">
          {f.stats.map(([key, v]) => (
            <span key={key}>
              {key} <strong>{v}</strong>
            </span>
          ))}
        </div>
      )}
      {f.diagram && <Network {...f.diagram} />}
      {f.plot && (
        <svg className="ex-map" viewBox="0 0 720 256">
          {[0, 50, 100, 150, 199].map((v) => (
            <g key={v}>
              <text x={x(v)} y="13">
                {v}
              </text>
              <path d={'M' + x(v) + ' 30v220'} stroke="var(--line)" strokeDasharray="5 4" />
            </g>
          ))}
          <polyline
            points={f.plot.map((v, i) => x(v) + ',' + (40 + i * 17)).join(' ')}
            stroke="var(--theme)"
            strokeWidth="3"
            fill="none"
          />
          {f.plot.map((v, i) => (
            <circle
              key={i}
              cx={x(v)}
              cy={40 + i * 17}
              r="6"
              fill={i === f.plot!.length - 1 ? '#ed862d' : 'var(--theme)'}
            />
          ))}
        </svg>
      )}
      {f.rods && (
        <div className="ex-rods">
          {f.rods.map((r, i) => (
            <div key={i}>
              {r.map((v) => (
                <b key={v} style={{ width: 15 + v * 16 + '%', background: palette[v] }}>
                  {v}
                </b>
              ))}
              <small>{'ABC'[i]}</small>
            </div>
          ))}
        </div>
      )}
      {f.band && (
        <div className="ex-scroll">
          <div className="ex-band">
            {!f.band.length
              ? '等待 CPU 分配'
              : f.band.map(({ name, size, tone }, i) => {
                  const start = end
                  end += size
                  return (
                    <div
                      key={i}
                      style={{ flex: size, background: palette[Number(tone)] }}
                      title={name + ' · ' + start + '–' + end}
                    >
                      {name}
                      <small>{start}</small>
                      {i === f.band!.length - 1 && <small>{end}</small>}
                    </div>
                  )
                })}
          </div>
        </div>
      )}
      {f.table && (
        <div className="ex-scroll">
          <table>
            <tbody>
              {f.table.map((r, i) => (
                <tr key={i}>
                  {r.map((v, j) => (
                    <td
                      key={j}
                      className={
                        i > 0 && i - 1 === f.selected && (f.column == null || f.column === j) ? 'hot' : ''
                      }
                    >
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {f.rows && (
        <div className="ex-scroll">
          {f.rows.map(({ label, items, active, good, style }, i) => (
            <div key={i} className={'ex-strip ' + style}>
              <span>{label}</span>
              {!items.length
                ? '—'
                : items.map((v, j) => (
                    <b
                      key={j}
                      className={
                        v === '' ? 'blank' : active.includes(j) ? 'hot' : good.includes(j) ? 'ok' : ''
                      }
                      style={
                        style === 'bar'
                          ? { height: 26 + (95 * Number(v)) / Math.max(1, ...items.map(Number)) }
                          : undefined
                      }
                    >
                      {v}
                    </b>
                  ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
