import { isOperator } from '@/features/database/dbml'
import { isIcon, SHAPES } from '@/features/shapes/catalog'
import { isColor } from '@/features/style/palette'
import type { Column, Element, LinkElement, Point, ShapeElement } from '@/types'

export const FILE_EXTENSION = '.eclipsedraw'

export type Drawing = { name: string; elements: Element[] }

export function serializeDrawing({ name, elements }: Drawing): string {
  return JSON.stringify({ type: 'eclipsedraw', version: 1, name, elements }, null, 2)
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const point = (v: unknown): v is Point =>
  !!v && typeof v === 'object' && num((v as Point).x) && num((v as Point).y)
const str = (v: unknown, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : '')
const within = (v: unknown, min: number, max: number, fallback: number) =>
  num(v) ? Math.min(max, Math.max(min, v)) : fallback

function cleanColumns(raw: unknown): Column[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((c): Column[] => {
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !str(c.name)) return []
    const column: Column = { id: c.id, name: str(c.name, 80), type: str(c.type, 120) || 'varchar' }
    if (c.pk === true) column.pk = true
    if (c.notNull === true) column.notNull = true
    if (c.unique === true) column.unique = true
    if (c.extras) column.extras = str(c.extras)
    return [column]
  })
}

/** Rebuilds an element field by field; returns null if it is not valid. */
function cleanElement(raw: unknown): Element | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id) return null
  const base = {
    id: r.id,
    stroke: isColor(r.stroke) && r.stroke !== 'none' ? r.stroke : 'ink',
    strokeWidth: within(r.strokeWidth, 1, 20, 2),
    rough: r.rough === true,
    seed: within(r.seed, 1, 2 ** 31, 1),
    ...(typeof r.groupId === 'string' ? { groupId: r.groupId } : {}),
    ...(r.locked === true ? { locked: true } : {}),
  }
  const text = { text: str(r.text), fontSize: within(r.fontSize, 8, 400, 18) }

  if (r.type === 'draw') {
    const points = Array.isArray(r.points) ? r.points.filter(point).map(({ x, y }) => ({ x, y })) : []
    return points.length ? { ...base, type: 'draw', points } : null
  }
  if (r.type === 'link') {
    if (!point(r.start) || !point(r.end)) return null
    const link: LinkElement = {
      ...base, ...text, type: 'link',
      start: { x: r.start.x, y: r.start.y }, end: { x: r.end.x, y: r.end.y },
      arrow: r.arrow !== false, route: r.route === 'elbow' ? 'elbow' : 'straight',
    }
    if (typeof r.startId === 'string') link.startId = r.startId
    if (typeof r.endId === 'string') link.endId = r.endId
    if (isOperator(r.rel)) {
      Object.assign(link, { rel: r.rel, arrow: false, startField: str(r.startField), endField: str(r.endField) })
      if (r.extras) link.extras = str(r.extras)
    }
    return link
  }
  if (!num(r.x) || !num(r.y) || !num(r.w) || !num(r.h) || r.w <= 0 || r.h <= 0) return null
  const box = { x: r.x, y: r.y, w: r.w, h: r.h }
  if (r.type === 'text') return text.text ? { ...base, ...text, ...box, type: 'text' } : null
  if (r.type === 'shape' && typeof r.kind === 'string' && Object.hasOwn(SHAPES, r.kind)) {
    return {
      ...base, ...text, ...box, type: 'shape',
      kind: r.kind as ShapeElement['kind'], fill: isColor(r.fill) ? r.fill : 'paper',
      ...(r.bare === true && isIcon(r.kind as ShapeElement['kind']) ? { bare: true } : {}),
      ...(r.kind === 'dbtable' ? { columns: cleanColumns(r.columns), schemaId: str(r.schemaId) } : {}),
      ...(r.kind === 'schema' && r.code ? { code: str(r.code, 200_000) } : {}),
      ...(r.extras ? { extras: str(r.extras, 100_000) } : {}),
    }
  }
  return null
}

export function cleanElements(raw: unknown): Element[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  return raw.map(cleanElement).filter((el): el is Element => {
    if (!el || seen.has(el.id)) return false
    seen.add(el.id)
    return true
  })
}

/** Reads an EclipseDraw file. Returns null if the content is not one. */
export function parseDrawing(content: string): Drawing | null {
  try {
    const data = JSON.parse(content)
    if (data?.type !== 'eclipsedraw' || !Array.isArray(data.elements)) return null
    return { name: str(data.name, 120) || 'Untitled', elements: cleanElements(data.elements) }
  } catch {
    return null
  }
}
