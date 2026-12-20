import type { Box, Element, LinkElement, Point, ShapeElement } from '../types'
import { CONTAINERS, isFrame } from './shapes'
import { rowY } from './table'

export type ElementMap = ReadonlyMap<string, Element>

export const toMap = (elements: Element[]): ElementMap => new Map(elements.map((e) => [e.id, e]))

export const center = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function boxFrom(a: Point, b: Point): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
}

export function boxOfPoints(points: Point[]): Box {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity
  for (const p of points) {
    x1 = Math.min(x1, p.x); y1 = Math.min(y1, p.y)
    x2 = Math.max(x2, p.x); y2 = Math.max(y2, p.y)
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
}

export function unionBoxes(boxes: Box[]): Box | null {
  if (!boxes.length) return null
  return boxOfPoints(boxes.flatMap((b) => [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y + b.h }]))
}

export const inBox = (p: Point, b: Box, pad = 0) =>
  p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad

export const intersects = (a: Box, b: Box) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

export const contains = (outer: Box, inner: Box) =>
  inner.x >= outer.x && inner.y >= outer.y &&
  inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h

// --- Conexiones ---------------------------------------------------------

const GAP = 5

/** Punto del contorno de la forma en dirección a `toward`. */
function outlinePoint(shape: ShapeElement, toward: Point): Point {
  const c = center(shape)
  const dx = toward.x - c.x
  const dy = toward.y - c.y
  if (!dx && !dy) return c
  const rx = shape.w / 2 + GAP
  const ry = shape.h / 2 + GAP
  let t: number
  if (shape.kind === 'ellipse' || shape.kind === 'connector') t = 1 / Math.hypot(dx / rx, dy / ry)
  else if (shape.kind === 'diamond') t = 1 / (Math.abs(dx) / rx + Math.abs(dy) / ry)
  else t = 1 / Math.max(Math.abs(dx) / rx, Math.abs(dy) / ry)
  return { x: c.x + dx * t, y: c.y + dy * t }
}

function boundShape(id: string | undefined, map: ElementMap): ShapeElement | undefined {
  const el = id ? map.get(id) : undefined
  return el?.type === 'shape' ? el : undefined
}

/** Tramo recto mínimo al salir de una tabla: ahí va la marca de la relación. */
const STUB = 34

/** Relación entre columnas: sale siempre por los lados, a la altura de cada fila. */
function relationPoints(link: LinkElement, a: ShapeElement | undefined, b: ShapeElement | undefined): Point[] {
  const boxA: Box = a ?? { ...link.start, w: 0, h: 0 }
  const boxB: Box = b ?? { ...link.end, w: 0, h: 0 }
  const y1 = a ? rowY(a, link.startField) : boxA.y
  const y2 = b ? rowY(b, link.endField) : boxB.y
  const [right1, right2] = [boxA.x + boxA.w, boxB.x + boxB.w]
  const route = (x1: number, mid: number, x2: number): Point[] =>
    Math.abs(y1 - y2) < 1 && (x2 - x1) * (mid - x1) > 0 && (x1 - x2) * (mid - x2) > 0
      ? [{ x: x1, y: y1 }, { x: x2, y: y2 }]
      : [{ x: x1, y: y1 }, { x: mid, y: y1 }, { x: mid, y: y2 }, { x: x2, y: y2 }]
  if (boxB.x - right1 >= STUB * 2) return route(right1, (right1 + boxB.x) / 2, boxB.x)
  if (boxA.x - right2 >= STUB * 2) return route(boxA.x, (boxA.x + right2) / 2, right2)
  // Una encima de otra: la línea las rodea por el lado que quede más cerca.
  const right = Math.abs(right1 - right2) <= Math.abs(boxA.x - boxB.x)
  return right
    ? route(right1, Math.max(right1, right2) + STUB, right2)
    : route(boxA.x, Math.min(boxA.x, boxB.x) - STUB, boxB.x)
}

