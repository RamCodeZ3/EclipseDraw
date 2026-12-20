import { type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useRef, useState } from 'react'
import { connect, moveEnd } from '@/features/canvas/gestures/connect'
import { createDraw, createLink, createShape } from '@/features/canvas/gestures/create'
import { drag, erase, marquee, resize } from '@/features/canvas/gestures/select'
import {
  editor, type Gesture, type GestureUi, type Input, NOTHING, type Overlay, toWorld,
} from '@/features/canvas/gestures/shared'
import { pan, pinch } from '@/features/canvas/gestures/view'
import { isRelation, isSchema, isTable } from '@/features/database/schema'
import { cellAt } from '@/features/database/tableMetrics'
import { inBox } from '@/lib/geometry/boxes'
import { toMap } from '@/lib/geometry/elementMap'
import { shapeAt, topHit } from '@/lib/geometry/queries'
import type { Point } from '@/types'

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
