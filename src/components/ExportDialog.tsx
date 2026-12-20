import { useMemo, useRef, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import type { ThemeName } from '../types'
import { download, fileName } from '../lib/actions'
import { pngBlob, svgBlob } from '../lib/export'
import { boundsOfAll, toMap } from '../lib/geometry'
import { CANVAS_COLOR } from '../lib/palette'
import { pickElements, useEditor } from '../store/editor.store'
import Scene from './Scene'
import { Dialog, Segmented } from './ui'

const MARGIN = 32
/** Cuadros grises: la señal habitual de "aquí es transparente". */
const CHECKERS = 'repeating-conic-gradient(#8a8a91 0% 25%, #6c6c73 0% 50%) 0 0 / 20px 20px'

export default function ExportDialog({ onClose }: { onClose: () => void }) {
  const all = useEditor((s) => s.elements)
  const selection = useEditor((s) => s.selection)
  const set = useEditor((s) => s.set)
  const [format, setFormat] = useState<'png' | 'svg'>('png')
  const [background, setBackground] = useState(true)
  const [theme, setTheme] = useState<ThemeName>(useEditor.getState().theme)
  const [scale, setScale] = useState(2)
  const [onlySelected, setOnlySelected] = useState(false)
  const [working, setWorking] = useState(false)
  const svg = useRef<SVGSVGElement>(null)

  const elements = useMemo(
    () => (onlySelected ? pickElements(all, selection) : all),
    [all, selection, onlySelected],
  )
  const box = boundsOfAll(elements, toMap(elements)) ?? { x: 0, y: 0, w: 1, h: 1 }
  const x = Math.floor(box.x - MARGIN)
  const y = Math.floor(box.y - MARGIN)
  const w = Math.ceil(box.w + MARGIN * 2)
  const h = Math.ceil(box.h + MARGIN * 2)

  const run = async (task: (node: SVGSVGElement) => Promise<string>) => {
    if (!svg.current) return
    setWorking(true)
    try {
      set({ notice: await task(svg.current) })
      onClose()
    } catch {
      set({ notice: 'No se pudo crear la imagen. Prueba con una escala menor o con SVG.' })
      setWorking(false)
    }
  }

  const save = () => run(async (node) => {
    download(format === 'png' ? await pngBlob(node, scale) : await svgBlob(node), `${fileName()}.${format}`)
    return 'Imagen descargada.'
  })
  const copy = () => run(async (node) => {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob(node, scale) })])
    return 'Imagen copiada. Ya puedes pegarla.'
  })

  return (
    <Dialog title="Exportar" onClose={onClose} wide>
      <div className="grid gap-5 md:grid-cols-[1fr_260px]">
        <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border border-line p-3 md:h-auto md:min-h-80"
          style={{ background: background ? CANVAS_COLOR[theme] : CHECKERS }}>
          <svg ref={svg} viewBox={`${x} ${y} ${w} ${h}`} className="size-full max-h-96" role="img" aria-label="Vista previa">
            {background && <rect x={x} y={y} width={w} height={h} fill={CANVAS_COLOR[theme]} />}
            <Scene elements={elements} theme={theme} />
          </svg>
        </div>
        <div className="flex flex-col gap-4">
          <Segmented label="Fondo" value={background} onChange={setBackground}
            options={[{ value: true, label: 'Con fondo' }, { value: false, label: 'Sin fondo' }]} />
          <Segmented label="Colores" value={theme} onChange={setTheme}
            options={[{ value: 'eclipse', label: 'Oscuro' }, { value: 'dia', label: 'Claro' }]} />
          {!background && (
            <p className="-mt-1 text-sm text-muted">
              {theme === 'eclipse'
                ? 'Trazos blancos: para ponerla sobre fondos oscuros.'
                : 'Trazos negros: para ponerla sobre fondos claros.'}
            </p>
          )}
          <Segmented label="Formato" value={format} onChange={setFormat}
            options={[{ value: 'png', label: 'PNG' }, { value: 'svg', label: 'SVG' }]} />
          {format === 'png' && (
            <Segmented label="Tamaño" value={scale} onChange={setScale}
              options={[1, 2, 3].map((n) => ({ value: n, label: `${n}x` }))} />
          )}
          {selection.length > 0 && (
            <Segmented label="Qué exportar" value={onlySelected} onChange={setOnlySelected}
              options={[{ value: false, label: 'Todo' }, { value: true, label: 'Selección' }]} />
          )}
          <div className="mt-auto flex gap-2 pt-1">
            <button type="button" disabled={working} onClick={save}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-sun px-4 font-semibold text-coal enabled:hover:opacity-85 disabled:opacity-50">
              <Download size={18} aria-hidden /> Descargar
            </button>
            {format === 'png' && (
              <button type="button" disabled={working} onClick={copy}
                className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-hover px-4 font-medium enabled:hover:bg-line disabled:opacity-50">
                <Copy size={18} aria-hidden /> Copiar
              </button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
