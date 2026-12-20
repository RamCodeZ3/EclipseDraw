import { distance } from '@/lib/geometry/boxes'
import { clampZoom } from '@/store/editor.store'
import type { Point } from '@/types'
import { editor, type Gesture, type GestureUi } from './shared'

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
