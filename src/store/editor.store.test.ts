import { beforeEach, expect, it } from 'vitest'
import type { LinkElement, ShapeElement } from '../types'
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
