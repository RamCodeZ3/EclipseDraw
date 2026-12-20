import { useState, type ReactNode } from 'react'
import { ChevronRight, KeyRound, Plus, Trash2, X } from 'lucide-react'
import type { Column, Element, ShapeElement } from '../types'
import {
  addTable, cleanName, isRelation, isTable, newColumn, relate, relationsOf, tablesOf, uniqueName, type Field,
} from '../lib/schema'
import { useEditor } from '../store/editor.store'
import { IconButton } from './ui'

const TYPES = [
  'integer', 'bigint', 'serial', 'uuid', 'varchar', 'varchar(255)', 'text', 'boolean', 'decimal(10,2)', 'float',
  'date', 'time', 'timestamp', 'json', 'jsonb',
]

const change = (update: (elements: Element[]) => Element[], selection?: string[]) =>
  useEditor.getState().change(update, selection)
const patch = (id: string, p: Partial<ShapeElement>) =>
  change((els) => els.map((e) => (isTable(e) && e.id === id ? { ...e, ...p } : e)))

const button = `flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-hover font-medium
  transition-colors enabled:hover:bg-line disabled:opacity-35`
const field = 'h-9 min-w-0 rounded-lg border border-line bg-canvas px-2 text-[15px] outline-none focus:border-text'

/** Campo que aplica el cambio al salir o con Enter, para que cada uno sea un solo paso de deshacer. */
function Field({ label, value, onSave, list, className = '' }: {
  label: string
  value: string
  onSave: (value: string) => void
  list?: string
  className?: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const save = () => {
    if (draft !== null && draft !== value) onSave(draft)
    setDraft(null)
  }
  return (
    <input aria-label={label} title={label} value={draft ?? value} list={list} spellCheck={false} autoCapitalize="off"
      onFocus={(e) => e.target.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') save()
        if (e.key === 'Escape') setDraft(null)
      }}
      className={`${field} ${className}`} />
  )
}