/** Marcas de una relación (uno, muchos, opcional) y la línea que las une, sin pisarlas. */
export function relationPaths(points: Point[], rel: string): { line: Point[]; marks: string } {
  const line = [...points]
  let marks = ''
  const end = (tip: number, next: number, many: boolean, optional: boolean) => {
    const p = points[tip]
    const d = Math.sign(points[next].x - p.x) || 1
    const at = (n: number) => p.x + d * n
    marks += many
      ? `M${p.x} ${p.y - 7}L${at(12)} ${p.y}L${p.x} ${p.y + 7}M${p.x} ${p.y}H${at(12)}`
      : `M${at(9)} ${p.y - 7}V${p.y + 7}M${p.x} ${p.y}H${at(12)}`
    if (optional) marks += `M${at(12)} ${p.y}a4 4 0 1 1 ${d * 8} 0a4 4 0 1 1 ${-d * 8} 0`
    line[tip] = { x: at(optional ? 20 : 12), y: p.y }
  }
  const core = rel.replace(/\?/g, '')
  end(0, 1, core === '>' || core === '<>', rel.startsWith('?'))
  end(points.length - 1, points.length - 2, core === '<' || core === '<>', rel.endsWith('?'))
  return { line, marks }
}

/** Puntos por los que pasa una flecha o línea, ya unida a sus formas. */
export function linkPoints(link: LinkElement, map: ElementMap): Point[] {
  const a = boundShape(link.startId, map)
  const b = boundShape(link.endId, map)
  if (link.rel) return relationPoints(link, a, b)
  const from = a ? center(a) : link.start
  const to = b ? center(b) : link.end

  if (link.route === 'straight') {
    return [a ? outlinePoint(a, to) : from, b ? outlinePoint(b, from) : to]
  }

  const boxA: Box = a ?? { ...from, w: 0, h: 0 }
  const boxB: Box = b ?? { ...to, w: 0, h: 0 }
  const gapX = Math.max(boxB.x - boxA.x - boxA.w, boxA.x - boxB.x - boxB.w)
  const gapY = Math.max(boxB.y - boxA.y - boxA.h, boxA.y - boxB.y - boxB.h)
  const exit = (box: Box, bound: boolean, axis: 'x' | 'y', sign: number): Point => {
    const c = center(box)
    const g = bound ? GAP : 0
    return axis === 'x'
      ? { x: c.x + sign * (box.w / 2 + g), y: c.y }
      : { x: c.x, y: c.y + sign * (box.h / 2 + g) }
  }

  if (gapX >= gapY) {
    const s = Math.sign(to.x - from.x) || 1
    const p = exit(boxA, !!a, 'x', s)
    const q = exit(boxB, !!b, 'x', -s)
    if (Math.abs(p.y - q.y) < 1) return [p, q]
    const mid = (p.x + q.x) / 2
    return [p, { x: mid, y: p.y }, { x: mid, y: q.y }, q]
  }
  const s = Math.sign(to.y - from.y) || 1
  const p = exit(boxA, !!a, 'y', s)
  const q = exit(boxB, !!b, 'y', -s)
  if (Math.abs(p.x - q.x) < 1) return [p, q]
  const mid = (p.y + q.y) / 2
  return [p, { x: p.x, y: mid }, { x: q.x, y: mid }, q]
}

