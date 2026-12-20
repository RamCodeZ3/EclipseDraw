import { Plus } from 'lucide-react'
import { useEditor, type Side } from '../store/editor.store'

const SIDES: { side: Side; x: number; y: number; label: string }[] = [
  { side: 'top', x: 0.5, y: 0, label: 'above' },
  { side: 'right', x: 1, y: 0.5, label: 'on the right' },
  { side: 'bottom', x: 0.5, y: 1, label: 'below' },
  { side: 'left', x: 0, y: 0.5, label: 'on the left' },
]
const OFFSET = 32

/** + buttons around the selected shape: each adds the next one, already connected. */
export default function QuickConnect() {
  const el = useEditor((s) =>
    s.selection.length === 1 && s.tool === 'select' && !s.busy && !s.editingId
      ? s.elements.find((e) => e.id === s.selection[0]) : undefined)
  const view = useEditor((s) => s.view)
  const addConnected = useEditor((s) => s.addConnected)
  if (el?.type !== 'shape' || el.locked || el.kind === 'dbtable' || el.kind === 'schema' || el.w * view.zoom < 36 || el.h * view.zoom < 24) return null

  return SIDES.map(({ side, x, y, label }) => (
    <button
      key={side}
      type="button"
      aria-label={`Add connected shape ${label}`}
      title="Add connected shape"
      onPointerDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onClick={() => addConnected(el.id, side)}
      className="absolute flex size-7 -translate-1/2 items-center justify-center rounded-full bg-text text-canvas opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100"
      style={{
        left: (el.x + el.w * x) * view.zoom + view.x + (x - 0.5) * 2 * OFFSET,
        top: (el.y + el.h * y) * view.zoom + view.y + (y - 0.5) * 2 * OFFSET,
      }}
    >
      <Plus size={16} />
    </button>
  ))
}
