import { useMemo, useState } from 'react'
import { Search, Shapes, X } from 'lucide-react'
import type { ShapeKind } from '../types'
import { BASIC, SHAPES, shapePaths, SYSTEM } from '../lib/shapes'
import { useEditor } from '../store/editor.store'
import { SHAPE_MIME } from './Canvas'
import { IconButton, panel } from './ui'

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Miniatura hecha con el mismo trazo que tendrá en el lienzo. */
function Thumb({ kind }: { kind: ShapeKind }) {
  const { w, h } = SHAPES[kind]
  return (
    <svg viewBox={`-6 -6 ${w + 12} ${h + 12}`} className="h-7 w-11" aria-hidden>
      {shapePaths(kind, w, h).map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke="currentColor" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  )
}

function Group({ title, kinds }: { title: string; kinds: ShapeKind[] }) {
  const insertShape = useEditor((s) => s.insertShape)
  if (!kinds.length) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm text-muted">{title}</h2>
      <div className="grid grid-cols-3 gap-1.5">
        {kinds.map((kind) => (
          <button
            key={kind}
            type="button"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(SHAPE_MIME, kind)
              e.dataTransfer.effectAllowed = 'copy'
            }}
            onClick={() => insertShape(kind)}
            className="flex h-[70px] flex-col items-center justify-center gap-1.5 rounded-[10px] bg-hover text-[13px] transition-colors hover:bg-line"
          >
            <Thumb kind={kind} />
            {SHAPES[kind].label}
          </button>
        ))}
      </div>
    </section>
  )
}

export default function Library() {
  const open = useEditor((s) => s.libraryOpen)
  const set = useEditor((s) => s.set)
  const [query, setQuery] = useState('')
  const matches = useMemo(() => {
    const q = plain(query.trim())
    return (kinds: ShapeKind[]) =>
      kinds.filter((k) => plain(`${SHAPES[k].label} ${SHAPES[k].keywords}`).includes(q))
  }, [query])
  const basic = matches(BASIC)
  const system = matches(SYSTEM)

  return (
    <div className="pointer-events-none absolute top-[84px] left-4 flex flex-col items-start gap-2">
      <div className={`${panel} pointer-events-auto rounded-2xl p-1`}>
        <IconButton label={open ? 'Cerrar formas' : 'Abrir formas'} aria-expanded={open} aria-controls="formas"
          active={open} onClick={() => set({ libraryOpen: !open })}>
          {open ? <X size={20} /> : <Shapes size={20} />}
        </IconButton>
      </div>
      {open && (
        <aside id="formas" aria-label="Formas"
          className={`${panel} pointer-events-auto flex max-h-[calc(100dvh-250px)] w-64 flex-col gap-4 overflow-auto rounded-2xl p-3.5`}>
          <label className="flex h-11 shrink-0 items-center gap-2 rounded-[10px] border border-line px-3 text-muted focus-within:border-text">
            <Search size={18} aria-hidden />
            <input
              type="text"
              aria-label="Buscar forma"
              placeholder="Buscar forma"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-w-0 bg-transparent text-[15px] text-text outline-none placeholder:text-muted"
            />
          </label>
          <Group title="Básicas" kinds={basic} />
          <Group title="Sistema" kinds={system} />
          <p className="text-sm text-muted">
            {basic.length + system.length
              ? 'Arrastra una forma al lienzo o haz clic para ponerla en el centro.'
              : 'Ninguna forma se llama así. Prueba con "servidor" o "cola".'}
          </p>
        </aside>
      )}
    </div>
  )
}
