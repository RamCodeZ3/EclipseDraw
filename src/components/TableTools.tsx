import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { KeyRound, Plus, Trash2 } from 'lucide-react'
import type { Column, ShapeElement } from '../types'
import { cleanName, isSchema, isTable, patchTable, schemaOf, tablesOf, uniqueName } from '../lib/schema'
import { newColumnIn, newTableIn } from '../lib/tableActions'
import { cellBox, rowHeight } from '../lib/table'
import { measure } from '../lib/text'
import { useEditor } from '../store/editor.store'

export type TableHover = { table?: string; schema?: string }

const TYPES = [
  'integer', 'bigint', 'serial', 'uuid', 'varchar', 'varchar(255)', 'text', 'boolean', 'decimal(10,2)', 'float',
  'date', 'time', 'timestamp', 'json', 'jsonb',
]
const pill = `absolute flex h-7 items-center justify-center gap-1 rounded-lg border border-line bg-panel px-2.5 text-sm
  font-medium text-text transition-colors hover:border-sun hover:bg-sun hover:text-coal`

const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onDoubleClick: (e: React.MouseEvent) => e.stopPropagation() }

/** Lo que se puede hacer sobre las tablas sin salir del lienzo: añadir y escribir en cada celda. */
export default function TableTools({ hover }: { hover: TableHover }) {
  const elements = useEditor((s) => s.elements)
  const selection = useEditor((s) => s.selection)
  const view = useEditor((s) => s.view)
  const cell = useEditor((s) => s.cell)
  const hidden = useEditor((s) => s.busy || s.tool !== 'select')
  if (hidden) return null

  const byId = (id?: string) => elements.find((e) => e.id === id)
  const picked = selection.length === 1 ? byId(selection[0]) : undefined
  const table = [byId(cell?.table), byId(hover.table), picked].find(isTable)
  const schema = [byId(schemaOf(elements, selection)), byId(hover.schema)].find(isSchema)
  const editing = byId(cell?.table)
  const x = (n: number) => n * view.zoom + view.x
  const y = (n: number) => n * view.zoom + view.y

  return (
    <>
      {table && !table.locked && (
        <button type="button" {...stop} onClick={() => newColumnIn(table.id)} className={pill}
          aria-label={`Añadir columna a ${table.text}`}
          style={{ left: x(table.x), top: y(table.y + table.h) + 11, width: Math.max(104, table.w * view.zoom) }}>
          <Plus size={15} aria-hidden /> Columna
        </button>
      )}
      {schema && !schema.locked && !tablesOf(elements, schema.id).some((t) => t.locked) && (
        <button type="button" {...stop} onClick={() => newTableIn(schema.id)} className={`${pill} -translate-x-full`}
          aria-label={`Añadir tabla a ${schema.text || 'la base de datos'}`}
          style={{ left: x(schema.x + schema.w) - 10, top: y(schema.y) + 10 }}>
          <Plus size={15} aria-hidden /> Tabla
        </button>
      )}
      {cell && isTable(editing) && <Cell key={`${cell.table}|${cell.column}|${cell.part}`} table={editing} column={cell.column} part={cell.part} />}
    </>
  )
}

