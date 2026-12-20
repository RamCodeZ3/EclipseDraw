import { useEditor } from '../store/editor.store'
import { addColumn, addTable } from './schema'

/** Adds a column and leaves the cursor ready in its name. */
export function newColumnIn(tableId: string) {
  const { elements, change, set } = useEditor.getState()
  const made = addColumn(elements, tableId)
  if (!made) return
  change(() => made.elements, [tableId])
  set({ cell: { table: tableId, column: made.id, part: 'name' } })
}

/** Adds a table and leaves the cursor ready in its name. */
export function newTableIn(schemaId: string) {
  const { elements, change, set, showSchema } = useEditor.getState()
  const made = addTable(elements, schemaId)
  if (!made.id) return
  change(() => made.elements, [made.id])
  showSchema(schemaId)
  set({ cell: { table: made.id, part: 'name' } })
}
