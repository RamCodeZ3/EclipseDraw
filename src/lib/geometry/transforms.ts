import type { Box, Element, Point } from '@/types'

export function moveElement(el: Element, dx: number, dy: number): Element {
  const shift = (p: Point) => ({ x: p.x + dx, y: p.y + dy })
  if (el.type === 'link') return { ...el, start: shift(el.start), end: shift(el.end) }
  if (el.type === 'draw') return { ...el, points: el.points.map(shift) }
  return { ...el, x: el.x + dx, y: el.y + dy }
}

/** Takes an element from box `from` to box `to`. */
export function scaleElement(el: Element, from: Box, to: Box): Element {
  const sx = from.w ? to.w / from.w : 1
  const sy = from.h ? to.h / from.h : 1
  const map = (p: Point) => ({ x: to.x + (p.x - from.x) * sx, y: to.y + (p.y - from.y) * sy })
  if (el.type === 'link') return { ...el, start: map(el.start), end: map(el.end) }
  if (el.type === 'draw') return { ...el, points: el.points.map(map) }
  const corner = map(el)
  if (el.type === 'text') {
    const fontSize = Math.max(8, Math.round(el.fontSize * sy))
    const k = fontSize / el.fontSize
    return { ...el, ...corner, w: el.w * k, h: el.h * k, fontSize }
  }
  // Tables are as big as their columns need: they only change position.
  if (el.kind === 'dbtable') return { ...el, ...corner }
  return { ...el, ...corner, w: Math.max(20, el.w * sx), h: Math.max(20, el.h * sy) }
}

export type Guide = { axis: 'x' | 'y'; at: number; from: number; to: number }

/** Snap that aligns `box` with the edges or centers of the other shapes. */
export function snapBox(box: Box, others: Box[], tolerance: number) {
  const guides: Guide[] = []
  const solve = (axis: 'x' | 'y'): number => {
    const size = axis === 'x' ? 'w' : 'h'
    const cross = axis === 'x' ? 'y' : 'x'
    const crossSize = axis === 'x' ? 'h' : 'w'
    const marks = (b: Box) => [b[axis], b[axis] + b[size] / 2, b[axis] + b[size]]
    let best: { delta: number; at: number; other: Box } | undefined
    for (const other of others) {
      for (const m of marks(other)) {
        for (const own of marks(box)) {
          const delta = m - own
          if (Math.abs(delta) <= tolerance && (!best || Math.abs(delta) < Math.abs(best.delta))) {
            best = { delta, at: m, other }
          }
        }
      }
    }
    if (!best) return 0
    guides.push({
      axis,
      at: best.at,
      from: Math.min(box[cross], best.other[cross]),
      to: Math.max(box[cross] + box[crossSize], best.other[cross] + best.other[crossSize]),
    })
    return best.delta
  }
  return { dx: solve('x'), dy: solve('y'), guides }
}
