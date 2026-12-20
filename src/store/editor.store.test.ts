import { beforeEach, expect, it } from 'vitest'
import type { LinkElement, ShapeElement } from '../types'
import { intersects } from '../lib/geometry'
import { pickElements, useEditor } from './editor.store'

const s = () => useEditor.getState()
beforeEach(() => useEditor.setState({ elements: [], selection: [], past: [], future: [], editingId: null }))

it('el botón + crea una forma unida y se deshace en un paso', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const first = s().elements[0]
  s().addConnected(first.id, 'right')
  expect(s().elements).toHaveLength(3)
  const link = s().elements.find((e): e is LinkElement => e.type === 'link')!
  expect(link.startId).toBe(first.id)
  s().undo()
  expect(s().elements).toEqual([first])
  s().redo()
  expect(s().elements).toHaveLength(3)
})

it('dos + seguidos no ponen una forma encima de otra', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const id = s().elements[0].id
  s().addConnected(id, 'right')
  s().addConnected(id, 'right')
  const ys = s().elements.filter((e): e is ShapeElement => e.type === 'shape').map((e) => e.y)
  expect(new Set(ys.slice(1)).size).toBe(2)
})

it('borrar una forma deja suelta su flecha', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const id = s().elements[0].id
  s().addConnected(id, 'right')
  s().remove([id])
  const link = s().elements.find((e): e is LinkElement => e.type === 'link')!
  expect(link.startId).toBeUndefined()
  expect(link.start.x).toBeGreaterThan(0)
})

it('un texto vacío no deja rastro', () => {
  s().startTextAt({ x: 0, y: 0 })
  s().setText(s().editingId!, '  ')
  expect(s().elements).toHaveLength(0)
  expect(s().past).toHaveLength(0)
})

it('un texto largo hace crecer la forma', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const { id } = s().elements[0]
  s().setText(id, 'una descripción bastante larga '.repeat(8))
  expect((s().elements[0] as ShapeElement).h).toBeGreaterThan(80)
})

it('seleccionar un elemento selecciona su grupo', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  s().insertShape('rect', { x: 400, y: 0 })
  s().selectAll()
  s().group()
  s().select([s().elements[0].id])
  expect(s().selection).toHaveLength(2)
})

it('una flecha copiada sin sus formas queda donde se ve', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  s().addConnected(s().elements[0].id, 'right')
  s().selectAll()
  s().nudge(0, 500)
  const link = s().elements.find((e): e is LinkElement => e.type === 'link')!
  const [copy] = pickElements(s().elements, [link.id]) as LinkElement[]
  expect(copy.startId).toBeUndefined()
  expect(copy.start.y).toBe(500)
})

it('lo bloqueado no se mueve, ni cambia, ni se borra, y su copia sale libre', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  s().setLocked(true)
  const before = s().elements
  s().nudge(10, 0)
  s().applyStyle({ fill: 'sun' })
  s().reorder('back')
  s().startEditing(before[0].id)
  s().remove()
  expect(s().elements).toBe(before)
  expect(s().editingId).toBeNull()
  s().duplicate()
  expect(s().elements[1].locked).toBeUndefined()
  s().select([before[0].id])
  s().setLocked(false)
  s().remove()
  expect(s().elements).toHaveLength(1)
})

it('sube y baja de capa de una en una', () => {
  for (const x of [0, 300, 600]) s().insertShape('rect', { x, y: 0 })
  const [a, b, c] = s().elements.map((e) => e.id)
  const order = () => s().elements.map((e) => e.id)
  s().select([a])
  s().reorder('forward')
  expect(order()).toEqual([b, a, c])
  s().select([c])
  s().reorder('backward')
  expect(order()).toEqual([b, c, a])
  s().select([b, c])
  s().reorder('forward')
  expect(order()).toEqual([a, b, c])
})

it('las piezas añadidas con clic no se tapan', () => {
  for (let i = 0; i < 12; i++) s().insertShape('api')
  const shapes = s().elements as ShapeElement[]
  for (const a of shapes) {
    for (const b of shapes) {
      if (a !== b) expect(intersects(a, b)).toBe(false)
    }
  }
})

it('un icono sin texto queda en el mismo sitio y lo recupera', () => {
  s().applyStyle({ iconText: true })
  s().insertShape('api', { x: 0, y: 0 })
  const icon = () => s().elements[0] as ShapeElement
  const before = icon()
  s().applyStyle({ iconText: false })
  expect(icon().bare).toBe(true)
  expect(icon().w).toBe(icon().h)
  expect(icon().x + icon().w / 2).toBeCloseTo(before.x + before.w / 2)
  expect(icon().y).toBeCloseTo(before.y)
  // Los siguientes salen igual, como pasa con el color.
  s().insertShape('cdn')
  expect((s().elements[1] as ShapeElement).bare).toBe(true)
  s().select([before.id])
  s().applyStyle({ iconText: true })
  expect(icon()).toMatchObject({ text: 'API', x: before.x })
  expect(icon().bare).toBeUndefined()
})
