import { create } from 'zustand'
import type { Box, Element, Point, ShapeElement, ShapeKind, Style, ThemeName, Tool, View } from '../types'
import { boundsOf, boundsOfAll, center, intersects, linkPoints, moveElement, toMap, withContents, withMembers } from '../lib/geometry'
import { cloneElements, DEFAULT_STYLE, makeLink, makeShape, makeText, newId } from '../lib/create'
import { CONTAINERS, heightForText, withIconText } from '../lib/shapes'
import { isSchema, sampleSchema, schemaOf, tablesOf, tidySchemas } from '../lib/schema'
import type { TableCell } from '../lib/table'
import { textSize } from '../lib/text'

export type Side = 'top' | 'right' | 'bottom' | 'left'
export type Layer = 'front' | 'forward' | 'backward' | 'back'
export type AlignTo = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'

/** Espacio que ocupa a la izquierda el panel de base de datos. */
const SCHEMA_PANEL = 500
const LOCKED_NOTICE = 'Está bloqueado. Desbloquéalo con clic derecho o desde el panel.'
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
  /** Colores guardados por la persona, el más nuevo al final. */
  myColors: string[]
  view: View
  theme: ThemeName
  libraryOpen: boolean
  editingId: string | null
  /** true mientras se dibuja o arrastra: los paneles se apagan. */
  busy: boolean
  past: Element[][]
  future: Element[][]
  viewport: { w: number; h: number }
  /** Dónde está abierto el menú de clic derecho. */
  menu: Point | null
  /** Base de datos cuyo código está abierto en el panel. */
  schemaEditor: string | null
  /** Celda de una tabla en la que se está escribiendo. */
  cell: TableCell | null
  /** Última elección de "con fondo" al exportar; también vale para copiar. */
  exportBackground: boolean
  /** Aviso breve al pie de la pantalla. */
  notice: string | null
}

type Actions = {
  set: (patch: Partial<Data>) => void
  setTool: (tool: Tool) => void
  /** Cambia los elementos como un paso que se puede deshacer. */
  change: (update: (elements: Element[]) => Element[], selection?: string[]) => void
  /** Cierra un gesto: guarda en el historial el estado que había antes. */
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
  /** Empieza a escribir en un elemento, si se puede. */
  startEditing: (id: string) => void
  /** Abre el código de la base de datos a la que pertenece ese elemento. */
  editSchema: (id: string) => void
  /** Encuadra una base de datos si no se ve entera. */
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

/** Añade a los ids el resto de los grupos a los que pertenecen. */
export function withGroups(ids: string[], elements: Element[]): string[] {
  const picked = new Set(ids)
  const groups = new Set(elements.filter((e) => picked.has(e.id) && e.groupId).map((e) => e.groupId))
  if (!groups.size) return ids
  return elements.filter((e) => picked.has(e.id) || (e.groupId && groups.has(e.groupId))).map((e) => e.id)
}

/** Quita los elementos y deja sueltas, donde estaban, las flechas que los usaban. */
export function withoutElements(elements: Element[], ids: Set<string>): Element[] {
  const map = toMap(elements)
  return elements.filter((e) => !ids.has(e.id) &&
    // Una relación sin una de sus tablas no es nada.
    !(e.type === 'link' && e.rel && (ids.has(e.startId!) || ids.has(e.endId!)))).map((e) => {
    if (e.type !== 'link') return e
    const loseStart = !!e.startId && ids.has(e.startId)
    const loseEnd = !!e.endId && ids.has(e.endId)
    if (!loseStart && !loseEnd) return e
    const points = linkPoints(e, map)
    return {
      ...e,
      ...(loseStart ? { startId: undefined, start: points[0] } : {}),
      ...(loseEnd ? { endId: undefined, end: points[points.length - 1] } : {}),
    }
  })
}

/** Solo los elementos pedidos; las flechas que pierden su forma quedan donde se ven. */
export function pickElements(elements: Element[], ids: string[]): Element[] {
  const wanted = withMembers(ids, elements)
  return withoutElements(elements, new Set(elements.filter((e) => !wanted.has(e.id)).map((e) => e.id)))
}

/** El hueco libre más cercano a la forma. Las zonas y pantallas no estorban: se puede poner algo dentro. */
function freeSpot(el: ShapeElement, elements: Element[]): Point {
  const taken = elements.flatMap((e) =>
    e.type === 'text' || (e.type === 'shape' && (isSchema(el) || !CONTAINERS.has(e.kind))) ? [e] : [])
  const gap = 30
  for (let ring = 0; ring < 12; ring++) {
    const spots: Point[] = []
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) === ring) {
          spots.push({ x: el.x + i * (el.w + gap), y: el.y + j * (el.h + gap) })
        }
      }
    }
    // Primero a la derecha, que es como se lee un diagrama.
    spots.sort((a, b) => Math.abs(a.y - el.y) - Math.abs(b.y - el.y) || b.x - a.x)
    const free = spots.find((p) => !taken.some((t) => intersects(t, { ...p, w: el.w, h: el.h })))
    if (free) return free
  }
  return { x: el.x, y: el.y }
}

