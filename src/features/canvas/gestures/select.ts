import { isTable } from '@/features/database/schema'
import { cellAt } from '@/features/database/tableMetrics'
import { growSchemas } from '@/features/database/upkeep'
import { heightForText } from '@/features/shapes/labels'
import { cloneElements } from '@/lib/create'
import { boxFrom, distance } from '@/lib/geometry/boxes'
import { toMap } from '@/lib/geometry/elementMap'
import { boundsOfAll, topHit, touches, withContents } from '@/lib/geometry/queries'
import { type Guide, moveElement, scaleElement, snapBox } from '@/lib/geometry/transforms'
import { pickElements, withoutElements } from '@/store/elements'
import type { Box, Element, Point } from '@/types'
import { editing } from './editing'
import { DRAG_START, editor, type Gesture, type GestureUi, type Input, NOTHING } from './shared'

export function erase(ui: GestureUi, start: Input, tolerance: number): Gesture {
  let last = start.world
  const eraseAt = (p: Point) => {
    const { elements, set } = editor()
    const hit = topHit(p, elements.filter((e) => !e.locked), toMap(elements), tolerance)
    if (hit) set({ elements: withoutElements(elements, new Set([hit.id])) })
  }
  const g = editing(ui, ({ world }) => {
    const steps = Math.ceil(distance(last, world) / Math.max(tolerance, 1))
    for (let n = 1; n <= steps; n++) {
      eraseAt({ x: last.x + ((world.x - last.x) * n) / steps, y: last.y + ((world.y - last.y) * n) / steps })
    }
    last = world
  })
  eraseAt(start.world)
  return g
}

/** Selection box. On a locked element, a click selects it and a drag selects as it would on the canvas. */
export function marquee(ui: GestureUi, start: Input, onLocked?: string): Gesture {
  const keep = start.shift ? editor().selection : []
  let dragged = false
  if (onLocked) {
    const { selection, select } = editor()
    select(!start.shift ? [onLocked]
      : selection.includes(onLocked) ? selection.filter((id) => id !== onLocked) : [...selection, onLocked])
  } else {
    editor().set({ selection: keep })
  }
  return {
    move: ({ world, screen }) => {
      if (!dragged && distance(screen, start.screen) < DRAG_START) return
      dragged = true
      const box = boxFrom(start.world, world)
      const { elements, select } = editor()
      const map = toMap(elements)
      const inside = elements.filter((e) => !e.locked && touches(e, box, map)).map((e) => e.id)
      select([...new Set([...keep, ...inside])])
      ui.setOverlay({ ...NOTHING, marquee: box })
    },
    end: () => ui.setOverlay(NOTHING),
    cancel: () => ui.setOverlay(NOTHING),
  }
}

export function drag(ui: GestureUi, start: Input, hit: Element, copy: boolean): Gesture {
  const { selection, select } = editor()
  const already = selection.includes(hit.id)
  if (start.shift) {
    select(already ? selection.filter((id) => id !== hit.id) : [...selection, hit.id])
    if (already) return {}
  } else if (!already) {
    select([hit.id])
  }
  let base = editor().elements
  let ids = withContents(new Set(editor().selection), base)
  for (const e of base) if (e.locked) ids.delete(e.id)
  let moved = false
  let box: Box | null = null
  let others: Box[] = []
  const { set } = editor()

  const g = editing(ui, (i) => {
    if (!moved) {
      if (copy) {
        const copies = cloneElements(pickElements(base, [...ids]), 0, 0)
        base = [...base, ...copies]
        ids = new Set(copies.map((c) => c.id))
        set({ selection: [...ids] })
      }
      moved = true
      box = boundsOfAll(base.filter((e) => ids.has(e.id) && e.type !== 'link'), toMap(base))
      others = base.flatMap((e) => (e.type === 'shape' && !ids.has(e.id) ? [e] : []))
    }
    let dx = i.world.x - start.world.x
    let dy = i.world.y - start.world.y
    if (i.shift) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0
      else dx = 0
    }
    let guides: Guide[] = []
    if (box && !i.free && !i.shift) {
      const snap = snapBox({ ...box, x: box.x + dx, y: box.y + dy }, others, 6 / editor().view.zoom)
      dx += snap.dx
      dy += snap.dy
      guides = snap.guides
    }
    set({ elements: growSchemas(base.map((e) => (ids.has(e.id) ? moveElement(e, dx, dy) : e))) })
    ui.setOverlay({ ...NOTHING, guides })
  })
  return {
    ...g,
    move: (i) => {
      if (moved || distance(i.screen, start.screen) >= DRAG_START) g.move?.(i)
    },
    end: (i) => {
      // Clicking one of several selected elements leaves only that one selected.
      if (!moved && already && !start.shift) {
        // On a table that is already selected, a click writes in the cell.
        if (isTable(hit) && selection.length === 1) editor().set({ cell: cellAt(start.world, hit) })
        select([hit.id])
      }
      g.end?.(i)
    },
  }
}

export function resize(ui: GestureUi, handle: string): Gesture {
  const { elements, selection, set } = editor()
  const ids = new Set(elements.filter((e) => selection.includes(e.id) && !e.locked).map((e) => e.id))
  const picked = elements.filter((e) => ids.has(e.id))
  const from = boundsOfAll(picked, toMap(elements))
  if (!from) return {}
  const proportional = picked.some((e) => e.type === 'text')
  return editing(ui, (i) => {
    let x1 = from.x, y1 = from.y, x2 = from.x + from.w, y2 = from.y + from.h
    const min = 10
    if (handle.includes('w')) x1 = Math.min(i.world.x, x2 - min)
    if (handle.includes('e')) x2 = Math.max(i.world.x, x1 + min)
    if (handle.includes('n')) y1 = Math.min(i.world.y, y2 - min)
    if (handle.includes('s')) y2 = Math.max(i.world.y, y1 + min)
    if ((proportional || i.shift) && handle.length === 2 && from.w && from.h) {
      const k = Math.max((x2 - x1) / from.w, (y2 - y1) / from.h)
      if (handle.includes('w')) x1 = x2 - from.w * k
      else x2 = x1 + from.w * k
      if (handle.includes('n')) y1 = y2 - from.h * k
      else y2 = y1 + from.h * k
    }
    const to = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
    set({
      elements: elements.map((e) => {
        if (!ids.has(e.id)) return e
        const next = scaleElement(e, from, to)
        return next.type === 'shape' ? { ...next, h: heightForText(next) } : next
      }),
    })
  })
}
