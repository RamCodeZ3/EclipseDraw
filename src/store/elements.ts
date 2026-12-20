import { isSchema } from '@/features/database/schema'
import { CONTAINERS } from '@/features/shapes/catalog'
import { heightForText, withIconText } from '@/features/shapes/labels'
import { intersects } from '@/lib/geometry/boxes'
import { toMap } from '@/lib/geometry/elementMap'
import { linkPoints } from '@/lib/geometry/links'
import { withMembers } from '@/lib/geometry/queries'
import { textSize } from '@/lib/text'
import type { Element, Point, ShapeElement, Style } from '@/types'

/** Adds to the ids the rest of the groups they belong to. */
export function withGroups(ids: string[], elements: Element[]): string[] {
  const picked = new Set(ids)
  const groups = new Set(elements.filter((e) => picked.has(e.id) && e.groupId).map((e) => e.groupId))
  if (!groups.size) return ids
  return elements.filter((e) => picked.has(e.id) || (e.groupId && groups.has(e.groupId))).map((e) => e.id)
}

/** Removes the elements and leaves the arrows that used them loose, where they were. */
export function withoutElements(elements: Element[], ids: Set<string>): Element[] {
  const map = toMap(elements)
  return elements.filter((e) => !ids.has(e.id) &&
    // A relation missing one of its tables is nothing.
    !(e.type === 'link' && e.rel && (ids.has(e.startId!) || ids.has(e.endId!)))).map((e) => {
    if (e.type !== 'link') return e
    const loseStart = !!e.startId && ids.has(e.startId)
    const loseEnd = !!e.endId && ids.has(e.endId)
    if (!loseStart && !loseEnd) return e
    const points = linkPoints(e, map)
    return {
      ...e,
      ...(loseStart ? { startId: undefined, start: points[0] } : {}),
      ...(loseEnd ? { endId: undefined, end: points[points.length - 1] } : {}),
    }
  })
}

/** Only the requested elements; arrows that lose their shape stay where they are seen. */
export function pickElements(elements: Element[], ids: string[]): Element[] {
  const wanted = withMembers(ids, elements)
  return withoutElements(elements, new Set(elements.filter((e) => !wanted.has(e.id)).map((e) => e.id)))
}

/** The free spot closest to the shape. Zones and screens don't get in the way: things can go inside. */
export function freeSpot(el: ShapeElement, elements: Element[]): Point {
  const taken = elements.flatMap((e) =>
    e.type === 'text' || (e.type === 'shape' && (isSchema(el) || !CONTAINERS.has(e.kind))) ? [e] : [])
  const gap = 30
  for (let ring = 0; ring < 12; ring++) {
    const spots: Point[] = []
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) === ring) {
          spots.push({ x: el.x + i * (el.w + gap), y: el.y + j * (el.h + gap) })
        }
      }
    }
    // To the right first, the way a diagram is read.
    spots.sort((a, b) => Math.abs(a.y - el.y) - Math.abs(b.y - el.y) || b.x - a.x)
    const free = spots.find((p) => !taken.some((t) => intersects(t, { ...p, w: el.w, h: el.h })))
    if (free) return free
  }
  return { x: el.x, y: el.y }
}

export function applyText(el: Element, text: string): Element {
  if (el.type === 'text') return { ...el, text, ...textSize(text, el.fontSize) }
  if (el.type === 'shape') {
    const next = { ...el, text }
    return { ...next, h: heightForText(next) }
  }
  return el.type === 'link' ? { ...el, text } : el
}

export function styled(el: Element, p: Partial<Style>): Element {
  const common = {
    ...(p.stroke !== undefined ? { stroke: p.stroke } : {}),
    ...(p.strokeWidth !== undefined ? { strokeWidth: p.strokeWidth } : {}),
    ...(p.rough !== undefined ? { rough: p.rough } : {}),
  }
  if (el.type === 'draw') return { ...el, ...common }
  const font = p.fontSize !== undefined ? { fontSize: p.fontSize } : {}
  if (el.type === 'link') return { ...el, ...common, ...font, ...(p.route ? { route: p.route } : {}) }
  if (el.type === 'text') return applyText({ ...el, ...common, ...font }, el.text)
  const next = applyText({ ...el, ...common, ...font, ...(p.fill !== undefined ? { fill: p.fill } : {}) }, el.text)
  return next.type === 'shape' && p.iconText !== undefined ? withIconText(next, p.iconText) : next
}
