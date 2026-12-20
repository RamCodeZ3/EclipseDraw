import { beforeEach, expect, it } from 'vitest'
import type { ShapeElement } from '../types'
import { useEditor } from '../store/editor.store'
import { parse, write } from './dbml'
import { cleanElements } from './file'
import { contains, intersects, linkPoints, toMap } from './geometry'
import { addTable, applyModel, isRelation, isSchema, isTable, relate, tablesOf, toModel } from './schema'

const s = () => useEditor.getState()
const frame = () => s().elements.find(isSchema)!
const tables = () => tablesOf(s().elements, frame().id)
const links = () => s().elements.filter(isRelation)
const code = (text: string) => {
  const { model } = parse(text)
  s().change((els) => applyModel(els, frame().id, model!, text))
}

beforeEach(() => {
  useEditor.setState({ elements: [], selection: [], past: [], future: [], editingId: null, schemaEditor: null })
  s().insertShape('schema', { x: 0, y: 0 })
})

const TWO = 'Table users { id int [pk]\n name varchar }\nTable posts { id int [pk]\n user_id int }\nRef: posts.user_id > users.id'

it('nace con dos tablas de muestra dentro y se deshace en un paso', () => {
  expect(tables().map((t) => t.text)).toEqual(['tabla_1', 'tabla_2'])
  for (const t of tables()) expect(contains(frame(), t)).toBe(true)
  expect(intersects(tables()[0], tables()[1])).toBe(false)
  s().undo()
  expect(s().elements).toEqual([])
})

it('el código cambia las tablas sin perder su sitio ni su identidad', () => {
  const [a, b] = tables()
  code(TWO)
  expect(tables().map((t) => [t.id, t.text, t.x, t.y])).toEqual([[a.id, 'users', a.x, a.y], [b.id, 'posts', b.x, b.y]])
  expect(links()).toHaveLength(1)
  const rel = links()[0].id
  // Cambiar un nombre en todas partes es la misma tabla y la misma relación.
  code(TWO.replaceAll('users', 'people'))
  expect(tables()[0]).toMatchObject({ id: a.id, text: 'people' })
  expect(links()[0].id).toBe(rel)
})

it('las tablas nuevas caben dentro y no se tapan', () => {
  code(Array.from({ length: 9 }, (_, i) => `Table t${i} { id int [pk]\n b text\n c text }`).join('\n'))
  expect(tables()).toHaveLength(9)
  for (const a of tables()) {
    expect(contains(frame(), a)).toBe(true)
    for (const b of tables()) if (a !== b) expect(intersects(a, b)).toBe(false)
  }
})

it('lo hecho con el ratón sale en el código, y al revés', () => {
  const made = addTable(s().elements, frame().id)
  s().change(() => made.elements)
  const [a, b] = tables()
  const joined = relate(s().elements, { table: a.id, column: a.columns![0].id }, { table: b.id, column: b.columns![0].id }, '<')!
  s().change(() => joined.elements)
  const text = write(toModel(s().elements, frame().id))
  expect(text).toContain('Table tabla_3 {')
  expect(text).toContain('Ref: tabla_1.id < tabla_2.id')
  const now = s().elements
  expect(applyModel(now.map((e) => (isSchema(e) ? { ...e, code: text } : e)), frame().id, parse(text).model!, text)).toEqual(
    now.map((e) => (isSchema(e) ? { ...e, code: text } : e)))
})

it('quitar una tabla quita sus relaciones; quitar el recuadro, todo', () => {
  code(TWO)
  s().remove([tables()[0].id])
  expect(links()).toEqual([])
  s().undo()
  s().remove([frame().id])
  expect(s().elements).toEqual([])
})

it('mover una tabla estira el recuadro y mover el recuadro las lleva', () => {
  s().select([tables()[1].id])
  s().nudge(500, 300)
  expect(contains(frame(), tables()[1])).toBe(true)
  const before = tables().map((t) => t.x)
  s().select([frame().id])
  s().nudge(50, 0)
  expect(tables().map((t) => t.x)).toEqual(before.map((x) => x + 50))
})

it('duplicar el recuadro copia una base de datos independiente', () => {
  code(TWO)
  s().select([frame().id])
  s().duplicate()
  const frames = s().elements.filter(isSchema)
  expect(frames).toHaveLength(2)
  expect(tablesOf(s().elements, frames[1].id).map((t) => t.text)).toEqual(['users', 'posts'])
  expect(links()).toHaveLength(2)
})

it('una tabla duplicada se queda en su recuadro con otro nombre; una suelta estrena recuadro', () => {
  s().select([tables()[0].id])
  s().duplicate()
  expect(tables().map((t) => t.text)).toEqual(['tabla_1', 'tabla_2', 'tabla_3'])
  s().insertShape('dbtable', { x: 5000, y: 0 })
  expect(s().elements.filter(isSchema)).toHaveLength(2)
})

it('lo bloqueado no se edita', () => {
  s().setLocked(true)
  expect(tables().every((t) => t.locked)).toBe(true)
  s().editSchema(frame().id, 'code')
  expect(s().schemaEditor).toBeNull()
})

it('se guarda y se lee completo, y descarta columnas dañadas', () => {
  code(TWO)
  expect(cleanElements(JSON.parse(JSON.stringify(s().elements)))).toEqual(JSON.parse(JSON.stringify(s().elements)))
  const [bad] = cleanElements([{ ...tables()[0], columns: [null, { id: 3 }, { id: 'x', name: 'ok' }] }]) as ShapeElement[]
  expect(bad.columns).toEqual([{ id: 'x', name: 'ok', type: 'varchar' }])
})

it('la relación sale de la fila de su columna, también con las tablas una sobre otra', () => {
  code(TWO)
  const [users, posts] = tables()
  const ends = () => {
    const p = linkPoints(links()[0], toMap(s().elements))
    return [p[0], p[p.length - 1]]
  }
  expect(ends()[0].x).toBe(posts.x)
  expect(ends()[1].x).toBe(users.x + users.w)
  expect(ends()[0].y).toBeGreaterThan(posts.y)
  s().change((els) => els.map((e) => (isTable(e) && e.text === 'posts' ? { ...e, x: users.x, y: users.y + 300 } : e)))
  expect(ends().every((p) => p.x === users.x + users.w || p.x === users.x)).toBe(true)
})
