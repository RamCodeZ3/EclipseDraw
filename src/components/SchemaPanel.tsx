import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Element } from '../types'
import { parse, signature, write } from '../lib/dbml'
import { applyModel, isSchema, isTable, tablesOf, tidySchemas, toModel } from '../lib/schema'
import { useEditor } from '../store/editor.store'
import CodeEditor from './CodeEditor'
import TableForm from './TableForm'
import { IconButton, panel, Segmented } from './ui'

/** Panel para diseñar una base de datos: con código o con el ratón. */
export default function SchemaPanel() {
  const id = useEditor((s) => s.schemaEditor?.id)
  const exists = useEditor((s) => s.elements.some((e) => e.id === id))
  return id && exists ? <Panel key={id} id={id} /> : null
}

/** El código guardado si aún dice lo mismo que el lienzo (conserva comentarios); si no, uno nuevo. */
function codeFor(elements: Element[], id: string): string {
  const frame = elements.find((e) => e.id === id)
  const model = toModel(elements, id)
  const saved = isSchema(frame) ? frame.code : undefined
  const parsed = saved ? parse(saved).model : undefined
  return saved && parsed && signature(parsed) === signature(model) ? saved : write(model)
}

const IDLE = 900

function Panel({ id }: { id: string }) {
  const elements = useEditor((s) => s.elements)
  const mode = useEditor((s) => s.schemaEditor?.mode ?? 'code')
  const selected = useEditor((s) => s.selection.length === 1 ? s.selection[0] : undefined)
  const set = useEditor((s) => s.set)
  const [text, setText] = useState(() => codeFor(elements, id))
  const canvas = useMemo(() => signature(toModel(elements, id)), [elements, id])
  const [seen, setSeen] = useState(canvas)
  const result = useMemo(() => parse(text), [text])

  // Algo cambió en el lienzo, no aquí: el código se pone al día.
  if (seen !== canvas) {
    setSeen(canvas)
    if (!result.model || signature(result.model) !== canvas) setText(codeFor(elements, id))
  }

  // Mientras se escribe se ve al momento; en el historial queda un paso por pausa.
  const before = useRef<Element[] | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const flush = () => {
    clearTimeout(timer.current)
    const start = before.current
    before.current = null
    if (!start) return
    const { commit, showSchema, elements: now } = useEditor.getState()
    commit(start)
    if (tablesOf(now, id).length > tablesOf(start, id).length) showSchema()
  }
  useEffect(() => () => {
    clearTimeout(timer.current)
    if (before.current) useEditor.getState().commit(before.current)
  }, [])

  const onType = (next: string) => {
    setText(next)
    const { model } = parse(next)
    if (!model) return
    const now = useEditor.getState().elements
    const applied = tidySchemas(applyModel(now, id, model, next))
    if (applied === now) return
    before.current ??= now
    setSeen(signature(toModel(applied, id)))
    set({ elements: applied })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, IDLE)
  }

  const close = () => {
    if (result.error) set({ notice: 'El código tenía un error: queda la última versión correcta.' })
    set({ schemaEditor: null })
  }

  const table = elements.find((e) => e.id === selected)
  const line = isTable(table) ? text.split('\n').findIndex((l) =>
    /^\s*table\s/i.test(l) && l.replace(/"/g, '').toLowerCase().split(/[\s{[]+/).includes(table.text.toLowerCase())) + 1 : 0

  return (
    <section aria-label="Base de datos"
      className={`${panel} absolute top-[84px] bottom-[88px] left-4 flex w-[460px] flex-col gap-3 rounded-2xl p-3.5
        max-md:top-auto max-md:right-4 max-md:h-[46dvh] max-md:w-auto`}>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Segmented label="Editar la base de datos" value={mode}
            options={[{ value: 'code', label: 'Con código' }, { value: 'mouse', label: 'Con el ratón' }]}
            onChange={(next) => {
              flush()
              set({ schemaEditor: { id, mode: next } })
            }} />
        </div>
        <IconButton label="Cerrar base de datos" className="!size-10" onClick={close}><X size={20} /></IconButton>
      </div>
      {mode === 'code' ? (
        <>
          <CodeEditor value={text} errorLine={result.error?.line} reveal={line || undefined} onChange={onType} onBlur={flush} />
          <p role="status" className={`min-h-10 text-sm leading-5 ${result.error ? 'text-danger' : 'text-muted'}`}>
            {result.error
              ? `Línea ${result.error.line}: ${result.error.message}`
              : `${tablesOf(elements, id).length} tablas. Es DBML, el mismo lenguaje de dbdiagram.io: puedes pegar aquí tu código.`}
          </p>
        </>
      ) : (
        <TableForm id={id} />
      )}
    </section>
  )
}
