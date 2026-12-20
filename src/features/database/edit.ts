import { DEFAULT_STYLE, makeLink, makeShape, newId } from '@/lib/create'
import { boxOfPoints, intersects } from '@/lib/geometry/boxes'
import type { Column, Element, LinkElement, Point, ShapeElement } from '@/types'
import { isRelation, isSchema, isTable, relationsOf, tablesOf, uniqueName } from './schema'
import { tableSize } from './tableMetrics'
import { PAD, TITLE } from './upkeep'

const newColumn = (name: string, type: string, more: Partial<Column> = {}): Column => ({ id: newId(), name, type, ...more })

/** New frame with two sample tables. */
export function sampleSchema(frame: ShapeElement): Element[] {
  const tables = [0, 1].map((i) => {
    const t = makeShape('dbtable', { x: 0, y: 0 }, { ...DEFAULT_STYLE, fill: 'sun', fontSize: 16 })
    return { ...t, text: `table_${i + 1}`, schemaId: frame.id, columns: [newColumn('id', 'integer', { pk: true })] }
  })
  const sizes = tables.map(tableSize)
  const gap = (frame.w - sizes[0].w - sizes[1].w) / 3
  return [frame, ...tables.map((t, i) => ({
    ...t, ...sizes[i], x: frame.x + gap * (i + 1) + (i ? sizes[0].w : 0), y: frame.y + TITLE + 20,
  }))]
}

/** Free spot for one more table: left to right, then down. */
function placeFor(size: { w: number; h: number }, frame: ShapeElement, tables: ShapeElement[]): Point {
  const x0 = tables.length ? boxOfPoints(tables).x : frame.x + PAD
  const y0 = tables.length ? boxOfPoints(tables).y : frame.y + TITLE
  const step = Math.max(size.w, ...tables.map((t) => t.w)) + 90
  for (let y = y0; ; y += 20) {
    for (let c = 0; c < 3; c++) {
      const box = { x: x0 + c * step, y, ...size }
      const room = { x: box.x - 40, y: box.y - 40, w: box.w + 80, h: box.h + 80 }
      if (!tables.some((t) => intersects(t, room))) return { x: box.x, y: box.y }
    }
  }
}

export function addTableTo(frame: ShapeElement, tables: ShapeElement[], name: string, columns: Column[]): ShapeElement {
  const like = tables[0]
  const t: ShapeElement = {
    ...makeShape('dbtable', { x: 0, y: 0 }, {
      ...DEFAULT_STYLE, fill: 'sun', fontSize: like?.fontSize ?? 16,
      stroke: like?.stroke ?? frame.stroke, strokeWidth: like?.strokeWidth ?? frame.strokeWidth, rough: like?.rough ?? frame.rough,
    }),
    text: name, columns, schemaId: frame.id,
  }
  const size = tableSize(t)
  return { ...t, ...size, ...placeFor(size, frame, tables) }
}

export function addTable(elements: Element[], schemaId: string): { elements: Element[]; id: string } {
  const frame = elements.find((e) => e.id === schemaId)
  if (!isSchema(frame)) return { elements, id: '' }
  const tables = tablesOf(elements, schemaId)
  const name = uniqueName(`table_${tables.length + 1}`, tables.map((t) => t.text))
  const table = addTableTo(frame, tables, name, [newColumn('id', 'integer', { pk: true })])
  return { elements: [...elements, table], id: table.id }
}

export const patchTable = (elements: Element[], id: string, patch: (t: ShapeElement) => Partial<ShapeElement>) =>
  elements.map((e) => (isTable(e) && e.id === id ? { ...e, ...patch(e) } : e))

export function addColumn(elements: Element[], tableId: string): { elements: Element[]; id: string } | null {
  const table = elements.find((e) => e.id === tableId)
  if (!isTable(table) || table.locked) return null
  const columns = table.columns ?? []
  const column = newColumn(uniqueName('column', columns.map((c) => c.name)), 'varchar')
  return { elements: patchTable(elements, tableId, () => ({ columns: [...columns, column] })), id: column.id }
}

export type Field = { table: string; column: string }

export function makeRelation(from: Field, to: Field, rel: string, frame: ShapeElement | undefined): LinkElement {
  return {
    ...makeLink({ x: 0, y: 0 }, { x: 0, y: 0 }, false, {
      ...DEFAULT_STYLE, fontSize: 14, stroke: 'muted', rough: frame?.rough ?? false,
    }),
    rel, startId: from.table, startField: from.column, endId: to.table, endField: to.column,
  }
}

export const joins = (l: LinkElement, a: Field, b: Field) =>
  l.startId === a.table && l.startField === a.column && l.endId === b.table && l.endField === b.column

/** The primary key side is "one"; the other, "many". */
export function guessRelation(from: Column | undefined, to: Column | undefined): string {
  if (from?.pk && to?.pk) return '-'
  return from?.pk ? '<' : '>'
}

/** Joins two columns. Returns null if it isn't possible. */
export function relate(elements: Element[], from: Field, to: Field, rel?: string): { elements: Element[]; id: string } | null {
  const [a, b] = [from, to].map((f) => elements.find((e) => e.id === f.table))
  if (!isTable(a) || !isTable(b) || a.schemaId !== b.schemaId) return null
  if (from.table === to.table && from.column === to.column) return null
  const known = elements.find((e) => isRelation(e) && (joins(e, from, to) || joins(e, to, from)))
  if (known) return { elements, id: known.id }
  const column = (t: ShapeElement, id: string) => t.columns?.find((c) => c.id === id)
  const frame = elements.findIndex((e) => e.id === a.schemaId)
  const previous = relationsOf(elements, a.schemaId!)
  const at = previous.length ? elements.indexOf(previous[previous.length - 1]) : frame
  const link = makeRelation(from, to, rel ?? guessRelation(column(a, from.column), column(b, to.column)), elements[frame] as ShapeElement)
  return { elements: [...elements.slice(0, at + 1), link, ...elements.slice(at + 1)], id: link.id }
}
