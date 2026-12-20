import type { Ref } from 'react'
import Scene from '@/features/canvas/Scene'
import { CANVAS_COLOR } from '@/features/style/palette'
import { toMap } from '@/lib/geometry/elementMap'
import { boundsOfAll } from '@/lib/geometry/queries'
import type { Element, ThemeName } from '@/types'

const MARGIN = 32

/** The drawing as an image: cropped to its content, with or without background. */
export default function Drawing({ elements, theme, background, className, ref }: {
  elements: Element[]
  theme: ThemeName
  background: boolean
  className?: string
  ref?: Ref<SVGSVGElement>
}) {
  const box = boundsOfAll(elements, toMap(elements)) ?? { x: 0, y: 0, w: 1, h: 1 }
  const x = Math.floor(box.x - MARGIN)
  const y = Math.floor(box.y - MARGIN)
  const w = Math.ceil(box.w + MARGIN * 2)
  const h = Math.ceil(box.h + MARGIN * 2)
  return (
    <svg ref={ref} viewBox={`${x} ${y} ${w} ${h}`} className={className} role="img" aria-label="Preview">
      {background && <rect x={x} y={y} width={w} height={h} fill={CANVAS_COLOR[theme]} />}
      <Scene elements={elements} theme={theme} />
    </svg>
  )
}
