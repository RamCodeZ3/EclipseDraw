import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import type { Box, Element, LinkElement, Point } from '../types'
import {
  boundsOfAll, boxFrom, distance, inBox, moveElement, scaleElement,
  shapeAt, snapBox, toMap, topHit, touches, withContents, type Guide,
} from '../lib/geometry'
import { growSchemas, isRelation, isSchema, isTable, relate, type Field } from '../lib/schema'
import { cellAt, columnAt, rowHeight, rowY } from '../lib/table'
import { cloneElements, makeDraw, makeLink, makeShape } from '../lib/create'
import { heightForText } from '../lib/shapes'
import { clampZoom, pickElements, useEditor, withoutElements } from '../store/editor.store'

type Input = { world: Point; screen: Point; shift: boolean; free: boolean }
type Gesture = {
  move?: (i: Input) => void
  end?: (i: Input) => void
  cancel?: () => void
}

/** `row`: column a relation would be dropped on. */
export type Overlay = { marquee: Box | null; guides: Guide[]; target: string | null; row: Box | null }
const NOTHING: Overlay = { marquee: null, guides: [], target: null, row: null }

const DRAG_START = 4
const editor = () => useEditor.getState()

function toWorld(screen: Point): Point {
  const { view } = editor()
  return { x: (screen.x - view.x) / view.zoom, y: (screen.y - view.y) / view.zoom }
}

const replace = (el: Element) =>
  editor().set({ elements: editor().elements.map((e) => (e.id === el.id ? el : e)) })

/** What gestures need from the canvas component. */
export type GestureUi = {
  setOverlay: (next: Overlay | ((now: Overlay) => Overlay)) => void
  setPanning: (panning: boolean) => void
  pointers: RefObject<Map<number, Point>>
  space: RefObject<boolean>
}

export function pan(ui: GestureUi, start: Point): Gesture {
  const { view } = editor()
  ui.setPanning(true)
  const stop = () => ui.setPanning(ui.space.current)
  return {
    move: ({ screen }) =>
      editor().set({ view: { ...view, x: view.x + screen.x - start.x, y: view.y + screen.y - start.y } }),
    end: stop,
    cancel: stop,
  }
}

export function pinch(ui: GestureUi): Gesture {
  const read = () => {
    const [a, b] = [...ui.pointers.current.values()]
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, span: Math.max(distance(a, b), 1) }
  }
  const first = read()
  const { view } = editor()
  return {
    move: () => {
      if (ui.pointers.current.size < 2) return
      const { mid, span } = read()
      const zoom = clampZoom(view.zoom * (span / first.span))
      const k = zoom / view.zoom
      editor().set({ view: { zoom, x: mid.x - (first.mid.x - view.x) * k, y: mid.y - (first.mid.y - view.y) * k } })
    },
  }
}

/** Gesture that changes elements: a single history step, or none if cancelled. */
export function editing(ui: GestureUi, move: (i: Input) => void, end?: (i: Input) => void): Gesture {
  const before = editor().elements
  const { selection } = editor()
  const finish = () => {
    ui.setOverlay(NOTHING)
    editor().set({ busy: false })
  }
  return {
    move: (i) => {
      if (!editor().busy) editor().set({ busy: true })
      move(i)
    },
    end: (i) => {
      end?.(i)
      finish()
      editor().commit(before)
    },
    cancel: () => {
      editor().set({ elements: before, selection })
      finish()
    },
  }
}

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

