import { expect, it } from 'vitest'
import { parseDrawing, serializeDrawing } from './drawingFile'
import { exampleDrawing } from './example'

it('saves and opens the same drawing', () => {
  const elements = exampleDrawing()
  expect(parseDrawing(serializeDrawing({ name: 'Test', elements }))).toEqual({ name: 'Test', elements })
})

it('rejects anything that is not a drawing', () => {
  expect(parseDrawing('hello')).toBeNull()
  expect(parseDrawing('{"elements":[]}')).toBeNull()
})

it('drops broken elements and invalid colors', () => {
  const drawing = parseDrawing(JSON.stringify({
    type: 'eclipsedraw',
    elements: [
      { id: 'a', type: 'shape', kind: 'rect', x: 0, y: 0, w: 10, h: 10, fill: 'url(http://x)' },
      { id: 'b', type: 'shape', kind: 'toString', x: 0, y: 0, w: 10, h: 10 },
      { id: 'c', type: 'shape', kind: 'rect', x: 'no' },
    ],
  }))
  expect(drawing?.elements).toHaveLength(1)
  expect(drawing?.elements[0]).toMatchObject({ fill: 'paper' })
})
