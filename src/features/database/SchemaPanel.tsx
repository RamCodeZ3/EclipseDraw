import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { panel } from '@/components/ui/panel'
import { useEditor } from '@/store/editor.store'
import type { Element } from '@/types'
import CodeEditor from './CodeEditor'
import { parseDbml, signature, writeDbml } from './dbml'
import { isSchema, isTable, tablesOf } from './schema'
import { applyModel, toModel } from './sync'
import { tidySchemas } from './upkeep'

/** Panel with the code of a database. */
export default function SchemaPanel() {
  const id = useEditor((s) => s.schemaEditor)
  const exists = useEditor((s) => s.elements.some((e) => e.id === id))
  return id && exists ? <Panel key={id} id={id} /> : null
}

/** The saved code if it still matches the canvas (keeps comments); otherwise, freshly written code. */
function codeFor(elements: Element[], id: string): string {
  const frame = elements.find((e) => e.id === id)
  const model = toModel(elements, id)
  const saved = isSchema(frame) ? frame.code : undefined
  const parsed = saved ? parseDbml(saved).model : undefined
  return saved && parsed && signature(parsed) === signature(model) ? saved : writeDbml(model)
}

const IDLE = 900

function Panel({ id }: { id: string }) {
  const elements = useEditor((s) => s.elements)
  const selected = useEditor((s) => s.selection.length === 1 ? s.selection[0] : undefined)
  const set = useEditor((s) => s.set)
  const [text, setText] = useState(() => codeFor(elements, id))
  const canvas = useMemo(() => signature(toModel(elements, id)), [elements, id])
  const [seen, setSeen] = useState(canvas)
  const result = useMemo(() => parseDbml(text), [text])

  // Something changed on the canvas, not here: bring the code up to date.
  if (seen !== canvas) {
    setSeen(canvas)
    if (!result.model || signature(result.model) !== canvas) setText(codeFor(elements, id))
  }

  // Typing shows on the canvas right away; history gets one step per pause.
  const before = useRef<Element[] | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const flush = () => {
    clearTimeout(timer.current)
    const start = before.current
    before.current = null
    if (!start) return
    const { commit, showSchema, elements: now } = useEditor.getState()
    commit(start)
    if (tablesOf(now, id).length > tablesOf(start, id).length) showSchema(id)
  }
  useEffect(() => () => {
    clearTimeout(timer.current)
    if (before.current) useEditor.getState().commit(before.current)
  }, [])

  const onType = (next: string) => {
    setText(next)
    const { model } = parseDbml(next)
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
    if (result.error) set({ notice: 'The code had an error, so the last valid version was kept.' })
    set({ schemaEditor: null })
  }

  const table = elements.find((e) => e.id === selected)
  const line = isTable(table) ? text.split('\n').findIndex((l) =>
    /^\s*table\s/i.test(l) && l.replace(/"/g, '').toLowerCase().split(/[\s{[]+/).includes(table.text.toLowerCase())) + 1 : 0

  return (
    <section aria-label="Database"
      className={`${panel} absolute top-[84px] bottom-[88px] left-4 flex w-[460px] flex-col gap-3 rounded-2xl p-3.5
        max-md:top-auto max-md:right-4 max-md:h-[46dvh] max-md:w-auto`}>
      <div className="flex items-center justify-between">
        <h2 className="pl-1 font-medium">Database code</h2>
        <IconButton label="Close code" className="!size-10" onClick={close}><X size={20} /></IconButton>
      </div>
          <CodeEditor value={text} errorLine={result.error?.line} reveal={line || undefined} onChange={onType} onBlur={flush} />
          <p role="status" className={`min-h-10 text-sm leading-5 ${result.error ? 'text-danger' : 'text-muted'}`}>
            {result.error
              ? `Line ${result.error.line}: ${result.error.message}`
              : `${tablesOf(elements, id).length} tables. This is DBML, the language used by dbdiagram.io: you can paste your own code here.`}
          </p>
    </section>
  )
}
