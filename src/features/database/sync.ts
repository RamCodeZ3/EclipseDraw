import { newId } from '@/lib/create'
import type { Column, Element, ShapeElement } from '@/types'
import { type ColumnSpec, type Model, signature } from './dbml'
import { addTableTo, type Field, joins, makeRelation } from './edit'
import { cleanName, isSchema, relationsOf, tablesOf } from './schema'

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
 * Matches what was written with what was already there: first by name and, if
 * the same number is left on both sides, by order. Renaming keeps the place.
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

/** Brings a schema written as code to the canvas. */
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
    // Relations go right after the frame, in code order and below the tables.
    if (e === frame) return [{ ...frame, code, extras: model.extras || undefined }, ...relations]
    return gone.has(e) ? (byId.has(e.id) ? [byId.get(e.id)!] : []) : [e]
  })
  return [...kept, ...tables.filter((t) => !old.some((o) => o.id === t.id))]
}
