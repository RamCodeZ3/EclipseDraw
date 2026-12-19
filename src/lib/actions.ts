import { useEditor } from '../store/editor.store'
import { FILE_EXTENSION, parse, serialize } from './file'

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

export function saveFile() {
  const { name, elements } = useEditor.getState()
  download(new Blob([serialize({ name, elements })], { type: 'application/json' }), fileName() + FILE_EXTENSION)
}

export async function openFile(file: File) {
  const drawing = parse(await file.text())
  if (drawing) useEditor.getState().load(drawing.name, drawing.elements)
  else useEditor.setState({ notice: `"${file.name}" no es un dibujo de EclipseDraw.` })
}

export function pickFile() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = `${FILE_EXTENSION},.json`
  input.onchange = () => {
    if (input.files?.[0]) void openFile(input.files[0])
  }
  input.click()
}
