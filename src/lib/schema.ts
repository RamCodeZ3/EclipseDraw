import type { Column, Element, LinkElement, Point, ShapeElement } from '../types'
import { DEFAULT_STYLE, makeLink, makeShape, newId } from './create'
import { signature, type ColumnSpec, type Model } from './dbml'
import { boxOfPoints, center, inBox, intersects, unionBoxes } from './geometry'
import { tableSize } from './table'

/*
 * Una base de datos es un recuadro (`schema`), sus tablas (`dbtable`, unidas a
 * él por `schemaId`) y sus relaciones (flechas con `rel`, unidas a columnas).
 * Aquí están las reglas que mantienen todo eso en orden.
 */
type Table = ShapeElement & { kind: 'dbtable' }
type Schema = ShapeElement & { kind: 'schema' }
type Relation = LinkElement & { rel: string }

export const isTable = (e: Element | undefined): e is Table => e?.type === 'shape' && e.kind === 'dbtable'
export const isSchema = (e: Element | undefined): e is Schema => e?.type === 'shape' && e.kind === 'schema'
export const isRelation = (e: Element | undefined): e is Relation => e?.type === 'link' && e.rel !== undefined

export const tablesOf = (elements: Element[], schemaId: string) =>
  elements.filter((e): e is Table => isTable(e) && e.schemaId === schemaId)

export function relationsOf(elements: Element[], schemaId: string): Relation[] {
  const ids = new Set(tablesOf(elements, schemaId).map((t) => t.id))
  return elements.filter((e): e is Relation => isRelation(e) && !!e.startId && ids.has(e.startId))
}

/** El recuadro al que pertenecen todos los ids, si es uno solo. */
export function schemaOf(elements: Element[], ids: string[]): string | undefined {
  const picked = elements.filter((e) => ids.includes(e.id))
  const owner = (e: Element): string | undefined => {
    if (isSchema(e)) return e.id
    if (isTable(e)) return e.schemaId
    if (!isRelation(e)) return undefined
    const start = elements.find((t) => t.id === e.startId)
    return isTable(start) ? start.schemaId : undefined
  }
  const owners = new Set(picked.map(owner))
  return owners.size === 1 ? [...owners][0] : undefined
}

export function uniqueName(name: string, taken: string[]): string {
  const used = new Set(taken.map((t) => t.toLowerCase()))
  if (!used.has(name.toLowerCase())) return name
  const root = name.replace(/_\d+$/, '')
  let n = 2
  while (used.has(`${root}_${n}`.toLowerCase())) n++
  return `${root}_${n}`
}