/** Pulls a relation from one column to another. With `old`, moves an existing one. */
export function connect(ui: GestureUi, from: Field, old?: LinkElement): Gesture {
  const { elements, set, selection } = editor()
  const others = elements.filter((e) => e !== old)
  const table = elements.find((e) => e.id === from.table)
  let to: Field | undefined
  const finish = () => {
    ui.setOverlay(NOTHING)
    set({ busy: false })
  }
  return {
    move: ({ world }) => {
      const over = shapeAt(world, others.filter(isTable), 10 / editor().view.zoom)
      const column = over && columnAt(world, over, 10 / editor().view.zoom)
      const valid = column && !(over.id === from.table && column.id === from.column)
      to = valid ? { table: over.id, column: column.id } : undefined
      const line: LinkElement = {
        ...makeLink(world, world, false, { ...editor().style, stroke: 'sun', strokeWidth: 2, rough: false }), rel: '-',
        startId: from.table, startField: from.column, endId: to?.table, endField: to?.column,
      }
      set({ busy: true, elements: [...others, line] })
      const row = over && rowHeight(over.fontSize)
      ui.setOverlay({ ...NOTHING, row: to ? { x: over!.x, y: rowY(over!, column!.id) - row! / 2, w: over!.w, h: row! } : null })
    },
    end: () => {
      finish()
      set({ elements, selection })
      if (!to) return
      const target = elements.find((e) => e.id === to!.table)
      const made = relate(others, from, to)
      if (!made) {
        if (isTable(target) && isTable(table) && target.schemaId !== table.schemaId) {
          set({ notice: 'Only tables in the same frame can be related.' })
        }
        return
      }
      set({ elements: made.elements, selection: [made.id] })
      editor().commit(elements)
    },
    cancel: () => {
      finish()
      set({ elements, selection })
    },
  }
}

export function moveEnd(ui: GestureUi, link: LinkElement, end: 'start' | 'end'): Gesture {
  const { elements } = editor()
  const others = elements.filter((e) => e.id !== link.id)
  const opposite = end === 'start' ? link.endId : link.startId
  return editing(ui, (i) => {
    const shape = i.free ? undefined : shapeAt(i.world, others, 8 / editor().view.zoom)
    const id = shape && shape.id !== opposite ? shape.id : undefined
    replace(end === 'start'
      ? { ...link, start: i.world, startId: id }
      : { ...link, end: i.world, endId: id })
    ui.setOverlay({ ...NOTHING, target: id ?? null })
  })
}

function snapAngle(from: Point, to: Point): Point {
  const step = Math.PI / 12
  const angle = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / step) * step
  const len = distance(from, to)
  return { x: from.x + Math.cos(angle) * len, y: from.y + Math.sin(angle) * len }
}

