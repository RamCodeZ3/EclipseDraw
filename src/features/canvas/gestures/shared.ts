import type { RefObject } from 'react'
import type { Guide } from '@/lib/geometry/transforms'
import { useEditor } from '@/store/editor.store'
import type { Box, Point } from '@/types'

export type Input = { world: Point; screen: Point; shift: boolean; free: boolean }
export type Gesture = {
  move?: (i: Input) => void
  end?: (i: Input) => void
  cancel?: () => void
}

/** `row`: column a relation would be dropped on. */
export type Overlay = { marquee: Box | null; guides: Guide[]; target: string | null; row: Box | null }
export const NOTHING: Overlay = { marquee: null, guides: [], target: null, row: null }

export const DRAG_START = 4
export const editor = () => useEditor.getState()

export function toWorld(screen: Point): Point {
  const { view } = editor()
  return { x: (screen.x - view.x) / view.zoom, y: (screen.y - view.y) / view.zoom }
}

/** What gestures need from the canvas component. */
export type GestureUi = {
  setOverlay: (next: Overlay | ((now: Overlay) => Overlay)) => void
  setPanning: (panning: boolean) => void
  pointers: RefObject<Map<number, Point>>
  space: RefObject<boolean>
}