export const cleanName = (name: string) => name.replace(/["\\\n\r]/g, '').trim().slice(0, 80)

// --- Orden --------------------------------------------------------------------

const PAD = 48
const TITLE = 60

/** Los recuadros crecen para rodear siempre a sus tablas. */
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

/** Tras cada cambio: toda tabla tiene recuadro, medida y nombre propio, y toda relación une dos columnas. */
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
    const text = uniqueName(cleanName(e.text) || 'tabla', used)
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

// --- Crear y cambiar -------------------------------------------------------------

export const newColumn = (name: string, type: string, more: Partial<Column> = {}): Column => ({ id: newId(), name, type, ...more })

/** Recuadro nuevo con dos tablas de muestra. */
export function sampleSchema(frame: ShapeElement): Element[] {
  const tables = [0, 1].map((i) => {
    const t = makeShape('dbtable', { x: 0, y: 0 }, { ...DEFAULT_STYLE, fill: 'sun', fontSize: 16 })
    return { ...t, text: `tabla_${i + 1}`, schemaId: frame.id, columns: [newColumn('id', 'integer', { pk: true })] }
  })
  const sizes = tables.map(tableSize)
  const gap = (frame.w - sizes[0].w - sizes[1].w) / 3
  return [frame, ...tables.map((t, i) => ({
    ...t, ...sizes[i], x: frame.x + gap * (i + 1) + (i ? sizes[0].w : 0), y: frame.y + TITLE + 20,
  }))]
}

/** Hueco libre para una tabla más: de izquierda a derecha y luego hacia abajo. */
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

function addTableTo(frame: ShapeElement, tables: ShapeElement[], name: string, columns: Column[]): ShapeElement {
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
  const name = uniqueName(`tabla_${tables.length + 1}`, tables.map((t) => t.text))
  const table = addTableTo(frame, tables, name, [newColumn('id', 'integer', { pk: true })])
  return { elements: [...elements, table], id: table.id }
}

export const patchTable = (elements: Element[], id: string, patch: (t: ShapeElement) => Partial<ShapeElement>) =>
  elements.map((e) => (isTable(e) && e.id === id ? { ...e, ...patch(e) } : e))

export function addColumn(elements: Element[], tableId: string): { elements: Element[]; id: string } | null {
  const table = elements.find((e) => e.id === tableId)
  if (!isTable(table) || table.locked) return null
  const columns = table.columns ?? []
  const column = newColumn(uniqueName('columna', columns.map((c) => c.name)), 'varchar')
  return { elements: patchTable(elements, tableId, () => ({ columns: [...columns, column] })), id: column.id }
}

export type Field = { table: string; column: string }

function makeRelation(from: Field, to: Field, rel: string, frame: ShapeElement | undefined): LinkElement {
  return {
    ...makeLink({ x: 0, y: 0 }, { x: 0, y: 0 }, false, {
      ...DEFAULT_STYLE, fontSize: 14, stroke: 'muted', rough: frame?.rough ?? false,
    }),
    rel, startId: from.table, startField: from.column, endId: to.table, endField: to.column,
  }
}

const joins = (l: LinkElement, a: Field, b: Field) =>
  l.startId === a.table && l.startField === a.column && l.endId === b.table && l.endField === b.column

/** El lado de la clave principal es "uno"; el otro, "muchos". */
export function guessRelation(from: Column | undefined, to: Column | undefined): string {
  if (from?.pk && to?.pk) return '-'
  return from?.pk ? '<' : '>'
}

/** Une dos columnas. Devuelve null si no se puede. */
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

// --- Código -----------------------------------------------------------------------

export function toModel(elements: Element[], schemaId: string): Model {
  const frame = elements.find((e) => e.id === schemaId)
  const tables = tablesOf(elements, schemaId)
  const field = (id?: string, columnId?: string): [string, string] => {
    const t = tables.find((x) => x.id === id)
    return [t?.text ?? '', t?.columns?.find((c) => c.id === columnId)?.name ?? '']
  }
  return {
    tables: tables.map((t) => ({
      name: t.text, extras: t.extras ?? '', ...(t.fill.startsWith('#') ? { color: t.fill.toLowerCase() } : {}),
      columns: t.columns ?? [],
    })),
    refs: relationsOf(elements, schemaId).map((l) => ({
      from: field(l.startId, l.startField), to: field(l.endId, l.endField),
      rel: l.rel!, name: cleanName(l.text.replace(/\s+/g, ' ')), extras: l.extras ?? '',
    })),
    extras: isSchema(frame) ? frame.extras ?? '' : '',
  }
}

/**
 * Empareja lo escrito con lo que ya había: primero por nombre y, si sobra lo
 * mismo en ambos lados, por orden. Así cambiar un nombre no pierde el sitio.
 */
function pair<T extends { name: string }, O>(next: T[], old: O[], nameOf: (o: O) => string): (O | undefined)[] {
  const left = new Set(old)
  const found = next.map((n) => {
    const o = [...left].find((x) => nameOf(x).toLowerCase() === n.name.toLowerCase())
    if (o) left.delete(o)
    return o
  })
  const rest = [...left]
  if (found.filter((f) => !f).length !== rest.length) return found
  return found.map((f) => f ?? rest.shift())
}

/** Lleva al lienzo un esquema escrito en código. */
export function applyModel(elements: Element[], schemaId: string, model: Model, code: string): Element[] {
  const frame = elements.find((e) => e.id === schemaId)
  if (!isSchema(frame)) return elements
  if (frame.code === code && signature(toModel(elements, schemaId)) === signature(model)) return elements
  const old = tablesOf(elements, schemaId)
  const match = pair(model.tables, old, (t) => t.text)
  const placed: ShapeElement[] = old.filter((t) => match.includes(t))

  const tables = model.tables.map((spec, i): ShapeElement & { columns: Column[] } => {
    const before = match[i]
    const ids = pair(spec.columns, before?.columns ?? [], (c) => c.name)
    const columns = spec.columns.map((c: ColumnSpec, n): Column => ({ ...c, id: ids[n]?.id ?? newId() }))
    const extras = spec.extras || undefined
    if (before) {
      const fill = spec.color ?? (before.fill.startsWith('#') ? 'sun' : before.fill)
      return { ...before, text: spec.name, columns, extras, fill }
    }
    const table = addTableTo(frame, placed, spec.name, columns)
    placed.push(table)
    return { ...table, columns, extras, fill: spec.color ?? table.fill }
  })

  const links = relationsOf(elements, schemaId)
  const field = ([name, column]: [string, string]): Field => {
    const t = tables.find((x) => x.text === name)!
    return { table: t.id, column: t.columns.find((c) => c.name === column)!.id }
  }
  const relations = model.refs.map((ref) => {
    const [from, to] = [field(ref.from), field(ref.to)]
    const base = links.find((l) => joins(l, from, to)) ?? makeRelation(from, to, ref.rel, frame)
    return { ...base, rel: ref.rel, text: ref.name, extras: ref.extras || undefined }
  })

  const byId = new Map<string, Element>(tables.map((t) => [t.id, t]))
  const gone = new Set<Element>([...old, ...links])
  const kept = elements.flatMap((e): Element[] => {
    // Las relaciones van justo tras el recuadro, en el orden del código y por debajo de las tablas.
    if (e === frame) return [{ ...frame, code, extras: model.extras || undefined }, ...relations]
    return gone.has(e) ? (byId.has(e.id) ? [byId.get(e.id)!] : []) : [e]
  })
  return [...kept, ...tables.filter((t) => !old.some((o) => o.id === t.id))]
}
