import { cleanElements } from '@/features/files/drawingFile'
import { isColor } from '@/features/style/palette'
import { DEFAULT_STYLE } from '@/lib/create'
import { clampZoom, type EditorState, useEditor } from './editor.store'

const KEY = 'eclipsedraw'

const pick = (s: EditorState) => ({
  name: s.name, elements: s.elements, view: s.view,
  theme: s.theme, style: s.style, libraryOpen: s.libraryOpen,
  myColors: s.myColors, exportBackground: s.exportBackground,
})

function restore() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!data) return
    const view = data.view
    useEditor.setState({
      name: typeof data.name === 'string' ? data.name : 'Untitled',
      elements: cleanElements(data.elements),
      ...(view && [view.x, view.y, view.zoom].every(Number.isFinite)
        ? { view: { x: view.x, y: view.y, zoom: clampZoom(view.zoom) } } : {}),
      theme: data.theme === 'light' || data.theme === 'dia' ? 'light' : 'dark',
      style: { ...DEFAULT_STYLE, ...data.style },
      libraryOpen: data.libraryOpen === true,
      exportBackground: data.exportBackground !== false,
      myColors: Array.isArray(data.myColors) ? data.myColors.filter(isColor).slice(-6) : [],
    })
  } catch {
    // Unreadable data: start with an empty canvas.
  }
}

/** Restores the last drawing and saves every change in the browser. */
export function startPersistence() {
  restore()
  document.documentElement.dataset.theme = useEditor.getState().theme

  let timer: number | undefined
  let warned = false
  const save = () => {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    try {
      localStorage.setItem(KEY, JSON.stringify(pick(useEditor.getState())))
      warned = false
    } catch {
      if (!warned) {
        useEditor.setState({ notice: 'The browser has no space left to save. Use Menu > Save file.' })
      }
      warned = true
    }
  }

  useEditor.subscribe((s, prev) => {
    if (s.theme !== prev.theme) document.documentElement.dataset.theme = s.theme
    if (s.elements === prev.elements && s.view === prev.view && s.name === prev.name &&
      s.theme === prev.theme && s.style === prev.style && s.libraryOpen === prev.libraryOpen &&
      s.myColors === prev.myColors && s.exportBackground === prev.exportBackground) return
    clearTimeout(timer)
    timer = window.setTimeout(save, 400)
  })
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') save()
  })
}