export function useGestures(ref: RefObject<HTMLElement | null>) {
  const [overlay, setOverlay] = useState<Overlay>(NOTHING)
  const [panning, setPanning] = useState(false)
  const [hover, setHover] = useState<{ table?: string; schema?: string }>({})
  const gesture = useRef<Gesture | null>(null)
  const pointers = useRef(new Map<number, Point>())
  const space = useRef(false)
  const ui: GestureUi = { setOverlay, setPanning, pointers, space }

  // Wheel: pan the canvas; with Ctrl or a pinch gesture, zoom.
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const { view, zoomTo, set } = editor()
      const unit = e.deltaMode === 1 ? 20 : 1
      if (e.ctrlKey || e.metaKey) {
        const delta = Math.max(-60, Math.min(60, e.deltaY * unit))
        zoomTo(view.zoom * Math.exp(-delta * 0.006), { x: e.clientX, y: e.clientY })
      } else {
        const sideways = e.shiftKey && !e.deltaX
        set({
          view: {
            ...view,
            x: view.x - (sideways ? e.deltaY : e.deltaX) * unit,
            y: view.y - (sideways ? 0 : e.deltaY) * unit,
          },
        })
      }
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [ref])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return
      const t = e.target as HTMLElement
      if (e.type === 'keydown' && t.closest('input, textarea, button, dialog, a')) return
      if (e.type === 'keydown') e.preventDefault()
      space.current = e.type === 'keydown'
      setPanning(space.current)
    }
    const release = () => {
      space.current = false
      setPanning(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', release)
    }
  }, [])

  function begin(e: ReactPointerEvent, input: Input): Gesture | null {
    const { tool, elements, selection } = editor()
    if (e.button === 1 || space.current || tool === 'hand') return pan(ui, input.screen)
    if (e.button !== 0) return null
    const tolerance = (e.pointerType === 'touch' ? 14 : 7) / editor().view.zoom
    switch (tool) {
      case 'rect': case 'ellipse': case 'diamond': return createShape(ui, input)
      case 'arrow': case 'line': return createLink(ui, input)
      case 'pen': return createDraw(ui, input)
      case 'eraser': return erase(ui, input, tolerance)
      // On release, so the browser doesn't take focus away from the new text.
      case 'text': return { end: ({ world }) => editText(world) }
      case 'select': {
        const target = e.target as SVGElement
        const handle = target.dataset?.handle
        if (handle) return resize(ui, handle)
        const column = target.dataset?.column
        if (column) return connect(ui, { table: selection[0], column })
        const end = target.dataset?.end
        if (end === 'start' || end === 'end') {
          const link = elements.find((x) => x.id === selection[0])
          if (isRelation(link)) {
            return connect(ui, end === 'end' ? { table: link.startId!, column: link.startField! }
              : { table: link.endId!, column: link.endField! }, link)
          }
          if (link?.type === 'link') return moveEnd(ui, link, end)
        }
        const hit = topHit(input.world, elements, toMap(elements), tolerance)
        return hit && !hit.locked ? drag(ui, input, hit, e.altKey) : marquee(ui, input, hit?.id)
      }
    }
  }

  const read = (e: ReactPointerEvent): Input => {
    const screen = { x: e.clientX, y: e.clientY }
    return { screen, world: toWorld(screen), shift: e.shiftKey, free: e.ctrlKey || e.metaKey }
  }

  return {
    overlay,
    panning,
    hover,
    handlers: {
      onPointerDown: (e: ReactPointerEvent) => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
        e.currentTarget.setPointerCapture(e.pointerId)
        const input = read(e)
        if (e.pointerType === 'touch') {
          pointers.current.set(e.pointerId, input.screen)
          if (pointers.current.size === 2) {
            gesture.current?.cancel?.()
            gesture.current = pinch(ui)
            return
          }
        }
        if (gesture.current) return
        gesture.current = begin(e, input)
      },
      onPointerMove: (e: ReactPointerEvent) => {
        const input = read(e)
        if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, input.screen)
        if (gesture.current) {
          gesture.current.move?.(input)
          return
        }
        const { tool, elements, view } = editor()
        if (tool === 'select' && e.pointerType === 'mouse') {
          const p = input.world
          // Includes the strip below, where the add-column button appears.
          const table = elements.findLast((el) => isTable(el) && inBox(p, { ...el, h: el.h + 42 / view.zoom }))?.id
          const schema = elements.findLast((el) => isSchema(el) && inBox(p, el))?.id
          setHover((h) => (h.table === table && h.schema === schema ? h : { table, schema }))
        }
        if (tool !== 'arrow' && tool !== 'line') return
        const target = shapeAt(input.world, elements, 8 / view.zoom)?.id ?? null
        setOverlay((o) => (o.target === target ? o : { ...NOTHING, target }))
      },
      onPointerUp: (e: ReactPointerEvent) => {
        pointers.current.delete(e.pointerId)
        const g = gesture.current
        if (pointers.current.size) return
        gesture.current = null
        g?.end?.(read(e))
      },
      onPointerCancel: (e: ReactPointerEvent) => {
        pointers.current.delete(e.pointerId)
        gesture.current?.cancel?.()
        gesture.current = null
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault()
        // On touch screens this arrives with the finger still down.
        gesture.current?.cancel?.()
        gesture.current = null
        const { elements, selection, select, set, view } = editor()
        const p = toWorld({ x: e.clientX, y: e.clientY })
        // Inside a database, a right-click belongs to it even if it hits nothing.
        const hit = topHit(p, elements, toMap(elements), 7 / view.zoom) ??
          elements.findLast((e) => isSchema(e) && inBox(p, e))
        set({ tool: 'select', menu: { x: e.clientX, y: e.clientY } })
        if (!hit) select([])
        else if (!selection.includes(hit.id)) select([hit.id])
      },
      onDoubleClick: (e: ReactPointerEvent | React.MouseEvent) => {
        if (editor().tool === 'select') editText(toWorld({ x: e.clientX, y: e.clientY }))
      },
    },
  }
}

/** Writes in whatever is at that point, or creates a text if there is nothing. */
function editText(p: Point) {
  const { elements, view, startEditing, startTextAt } = editor()
  const hit = topHit(p, elements.filter((e) => e.type !== 'draw'), toMap(elements), 7 / view.zoom)
  if (isTable(hit) && !hit.locked) editor().set({ cell: cellAt(p, hit), selection: [hit.id] })
  else if (hit) startEditing(hit.id)
  else startTextAt(p)
}

