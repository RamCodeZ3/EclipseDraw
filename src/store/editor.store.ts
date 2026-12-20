import { create } from 'zustand'
import { sampleSchema } from '@/features/database/edit'
import { isSchema, schemaOf, tablesOf } from '@/features/database/schema'
import type { TableCell } from '@/features/database/tableMetrics'
import { tidySchemas } from '@/features/database/upkeep'
import { withIconText } from '@/features/shapes/labels'
import { cloneElements, DEFAULT_STYLE, makeLink, makeShape, makeText, newId } from '@/lib/create'
import { center, intersects } from '@/lib/geometry/boxes'
import { toMap } from '@/lib/geometry/elementMap'
import { boundsOf, boundsOfAll, withContents, withMembers } from '@/lib/geometry/queries'
import { moveElement } from '@/lib/geometry/transforms'
import { textSize } from '@/lib/text'
import type { Box, Element, Point, ShapeElement, ShapeKind, Style, ThemeName, Tool, View } from '@/types'
import { applyText, freeSpot, pickElements, styled, withGroups, withoutElements } from './elements'

export type Side = 'top' | 'right' | 'bottom' | 'left'
type Layer = 'front' | 'forward' | 'backward' | 'back'
export type AlignTo = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'

/** Space the database panel takes on the left. */
const SCHEMA_PANEL = 500
const LOCKED_NOTICE = 'This is locked. Unlock it with a right-click or from the panel.'
const HISTORY_LIMIT = 100
const MIN_ZOOM = 0.1
const MAX_ZOOM = 5
export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

type Data = {
  name: string
  elements: Element[]
  selection: string[]
  tool: Tool
  style: Style
  /** Colors saved by the user, newest last. */
  myColors: string[]
  view: View
  theme: ThemeName
  libraryOpen: boolean
  editingId: string | null
  /** true while drawing or dragging: panels dim. */
  busy: boolean
  past: Element[][]
  future: Element[][]
  viewport: { w: number; h: number }
  /** Where the right-click menu is open. */
  menu: Point | null
  /** Database whose code is open in the panel. */
  schemaEditor: string | null
  /** Table cell being written in. */
  cell: TableCell | null
  /** Last "with background" choice when exporting; also used for copying. */
  exportBackground: boolean
  /** Short notice shown on screen. */
  notice: string | null
}

type Actions = {
  set: (patch: Partial<Data>) => void
  setTool: (tool: Tool) => void
  /** Changes the elements as one undoable step. */
  change: (update: (elements: Element[]) => Element[], selection?: string[]) => void
  /** Closes a gesture: stores the state before it in history. */
  commit: (before: Element[]) => void
  undo: () => void
  redo: () => void
  select: (ids: string[]) => void
  selectAll: () => void
  remove: (ids?: string[]) => void
  duplicate: () => void
  paste: (elements: Element[], at?: Point) => void
  nudge: (dx: number, dy: number) => void
  reorder: (to: Layer) => void
  setLocked: (locked: boolean) => void
  /** Starts writing in an element, if possible. */
  startEditing: (id: string) => void
  /** Opens the code of the database that element belongs to. */
  editSchema: (id: string) => void
  /** Frames a database if it isn't fully visible. */
  showSchema: (id: string) => void
  group: () => void
  ungroup: () => void
  align: (to: AlignTo) => void
  applyStyle: (patch: Partial<Style>) => void
  saveColor: (hex: string) => void
  insertShape: (kind: ShapeKind, at?: Point) => void
  addConnected: (id: string, side: Side) => void
  startTextAt: (p: Point) => void
  setText: (id: string, text: string) => void
  load: (name: string, elements: Element[]) => void
  zoomTo: (zoom: number, at?: Point) => void
  fit: () => void
}

export type EditorState = Data & Actions

