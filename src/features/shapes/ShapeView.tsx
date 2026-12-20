import { memo, useMemo } from 'react'
import { Lines } from '@/features/canvas/Lines'
import { Stroke } from '@/features/canvas/Stroke'
import type { ViewProps } from '@/features/canvas/viewProps'
import { detailOn, resolveColor, textOn } from '@/features/style/palette'
import { LINE_HEIGHT, wrapText } from '@/lib/text'
import type { Box, ShapeElement } from '@/types'
import { isIcon, isRecord } from './catalog'
import { isLabelOutside, labelAlign, labelBox } from './labels'
import { shapePaths } from './paths'

/** Table or class: centered title with rows below. */
function Record({ lines, width, box, fontSize, color, line, strokeWidth }: {
  lines: string[]
  width: number
  box: Box
  fontSize: number
  color: string
  line: string
  strokeWidth: number
}) {
  const lh = fontSize * LINE_HEIGHT
  const top = box.y + lh + 12
  const rows = lines.slice(1)
  return (
    <>
      <Lines lines={lines.slice(0, 1)} x={width / 2} top={box.y} fontSize={fontSize} color={color} anchor="middle" />
      <Lines lines={rows.map((r) => (r === '--' ? '' : r))} x={box.x} top={top} fontSize={fontSize} color={color} anchor="start" />
      {rows.map((r, i) => r === '--' && (
        <path key={i} d={`M0 ${top + lh * (i + 0.5)}H${width}`} stroke={line} strokeWidth={strokeWidth} />
      ))}
    </>
  )
}

export const ShapeView = memo(function ShapeView({ el, theme, hideText }: ViewProps<ShapeElement>) {
  const paths = useMemo(() => shapePaths(el.kind, el.w, el.h, el.fontSize, el.bare),
    [el.kind, el.w, el.h, el.fontSize, el.bare])
  const stroke = resolveColor(el.stroke, theme)
  const fill = resolveColor(el.fill, theme)
  const detail = isIcon(el.kind) ? stroke : detailOn(el.fill, el.stroke, theme)
  const box = labelBox(el.kind, el.w, el.h)
  const lines = el.text && !hideText && !el.bare ? wrapText(el.text, Math.max(box.w, 10), el.fontSize) : []
  const height = lines.length * el.fontSize * LINE_HEIGHT
  const { left, top } = labelAlign(el.kind)
  const color = isLabelOutside(el.kind) ? resolveColor('ink', theme) : textOn(el.fill, theme)
  return (
    <g transform={`translate(${el.x} ${el.y})`}>
      {paths.map((p, i) => {
        const path = (
          <Stroke key={i} d={p.d} stroke={p.filled ? stroke : detail} strokeWidth={el.strokeWidth / (p.at?.k ?? 1)}
            rough={el.rough && !p.tiny} seed={el.seed + i} dashed={p.dashed}
            fill={p.filled ? fill : 'none'} />
        )
        return p.at ? <g key={i} transform={`translate(${p.at.x} ${p.at.y}) scale(${p.at.k})`}>{path}</g> : path
      })}
      {lines.length > 0 && (isRecord(el.kind) ? (
        <Record lines={lines} width={el.w} box={box} fontSize={el.fontSize} color={color} line={detail}
          strokeWidth={el.strokeWidth} />
      ) : (
        <Lines lines={lines} x={left ? box.x : box.x + box.w / 2} top={top ? box.y : box.y + (box.h - height) / 2}
          fontSize={el.fontSize} color={color} anchor={left ? 'start' : 'middle'} />
      ))}
    </g>
  )
})
