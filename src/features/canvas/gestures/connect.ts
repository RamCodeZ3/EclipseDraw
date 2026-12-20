import { type Field, relate } from '@/features/database/edit'
import { isTable } from '@/features/database/schema'
import { columnAt, rowHeight, rowY } from '@/features/database/tableMetrics'
import { makeLink } from '@/lib/create'
import { shapeAt } from '@/lib/geometry/queries'
import type { Element, LinkElement } from '@/types'
import { editing } from './editing'
import { editor, type Gesture, type GestureUi, NOTHING } from './shared'

const replace = (el: Element) =>
  editor().set({ elements: editor().elements.map((e) => (e.id === el.id ? el : e)) })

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
