import { tableSize } from '@/features/database/tableMetrics'
import { LINE_HEIGHT, wrapText } from '@/lib/text'
import type { Box, ShapeElement, ShapeKind } from '@/types'
import { isIcon, SHAPES } from './catalog'
import { capHeight, headerHeight, ICON_H, ICON_W, iconSize, queueSlot } from './metrics'

/** Their text sits outside the fill, on the canvas. */
const OUTSIDE: ReadonlySet<ShapeKind> = new Set(['user', 'zone', 'schema', 'checkbox', 'toggle'])
export const isLabelOutside = (kind: ShapeKind) => isIcon(kind) || OUTSIDE.has(kind)

const TOP_LEFT: ReadonlySet<ShapeKind> = new Set(['zone', 'schema', 'entity', 'class', 'grid', 'list', 'chart', 'sidebar'])
const MIDDLE_LEFT: ReadonlySet<ShapeKind> = new Set(['input', 'select', 'checkbox', 'toggle', 'navbar'])

export function labelAlign(kind: ShapeKind): { left: boolean; top: boolean } {
  return { left: TOP_LEFT.has(kind) || MIDDLE_LEFT.has(kind), top: TOP_LEFT.has(kind) || isIcon(kind) }
}
/** Removes or restores an icon's text without changing the drawing's size or place. */
export function withIconText(el: ShapeElement, show: boolean): ShapeElement {
  if (!isIcon(el.kind) || show === !el.bare) return el
  if (!show) {
    const size = iconSize(el.w, el.h)
    return { ...el, bare: true, x: el.x + (el.w - size) / 2, w: size, h: size }
  }
  const size = Math.min(el.w, el.h)
  const w = size / ICON_W
  const next: ShapeElement = {
    ...el, bare: undefined, text: el.text || SHAPES[el.kind].label,
    x: el.x + (el.w - w) / 2, y: el.y + (el.h - size) / 2, w, h: size / ICON_H,
  }
  return { ...next, h: heightForText(next) }
}

/** Area of the shape, relative to it, where the text goes. */
export function labelBox(kind: ShapeKind, w: number, h: number): Box {
  const pad = 10
  if (isIcon(kind)) {
    const y = iconSize(w, h) + 6
    return { x: -10, y, w: w + 20, h: h - y }
  }
  switch (kind) {
    case 'triangle': return { x: w * 0.22, y: h * 0.42, w: w * 0.56, h: h * 0.52 }
    case 'hexagon': return { x: w * 0.13, y: 8, w: w * 0.74, h: h - 16 }
    case 'inout': return { x: w * 0.15, y: 8, w: w * 0.7, h: h - 16 }
    case 'document': return { x: pad, y: 6, w: w - pad * 2, h: h * 0.76 }
    case 'subprocess': return { x: 20, y: 8, w: w - 40, h: h - 16 }
    case 'manual': return { x: pad, y: h * 0.26, w: w - pad * 2, h: h * 0.7 }
    case 'delay': return { x: pad, y: 8, w: w * 0.8, h: h - 16 }
    case 'schema':
    case 'zone': return { x: 16, y: 10, w: w - 32, h: h - 20 }
    case 'entity':
    case 'class': return { x: 12, y: 6, w: w - 24, h: h - 22 }
    case 'input': return { x: 14, y: 4, w: w - 28, h: h - 8 }
    case 'select': return { x: 14, y: 4, w: w - 50, h: h - 8 }
    case 'checkbox': return { x: 34, y: 0, w: Math.max(w - 34, 10), h }
    case 'toggle': return { x: 58, y: 0, w: Math.max(w - 58, 10), h }
    case 'navbar': return { x: 44, y: 4, w: w * 0.5 - 30, h: h - 8 }
    case 'sidebar': return { x: 16, y: 12, w: w - 32, h: h - 20 }
    case 'card': return { x: pad, y: h * 0.55 + 6, w: w - pad * 2, h: h * 0.45 - 12 }
    case 'modal': return { x: 20, y: 28, w: w - 40, h: h - 72 }
    case 'tabs': return { x: 4, y: 2, w: w / 3 - 8, h: h - 10 }
    case 'grid':
    case 'list':
    case 'chart': return { x: 14, y: 8, w: w - 28, h: h - 16 }
    case 'phone': return { x: 14, y: 26, w: w - 28, h: h - 48 }
    case 'desktop': return { x: pad, y: 8, w: w - pad * 2, h: h * 0.82 - 16 }
    case 'ellipse': return { x: w * 0.12, y: h * 0.14, w: w * 0.76, h: h * 0.72 }
    case 'diamond': return { x: w * 0.2, y: h * 0.2, w: w * 0.6, h: h * 0.6 }
    case 'cloud': return { x: w * 0.14, y: h * 0.3, w: w * 0.72, h: h * 0.56 }
    case 'user': return { x: -20, y: h * 0.73, w: w + 40, h: h * 0.27 }
    case 'database': {
      const c = capHeight(h)
      return { x: pad, y: c * 2, w: w - pad * 2, h: h - c * 3 }
    }
    case 'server':
    case 'browser': {
      const t = headerHeight(h)
      return { x: pad, y: t + 4, w: w - pad * 2, h: h - t - 8 }
    }
    case 'queue': return { x: pad, y: 6, w: w - queueSlot(w) * 3 - pad * 2, h: h - 12 }
    default: return { x: pad, y: 8, w: w - pad * 2, h: h - 16 }
  }
}

/** Height needed so the text doesn't overflow the shape. */
export function heightForText(el: ShapeElement): number {
  if (el.kind === 'dbtable') return tableSize(el).h
  if (!el.text || el.bare) return el.h
  let h = el.h
  for (let i = 0; i < 40; i++) {
    const box = labelBox(el.kind, el.w, h)
    const needed = wrapText(el.text, Math.max(box.w, 10), el.fontSize).length * el.fontSize * LINE_HEIGHT
    if (needed <= box.h + 1) break
    h += Math.max(4, needed - box.h)
  }
  return Math.ceil(h)
}
