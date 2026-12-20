import { DEFAULT_STYLE, makeShape } from '@/lib/create'
import { center, inBox, unionBoxes } from '@/lib/geometry/boxes'
import type { Element, ShapeElement } from '@/types'
import { cleanName, isRelation, isSchema, isTable, tablesOf, uniqueName } from './schema'
import { tableSize } from './tableMetrics'

export const PAD = 48
export const TITLE = 60

/** Frames grow so they always surround their tables. */
export function growSchemas(elements: Element[]): Element[] {
  let changed = false
  const next = elements.map((e) => {
    if (!isSchema(e)) return e
    const tables = tablesOf(elements, e.id)
    const box = unionBoxes([e, ...tables.map((t) => ({
      x: t.x - PAD, y: t.y - TITLE, w: t.w + PAD * 2, h: t.h + TITLE + PAD,
    }))])!
    if (box.x === e.x && box.y === e.y && Math.abs(box.w - e.w) < 0.01 && Math.abs(box.h - e.h) < 0.01) return e
    changed = true
    return { ...e, ...box }
  })
  return changed ? next : elements
}

/** After every change: each table has a frame, a size and its own name, and each relation joins two columns. */
export function tidySchemas(elements: Element[]): Element[] {
  if (!elements.some((e) => isTable(e) || isSchema(e) || isRelation(e))) return elements
  const frames = elements.filter(isSchema)
  let fresh: ShapeElement | undefined
  const names = new Map<string, string[]>()

  let next = elements.map((e) => {
    if (!isTable(e)) return e
    let schemaId = e.schemaId
    if (!frames.some((f) => f.id === schemaId)) {
      const c = center(e)
      const around = frames.findLast((f) => inBox(c, f))
      if (!around && !fresh) {
        fresh = { ...makeShape('schema', c, DEFAULT_STYLE), x: e.x - PAD, y: e.y - TITLE, w: e.w + PAD * 2, h: e.h + TITLE + PAD }
      }
      schemaId = (around ?? fresh)!.id
    }
    const used = names.get(schemaId!) ?? []
    const text = uniqueName(cleanName(e.text) || 'table', used)
    names.set(schemaId!, [...used, text])
    const size = tableSize({ ...e, text })
    if (schemaId === e.schemaId && text === e.text && size.w === e.w && size.h === e.h) return e
    return { ...e, ...size, schemaId, text }
  })
  if (fresh) next = [fresh, ...next]

  const tables = new Map(next.filter(isTable).map((t) => [t.id, t]))
  const has = (id?: string, field?: string) => tables.get(id ?? '')?.columns?.some((c) => c.id === field)
  next = next.filter((e) => !isRelation(e) || (
    has(e.startId, e.startField) && has(e.endId, e.endField) &&
    tables.get(e.startId!)!.schemaId === tables.get(e.endId!)!.schemaId))

  next = growSchemas(next)
  return next.length === elements.length && next.every((e, i) => e === elements[i]) ? elements : next
}
