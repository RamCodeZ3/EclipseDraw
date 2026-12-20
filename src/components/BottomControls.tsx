import { LocateFixed, Minus, Plus, Redo2, Undo2 } from 'lucide-react'
import { useEditor } from '../store/editor.store'
import { IconButton, panel } from './ui'

export default function BottomControls() {
  const zoom = useEditor((s) => s.view.zoom)
  const empty = useEditor((s) => s.elements.length === 0)
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const { zoomTo, fit, undo, redo } = useEditor.getState()
  return (
    <>
      <div className={`${panel} absolute bottom-4 left-4 flex items-center rounded-2xl p-1.5 max-lg:hidden`}>
        <IconButton label="Alejar (Ctrl -)" onClick={() => zoomTo(zoom / 1.2)}><Minus size={18} /></IconButton>
        <button type="button" title="Volver al 100%" aria-label={`Zoom ${Math.round(zoom * 100)}%, volver al 100%`}
          onClick={() => zoomTo(1)} className="h-11 w-14 rounded-[10px] text-[15px] tabular-nums hover:bg-hover">
          {Math.round(zoom * 100)}%
        </button>
        <IconButton label="Acercar (Ctrl +)" onClick={() => zoomTo(zoom * 1.2)}><Plus size={18} /></IconButton>
        <IconButton label="Centrar dibujo (Mayús 1)" disabled={empty} onClick={fit}><LocateFixed size={18} /></IconButton>
      </div>
      <div className={`${panel} absolute right-4 bottom-4 flex rounded-2xl p-1.5 max-lg:right-auto max-lg:bottom-[88px] max-lg:left-4`}>
        <IconButton label="Deshacer (Ctrl Z)" disabled={!canUndo} onClick={undo}><Undo2 size={18} /></IconButton>
        <IconButton label="Rehacer (Ctrl Mayús Z)" disabled={!canRedo} onClick={redo}><Redo2 size={18} /></IconButton>
        <IconButton label="Centrar dibujo" disabled={empty} className="lg:hidden" onClick={fit}><LocateFixed size={18} /></IconButton>
      </div>
    </>
  )
}
