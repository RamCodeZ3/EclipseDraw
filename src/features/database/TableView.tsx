import { memo } from 'react'
import { Lines } from '@/features/canvas/Lines'
import { Stroke } from '@/features/canvas/Stroke'
import type { ViewProps } from '@/features/canvas/viewProps'
import { ICONS } from '@/features/shapes/icons'
import { shapePaths } from '@/features/shapes/paths'
import { resolveColor, textOn } from '@/features/style/palette'
import { LINE_HEIGHT, measure } from '@/lib/text'
import type { ShapeElement } from '@/types'
import { badges, badgeSize, badgeWidth, headHeight, keySize, rowHeight, TABLE_PAD, typeSize } from './tableMetrics'

const KEY = ICONS.auth

/** Database table: a header with its name and one row per column. */
export const TableView = memo(function TableView({ el, theme }: ViewProps<ShapeElement>) {
  const { w, h, fontSize, columns = [] } = el
  const head = headHeight(fontSize)
  const row = rowHeight(fontSize)
  const fill = el.fill === 'none' ? 'paper' : el.fill
  const stroke = resolveColor(el.stroke, theme)
  const ink = resolveColor('ink', theme)
  const muted = resolveColor('muted', theme)
  const common = { stroke, strokeWidth: el.strokeWidth, rough: el.rough }
  const key = keySize(fontSize)
  const r = 10
  return (
    <g transform={`translate(${el.x} ${el.y})`}>
      <Stroke {...common} d={shapePaths('dbtable', w, h)[0].d} seed={el.seed} fill={resolveColor('paper', theme)} />
      <Stroke {...common} seed={el.seed + 1} fill={resolveColor(fill, theme)}
        d={`M0 ${head}V${r}Q0 0 ${r} 0H${w - r}Q${w} 0 ${w} ${r}V${head}Z`} />
      <Lines lines={[el.text]} x={TABLE_PAD} top={(head - fontSize * LINE_HEIGHT) / 2} fontSize={fontSize}
        color={textOn(fill, theme)} anchor="start" />
      {!columns.length && (
        <Lines lines={['No columns']} x={TABLE_PAD} top={head + 3 + (row - fontSize * LINE_HEIGHT) / 2}
          fontSize={fontSize} color={muted} anchor="start" />
      )}
      {columns.map((c, i) => {
        const mid = head + 3 + (i + 0.5) * row
        const name = measure(c.name, fontSize)
        let right = w - TABLE_PAD
        const marks = badges(c).reverse().map((text) => {
          const width = badgeWidth(text, fontSize)
          right -= width + 6
          return { text, width, x: right + 6 }
        })
        const size = typeSize(fontSize)
        const small = badgeSize(fontSize)
        return (
          <g key={c.id}>
            <Lines lines={[c.name]} x={TABLE_PAD} top={mid - (fontSize * LINE_HEIGHT) / 2} fontSize={fontSize} color={ink} anchor="start" />
            {c.pk && (
              <path d={KEY} transform={`translate(${TABLE_PAD + name + 6} ${mid - key / 2}) scale(${key / 24})`} fill="none"
                stroke={resolveColor('amber', theme)} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            )}
            <Lines lines={[c.type]} x={right - measure(c.type, size)} top={mid - (size * LINE_HEIGHT) / 2} fontSize={size} color={muted} anchor="start" />
            {marks.map((m) => (
              <g key={m.text}>
                <rect x={m.x} y={mid - small * 0.85} width={m.width} height={small * 1.7} rx={3} fill={resolveColor('soft', theme)} />
                <Lines lines={[m.text]} x={m.x + m.width / 2} top={mid - (small * LINE_HEIGHT) / 2} fontSize={small} color={ink} anchor="middle" />
              </g>
            ))}
          </g>
        )
      })}
    </g>
  )
})
