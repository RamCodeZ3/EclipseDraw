import { LocateFixed, Minus, Plus, Redo2, Undo2 } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { panel } from '@/components/ui/panel'
import { useEditor } from '@/store/editor.store'

export default function BottomControls() {
  const zoom = useEditor((s) => s.view.zoom)
  const empty = useEditor((s) => s.elements.length === 0)
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const { zoomTo, fit, undo, redo } = useEditor.getState()
  return (
    <>
      <div className={`${panel} absolute bottom-4 left-4 flex items-center rounded-2xl p-1.5 max-lg:hidden`}>
        <IconButton label="Zoom out (Ctrl -)" onClick={() => zoomTo(zoom / 1.2)}><Minus size={18} /></IconButton>
        <button type="button" title="Reset to 100%" aria-label={`Zoom ${Math.round(zoom * 100)}%, reset to 100%`}
          onClick={() => zoomTo(1)} className="h-11 w-14 rounded-[10px] text-[15px] tabular-nums hover:bg-hover">
          {Math.round(zoom * 100)}%
        </button>
        <IconButton label="Zoom in (Ctrl +)" onClick={() => zoomTo(zoom * 1.2)}><Plus size={18} /></IconButton>
        <IconButton label="Center drawing (Shift 1)" disabled={empty} onClick={fit}><LocateFixed size={18} /></IconButton>
      </div>
      <div className={`${panel} absolute right-4 bottom-4 flex rounded-2xl p-1.5 max-lg:right-auto max-lg:bottom-[88px] max-lg:left-4`}>
        <IconButton label="Undo (Ctrl Z)" disabled={!canUndo} onClick={undo}><Undo2 size={18} /></IconButton>
        <IconButton label="Redo (Ctrl Shift Z)" disabled={!canRedo} onClick={redo}><Redo2 size={18} /></IconButton>
        <IconButton label="Center drawing" disabled={empty} className="lg:hidden" onClick={fit}><LocateFixed size={18} /></IconButton>
      </div>
    </>
  )
}
