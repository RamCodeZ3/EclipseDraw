import { beforeEach, expect, it } from 'vitest'
import { intersects } from '@/lib/geometry/boxes'
import type { LinkElement, ShapeElement } from '@/types'
import { useEditor } from './editor.store'
import { pickElements } from './elements'

const s = () => useEditor.getState()
beforeEach(() => useEditor.setState({ elements: [], selection: [], past: [], future: [], editingId: null }))

it('the + button creates a connected shape and is undone in one step', () => {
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

it('using + twice doesn\'t stack one shape on the other', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const id = s().elements[0].id
  s().addConnected(id, 'right')
  s().addConnected(id, 'right')
  const ys = s().elements.filter((e): e is ShapeElement => e.type === 'shape').map((e) => e.y)
  expect(new Set(ys.slice(1)).size).toBe(2)
})

it('deleting a shape leaves its arrow loose', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const id = s().elements[0].id
  s().addConnected(id, 'right')
  s().remove([id])
  const link = s().elements.find((e): e is LinkElement => e.type === 'link')!
  expect(link.startId).toBeUndefined()
  expect(link.start.x).toBeGreaterThan(0)
})

it('an empty text leaves no trace', () => {
  s().startTextAt({ x: 0, y: 0 })
  s().setText(s().editingId!, '  ')
  expect(s().elements).toHaveLength(0)
  expect(s().past).toHaveLength(0)
})

it('long text makes the shape grow', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  const { id } = s().elements[0]
  s().setText(id, 'a rather long description '.repeat(8))
  expect((s().elements[0] as ShapeElement).h).toBeGreaterThan(80)
})

it('selecting an element selects its group', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  s().insertShape('rect', { x: 400, y: 0 })
  s().selectAll()
  s().group()
  s().select([s().elements[0].id])
  expect(s().selection).toHaveLength(2)
})

it('an arrow copied without its shapes stays where it is seen', () => {
  s().insertShape('rect', { x: 0, y: 0 })
  s().addConnected(s().elements[0].id, 'right')
  s().selectAll()
  s().nudge(0, 500)
  const link = s().elements.find((e): e is LinkElement => e.type === 'link')!
  const [copy] = pickElements(s().elements, [link.id]) as LinkElement[]
  expect(copy.startId).toBeUndefined()
  expect(copy.start.y).toBe(500)
})

it('locked elements don\'t move, change or get deleted, and copies come out unlocked', () => {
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

it('moves up and down one layer at a time', () => {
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

it('shapes added with a click don\'t overlap', () => {
  for (let i = 0; i < 12; i++) s().insertShape('api')
  const shapes = s().elements as ShapeElement[]
  for (const a of shapes) {
    for (const b of shapes) {
      if (a !== b) expect(intersects(a, b)).toBe(false)
    }
  }
})

it('an icon without text stays in place and gets its text back', () => {
  s().applyStyle({ iconText: true })
  s().insertShape('api', { x: 0, y: 0 })
  const icon = () => s().elements[0] as ShapeElement
  const before = icon()
  s().applyStyle({ iconText: false })
  expect(icon().bare).toBe(true)
  expect(icon().w).toBe(icon().h)
  expect(icon().x + icon().w / 2).toBeCloseTo(before.x + before.w / 2)
  expect(icon().y).toBeCloseTo(before.y)
  // The next ones come out the same, just like color does.
  s().insertShape('cdn')
  expect((s().elements[1] as ShapeElement).bare).toBe(true)
  s().select([before.id])
  s().applyStyle({ iconText: true })
  expect(icon()).toMatchObject({ text: 'API', x: before.x })
  expect(icon().bare).toBeUndefined()
})
