import { memo, useId, useMemo } from 'react'
import rough from 'roughjs'
import type { Box, DrawElement, Element, LinkElement, ShapeElement, TextElement, ThemeName } from '../types'
import { arrowHead, drawPath, linkPath, linkPoints, midPoint, relationPaths, toMap } from '../lib/geometry'
import { ICONS } from '../lib/icons'
import { detailOn, resolveColor, textOn } from '../lib/palette'
import { isIcon, isLabelOutside, isRecord, labelAlign, labelBox, shapePaths } from '../lib/shapes'
import { badges, badgeSize, badgeWidth, headHeight, keySize, rowHeight, TABLE_PAD, typeSize } from '../lib/table'
import { FONT, LINE_HEIGHT, measure, wrapText } from '../lib/text'

const generator = rough.generator()

type StrokeProps = {
  d: string
  stroke: string
  strokeWidth: number
  fill?: string
  rough: boolean
  seed: number
  dashed?: boolean
}

/** Un trazo limpio o, con el mismo camino, hecho a mano. */
function Stroke({ d, stroke, strokeWidth, fill = 'none', rough: byHand, seed, dashed }: StrokeProps) {
  const sketch = useMemo(() => {
    if (!byHand) return null
    const drawable = generator.path(d, {
      seed, stroke, strokeWidth, roughness: 1.3, bowing: 1.2, preserveVertices: true,
      ...(fill === 'none' ? {} : { fill, fillStyle: 'solid' }),
    })
    return generator.toPaths(drawable)
  }, [d, stroke, strokeWidth, fill, byHand, seed])

  const dash = dashed ? `${strokeWidth * 4} ${strokeWidth * 4}` : undefined
  if (!sketch) {
    return (
      <path strokeDasharray={dash} d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    )
  }
  return sketch.map((p, i) => (
    <path key={i} strokeDasharray={dash} d={p.d} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
  ))
}

type LinesProps = {
  lines: string[]
  x: number
  top: number
  fontSize: number
  color: string
  anchor: 'start' | 'middle'
}

function Lines({ lines, x, top, fontSize, color, anchor }: LinesProps) {
  const lh = fontSize * LINE_HEIGHT
  return (
    <text fontFamily={FONT} fontSize={fontSize} fill={color} textAnchor={anchor} xmlSpace="preserve">
      {lines.map((line, i) => (
        <tspan key={i} x={x} y={top + lh * (i + 0.5) + fontSize * 0.34}>{line}</tspan>
      ))}
    </text>
  )
}

/** Tabla o clase: título centrado y filas debajo. */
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

type ViewProps<T> = { el: T; theme: ThemeName; hideText: boolean }

const ShapeView = memo(function ShapeView({ el, theme, hideText }: ViewProps<ShapeElement>) {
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

const KEY = ICONS.auth

/** Tabla de base de datos: cabecera con su nombre y una fila por columna. */
const TableView = memo(function TableView({ el, theme }: ViewProps<ShapeElement>) {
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
        <Lines lines={['Sin columnas']} x={TABLE_PAD} top={head + 3 + (row - fontSize * LINE_HEIGHT) / 2}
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

type LinkViewProps = ViewProps<LinkElement> & { path: string; head: string; midX: number; midY: number }

const LinkView = memo(function LinkView({ el, theme, hideText, path, head, midX, midY }: LinkViewProps) {
  const maskId = `corte${useId().replace(/\W/g, '')}`
  const stroke = resolveColor(el.stroke, theme)
  const lines = el.text && !hideText ? el.text.split('\n') : []
  const w = Math.max(0, ...lines.map((l) => measure(l, el.fontSize))) + 12
  const h = lines.length * el.fontSize * LINE_HEIGHT + 4
  return (
    <g>
      {lines.length > 0 && (
        // La línea se corta bajo la etiqueta, también al exportar sin fondo.
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-1e6} y={-1e6} width={2e6} height={2e6}>
          <rect x={-1e6} y={-1e6} width={2e6} height={2e6} fill="#fff" />
          <rect x={midX - w / 2} y={midY - h / 2} width={w} height={h} fill="#000" />
        </mask>
      )}
      <g mask={lines.length ? `url(#${maskId})` : undefined}>
        <Stroke d={path} stroke={stroke} strokeWidth={el.strokeWidth} rough={el.rough} seed={el.seed} />
        {head && (
          <Stroke d={head} stroke={stroke} strokeWidth={el.strokeWidth} rough={el.rough} seed={el.seed + 1} />
        )}
      </g>
      {lines.length > 0 && (
        <Lines lines={lines} x={midX} top={midY - h / 2 + 2} fontSize={el.fontSize}
          color={resolveColor('ink', theme)} anchor="middle" />
      )}
    </g>
  )
})

const DrawView = memo(function DrawView({ el, theme }: ViewProps<DrawElement>) {
  return (
    <path d={drawPath(el.points)} fill="none" stroke={resolveColor(el.stroke, theme)}
      strokeWidth={el.strokeWidth * 1.5} strokeLinecap="round" strokeLinejoin="round" />
  )
})

const TextView = memo(function TextView({ el, theme, hideText }: ViewProps<TextElement>) {
  if (hideText) return null
  return (
    <Lines lines={el.text.split('\n')} x={el.x} top={el.y} fontSize={el.fontSize}
      color={resolveColor(el.stroke, theme)} anchor="start" />
  )
})

type SceneProps = { elements: Element[]; theme: ThemeName; editingId?: string | null }

/** El dibujo. Lo usan el lienzo y la exportación, así que siempre coinciden. */
export default function Scene({ elements, theme, editingId }: SceneProps) {
  const map = useMemo(() => toMap(elements), [elements])
  return elements.map((el) => {
    const common = { theme, hideText: el.id === editingId }
    switch (el.type) {
      case 'shape': return el.kind === 'dbtable' ? <TableView key={el.id} el={el} {...common} /> : <ShapeView key={el.id} el={el} {...common} />
      case 'draw': return <DrawView key={el.id} el={el} {...common} />
      case 'text': return <TextView key={el.id} el={el} {...common} />
      case 'link': {
        const points = linkPoints(el, map)
        const mid = midPoint(points)
        const relation = el.rel ? relationPaths(points, el.rel) : null
        return (
          <LinkView key={el.id} el={el} {...common} path={linkPath(relation?.line ?? points)}
            head={relation ? relation.marks : el.arrow ? arrowHead(points, el.strokeWidth) : ''} midX={mid.x} midY={mid.y} />
        )
      }
    }
  })
}