export function linkPath(points: Point[], radius = 12): string {
  let d = `M${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const [prev, p, next] = [points[i - 1], points[i], points[i + 1]]
    const r1 = Math.min(radius, distance(prev, p) / 2)
    const r2 = Math.min(radius, distance(p, next) / 2)
    const r = Math.min(r1, r2)
    const toward = (q: Point): Point => {
      const len = distance(p, q) || 1
      return { x: p.x + ((q.x - p.x) / len) * r, y: p.y + ((q.y - p.y) / len) * r }
    }
    const a = toward(prev)
    const b = toward(next)
    d += `L${a.x} ${a.y}Q${p.x} ${p.y} ${b.x} ${b.y}`
  }
  const last = points[points.length - 1]
  return `${d}L${last.x} ${last.y}`
}

export function arrowHead(points: Point[], strokeWidth: number): string {
  const tip = points[points.length - 1]
  const prev = points[points.length - 2]
  const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x)
  const size = Math.min(9 + strokeWidth * 2, Math.max(4, distance(tip, prev)))
  const wing = (turn: number) =>
    `${tip.x - size * Math.cos(angle + turn)} ${tip.y - size * Math.sin(angle + turn)}`
  return `M${wing(0.5)}L${tip.x} ${tip.y}L${wing(-0.5)}`
}

/** Mitad del recorrido: ahí va la etiqueta de la conexión. */
export function midPoint(points: Point[]): Point {
  let total = 0
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i])
  let left = total / 2
  for (let i = 1; i < points.length; i++) {
    const len = distance(points[i - 1], points[i])
    if (len > 0 && left <= len) {
      const t = left / len
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
      }
    }
    left -= len
  }
  return points[0]
}

// --- Lápiz ----------------------------------------------------------------

export function drawPath(points: Point[]): string {
  if (points.length === 1) return `M${points[0].x} ${points[0].y}h0.01`
  let d = `M${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i]
    const next = points[i + 1]
    d += `Q${p.x} ${p.y} ${(p.x + next.x) / 2} ${(p.y + next.y) / 2}`
  }
  const last = points[points.length - 1]
  return `${d}L${last.x} ${last.y}`
}

// --- Consultas ------------------------------------------------------------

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

export function insideShape(p: Point, el: ShapeElement, pad = 0): boolean {
  if (!inBox(p, el, pad)) return false
  if (isFrame(el.kind)) {
    // Solo el borde y la franja del título: dentro se trabaja como en el lienzo.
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

/** Si el recuadro de selección toca el elemento, aunque sea solo una parte. */
export function touches(el: Element, box: Box, map: ElementMap): boolean {
  if (el.type === 'link' || el.type === 'draw') {
    const points = el.type === 'link' ? linkPoints(el, map) : el.points
    return points.some((p, i) => segmentTouches(points[Math.max(0, i - 1)], p, box))
  }
  if (!intersects(el, box)) return false
  // Trabajar dentro de una zona no la selecciona: hay que tocar su borde.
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

/** Añade las tablas de los recuadros elegidos y las relaciones entre tablas elegidas. */
export function withMembers(ids: Iterable<string>, elements: Element[]): Set<string> {
  const all = new Set(ids)
  for (const e of elements) if (e.type === 'shape' && e.schemaId && all.has(e.schemaId)) all.add(e.id)
  for (const e of elements) if (e.type === 'link' && e.rel && all.has(e.startId!) && all.has(e.endId!)) all.add(e.id)
  return all
}

/** Añade lo que está dentro de las zonas y pantallas elegidas, y por encima de ellas. */
export function withContents(ids: ReadonlySet<string>, elements: Element[]): Set<string> {
  const all = withMembers(ids, elements)
  const map = toMap(elements)
  elements.forEach((box, i) => {
    if (!all.has(box.id) || box.type !== 'shape' || !CONTAINERS.has(box.kind)) return
    for (const el of elements.slice(i + 1)) if (contains(box, boundsOf(el, map))) all.add(el.id)
  })
  return all
}

// --- Transformaciones -------------------------------------------------------

export function moveElement(el: Element, dx: number, dy: number): Element {
  const shift = (p: Point) => ({ x: p.x + dx, y: p.y + dy })
  if (el.type === 'link') return { ...el, start: shift(el.start), end: shift(el.end) }
  if (el.type === 'draw') return { ...el, points: el.points.map(shift) }
  return { ...el, x: el.x + dx, y: el.y + dy }
}

/** Lleva un elemento de la caja `from` a la caja `to`. */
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
  // Las tablas miden lo que ocupan sus columnas: solo cambian de sitio.
  if (el.kind === 'dbtable') return { ...el, ...corner }
  return { ...el, ...corner, w: Math.max(20, el.w * sx), h: Math.max(20, el.h * sy) }
}

export type Guide = { axis: 'x' | 'y'; at: number; from: number; to: number }

/** Ajuste que alinea `box` con los bordes o centros de las demás formas. */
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