export const useEditor = create<EditorState>((set, get) => {
  const viewCenter = (): Point => {
    const { view, viewport } = get()
    return { x: (viewport.w / 2 - view.x) / view.zoom, y: (viewport.h / 2 - view.y) / view.zoom }
  }
  const selected = () => {
    const { elements, selection } = get()
    const ids = new Set(selection)
    return elements.filter((e) => ids.has(e.id))
  }

  /** View that fits a box in the space left by the panels. */
  const viewFor = (box: Box): View => {
    const s = get()
    // Margin so no panel covers the drawing.
    const wide = s.viewport.w >= 1024
    const designing = s.schemaEditor !== null
    // On phones the database panel takes the bottom half.
    const bottom = designing && s.viewport.w < 768 ? s.viewport.h / 2 - 60 : 0
    const left = designing && s.viewport.w >= 768 ? SCHEMA_PANEL : !wide ? 32 : s.libraryOpen ? 332 : 100
    const right = wide ? 270 : 32
    const padY = 110
    const zoom = clampZoom(Math.min(
      1.25,
      (s.viewport.w - left - right) / Math.max(box.w, 1),
      (s.viewport.h - padY * 2 - bottom) / Math.max(box.h, 1),
    ))
    const c = center(box)
    return { zoom, x: (s.viewport.w + left - right) / 2 - c.x * zoom, y: (s.viewport.h - bottom) / 2 - c.y * zoom }
  }

  /** Of those ids, the ones that are not locked. Warns if all of them are. */
  const unlocked = (ids: Iterable<string>): Set<string> => {
    const asked = new Set(ids)
    const free = get().elements.filter((e) => asked.has(e.id) && !e.locked).map((e) => e.id)
    if (asked.size && !free.length) set({ notice: LOCKED_NOTICE })
    return new Set(free)
  }

  return {
    name: 'Untitled',
    elements: [],
    selection: [],
    tool: 'select',
    style: DEFAULT_STYLE,
    myColors: [],
    view: { x: 0, y: 0, zoom: 1 },
    theme: 'dark',
    libraryOpen: false,
    editingId: null,
    busy: false,
    past: [],
    future: [],
    viewport: { w: 1280, h: 720 },
    menu: null,
    schemaEditor: null,
    cell: null,
    exportBackground: true,
    notice: null,

    set: (patch) => set(patch),
    setTool: (tool) => set((s) => ({ tool, selection: tool === 'select' ? s.selection : [] })),

    change: (update, selection) => {
      const before = get().elements
      set({ elements: update(before), ...(selection ? { selection } : {}) })
      get().commit(before)
    },
    commit: (before) => set((s) =>
      before === s.elements ? s : {
        past: [...s.past.slice(1 - HISTORY_LIMIT), before], future: [], elements: tidySchemas(s.elements),
      }),
    undo: () => set((s) => {
      const last = s.past[s.past.length - 1]
      if (!last) return s
      return {
        elements: last, past: s.past.slice(0, -1), future: [s.elements, ...s.future],
        selection: [], editingId: null, cell: null,
      }
    }),
    redo: () => set((s) => {
      const [next, ...future] = s.future
      if (!next) return s
      return { elements: next, future, past: [...s.past, s.elements], selection: [], editingId: null, cell: null }
    }),

    select: (ids) => set((s) => ({ selection: withGroups(ids, s.elements) })),
    selectAll: () => set((s) => ({ tool: 'select', selection: s.elements.filter((e) => !e.locked).map((e) => e.id) })),

    remove: (ids = get().selection) => {
      const free = unlocked(withMembers(ids, get().elements))
      if (free.size) get().change((els) => withoutElements(els, free), [])
    },
    duplicate: () => {
      const copies = cloneElements(pickElements(get().elements, get().selection), 24, 24)
      if (copies.length) get().change((els) => [...els, ...copies], copies.map((c) => c.id))
    },
    paste: (elements, at) => {
      const box = boundsOfAll(elements, toMap(elements))
      if (!box) return
      const from = center(box)
      const to = at ?? viewCenter()
      const copies = cloneElements(elements, to.x - from.x, to.y - from.y)
      get().change((els) => [...els, ...copies], copies.map((c) => c.id))
      set({ tool: 'select' })
    },
    nudge: (dx, dy) => {
      const ids = unlocked(withContents(new Set(get().selection), get().elements))
      if (ids.size) get().change((els) => els.map((e) => (ids.has(e.id) ? moveElement(e, dx, dy) : e)))
    },
    setLocked: (locked) => {
      const ids = withMembers(get().selection, get().elements)
      if (locked) set({ schemaEditor: null, cell: null })
      if (ids.size) get().change((els) => els.map((e) => (ids.has(e.id) ? { ...e, locked: locked || undefined } : e)))
    },
    startEditing: (id) => {
      const el = get().elements.find((e) => e.id === id)
      if (!el || el.type === 'draw') return
      if (el.type === 'shape' && el.kind === 'dbtable') {
        if (unlocked([id]).size) set({ cell: { table: id, part: 'name' }, selection: [id], tool: 'select' })
        return
      }
      if (!unlocked([id]).size) return
      // To write in an icon without text, its text is restored first.
      if (el.type === 'shape' && el.bare) get().change((els) => els.map((e) => (e === el ? withIconText(el, true) : e)))
      set({ editingId: id, selection: [id], tool: 'select' })
    },
    editSchema: (id) => {
      const { elements } = get()
      const owner = schemaOf(elements, [id])
      const frame = elements.find((e) => e.id === owner)
      if (!isSchema(frame)) return
      if ([frame, ...tablesOf(elements, frame.id)].some((e) => e.locked)) return set({ notice: LOCKED_NOTICE })
      set({ schemaEditor: frame.id, tool: 'select' })
      get().showSchema(frame.id)
    },
    showSchema: (id) => {
      const { elements, schemaEditor, view, viewport } = get()
      const frame = elements.find((e) => e.id === id)
      if (!isSchema(frame)) return
      const left = frame.x * view.zoom + view.x
      const top = frame.y * view.zoom + view.y
      const fits = left >= (schemaEditor ? SCHEMA_PANEL : 90) && left + frame.w * view.zoom <= viewport.w - 260 && top >= 80 && top + frame.h * view.zoom <= viewport.h - 80
      if (!fits) set({ view: viewFor(frame) })
    },
    reorder: (to) => {
      const ids = unlocked(get().selection)
      if (!ids.size) return
      get().change((els) => {
        if (to === 'forward' || to === 'backward') {
          // Each one jumps over the first neighbor that isn't moving with it.
          const list = to === 'forward' ? [...els].reverse() : [...els]
          for (let i = 1; i < list.length; i++) {
            if (ids.has(list[i].id) && !ids.has(list[i - 1].id)) [list[i - 1], list[i]] = [list[i], list[i - 1]]
          }
          return to === 'forward' ? list.reverse() : list
        }
        const picked = els.filter((e) => ids.has(e.id))
        const rest = els.filter((e) => !ids.has(e.id))
        return to === 'front' ? [...rest, ...picked] : [...picked, ...rest]
      })
    },
    group: () => {
      const ids = new Set(get().selection)
      if (ids.size < 2) return
      const groupId = newId()
      get().change((els) => els.map((e) => (ids.has(e.id) ? { ...e, groupId } : e)))
    },
    ungroup: () => {
      if (!selected().some((e) => e.groupId)) return
      const ids = new Set(get().selection)
      get().change((els) => els.map((e) => (ids.has(e.id) ? { ...e, groupId: undefined } : e)))
    },
    align: (to) => {
      const map = toMap(get().elements)
      const movable = selected().filter((e) => e.type !== 'link' && !e.locked)
      const all = boundsOfAll(movable, map)
      if (!all || movable.length < 2) return
      const offset = (b: Box): [number, number] => {
        switch (to) {
          case 'left': return [all.x - b.x, 0]
          case 'centerX': return [all.x + all.w / 2 - b.x - b.w / 2, 0]
          case 'right': return [all.x + all.w - b.x - b.w, 0]
          case 'top': return [0, all.y - b.y]
          case 'centerY': return [0, all.y + all.h / 2 - b.y - b.h / 2]
          case 'bottom': return [0, all.y + all.h - b.y - b.h]
        }
      }
      const ids = new Set(movable.map((e) => e.id))
      get().change((els) => els.map((e) => (ids.has(e.id) ? moveElement(e, ...offset(boundsOf(e, map))) : e)))
    },

    applyStyle: (patch) => {
      const ids = unlocked(get().selection)
      set((s) => ({ style: { ...s.style, ...patch } }))
      if (ids.size) get().change((els) => els.map((e) => (ids.has(e.id) ? styled(e, patch) : e)))
    },

    saveColor: (hex) => set((s) => ({ myColors: [...s.myColors.filter((c) => c !== hex), hex].slice(-6) })),

    insertShape: (kind, at) => {
      const { elements, style } = get()
      const el = makeShape(kind, at ?? viewCenter(), kind === 'dbtable' ? { ...style, fill: 'sun', fontSize: 16 } : style)
      if (!at) Object.assign(el, freeSpot(el, elements))
      if (kind === 'schema') {
        get().change((els) => [...els, ...sampleSchema(el)], [el.id])
        set({ tool: 'select', notice: 'Click a name or a type to change it. Right-click to edit as code.' })
        return
      }
      // Zones go behind: they surround, they don't cover.
      get().change((els) => (kind === 'zone' ? [el, ...els] : [...els, el]), [el.id])
      set({ tool: 'select' })
    },

    addConnected: (id, side) => {
      const { elements, style } = get()
      const from = elements.find((e): e is ShapeElement => e.id === id && e.type === 'shape')
      if (!from) return
      const space = 90
      const horizontal = side === 'left' || side === 'right'
      const sign = side === 'right' || side === 'bottom' ? 1 : -1
      const el: ShapeElement = {
        ...from, id: newId(), text: '', groupId: undefined, locked: undefined,
        x: from.x + (horizontal ? sign * (from.w + space) : 0),
        y: from.y + (horizontal ? 0 : sign * (from.h + space)),
      }
      const taken = elements.filter((e) => e.type === 'shape')
      while (taken.some((t) => intersects(t, el))) {
        if (horizontal) el.y += from.h + 30
        else el.x += from.w + 30
      }
      const link = {
        ...makeLink(center(from), center(el), true, {
          ...style, stroke: from.stroke, strokeWidth: from.strokeWidth, rough: from.rough,
        }),
        startId: from.id, endId: el.id,
      }
      get().change((els) => [...els, link, el], [el.id])
      if (!el.bare) set({ editingId: el.id })
    },

    startTextAt: (p) => {
      const { style, elements } = get()
      const size = textSize('', style.fontSize)
      const el = makeText('', { x: p.x, y: p.y - size.h / 2 }, size, style)
      // Not a history step yet: if it stays empty, nothing happened.
      set({ elements: [...elements, el], selection: [el.id], editingId: el.id, tool: 'select' })
    },
    setText: (id, text) => {
      const clean = text.trimEnd()
      const el = get().elements.find((e) => e.id === id)
      set({ editingId: null })
      if (!el || el.type === 'draw') return
      if (el.type === 'text') {
        const others = get().elements.filter((e) => e.id !== id)
        if (!el.text) {
          set({ elements: others, selection: [] })
          if (clean) get().change((els) => [...els, applyText(el, clean)], [id])
          return
        }
        if (!clean) return get().remove([id])
      }
      if (clean !== el.text) get().change((els) => els.map((e) => (e.id === id ? applyText(e, clean) : e)))
    },

    load: (name, elements) => {
      // Undo brings back the drawing that was there before opening this one.
      get().change(() => elements, [])
      set({ name, editingId: null, tool: 'select' })
      get().fit()
    },

    zoomTo: (next, at) => set((s) => {
      const zoom = clampZoom(next)
      const p = at ?? { x: s.viewport.w / 2, y: s.viewport.h / 2 }
      const k = zoom / s.view.zoom
      return { view: { zoom, x: p.x - (p.x - s.view.x) * k, y: p.y - (p.y - s.view.y) * k } }
    }),
    fit: () => {
      const box = boundsOfAll(get().elements, toMap(get().elements))
      set({ view: box ? viewFor(box) : { x: 0, y: 0, zoom: 1 } })
    },
  }
})
