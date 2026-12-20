import { describe, expect, it } from 'vitest'
import type { LinkElement, ShapeElement } from '@/types'
import { toMap } from './elementMap'
import { linkPoints } from './links'
import { hits, touches } from './queries'
import { moveElement, scaleElement, snapBox } from './transforms'

const base = { stroke: 'ink', strokeWidth: 2, rough: false, seed: 1, fontSize: 18, text: '' }
const shape = (id: string, x: number, y: number, kind: ShapeElement['kind'] = 'rect'): ShapeElement =>
  ({ ...base, id, type: 'shape', kind, x, y, w: 100, h: 60, fill: 'paper' })
const link = (extra: Partial<LinkElement> = {}): LinkElement => ({
  ...base, id: 'l', type: 'link', start: { x: 0, y: 0 }, end: { x: 10, y: 10 },
  startId: 'a', endId: 'b', arrow: true, route: 'straight', ...extra,
})

describe('links', () => {
  it('start at the edge of each shape', () => {
    const map = toMap([shape('a', 0, 0), shape('b', 300, 0)])
    expect(linkPoints(link(), map)).toEqual([{ x: 105, y: 30 }, { x: 295, y: 30 }])
  })

  it('follow the shape when it moves', () => {
    const b = moveElement(shape('b', 300, 0), 0, 200)
    const points = linkPoints(link({ route: 'elbow' }), toMap([shape('a', 0, 0), b]))
    expect(points[points.length - 1]).toEqual({ x: 295, y: 230 })
    expect(points).toHaveLength(4)
  })

  it('use their own point if the shape no longer exists', () => {
    const points = linkPoints(link(), toMap([shape('a', 0, 0)]))
    expect(points[1]).toEqual({ x: 10, y: 10 })
  })
})

describe('selection', () => {
  it('the empty corner of a diamond doesn\'t count as the diamond', () => {
    const d = shape('d', 0, 0, 'diamond')
    expect(hits({ x: 3, y: 3 }, d, toMap([d]), 0)).toBe(false)
    expect(hits({ x: 50, y: 30 }, d, toMap([d]), 0)).toBe(true)
  })
})

describe('selection box', () => {
  it('touching a part is enough', () => {
    const a = shape('a', 0, 0)
    const b = shape('b', 300, 200)
    const l = link()
    const map = toMap([a, b, l])
    expect(touches(a, { x: 90, y: 50, w: 50, h: 50 }, map)).toBe(true)
    expect(touches(b, { x: 90, y: 50, w: 50, h: 50 }, map)).toBe(false)
    // An arrow counts by its stroke, not by the box around it.
    expect(touches(l, { x: 190, y: 110, w: 30, h: 30 }, map)).toBe(true)
    expect(touches(l, { x: 110, y: 190, w: 30, h: 20 }, map)).toBe(false)
  })
})

describe('transforms', () => {
  it('scales into the new box', () => {
    const el = scaleElement(shape('a', 0, 0), { x: 0, y: 0, w: 100, h: 60 }, { x: 10, y: 20, w: 200, h: 120 })
    expect(el).toMatchObject({ x: 10, y: 20, w: 200, h: 120 })
  })

  it('snaps to a nearby shape', () => {
    const snap = snapBox({ x: 4, y: 500, w: 100, h: 60 }, [{ x: 0, y: 0, w: 100, h: 60 }], 6)
    expect(snap.dx).toBe(-4)
    expect(snap.dy).toBe(0)
    expect(snap.guides).toHaveLength(1)
  })
})
