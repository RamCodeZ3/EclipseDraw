import { memo, useMemo } from 'react'
import { TableView } from '@/features/database/TableView'
import { ShapeView } from '@/features/shapes/ShapeView'
import { resolveColor } from '@/features/style/palette'
import { toMap } from '@/lib/geometry/elementMap'
import { arrowHead, drawPath, linkPath, linkPoints, midPoint, relationPaths } from '@/lib/geometry/links'
import type { DrawElement, Element, TextElement, ThemeName } from '@/types'
import { Lines } from './Lines'
import { LinkView } from './LinkView'
import type { ViewProps } from './viewProps'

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

/** The drawing. Shared by the canvas and the export, so they always match. */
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