/** Campo para escribir encima del nombre de la tabla, o del nombre o el tipo de una columna. */
function Cell({ table, column: id, part }: { table: ShapeElement; column?: string; part: 'name' | 'type' }) {
  const view = useEditor((s) => s.view)
  const { change, set } = useEditor.getState()
  const ref = useRef<HTMLInputElement>(null)
  const columns = table.columns ?? []
  const index = columns.findIndex((c) => c.id === id)
  const column = columns[index] as Column | undefined
  const original = !column ? table.text : column[part]
  const [value, setValue] = useState(original)

  useLayoutEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])

  const update = (p: Partial<Column>) =>
    change((els) => patchTable(els, table.id, (t) => ({ columns: t.columns?.map((c) => (c.id === id ? { ...c, ...p } : c)) })))

  const save = () => {
    const now = useEditor.getState().cell
    if (!now || now.table !== table.id || now.column !== id || now.part !== part) return
    set({ cell: null })
    const clean = cleanName(value)
    if (!clean || clean === original) return
    if (column && part === 'type') update({ type: clean })
    else if (column) update({ name: uniqueName(clean, columns.filter((c) => c.id !== id).map((c) => c.name)) })
    else {
      const others = tablesOf(useEditor.getState().elements, table.schemaId!).filter((t) => t.id !== table.id)
      change((els) => patchTable(els, table.id, () => ({ text: uniqueName(clean, others.map((t) => t.text)) })))
    }
  }

  /** Orden con Tab: nombre de la tabla y, por cada columna, su nombre y su tipo. */
  const step = (back: boolean) => {
    const at = (column ? index * 2 + (part === 'type' ? 2 : 1) : 0) + (back ? -1 : 1)
    save()
    if (at < 0) return
    if (at > columns.length * 2) return newColumnIn(table.id)
    const next = columns[Math.ceil(at / 2) - 1] as Column | undefined
    set({ cell: next ? { table: table.id, column: next.id, part: at % 2 ? 'name' : 'type' } : { table: table.id, part: 'name' } })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') save()
    else if (e.key === 'Escape') set({ cell: null })
    else if (e.key === 'Tab') {
      e.preventDefault()
      step(e.shiftKey)
    }
  }

  if (id && !column) return null
  const box = cellBox(table, id, part)
  // Con el lienzo alejado el campo no baja de un tamaño que se pueda leer.
  const fontSize = Math.max(14, box.fontSize * view.zoom)
  const height = Math.max(26, rowHeight(table.fontSize) * view.zoom - 4)
  const width = Math.max(box.w * view.zoom, measure(value, fontSize) + (part === 'type' ? 50 : 28), 90)
  const left = part === 'type' ? (box.x + box.w) * view.zoom + view.x - width : box.x * view.zoom + view.x

  return (
    <>
      <input
        ref={ref}
        aria-label={!column ? 'Nombre de la tabla' : part === 'type' ? `Tipo de ${column.name}` : 'Nombre de la columna'}
        value={value}
        list={part === 'type' ? 'tipos-sql' : undefined}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        {...stop}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={onKeyDown}
        className="absolute rounded-md bg-canvas px-2 text-text outline-2 outline-sun"
        style={{ left, top: box.mid * view.zoom + view.y - height / 2, width, height, fontSize, fontFamily: "'Shantell Sans', cursive" }}
      />
      <datalist id="tipos-sql">{TYPES.map((t) => <option key={t} value={t} />)}</datalist>
      {column && (
        <div role="toolbar" aria-label={`Opciones de ${column.name}`} {...stop}
          // Sin quitarle el foco al campo, para no perder lo que se está escribiendo.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute flex gap-0.5 rounded-lg border border-line bg-panel p-0.5 shadow-lg shadow-black/25"
          style={{ left: (table.x + table.w) * view.zoom + view.x + 18, top: box.mid * view.zoom + view.y - 19 }}>
          <Option label="Clave principal" on={!!column.pk} onClick={() => update({ pk: !column.pk || undefined })}><KeyRound size={15} /></Option>
          <Option label="Obligatoria (NOT NULL)" on={!!column.notNull} onClick={() => update({ notNull: !column.notNull || undefined })}>NN</Option>
          <Option label="Única (UNIQUE)" on={!!column.unique} onClick={() => update({ unique: !column.unique || undefined })}>U</Option>
          <Option label="Borrar columna" onClick={() => {
            set({ cell: null })
            change((els) => patchTable(els, table.id, (t) => ({ columns: t.columns?.filter((c) => c.id !== id) })))
          }}><Trash2 size={15} /></Option>
        </div>
      )}
    </>
  )
}

function Option({ label, on, onClick, children }: { label: string; on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} title={label} onClick={onClick}
      className={`flex size-8 items-center justify-center rounded-md text-[13px] font-semibold ${on ? 'bg-sun text-coal' : 'hover:bg-hover'}`}>
      {children}
    </button>
  )
}
