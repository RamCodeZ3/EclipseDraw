import type { Element, LinkElement, ShapeElement } from '@/types'

/*
 * A database is a frame (`schema`), its tables (`dbtable`, tied to it by
 * `schemaId`) and their relations (links with `rel`, tied to columns).
 * These are the rules that keep it all in order.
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

/** The frame all the ids belong to, if there is exactly one. */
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
