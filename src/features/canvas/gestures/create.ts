import { makeDraw, makeLink, makeShape } from '@/lib/create'
import { boxFrom, distance } from '@/lib/geometry/boxes'
import { shapeAt } from '@/lib/geometry/queries'
import type { LinkElement, Point } from '@/types'
import { editing } from './editing'
import { DRAG_START, editor, type Gesture, type GestureUi, type Input, NOTHING } from './shared'

export function createShape(ui: GestureUi, start: Input): Gesture {
  const { tool, style, elements, set } = editor()
  const el = makeShape(tool as 'rect' | 'ellipse' | 'diamond', start.world, style)
  let dragged = false
  return editing(ui, (i) => {
    if (!dragged && distance(i.screen, start.screen) < DRAG_START) return
    dragged = true
    const box = boxFrom(start.world, i.world)
    if (i.shift) {
      const side = Math.max(box.w, box.h)
      if (i.world.x < start.world.x) box.x = start.world.x - side
      if (i.world.y < start.world.y) box.y = start.world.y - side
      box.w = box.h = side
    }
    set({ elements: [...elements, { ...el, ...box, w: Math.max(box.w, 8), h: Math.max(box.h, 8) }] })
  }, () => {
    if (!dragged) set({ elements: [...elements, el] })
    set({ selection: [el.id], tool: 'select' })
  })
}

export function createLink(ui: GestureUi, start: Input): Gesture {
  const { tool, style, elements, set } = editor()
  const pad = 8 / editor().view.zoom
  const from = shapeAt(start.world, elements, pad)
  const link: LinkElement = { ...makeLink(start.world, start.world, tool === 'arrow', style), startId: from?.id }
  let current = link
  let dragged = false
  return editing(ui, (i) => {
    if (!dragged && distance(i.screen, start.screen) < DRAG_START) return
    dragged = true
    const to = i.free ? undefined : shapeAt(i.world, elements, pad)
    const end = i.shift && !to ? snapAngle(start.world, i.world) : i.world
    current = { ...link, end, endId: to && to.id !== from?.id ? to.id : undefined }
    set({ elements: [...elements, current] })
    ui.setOverlay({ ...NOTHING, target: current.endId ?? null })
  }, () => {
    if (dragged) set({ selection: [link.id], tool: 'select' })
  })
}

export function createDraw(ui: GestureUi, start: Input): Gesture {
  const { style, elements, set } = editor()
  const el = makeDraw(start.world, style)
  if (el.type !== 'draw') return {}
  let points = el.points
  set({ elements: [...elements, el] })
  const g = editing(ui, (i) => {
    if (distance(points[points.length - 1], i.world) < 2 / editor().view.zoom) return
    points = [...points, i.world]
    set({ elements: [...elements, { ...el, points }] })
  })
  return {
    ...g,
    end: () => {
      ui.setOverlay(NOTHING)
      set({ busy: false })
      editor().commit(elements)
    },
    cancel: () => set({ elements, busy: false }),
  }
}

function snapAngle(from: Point, to: Point): Point {
  const step = Math.PI / 12
  const angle = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step
  const len = distance(from, to)
  return { x: from.x + Math.cos(angle) * len, y: from.y + Math.sin(angle) * len }
}
