import { describe, expect, it } from 'vitest'
import { DEFAULT_STYLE, makeShape } from '@/lib/create'
import { toMap } from '@/lib/geometry/elementMap'
import { hits, withContents } from '@/lib/geometry/queries'
import type { ShapeKind } from '@/types'
import { CATEGORIES, isIcon, SHAPES } from './catalog'
import { labelBox } from './labels'
import { shapePaths } from './paths'

const kinds = Object.keys(SHAPES) as ShapeKind[]

it('every shape is in exactly one library group', () => {
  expect(CATEGORIES.flatMap((c) => c.kinds).sort()).toEqual([...kinds].sort())
})

describe.each(kinds)('%s', (kind) => {
  it('draws at any size', () => {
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

describe('zone', () => {
  const zone = makeShape('zone', { x: 0, y: 0 }, DEFAULT_STYLE)
  const inside = makeShape('rect', { x: 0, y: 0 }, DEFAULT_STYLE)
  const outside = makeShape('rect', { x: 900, y: 0 }, DEFAULT_STYLE)

  it('takes its contents along', () => {
    expect([...withContents(new Set([zone.id]), [zone, inside, outside])]).toEqual([zone.id, inside.id])
  })

  it('is picked by its border, not its inside', () => {
    const map = toMap([zone])
    expect(hits({ x: 0, y: 0 }, zone, map, 4)).toBe(false)
    expect(hits({ x: zone.x + 2, y: 0 }, zone, map, 4)).toBe(true)
  })
})
