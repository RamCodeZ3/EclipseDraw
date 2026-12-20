import { makeText } from '@/lib/create'
import { textSize } from '@/lib/text'
import { useEditor } from '@/store/editor.store'
import { pickElements } from '@/store/elements'
import type { Point } from '@/types'
import { cleanElements } from './drawingFile'
import { clipboardImage } from './image'
import { renderDrawing } from './render'

const CLIP = 'eclipsedraw/clip'

/** Last copy: allows pasting even if the browser won't let us read the clipboard. */
let last = ''

const notify = (notice: string) => useEditor.setState({ notice })

/** The selection as clipboard text, or null if nothing is selected. */
export function copyText(): string | null {
  const { elements, selection } = useEditor.getState()
  if (!selection.length) return null
  last = JSON.stringify({ type: CLIP, elements: pickElements(elements, selection) })
  return last
}

export function pasteText(text: string, at?: Point) {
  if (!text.trim()) return
  const { paste, style } = useEditor.getState()
  try {
    const data = JSON.parse(text)
    if (data?.type === CLIP) return paste(cleanElements(data.elements), at)
  } catch {
    // Not a copied drawing: paste it as text.
  }
  const clean = text.trimEnd().replace(/\r/g, '').slice(0, 5000)
  paste([makeText(clean, { x: 0, y: 0 }, textSize(clean, style.fontSize), style)], at)
}

// --- From the menu: there is no browser copy or paste event here ---

export function copySelection() {
  const text = copyText()
  // If it fails, the internal copy still allows pasting inside the app.
  if (text) navigator.clipboard?.writeText(text).catch(() => {})
}

export function cutSelection() {
  copySelection()
  useEditor.getState().remove()
}

export async function pasteFromMenu(at: Point) {
  const text = await navigator.clipboard?.readText().catch(() => '') ?? ''
  if (text || last) pasteText(text || last, at)
  else notify('There is nothing to paste, or the browser denied access. Try Ctrl V.')
}

/** Copies the selection, or the whole drawing if nothing is selected. */
export async function copyImage(format: 'png' | 'svg') {
  const { elements, selection, theme, exportBackground } = useEditor.getState()
  const picked = selection.length ? pickElements(elements, selection) : elements
  if (!picked.length) return
  const { svg, dispose } = renderDrawing(picked, theme, exportBackground)
  try {
    await navigator.clipboard.write([clipboardImage(svg, format, 2)])
    notify(`${format.toUpperCase()} copied. You can paste it now.`)
  } catch {
    notify('The browser did not allow copying the image. Use Export to download it.')
  } finally {
    dispose()
  }
}
