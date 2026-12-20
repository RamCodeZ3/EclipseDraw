import { describe, expect, it } from 'vitest'
import type { ShapeKind } from '../types'
import { DEFAULT_STYLE, makeShape } from './create'
import { hits, toMap, withContents } from './geometry'
import { CATEGORIES, isIcon, labelBox, shapePaths, SHAPES } from './shapes'

const kinds = Object.keys(SHAPES) as ShapeKind[]

it('cada forma está en un solo grupo de la biblioteca', () => {
  expect(CATEGORIES.flatMap((c) => c.kinds).sort()).toEqual([...kinds].sort())
})

describe.each(kinds)('%s', (kind) => {
  it('se dibuja a cualquier tamaño', () => {
    const { w, h } = SHAPES[kind]
    for (const [a, b] of [[w, h], [20, 20], [900, 700]]) {
      const paths = shapePaths(kind, a, b)
      expect(paths[0].filled).toBe(!isIcon(kind))
      for (const p of paths) expect(p.d).toMatch(/^M(?!.*(NaN|undefined|Infinity))/s)
    }
    expect(labelBox(kind, w, h).w).toBeGreaterThan(20)
    expect(labelBox(kind, w, h).h).toBeGreaterThan(20)
  })
})

describe('zona', () => {
  const zone = makeShape('zone', { x: 0, y: 0 }, DEFAULT_STYLE)
  const inside = makeShape('rect', { x: 0, y: 0 }, DEFAULT_STYLE)
  const outside = makeShape('rect', { x: 900, y: 0 }, DEFAULT_STYLE)

  it('se lleva lo que tiene dentro', () => {
    expect([...withContents(new Set([zone.id]), [zone, inside, outside])]).toEqual([zone.id, inside.id])
  })

  it('se elige por el borde, no por el interior', () => {
    const map = toMap([zone])
    expect(hits({ x: 0, y: 0 }, zone, map, 4)).toBe(false)
    expect(hits({ x: zone.x + 2, y: 0 }, zone, map, 4)).toBe(true)
  })
})
