import type { Point } from '../types'
import { pickElements, useEditor } from '../store/editor.store'
import { makeText } from './create'
import { pngBlob, svgBlob } from './export'
import { cleanElements } from './file'
import { renderDrawing } from './render'
import { textSize } from './text'

const CLIP = 'eclipsedraw/clip'

/** Última copia: permite pegar aunque el navegador no deje leer el portapapeles. */
let last = ''

const notify = (notice: string) => useEditor.setState({ notice })

/** La selección como texto para el portapapeles, o null si no hay nada elegido. */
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
    // No es un dibujo copiado: se pega como texto.
  }
  const clean = text.trimEnd().replace(/\r/g, '').slice(0, 5000)
  paste([makeText(clean, { x: 0, y: 0 }, textSize(clean, style.fontSize), style)], at)
}

// --- Desde el menú: aquí no hay evento de copiar o pegar del navegador ---

export function copySelection() {
  const text = copyText()
  // Si falla, queda la copia interna para pegar dentro de la app.
  if (text) navigator.clipboard?.writeText(text).catch(() => {})
}

export function cutSelection() {
  copySelection()
  useEditor.getState().remove()
}

export async function pasteFromMenu(at: Point) {
  const text = await navigator.clipboard?.readText().catch(() => '') ?? ''
  if (text || last) pasteText(text || last, at)
  else notify('No hay nada que pegar, o el navegador no da permiso. Prueba con Ctrl V.')
}

/** Copia la selección, o todo el dibujo si no hay nada elegido. */
export async function copyImage(format: 'png' | 'svg') {
  const { elements, selection, theme, exportBackground } = useEditor.getState()
  const picked = selection.length ? pickElements(elements, selection) : elements
  if (!picked.length) return
  const { svg, dispose } = renderDrawing(picked, theme, exportBackground)
  try {
    if (format === 'png') {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob(svg, 2) })])
    } else {
      const text = svgBlob(svg).then(async (b) => new Blob([await b.text()], { type: 'text/plain' }))
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })])
    }
    notify(`${format.toUpperCase()} copiado. Ya puedes pegarlo.`)
  } catch {
    notify('El navegador no dejó copiar la imagen. Usa Exportar para descargarla.')
  } finally {
    dispose()
  }
}
