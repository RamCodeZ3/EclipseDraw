import { expect, it } from 'vitest'
import { parse, serialize } from './file'
import { exampleDrawing } from './example'

it('guarda y abre el mismo dibujo', () => {
  const elements = exampleDrawing()
  expect(parse(serialize({ name: 'Prueba', elements }))).toEqual({ name: 'Prueba', elements })
})

it('rechaza lo que no es un dibujo', () => {
  expect(parse('hola')).toBeNull()
  expect(parse('{"elements":[]}')).toBeNull()
})

it('descarta elementos rotos y colores que no lo son', () => {
  const drawing = parse(JSON.stringify({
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