function applyText(el: Element, text: string): Element {
  if (el.type === 'text') return { ...el, text, ...textSize(text, el.fontSize) }
  if (el.type === 'shape') {
    const next = { ...el, text }
    return { ...next, h: heightForText(next) }
  }
  return el.type === 'link' ? { ...el, text } : el
}

function styled(el: Element, p: Partial<Style>): Element {
  const common = {
    ...(p.stroke !== undefined ? { stroke: p.stroke } : {}),
    ...(p.strokeWidth !== undefined ? { strokeWidth: p.strokeWidth } : {}),
    ...(p.rough !== undefined ? { rough: p.rough } : {}),
  }
  if (el.type === 'draw') return { ...el, ...common }
  const font = p.fontSize !== undefined ? { fontSize: p.fontSize } : {}
  if (el.type === 'link') return { ...el, ...common, ...font, ...(p.route ? { route: p.route } : {}) }
  if (el.type === 'text') return applyText({ ...el, ...common, ...font }, el.text)
  const next = applyText({ ...el, ...common, ...font, ...(p.fill !== undefined ? { fill: p.fill } : {}) }, el.text)
  return next.type === 'shape' && p.iconText !== undefined ? withIconText(next, p.iconText) : next
}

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

  /** Vista que encuadra una caja en el espacio que dejan los paneles. */
  const viewFor = (box: Box): View => {
    const s = get()
    // Margen para que ningún panel tape el dibujo.
    const wide = s.viewport.w >= 1024
    const designing = s.schemaEditor !== null
    // En el teléfono el panel de base de datos ocupa la mitad de abajo.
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

  /** De esos ids, los que no están bloqueados. Avisa si lo están todos. */
  const unlocked = (ids: Iterable<string>): Set<string> => {
    const asked = new Set(ids)
    const free = get().elements.filter((e) => asked.has(e.id) && !e.locked).map((e) => e.id)
    if (asked.size && !free.length) set({ notice: LOCKED_NOTICE })
    return new Set(free)
  }

  return {
    name: 'Sin título',
    elements: [],
    selection: [],
    tool: 'select',
    style: DEFAULT_STYLE,
    myColors: [],
    view: { x: 0, y: 0, zoom: 1 },
    theme: 'eclipse',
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
      // Para escribir en un icono sin texto, primero se le devuelve.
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
          // Cada uno salta al primer vecino que no se mueve con él.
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
        set({ tool: 'select', notice: 'Haz clic en un nombre o un tipo para cambiarlo. Con clic derecho lo editas con código.' })
        return
      }
      // Las zonas van detrás: rodean, no tapan.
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
      // Aún no es un paso del historial: si queda vacío, no pasó nada.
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
      // Deshacer devuelve el dibujo que había antes de abrir este.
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
