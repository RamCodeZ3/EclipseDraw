import { exampleDrawing } from '../lib/example'
import { useEditor } from '../store/editor.store'

export default function EmptyState() {
  const empty = useEditor((s) => s.elements.length === 0 && s.tool === 'select')
  const load = useEditor((s) => s.load)
  if (!empty) return null
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="text-3xl font-semibold text-balance">Dibuja tu primer diagrama</h1>
        <p className="text-[17px] text-balance text-muted">
          Elige una herramienta abajo, abre las formas a la izquierda o haz doble clic para escribir.
        </p>
      </div>
      <button type="button" onClick={() => load('Arquitectura de pedidos', exampleDrawing())}
        className="pointer-events-auto h-11 rounded-[10px] border border-line bg-panel px-5 font-medium hover:bg-hover">
        Abrir un ejemplo
      </button>
    </div>
  )
}
