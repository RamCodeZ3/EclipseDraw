import { useMemo, useRef, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { Segmented } from '@/components/ui/Segmented'
import { CANVAS_COLOR } from '@/features/style/palette'
import { useEditor } from '@/store/editor.store'
import { pickElements } from '@/store/elements'
import type { ThemeName } from '@/types'
import { download, fileName } from './actions'
import Drawing from './Drawing'
import { clipboardImage, pngBlob, svgBlob } from './image'

/** Gray checkerboard: the usual sign for "this is transparent". */
const CHECKERS = 'repeating-conic-gradient(#8a8a91 0% 25%, #6c6c73 0% 50%) 0 0 / 20px 20px'

export default function ExportDialog({ onClose }: { onClose: () => void }) {
  const all = useEditor((s) => s.elements)
  const selection = useEditor((s) => s.selection)
  const set = useEditor((s) => s.set)
  const [format, setFormat] = useState<'png' | 'svg'>('png')
  const background = useEditor((s) => s.exportBackground)
  const [theme, setTheme] = useState<ThemeName>(useEditor.getState().theme)
  const [scale, setScale] = useState(2)
  const [onlySelected, setOnlySelected] = useState(false)
  const [working, setWorking] = useState(false)
  const svg = useRef<SVGSVGElement>(null)

  const elements = useMemo(
    () => (onlySelected ? pickElements(all, selection) : all),
    [all, selection, onlySelected],
  )
  const run = async (task: (node: SVGSVGElement) => Promise<string>) => {
    if (!svg.current) return
    setWorking(true)
    try {
      set({ notice: await task(svg.current) })
      onClose()
    } catch {
      set({ notice: 'Could not create the image. Try a smaller size or SVG.' })
      setWorking(false)
    }
  }

  const save = () => run(async (node) => {
    download(format === 'png' ? await pngBlob(node, scale) : await svgBlob(node), `${fileName()}.${format}`)
    return 'Image downloaded.'
  })
  const copy = () => run(async (node) => {
    await navigator.clipboard.write([clipboardImage(node, format, scale)])
    return 'Image copied. You can paste it now.'
  })

  return (
    <Dialog title="Export" onClose={onClose} wide>
      <div className="grid gap-5 md:grid-cols-[1fr_260px]">
        <div className="flex h-64 items-center justify-center overflow-hidden rounded-xl border border-line p-3 md:h-auto md:min-h-80"
          style={{ background: background ? CANVAS_COLOR[theme] : CHECKERS }}>
          <Drawing ref={svg} elements={elements} theme={theme} background={background} className="size-full max-h-96" />
        </div>
        <div className="flex flex-col gap-4">
          <Segmented label="Background" value={background} onChange={(exportBackground) => set({ exportBackground })}
            options={[{ value: true, label: 'With background' }, { value: false, label: 'No background' }]} />
          <Segmented label="Colors" value={theme} onChange={setTheme}
            options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
          {/* Always the same height, so the dialog doesn't jump when options change. */}
          <p className="-mt-1 min-h-10 text-sm leading-5 text-muted">
            {background
              ? 'The image includes the canvas color behind it.'
              : theme === 'dark'
                ? 'White strokes: best placed on dark backgrounds.'
                : 'Black strokes: best placed on light backgrounds.'}
          </p>
          <Segmented label="Format" value={format} onChange={setFormat}
            options={[{ value: 'png', label: 'PNG' }, { value: 'svg', label: 'SVG' }]} />
          <Segmented label="Size" value={scale} onChange={setScale} disabled={format === 'svg'}
            options={[1, 2, 3].map((n) => ({ value: n, label: `${n}x` }))} />
          {selection.length > 0 && (
            <Segmented label="What to export" value={onlySelected} onChange={setOnlySelected}
              options={[{ value: false, label: 'Everything' }, { value: true, label: 'Selection' }]} />
          )}
          <div className="mt-auto flex gap-2 pt-1">
            <button type="button" disabled={working} onClick={save}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-sun px-4 font-semibold text-coal enabled:hover:opacity-85 disabled:opacity-50">
              <Download size={18} aria-hidden /> Download
            </button>
            <button type="button" disabled={working} onClick={copy}
              className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-hover px-4 font-medium enabled:hover:bg-line disabled:opacity-50">
              <Copy size={18} aria-hidden /> Copy
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  )
}
