import { useEffect } from 'react'
import { pickFile, saveFile } from '../lib/actions'
import { cleanElements } from '../lib/file'
import { makeText } from '../lib/create'
import { textSize } from '../lib/text'
import { pickElements, useEditor } from '../store/editor.store'
import { TOOLS } from '../lib/tools'
import type { DialogName } from '../components/Header'

const CLIP = 'eclipsedraw/clip'

/** Cuando se escribe o hay un diálogo abierto, el teclado no es del lienzo. */
function isElsewhere(target: EventTarget | null) {
  return document.querySelector('dialog[open]') !== null ||
    (target instanceof HTMLElement && target.closest('input, textarea') !== null)
}

export function useShortcuts(openDialog: (d: DialogName) => void) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isElsewhere(e.target)) return
      const s = useEditor.getState()
      if (s.busy) return
      const key = e.key.toLowerCase()
      const run = (action: () => void) => {
        e.preventDefault()
        action()
      }

      if (e.ctrlKey || e.metaKey) {
        switch (key) {
          case 'z': return run(e.shiftKey ? s.redo : s.undo)
          case 'y': return run(s.redo)
          case 'a': return run(s.selectAll)
          case 'd': return run(s.duplicate)
          case 'g': return run(e.shiftKey ? s.ungroup : s.group)
          case 's': return run(() => s.elements.length && saveFile())
          case 'o': return run(pickFile)
          case 'e': if (e.shiftKey) run(() => s.elements.length && openDialog('export')); return
          case '+': case '=': return run(() => s.zoomTo(s.view.zoom * 1.2))
          case '-': return run(() => s.zoomTo(s.view.zoom / 1.2))
          case '0': return run(() => s.zoomTo(1))
        }
        return
      }
      if (e.altKey) return
      if (e.shiftKey && e.code === 'Digit1') return run(s.fit)

      const step = e.shiftKey ? 32 : 4
      switch (key) {
        case 'delete': case 'backspace': return run(() => s.remove())
        case 'escape': return run(() => s.set({ tool: 'select', selection: [] }))
        case 'arrowleft': return run(() => s.nudge(-step, 0))
        case 'arrowright': return run(() => s.nudge(step, 0))
        case 'arrowup': return run(() => s.nudge(0, -step))
        case 'arrowdown': return run(() => s.nudge(0, step))
        case '?': return run(() => openDialog('help'))
        case 'enter': {
          // Enter sobre un botón enfocado lo pulsa.
          if (e.target instanceof HTMLElement && e.target.closest('button')) return
          const el = s.selection.length === 1 && s.elements.find((x) => x.id === s.selection[0])
          if (el && el.type !== 'draw') run(() => s.set({ editingId: el.id }))
          return
        }
      }
      const index = /^\d$/.test(key) ? (Number(key) + 9) % 10 : TOOLS.findIndex((t) => t.letter === key)
      if (TOOLS[index]) run(() => s.setTool(TOOLS[index].tool))
    }

    const onCopy = (e: ClipboardEvent) => {
      if (isElsewhere(e.target)) return
      const { elements, selection, remove } = useEditor.getState()
      const picked = pickElements(elements, selection)
      if (!picked.length) return
      e.preventDefault()
      e.clipboardData?.setData('text/plain', JSON.stringify({ type: CLIP, elements: picked }))
      if (e.type === 'cut') remove()
    }

    const onPaste = (e: ClipboardEvent) => {
      if (isElsewhere(e.target)) return
      const text = e.clipboardData?.getData('text/plain')
      if (!text?.trim()) return
      e.preventDefault()
      const { paste, style } = useEditor.getState()
      try {
        const data = JSON.parse(text)
        if (data?.type === CLIP) return paste(cleanElements(data.elements))
      } catch {
        // No es un dibujo copiado: se pega como texto.
      }
      const clean = text.trimEnd().replace(/\r/g, '').slice(0, 5000)
      paste([makeText(clean, { x: 0, y: 0 }, textSize(clean, style.fontSize), style)])
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('copy', onCopy)
    window.addEventListener('cut', onCopy)
    window.addEventListener('paste', onPaste)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('copy', onCopy)
      window.removeEventListener('cut', onCopy)
      window.removeEventListener('paste', onPaste)
    }
  }, [openDialog])
}
