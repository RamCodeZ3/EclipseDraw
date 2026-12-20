import { useEditor } from '@/store/editor.store'
import { FILE_EXTENSION, parseDrawing, serializeDrawing } from './drawingFile'
import { exampleDrawing } from './example'

// The system file pickers are not in TypeScript's types yet.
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

/** File on disk the current drawing is saved to, once chosen. */
let current: FileSystemFileHandle | null = null
let openedAt = 0

function attach(handle: FileSystemFileHandle | null, steps = 0) {
  current = handle
  openedAt = steps
}

// Undoing past "open" brings back the previous drawing, which must not end up in another drawing's file.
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
  useEditor.getState().name.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'drawing'

/**
 * Saves to disk. The first time it asks where; after that it writes to the
 * same file. If the browser doesn't allow it, the file is downloaded.
 */
export async function saveFile(chooseAgain = false) {
  const { name, elements } = useEditor.getState()
  const content = serializeDrawing({ name, elements })
  if (!window.showSaveFilePicker) {
    download(new Blob([content], { type: MIME }), fileName() + FILE_EXTENSION)
    notify(`Downloaded as ${fileName()}${FILE_EXTENSION}`)
    return
  }
  try {
    const handle = current && !chooseAgain ? current : await window.showSaveFilePicker({
      suggestedName: fileName() + FILE_EXTENSION,
      types: [{ description: 'EclipseDraw drawing', accept: { [MIME]: [FILE_EXTENSION] } }],
    })
    const file = await handle.createWritable()
    await file.write(content)
    await file.close()
    if (handle !== current) attach(handle)
    notify(`Saved to ${handle.name}`)
  } catch (e) {
    if (!isCancel(e)) notify('Could not write the file. Try Save as.')
  }
}

export async function openFile(file: File, handle: FileSystemFileHandle | null = null) {
  const drawing = parseDrawing(await file.text())
  if (!drawing) return notify(`"${file.name}" is not an EclipseDraw drawing.`)
  useEditor.getState().load(drawing.name, drawing.elements)
  attach(handle, useEditor.getState().past.length)
}

export async function pickFile() {
  if (window.showOpenFilePicker) {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'EclipseDraw drawing', accept: { [MIME]: [FILE_EXTENSION, '.json'] } }],
      })
      await openFile(await handle.getFile(), handle)
    } catch (e) {
      if (!isCancel(e)) notify('Could not read the file.')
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
  useEditor.getState().load('Order architecture', exampleDrawing())
  attach(null)
}

/** Blank canvas. What is drawn next won't overwrite the previous file. */
export function clearCanvas() {
  useEditor.getState().change(() => [], [])
  attach(null)
  notify('Canvas cleared. Undo brings everything back.')
}

export async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('The browser did not allow full screen. Try F11.')
  }
}
