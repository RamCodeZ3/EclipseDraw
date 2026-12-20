import type { Element, LinkElement, Point, ShapeElement } from '../types'
import { isColor } from './palette'
import { isIcon, SHAPES } from './shapes'

export const FILE_EXTENSION = '.eclipsedraw'

export type Drawing = { name: string; elements: Element[] }

export function serialize({ name, elements }: Drawing): string {
  return JSON.stringify({ type: 'eclipsedraw', version: 1, name, elements }, null, 2)
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const point = (v: unknown): v is Point =>
  !!v && typeof v === 'object' && num((v as Point).x) && num((v as Point).y)
const str = (v: unknown, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : '')
const within = (v: unknown, min: number, max: number, fallback: number) =>
  num(v) ? Math.min(max, Math.max(min, v)) : fallback

/** Reconstruye un elemento campo a campo; devuelve null si no es válido. */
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

/** Lee un archivo de EclipseDraw. Devuelve null si el contenido no lo es. */
export function parse(content: string): Drawing | null {
  try {
    const data = JSON.parse(content)
    if (data?.type !== 'eclipsedraw' || !Array.isArray(data.elements)) return null
    return { name: str(data.name, 120) || 'Sin título', elements: cleanElements(data.elements) }
  } catch {
    return null
  }
}
