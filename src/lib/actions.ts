import { useEditor } from '../store/editor.store'
import { exampleDrawing } from './example'
import { FILE_EXTENSION, parse, serialize } from './file'

// Los selectores de archivo del sistema aún no están en los tipos de TypeScript.
type PickerOptions = {
  suggestedName?: string
  types: { description: string; accept: Record<string, string[]> }[]
}
declare global {
  interface Window {
    showSaveFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle>
    showOpenFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle[]>
  }
}

const MIME = 'application/json'
const notify = (notice: string) => useEditor.setState({ notice })
const isCancel = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/** Archivo del equipo en el que se guarda el dibujo actual, si ya se eligió. */
let current: FileSystemFileHandle | null = null
let openedAt = 0

function attach(handle: FileSystemFileHandle | null, steps = 0) {
  current = handle
  openedAt = steps
}

// Deshacer más allá de "abrir" devuelve el dibujo anterior: no debe acabar en el archivo de otro.
useEditor.subscribe((s) => {
  if (current && s.past.length < openedAt) attach(null)
})

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const fileName = () =>
  useEditor.getState().name.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'dibujo'

/**
 * Guarda en el equipo. La primera vez pregunta dónde; después escribe en el
 * mismo archivo. Si el navegador no lo permite, lo descarga.
 */
export async function saveFile(chooseAgain = false) {
  const { name, elements } = useEditor.getState()
  const content = serialize({ name, elements })
  if (!window.showSaveFilePicker) {
    download(new Blob([content], { type: MIME }), fileName() + FILE_EXTENSION)
    notify(`Descargado como ${fileName()}${FILE_EXTENSION}`)
    return
  }
  try {
    const handle = current && !chooseAgain ? current : await window.showSaveFilePicker({
      suggestedName: fileName() + FILE_EXTENSION,
      types: [{ description: 'Dibujo de EclipseDraw', accept: { [MIME]: [FILE_EXTENSION] } }],
    })
    const file = await handle.createWritable()
    await file.write(content)
    await file.close()
    if (handle !== current) attach(handle)
    notify(`Guardado en ${handle.name}`)
  } catch (e) {
    if (!isCancel(e)) notify('No se pudo escribir el archivo. Prueba con Guardar como.')
  }
}

export async function openFile(file: File, handle: FileSystemFileHandle | null = null) {
  const drawing = parse(await file.text())
  if (!drawing) return notify(`"${file.name}" no es un dibujo de EclipseDraw.`)
  useEditor.getState().load(drawing.name, drawing.elements)
  attach(handle, useEditor.getState().past.length)
}

export async function pickFile() {
  if (window.showOpenFilePicker) {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'Dibujo de EclipseDraw', accept: { [MIME]: [FILE_EXTENSION, '.json'] } }],
      })
      await openFile(await handle.getFile(), handle)
    } catch (e) {
      if (!isCancel(e)) notify('No se pudo leer el archivo.')
    }
    return
  }
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = `${FILE_EXTENSION},.json`
  input.onchange = () => {
    if (input.files?.[0]) void openFile(input.files[0])
  }
  input.click()
}

export function openExample() {
  useEditor.getState().load('Arquitectura de pedidos', exampleDrawing())
  attach(null)
}

/** Lienzo en blanco. Lo que se dibuje después no pisa el archivo anterior. */
export function clearCanvas() {
  useEditor.getState().change(() => [], [])
  attach(null)
  notify('Lienzo vacío. Con deshacer vuelve todo.')
}

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('El navegador no permitió la pantalla completa. Prueba con F11.')
  }
}