function Toggle({ label, on, onClick, children }: { label: string; on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} title={label} onClick={onClick}
      className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold transition-colors
        ${on ? 'bg-sun text-coal' : 'text-muted hover:bg-hover'}`}>
      {children}
    </button>
  )
}

function Columns({ table }: { table: ShapeElement }) {
  const columns = table.columns ?? []
  const save = (next: Column[]) => patch(table.id, { columns: next })
  const update = (id: string, p: Partial<Column>) => save(columns.map((c) => (c.id === id ? { ...c, ...p } : c)))
  return (
    <div className="flex flex-col gap-1.5 pt-1 pb-3 pl-2">
      {columns.map((c) => (
        <div key={c.id} className="flex items-center gap-1">
          <Field label={`Nombre de la columna ${c.name}`} value={c.name} className="flex-[1.2]"
            onSave={(v) => {
              const name = cleanName(v)
              if (name) update(c.id, { name: uniqueName(name, columns.filter((x) => x !== c).map((x) => x.name)) })
            }} />
          <Field label={`Tipo de ${c.name}`} value={c.type} list="tipos-sql" className="flex-1"
            onSave={(v) => update(c.id, { type: cleanName(v) || 'varchar' })} />
          <Toggle label={`${c.name}: clave principal`} on={!!c.pk} onClick={() => update(c.id, { pk: !c.pk || undefined })}>
            <KeyRound size={16} />
          </Toggle>
          <Toggle label={`${c.name}: obligatoria (NOT NULL)`} on={!!c.notNull}
            onClick={() => update(c.id, { notNull: !c.notNull || undefined })}>NN</Toggle>
          <IconButton label={`Quitar columna ${c.name}`} className="!size-9 !rounded-lg text-muted"
            onClick={() => save(columns.filter((x) => x !== c))}><X size={16} /></IconButton>
        </div>
      ))}
      <button type="button" className={button}
        onClick={() => save([...columns, newColumn(uniqueName('columna', columns.map((c) => c.name)), 'varchar')])}>
        <Plus size={16} aria-hidden /> Columna
      </button>
    </div>
  )
}

/** Opciones del tipo de relación, leídas siempre de izquierda a derecha. */
const KINDS = [
  { core: '>', label: 'muchos a uno' },
  { core: '<', label: 'uno a muchos' },
  { core: '-', label: 'uno a uno' },
  { core: '<>', label: 'muchos a muchos' },
]

function Relations({ id, tables, elements }: { id: string; tables: ShapeElement[]; elements: Element[] }) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const relations = relationsOf(elements, id)
  const nameOf = (table?: string, column?: string) => {
    const t = tables.find((x) => x.id === table)
    return `${t?.text}.${t?.columns?.find((c) => c.id === column)?.name}`
  }
  const read = (value: string): Field | null => {
    const [table, column] = value.split('|')
    return tables.some((t) => t.id === table && t.columns?.some((c) => c.id === column)) ? { table, column } : null
  }
  const [a, b] = [read(from), read(to)]
  const add = () => {
    const made = a && b && relate(useEditor.getState().elements, a, b)
    if (!made) return
    change(() => made.elements, [made.id])
    setFrom('')
    setTo('')
  }
  const picker = (label: string, value: string, onChange: (v: string) => void) => (
    <select aria-label={label} value={read(value) ? value : ''} onChange={(e) => onChange(e.target.value)} className={`${field} flex-1`}>
      <option value="">{label}</option>
      {tables.map((t) => (
        <optgroup key={t.id} label={t.text}>
          {t.columns?.map((c) => <option key={c.id} value={`${t.id}|${c.id}`}>{t.text}.{c.name}</option>)}
        </optgroup>
      ))}
    </select>
  )
  return (
    <section className="flex flex-col gap-2 border-t border-line pt-3">
      <h3 className="font-medium">Relaciones</h3>
      <p className="text-sm text-muted">
        Elige una tabla en el lienzo y arrastra el punto de una columna hasta otra columna, o añádela aquí.
      </p>
      {relations.map((l) => {
        const core = l.rel.replace(/\?/g, '')
        return (
          <div key={l.id} className="flex items-center gap-1 rounded-lg bg-hover py-1 pr-1 pl-3">
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate" title={nameOf(l.startId, l.startField)}>{nameOf(l.startId, l.startField)}</p>
              <select aria-label="Tipo de relación" value={core} className="-ml-1 bg-hover text-muted"
                onChange={(e) => change((els) => els.map((x) =>
                  (isRelation(x) && x.id === l.id ? { ...x, rel: l.rel.replace(core, e.target.value) } : x)))}>
                {KINDS.map((k) => <option key={k.core} value={k.core}>{k.label}</option>)}
              </select>
              <p className="truncate" title={nameOf(l.endId, l.endField)}>{nameOf(l.endId, l.endField)}</p>
            </div>
            <IconButton label={`Quitar relación de ${nameOf(l.startId, l.startField)}`} className="!size-9 text-muted hover:bg-line"
              onClick={() => useEditor.getState().remove([l.id])}><X size={16} /></IconButton>
          </div>
        )
      })}
      <div className="flex gap-1.5">
        {picker('Desde', from, setFrom)}
        {picker('Hasta', to, setTo)}
      </div>
      <button type="button" className={button} disabled={!a || !b || from === to} onClick={add}>
        <Plus size={16} aria-hidden /> Relación
      </button>
    </section>
  )
}

/** Tablas, columnas y relaciones con botones y campos. La tabla abierta es la elegida en el lienzo. */
export default function TableForm({ id }: { id: string }) {
  const elements = useEditor((s) => s.elements)
  const selection = useEditor((s) => s.selection)
  const { select, remove } = useEditor.getState()
  const tables = tablesOf(elements, id)
  const add = () => {
    const made = addTable(useEditor.getState().elements, id)
    if (!made.id) return
    change(() => made.elements, [made.id])
    useEditor.getState().showSchema()
  }
  return (
    <div className="scroll -mr-2.5 flex min-h-0 flex-1 flex-col gap-3 pr-0.5">
      <datalist id="tipos-sql">{TYPES.map((t) => <option key={t} value={t} />)}</datalist>
      <div className="flex flex-col gap-1">
        {tables.map((t) => {
          const open = selection.length === 1 && selection[0] === t.id
          return (
            <section key={t.id} aria-label={`Tabla ${t.text}`}>
              <div className="flex items-center gap-1">
                {open ? (
                  <>
                    <IconButton label={`Cerrar ${t.text}`} aria-expanded className="!size-9" onClick={() => select([id])}>
                      <ChevronRight size={16} className="rotate-90" />
                    </IconButton>
                    <Field label="Nombre de la tabla" value={t.text} className="flex-1 font-semibold"
                      onSave={(v) => {
                        const name = cleanName(v)
                        if (name) patch(t.id, { text: uniqueName(name, tables.filter((x) => x !== t).map((x) => x.text)) })
                      }} />
                    <IconButton label={`Borrar tabla ${t.text}`} className="!size-9 text-muted" onClick={() => remove([t.id])}>
                      <Trash2 size={16} />
                    </IconButton>
                  </>
                ) : (
                  <button type="button" aria-expanded={false} onClick={() => select([t.id])}
                    className="flex h-10 w-full items-center gap-2 rounded-[10px] px-2.5 text-left font-medium hover:bg-hover">
                    <ChevronRight size={16} aria-hidden />
                    <span className="flex-1 truncate">{t.text}</span>
                    <span className="text-sm text-muted">{t.columns?.length ?? 0}</span>
                  </button>
                )}
              </div>
              {open && <Columns table={t} />}
            </section>
          )
        })}
      </div>
      <button type="button" className={`${button} shrink-0`} onClick={add}><Plus size={16} aria-hidden /> Tabla</button>
      <Relations id={id} tables={tables} elements={elements} />
    </div>
  )
}
