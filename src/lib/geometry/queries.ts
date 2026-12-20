import { CONTAINERS, isFrame } from '@/features/shapes/catalog'
import type { Box, Element, Point, ShapeElement } from '@/types'
import { boxOfPoints, center, contains, distance, inBox, intersects, unionBoxes } from './boxes'
import { type ElementMap, toMap } from './elementMap'
import { linkPoints } from './links'

export function boundsOf(el: Element, map: ElementMap): Box {
  if (el.type === 'link') return boxOfPoints(linkPoints(el, map))
  if (el.type === 'draw') return boxOfPoints(el.points)
  return { x: el.x, y: el.y, w: el.w, h: el.h }
}

export const boundsOfAll = (elements: Element[], map: ElementMap) =>
  unionBoxes(elements.map((e) => boundsOf(e, map)))

function segmentDistance(p: Point, a: Point, b: Point): number {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  if (!len2) return distance(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2))
  return distance(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) })
}

function nearLine(p: Point, points: Point[], tolerance: number): boolean {
  if (points.length === 1) return distance(p, points[0]) <= tolerance
  return points.some((q, i) => i > 0 && segmentDistance(p, points[i - 1], q) <= tolerance)
}

function insideShape(p: Point, el: ShapeElement, pad = 0): boolean {
  if (!inBox(p, el, pad)) return false
  if (isFrame(el.kind)) {
    // Only the border and the title strip: inside, it works like the canvas.
    const edge = 8 + pad
    const inner = { x: el.x + edge, y: el.y + Math.max(edge, el.fontSize * 1.3 + 14), w: el.w - edge * 2, h: 0 }
    inner.h = el.y + el.h - edge - inner.y
    return inner.w <= 0 || inner.h <= 0 || !inBox(p, inner)
  }
  const c = center(el)
  const nx = Math.abs(p.x - c.x) / (el.w / 2 + pad)
  const ny = Math.abs(p.y - c.y) / (el.h / 2 + pad)
  if (el.kind === 'ellipse' || el.kind === 'connector') return nx * nx + ny * ny <= 1
  if (el.kind === 'diamond') return nx + ny <= 1
  return true
}

export function hits(p: Point, el: Element, map: ElementMap, tolerance: number): boolean {
  switch (el.type) {
    case 'shape': return insideShape(p, el, tolerance / 2)
    case 'text': return inBox(p, el, tolerance / 2)
    case 'link': return nearLine(p, linkPoints(el, map), tolerance + el.strokeWidth / 2)
    case 'draw': return nearLine(p, el.points, tolerance + el.strokeWidth / 2)
  }
}

function segmentTouches(a: Point, b: Point, box: Box): boolean {
  let from = 0
  let to = 1
  for (const [start, delta, min, max] of [
    [a.x, b.x - a.x, box.x, box.x + box.w],
    [a.y, b.y - a.y, box.y, box.y + box.h],
  ]) {
    if (!delta) {
      if (start < min || start > max) return false
      continue
    }
    const [t1, t2] = [(min - start) / delta, (max - start) / delta]
    from = Math.max(from, Math.min(t1, t2))
    to = Math.min(to, Math.max(t1, t2))
  }
  return from <= to
}

/** Whether the selection box touches the element, even if only in part. */
export function touches(el: Element, box: Box, map: ElementMap): boolean {
  if (el.type === 'link' || el.type === 'draw') {
    const points = el.type === 'link' ? linkPoints(el, map) : el.points
    return points.some((p, i) => segmentTouches(points[Math.max(0, i - 1)], p, box))
  }
  if (!intersects(el, box)) return false
  // Working inside a zone doesn't select it: its border must be touched.
  return !(el.type === 'shape' && isFrame(el.kind) && contains(el, box))
}

export function topHit(p: Point, elements: Element[], map: ElementMap, tolerance: number) {
  for (let i = elements.length - 1; i >= 0; i--) {
    if (hits(p, elements[i], map, tolerance)) return elements[i]
  }
  return undefined
}

export function shapeAt(p: Point, elements: Element[], pad: number): ShapeElement | undefined {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i]
    if (el.type === 'shape' && insideShape(p, el, pad)) return el
  }
  return undefined
}

/** Adds the tables of the selected frames and the relations between selected tables. */
export function withMembers(ids: Iterable<string>, elements: Element[]): Set<string> {
  const all = new Set(ids)
  for (const e of elements) if (e.type === 'shape' && e.schemaId && all.has(e.schemaId)) all.add(e.id)
  for (const e of elements) if (e.type === 'link' && e.rel && all.has(e.startId!) && all.has(e.endId!)) all.add(e.id)
  return all
}

/** Adds whatever is inside the selected zones and screens, and above them. */
export function withContents(ids: ReadonlySet<string>, elements: Element[]): Set<string> {
  const all = withMembers(ids, elements)
  const map = toMap(elements)
  elements.forEach((box, i) => {
    if (!all.has(box.id) || box.type !== 'shape' || !CONTAINERS.has(box.kind)) return
    for (const el of elements.slice(i + 1)) if (contains(box, boundsOf(el, map))) all.add(el.id)
  })
  return all
}
