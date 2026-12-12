import { useMemo, useState } from 'react'
import { Lab } from '../Lab'
import { Scene } from './Scene'
import { generate, topics, type Frame, type Group } from './ai'
import { seq, letter } from './core'
const colors = ['#7355dc', '#088b84', '#c76920']
const X = (x: number) => 45 + 54 * x,
  Y = (y: number) => 280 - y * 26
function Plot({ f }: { f: Frame }) {
  const center = f.points?.[f.focus ?? -1]
  return (
    <svg className="ai-plot" viewBox="0 0 630 315" aria-label="样本与算法轨迹">
      <defs>
        <clipPath id="plot-area">
          <rect x="45" y="20" width="540" height="260" />
        </clipPath>
      </defs>
      {seq(6).map((i) => (
        <g key={i}>
          <path d={'M' + X(2 * i) + ' 20V280 M45 ' + Y(2 * i) + 'H585'} stroke="var(--line)" />
          <text x={X(2 * i)} y="302">
            {2 * i}
          </text>
          <text x="23" y={Y(2 * i) + 5}>
            {f.colors && f.curve && f.colors.includes(1) ? '' : 2 * i}
          </text>
        </g>
      ))}
      {f.colors && f.curve && f.colors.includes(1) && (
        <>
          <text x="24" y={Y(9)}>
            1
          </text>
          <text x="24" y={Y(1)}>
            0
          </text>
        </>
      )}
      <g clipPath="url(#plot-area)">
        {f.curve && (
          <polyline
            points={f.curve.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}
            fill="none"
            stroke="var(--theme)"
            strokeWidth="3.5"
          />
        )}
        {center && f.radius && (
          <ellipse
            cx={X(center[0])}
            cy={Y(center[1])}
            rx={54 * f.radius}
            ry={26 * f.radius}
            fill="#7957ed18"
            stroke="var(--theme)"
            strokeDasharray="5 4"
          />
        )}
        {f.centers?.length === 1 &&
          f.links?.map((j) => (
            <line
              key={j}
              x1={X(f.centers![0][0])}
              y1={Y(f.centers![0][1])}
              x2={X(f.points![j][0])}
              y2={Y(f.points![j][1])}
              stroke="var(--theme)"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
          ))}
      </g>
      {f.points?.map(([x, y], j) => (
        <g key={j} transform={'translate(' + X(x) + ',' + Y(y) + ')'}>
          {(f.focus === j || f.links?.includes(j)) && (
            <circle r="14" fill="none" stroke="#ec892c" strokeWidth="2" />
          )}
          <circle
            r="8"
            stroke="var(--paper)"
            strokeWidth="2"
            fill={f.colors ? colors[f.colors[j]] || '#9199ad' : '#ec892c'}
          />
          {f.points!.length > 1 && <text y="-15">{letter(j)}</text>}
        </g>
      ))}
      {f.centers?.map(([x, y], i) => (
        <g
          key={i}
          className="ai-cross"
          style={{ transform: 'translate(' + X(x) + 'px,' + Y(y) + 'px) rotate(45deg)' }}
        >
          <path d="M-11 0H11M0 -11V11" stroke="var(--paper)" strokeWidth="9" />
          <path
            d="M-11 0H11M0 -11V11"
            stroke={f.centers!.length === 1 ? '#e68021' : colors[i]}
            strokeWidth="5"
          />
        </g>
      ))}
    </svg>
  )
}
function Matrix({ f }: { f: Frame }) {
  const [y, x, n, i, j] = f.window || [-1, -1, 0, -1, -1]
  function grid(data: number[][], m: number, active: (r: number, c: number) => boolean, max: number) {
    return (
      <div className="ai-grid" style={{ gridTemplateColumns: 'repeat(' + m + ',1fr)' }}>
        {seq(m * m).map((t) => {
          const r = Math.floor(t / m),
            c = t % m,
            v = data[r]?.[c],
            a = (v || 0) / max
          return (
            <div
              key={t}
              className={active(r, c) ? 'marked' : ''}
              style={{
                background: 'rgba(105,78,218,' + (0.05 + 0.93 * a) + ')',
                color: a > 0.55 ? 'white' : 'var(--ink)',
              }}
            >
              {v == null ? '·' : f.heat ? (v * 100).toFixed(1) + '%' : v}
            </div>
          )
        })}
      </div>
    )
  }
  if (f.heat)
    return (
      <div className="ai-att">
        <small>注意力权重　列顺序为 我 / 喜欢 / 机器 / 学习</small>
        {grid(f.heat, 4, (r) => r === f.selected, 1)}
      </div>
    )
  return (
    <div className="ai-matrices">
      <section>
        输入 · 6 × 6{grid(f.pixels!, 6, (r, c) => r >= y && r < y + n && c >= x && c < x + n, 9)}
      </section>
      <section>
        输出 · {f.out!.length} × {f.out!.length}
        {grid(f.out!, f.out!.length, (r, c) => r === i && c === j, Math.max(9, ...f.out!.flat()))}
      </section>
    </div>
  )
}
export function AI({ group: g }: { group: Group }) {
  const [k, choose] = useState(0),
    [alt, flip] = useState(false),
    [index, set] = useState(1)
  const id = Number(g.at(-1)) * 4 + k
  const settings: Record<number, [string, number[]]> = {
    0: ['邻居数', [1, 3, 5, 7]],
    1: ['簇数', [2, 3]],
    2: ['半径', [14, 18, 24, 32]],
    11: ['初温', [1, 4, 9]],
    16: ['轮数', [2, 3, 4, 5]],
    18: ['K', [1, 3, 5, 6]],
    19: ['P', [50, 75, 90, 95]],
  }
  const [label, options] = settings[id] || (id >= 3 && id <= 7 ? ['学习率', [1, 4, 8]] : ['', [0, 0]])
  const level = options[index] ?? options[1]
  const lesson = useMemo(() => generate(g, k, alt, level), [g, k, alt, level])
  const variant =
    id === 17
      ? ['因果掩码', '双向注意力']
      : id >= 18
        ? ['抽样值 0.31', '抽样值 0.82']
        : id === 2
          ? ['最少 3 点', '最少 4 点']
          : ['示例一', '示例二']
  return (
    <Lab
      {...lesson}
      pace={680}
      facts={[
        ['所属专题', topics[g][0]],
        ['动画帧数', String(lesson.frames.length)],
        ['当前输入', variant[+alt]],
      ]}
    >
      {(f) => (
        <>
          <div className="lab-row">
            {topics[g].slice(1).map((name, i) => (
              <button
                key={name}
                className="lab-btn"
                aria-pressed={i === k}
                onClick={() => {
                  if (i !== k) {
                    choose(i)
                    set(1)
                  }
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="lab-row ai-options">
            {label && (
              <label>
                {label}
                <select
                  className="lab-input"
                  value={level}
                  onChange={(e) => set(options.indexOf(+e.target.value))}
                >
                  {options.map((v) => (
                    <option key={v} value={v}>
                      {id === 19 ? v / 100 : id >= 2 && id <= 7 ? v / 10 : v}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <span className="push">{variant[+alt]}</span>
            <button className="lab-btn" onClick={() => flip(!alt)}>
              切换示例
            </button>
          </div>
          {f.points && <Plot f={f} />}
          {(f.pixels || f.heat) && <Matrix f={f} />}
          {(f.diagram || f.rows || f.stats) && (
            <div className="ai-panel">
              <Scene f={f} />
            </div>
          )}
        </>
      )}
    </Lab>
  )
}
