import { memo, useId, useMemo } from 'react'
import rough from 'roughjs'
import type { DrawElement, Element, LinkElement, ShapeElement, TextElement, ThemeName } from '../types'
import { arrowHead, drawPath, linkPath, linkPoints, midPoint, toMap } from '../lib/geometry'
import { detailOn, resolveColor, textOn } from '../lib/palette'
import { labelBox, shapePaths } from '../lib/shapes'
import { FONT, LINE_HEIGHT, measure, wrapText } from '../lib/text'

const generator = rough.generator()

type StrokeProps = {
  d: string
  stroke: string
  strokeWidth: number
  fill?: string
  rough: boolean
  seed: number
}

/** Un trazo limpio o, con el mismo camino, hecho a mano. */
function Stroke({ d, stroke, strokeWidth, fill = 'none', rough: byHand, seed }: StrokeProps) {
  const sketch = useMemo(() => {
    if (!byHand) return null
    const drawable = generator.path(d, {
      seed, stroke, strokeWidth, roughness: 1.3, bowing: 1.2, preserveVertices: true,
      ...(fill === 'none' ? {} : { fill, fillStyle: 'solid' }),
    })
    return generator.toPaths(drawable)
  }, [d, stroke, strokeWidth, fill, byHand, seed])

  if (!sketch) {
    return (
      <path d={d} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    )
  }
  return sketch.map((p, i) => (
    <path key={i} d={p.d} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.strokeWidth} strokeLinecap="round" />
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

type ViewProps<T> = { el: T; theme: ThemeName; hideText: boolean }

const ShapeView = memo(function ShapeView({ el, theme, hideText }: ViewProps<ShapeElement>) {
  const paths = useMemo(() => shapePaths(el.kind, el.w, el.h), [el.kind, el.w, el.h])
  const stroke = resolveColor(el.stroke, theme)
  const fill = resolveColor(el.fill, theme)
  const detail = detailOn(el.fill, el.stroke, theme)
  const box = labelBox(el.kind, el.w, el.h)
  const lines = el.text && !hideText ? wrapText(el.text, Math.max(box.w, 10), el.fontSize) : []
  const height = lines.length * el.fontSize * LINE_HEIGHT
  return (
    <g transform={`translate(${el.x} ${el.y})`}>
      {paths.map((p, i) => (
        <Stroke key={i} d={p.d} stroke={p.filled ? stroke : detail} strokeWidth={el.strokeWidth}
          rough={el.rough && !p.tiny} seed={el.seed + i}
          fill={p.filled ? fill : 'none'} />
      ))}
      {lines.length > 0 && (
        <Lines lines={lines} x={box.x + box.w / 2} top={box.y + (box.h - height) / 2} fontSize={el.fontSize}
          color={el.kind === 'user' ? resolveColor('ink', theme) : textOn(el.fill, theme)} anchor="middle" />
      )}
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
        {el.arrow && (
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
      case 'shape': return <ShapeView key={el.id} el={el} {...common} />
      case 'draw': return <DrawView key={el.id} el={el} {...common} />
      case 'text': return <TextView key={el.id} el={el} {...common} />
      case 'link': {
        const points = linkPoints(el, map)
        const mid = midPoint(points)
        return (
          <LinkView key={el.id} el={el} {...common} path={linkPath(points)}
            head={el.arrow ? arrowHead(points, el.strokeWidth) : ''} midX={mid.x} midY={mid.y} />
        )
      }
    }
  })
}
