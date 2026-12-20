import type { Box, ShapeElement, ShapeKind } from '../types'
import { LINE_HEIGHT, wrapText } from './text'

type ShapeInfo = { label: string; w: number; h: number; keywords: string }

export const SHAPES: Record<ShapeKind, ShapeInfo> = {
  rect: { label: 'Cuadro', w: 160, h: 80, keywords: 'rectangulo caja proceso' },
  ellipse: { label: 'Elipse', w: 150, h: 84, keywords: 'circulo inicio fin' },
  diamond: { label: 'Rombo', w: 160, h: 110, keywords: 'decision condicion' },
  note: { label: 'Nota', w: 180, h: 110, keywords: 'comentario postit' },
  server: { label: 'Servidor', w: 160, h: 100, keywords: 'api backend servicio' },
  database: { label: 'Datos', w: 140, h: 110, keywords: 'base de datos db sql' },
  queue: { label: 'Cola', w: 180, h: 76, keywords: 'mensajes eventos kafka' },
  cloud: { label: 'Nube', w: 180, h: 116, keywords: 'internet externo aws' },
  user: { label: 'Usuario', w: 110, h: 130, keywords: 'persona cliente actor' },
  browser: { label: 'Web', w: 180, h: 120, keywords: 'navegador app frontend pantalla' },
}

export const BASIC: ShapeKind[] = ['rect', 'ellipse', 'diamond', 'note']
export const SYSTEM: ShapeKind[] = ['server', 'database', 'queue', 'cloud', 'user', 'browser']

/** `tiny`: detalle tan pequeño que a mano sería un borrón. */
export type ShapePath = { d: string; filled: boolean; tiny?: boolean }

function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const q = Math.min(r, w / 2, h / 2)
  return `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`
}

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`
}

const capHeight = (h: number) => Math.min(14, h * 0.16)
const headerHeight = (h: number) => Math.min(24, h * 0.25)
const queueSlot = (w: number) => Math.min(16, w * 0.1)

/** Trazos de la forma con origen en (0, 0). El modo a mano usa los mismos. */
export function shapePaths(kind: ShapeKind, w: number, h: number): ShapePath[] {
  switch (kind) {
    case 'rect':
      return [{ d: roundRect(0, 0, w, h, 14), filled: true }]
    case 'ellipse':
      return [{ d: ellipse(w / 2, h / 2, w / 2, h / 2), filled: true }]
    case 'diamond':
      return [{ d: `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`, filled: true }]
    case 'note': {
      const f = Math.min(22, w / 4, h / 4)
      return [
        { d: `M0 0H${w}V${h - f}L${w - f} ${h}H0Z`, filled: true },
        { d: `M${w} ${h - f}H${w - f}V${h}`, filled: false },
      ]
    }
    case 'server': {
      const t = headerHeight(h)
      const dot = Math.min(2.5, t / 6)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M0 ${t}H${w}`, filled: false },
        { d: ellipse(14, t / 2, dot, dot), filled: false, tiny: true },
        { d: ellipse(25, t / 2, dot, dot), filled: false, tiny: true },
        { d: `M${w * 0.6} ${t / 2}H${w - 14}`, filled: false },
      ]
    }
    case 'browser': {
      const t = headerHeight(h)
      const dot = Math.min(2.5, t / 6)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M0 ${t}H${w}`, filled: false },
        ...[14, 25, 36].map((x) => ({ d: ellipse(x, t / 2, dot, dot), filled: false, tiny: true })),
      ]
    }
    case 'database': {
      const c = capHeight(h)
      return [
        { d: `M0 ${c}A${w / 2} ${c} 0 0 1 ${w} ${c}V${h - c}A${w / 2} ${c} 0 0 1 0 ${h - c}Z`, filled: true },
        { d: `M0 ${c}A${w / 2} ${c} 0 0 0 ${w} ${c}`, filled: false },
      ]
    }
    case 'queue': {
      const s = queueSlot(w)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M${w - s} 0V${h}M${w - s * 2} 0V${h}M${w - s * 3} 0V${h}`, filled: false },
      ]
    }
    case 'cloud': {
      const p = (x: number, y: number) => `${x * w} ${y * h}`
      return [{
        d: `M${p(0.24, 0.94)}C${p(-0.04, 0.96)} ${p(-0.06, 0.52)} ${p(0.16, 0.48)}C${p(0.14, 0.14)} ${p(0.44, 0)} ${p(0.56, 0.2)}C${p(0.74, 0.06)} ${p(0.92, 0.24)} ${p(0.87, 0.46)}C${p(1.06, 0.54)} ${p(1.02, 0.94)} ${p(0.78, 0.94)}Z`,
        filled: true,
      }]
    }
    case 'user': {
      const body = h * 0.7
      const r = Math.min(w * 0.24, body * 0.27)
      const top = r * 2 + body * 0.08
      const half = Math.min(w / 2, r * 2)
      return [
        { d: ellipse(w / 2, r, r, r), filled: true },
        { d: `M${w / 2 - half} ${body}C${w / 2 - half} ${top - 4} ${w / 2 + half} ${top - 4} ${w / 2 + half} ${body}Z`, filled: true },
      ]
    }
  }
}

/** Zona de la forma, relativa a ella, donde va el texto. */
export function labelBox(kind: ShapeKind, w: number, h: number): Box {
  const pad = 10
  switch (kind) {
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

/** Alto necesario para que el texto no se salga de la forma. */
export function heightForText(el: ShapeElement): number {
  if (!el.text) return el.h
  let h = el.h
  for (let i = 0; i < 40; i++) {
    const box = labelBox(el.kind, el.w, h)
    const needed = wrapText(el.text, Math.max(box.w, 10), el.fontSize).length * el.fontSize * LINE_HEIGHT
    if (needed <= box.h + 1) break
    h += Math.max(4, needed - box.h)
  }
  return Math.ceil(h)
}
