import type { Column, Point, ShapeElement } from '../types'
import { LINE_HEIGHT, measure } from './text'

/** Medidas de las tablas de base de datos: las comparten el dibujo, las relaciones y el ratón. */
export const TABLE_PAD = 14
const MIN_WIDTH = 170

export const rowHeight = (fontSize: number) => Math.round(fontSize * LINE_HEIGHT + 10)
export const headHeight = (fontSize: number) => rowHeight(fontSize) + 4
export const typeSize = (fontSize: number) => fontSize * 0.85
export const badgeSize = (fontSize: number) => fontSize * 0.65
export const keySize = (fontSize: number) => fontSize * 0.85

export const badges = (c: Column) => [c.notNull && !c.pk ? 'NN' : '', c.unique && !c.pk ? 'U' : ''].filter(Boolean)
export const badgeWidth = (text: string, fontSize: number) => measure(text, badgeSize(fontSize)) + 8

type Sized = Pick<ShapeElement, 'text' | 'fontSize' | 'columns'>

export function tableSize({ text, fontSize, columns = [] }: Sized): { w: number; h: number } {
  const widths = columns.map((c) =>
    measure(c.name, fontSize) + (c.pk ? keySize(fontSize) + 6 : 0) + 28 + measure(c.type, typeSize(fontSize)) +
    badges(c).reduce((sum, b) => sum + badgeWidth(b, fontSize) + 6, 0))
  return {
    w: Math.ceil(Math.max(MIN_WIDTH, measure(text, fontSize) + 10, ...widths) + TABLE_PAD * 2),
    h: headHeight(fontSize) + Math.max(1, columns.length) * rowHeight(fontSize) + 6,
  }
}

/** Altura del centro de una columna. Si no existe, el de la cabecera. */
export function rowY(table: ShapeElement, columnId?: string): number {
  const i = table.columns?.findIndex((c) => c.id === columnId) ?? -1
  const head = headHeight(table.fontSize)
  return table.y + (i < 0 ? head / 2 : head + 3 + (i + 0.5) * rowHeight(table.fontSize))
}

export function columnAt(p: Point, table: ShapeElement, pad = 0): Column | undefined {
  if (p.x < table.x - pad || p.x > table.x + table.w + pad) return undefined
  return table.columns?.[Math.floor((p.y - table.y - headHeight(table.fontSize) - 3) / rowHeight(table.fontSize))]
}
