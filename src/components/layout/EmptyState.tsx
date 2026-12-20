import { openExample } from '@/features/files/actions'
import { useEditor } from '@/store/editor.store'

export default function EmptyState() {
  const empty = useEditor((s) => s.elements.length === 0 && s.tool === 'select')
  if (!empty) return null
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="text-3xl font-semibold text-balance">Draw your first diagram</h1>
        <p className="text-[17px] text-balance text-muted">
          Pick a tool below, open the shapes on the left, or double-click to write.
        </p>
      </div>
      <button type="button" onClick={openExample}
        className="pointer-events-auto h-11 rounded-[10px] border border-line bg-panel px-5 font-medium hover:bg-hover">
        Open an example
      </button>
    </div>
  )
}
