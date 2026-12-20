import { useMemo, useState } from 'react'
import { ChevronRight, Search, Shapes, X } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { panel } from '@/components/ui/panel'
import { useEditor } from '@/store/editor.store'
import type { ShapeKind } from '@/types'
import { CATEGORIES, isIcon, SHAPE_MIME, SHAPES } from './catalog'
import { ICONS } from './icons'
import { shapePaths } from './paths'

const plain = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** An empty frame would say nothing, so it is shown with two tables and their relation. */
const SCHEMA_THUMB = [
  ...shapePaths('schema', 600, 260),
  { d: 'M70 60H230V200H70ZM70 110H230M370 60H530V200H370ZM370 110H530M230 155H370' },
]

/** Thumbnail made with the same stroke the shape will have on the canvas. */
function Thumb({ kind }: { kind: ShapeKind }) {
  const icon = isIcon(kind) ? ICONS[kind] : null
  const { w, h } = SHAPES[kind]
  // Stroke width is adjusted so every shape looks equally thin as a thumbnail.
  const stroke = icon ? 1.7 : Math.max(w / 44, h / 28) * 1.7
  const paths = icon ? [{ d: icon }] : kind === 'schema' ? SCHEMA_THUMB : shapePaths(kind, w, h)
  return (
    <svg viewBox={icon ? '0 0 24 24' : `${-stroke} ${-stroke} ${w + stroke * 2} ${h + stroke * 2}`}
      className="h-7 w-11 shrink-0" aria-hidden>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  )
}

function Group({ title, kinds, open, onToggle }: {
  title: string
  kinds: ShapeKind[]
  open: boolean
  onToggle: () => void
}) {
  const insertShape = useEditor((s) => s.insertShape)
  return (
    <section>
      <h2>
        <button type="button" aria-expanded={open} onClick={onToggle}
          className="flex h-10 w-full items-center gap-2 rounded-[10px] px-2 text-left font-medium transition-colors hover:bg-hover">
          <ChevronRight size={16} aria-hidden className={`transition-transform ${open ? 'rotate-90' : ''}`} />
          <span className="flex-1">{title}</span>
          <span className="text-sm text-muted">{kinds.length}</span>
        </button>
      </h2>
      {open && (
        <div className="grid grid-cols-3 gap-1.5 pt-1 pb-3">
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
              className="flex h-[76px] flex-col items-center justify-center gap-1 rounded-[10px] bg-hover px-0.5 text-center text-[12px] leading-tight transition-colors hover:bg-line"
            >
              <Thumb kind={kind} />
              <span className="max-w-full wrap-break-word">{SHAPES[kind].label}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default function Library() {
  const open = useEditor((s) => s.libraryOpen)
  const set = useEditor((s) => s.set)
  const [query, setQuery] = useState('')
  const [openGroups, setOpenGroups] = useState<string[]>([CATEGORIES[0].title])
  const searching = query.trim() !== ''
  const groups = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean)
    return CATEGORIES.map(({ title, kinds }) => ({
      title,
      kinds: kinds.filter((k) => {
        const text = plain(`${title} ${SHAPES[k].label} ${SHAPES[k].keywords}`)
        return words.every((w) => text.includes(w))
      }),
    })).filter((g) => g.kinds.length)
  }, [query])
  const toggle = (title: string) =>
    setOpenGroups((now) => (now.includes(title) ? now.filter((t) => t !== title) : [...now, title]))

  return (
    <div className="pointer-events-none absolute top-[84px] left-4 flex flex-col items-start gap-2">
      <div className={`${panel} pointer-events-auto rounded-2xl p-1`}>
        <IconButton label={open ? 'Close shapes' : 'Open shapes'} aria-expanded={open} aria-controls="shapes"
          active={open} onClick={() => set({ libraryOpen: !open })}>
          {open ? <X size={20} /> : <Shapes size={20} />}
        </IconButton>
      </div>
      {open && (
        <aside id="shapes" aria-label="Shapes"
          className={`${panel} pointer-events-auto flex max-h-[calc(100dvh-250px)] w-72 scroll flex-col gap-3 rounded-2xl py-3.5 pr-1 pl-3.5`}>
          <label className="flex h-11 shrink-0 items-center gap-2 rounded-[10px] border border-line px-3 text-muted focus-within:border-text">
            <Search size={18} aria-hidden />
            <input
              type="text"
              aria-label="Search shapes"
              placeholder="Search shapes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full min-w-0 bg-transparent text-[15px] text-text outline-none placeholder:text-muted"
            />
          </label>
          <div className="flex flex-col">
            {groups.map((g) => (
              <Group key={g.title} {...g} open={searching || openGroups.includes(g.title)} onToggle={() => toggle(g.title)} />
            ))}
          </div>
          <p className="text-sm text-muted">
            {groups.length
              ? 'Drag a shape onto the canvas, or click to place it in the center.'
              : 'No shape has that name. Try "server", "lambda" or "button".'}
          </p>
        </aside>
      )}
    </div>
  )
}
