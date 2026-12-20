import { useMemo } from 'react'
import rough from 'roughjs'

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

/** A clean stroke or, along the same path, a hand-drawn one. */
export function Stroke({ d, stroke, strokeWidth, fill = 'none', rough: byHand, seed, dashed }: StrokeProps) {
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
