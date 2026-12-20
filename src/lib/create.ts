import type { Element, LinkElement, Point, ShapeElement, ShapeKind, Style } from '../types'
import { heightForText, isFrame, SHAPES, withIconText } from './shapes'

export const newId = () => crypto.randomUUID().slice(0, 12)
const newSeed = () => Math.floor(Math.random() * 2 ** 31) + 1

export const DEFAULT_STYLE: Style = {
  stroke: 'ink', fill: 'paper', strokeWidth: 2, rough: false, fontSize: 18, route: 'elbow', iconText: true,
}

const base = (s: Style) => ({
  id: newId(), seed: newSeed(), stroke: s.stroke, strokeWidth: s.strokeWidth, rough: s.rough,
})

/** Forma de tamaño normal centrada en un punto. */
export function makeShape(kind: ShapeKind, at: Point, style: Style): ShapeElement {
  const { w, h, text = '' } = SHAPES[kind]
  const el: ShapeElement = {
    ...base(style), type: 'shape', kind, w, h, x: at.x - w / 2, y: at.y - h / 2,
    // Una zona con relleno taparía lo que rodea.
    fill: isFrame(kind) ? 'none' : style.fill, text, fontSize: style.fontSize,
  }
  const sized = withIconText({ ...el, h: heightForText(el) }, style.iconText)
  return { ...sized, y: at.y - sized.h / 2 }
}

export function makeLink(start: Point, end: Point, arrow: boolean, style: Style): LinkElement {
  return {
    ...base(style), type: 'link', start, end, arrow, route: style.route,
    text: '', fontSize: Math.min(style.fontSize, 18),
  }
}

export const makeDraw = (p: Point, style: Style): Element => ({ ...base(style), type: 'draw', points: [p] })

export const makeText = (text: string, p: Point, size: { w: number; h: number }, style: Style): Element => ({
  ...base(style), type: 'text', text, fontSize: style.fontSize, x: p.x, y: p.y, ...size,
})

/** Copias con ids nuevos que conservan las uniones y grupos entre ellas. */
export function cloneElements(elements: Element[], dx: number, dy: number): Element[] {
  const ids = new Map(elements.map((e) => [e.id, newId()]))
  const groups = new Map<string, string>()
  return elements.map((el) => {
    const copy = { ...structuredClone(el), id: ids.get(el.id)!, seed: newSeed() }
    delete copy.locked
    // Una tabla copiada sin su recuadro se queda con el que la rodee.
    if (copy.type === 'shape' && copy.schemaId) copy.schemaId = ids.get(copy.schemaId)
    if (copy.groupId) {
      if (!groups.has(copy.groupId)) groups.set(copy.groupId, newId())
      copy.groupId = groups.get(copy.groupId)
    }
    if (copy.type === 'link') {
      copy.startId = copy.startId && ids.get(copy.startId)
      copy.endId = copy.endId && ids.get(copy.endId)
      copy.start = { x: copy.start.x + dx, y: copy.start.y + dy }
      copy.end = { x: copy.end.x + dx, y: copy.end.y + dy }
    } else if (copy.type === 'draw') {
      copy.points = copy.points.map((p) => ({ x: p.x + dx, y: p.y + dy }))
    } else {
      copy.x += dx
      copy.y += dy
    }
    return copy
  })
}
