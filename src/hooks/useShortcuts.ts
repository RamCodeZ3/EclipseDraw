import { useEffect } from 'react'
import type { DialogName } from '@/components/layout/Header'
import { TOOLS } from '@/components/layout/tools'
import { pickFile, saveFile } from '@/features/files/actions'
import { copyImage, copyText, pasteText } from '@/features/files/clipboard'
import { useEditor } from '@/store/editor.store'

/** While typing, or with a dialog open, the keyboard doesn't belong to the canvas. */
function isElsewhere(target: EventTarget | null) {
  return document.querySelector('dialog[open]') !== null ||
    (target instanceof HTMLElement && target.closest('input, textarea, select') !== null)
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
          case 'l': if (e.shiftKey && s.selection.length) {
            run(() => s.setLocked(!s.elements.every((x) => x.locked || !s.selection.includes(x.id))))
          } return
          case 's': return run(() => s.elements.length && void saveFile(e.shiftKey))
          case 'o': return run(() => void pickFile())
          case 'e': if (e.shiftKey) run(() => s.elements.length && openDialog('export')); return
          case '+': case '=': return run(() => s.zoomTo(s.view.zoom * 1.2))
          case '-': return run(() => s.zoomTo(s.view.zoom / 1.2))
          case '0': return run(() => s.zoomTo(1))
        }
        return
      }
      if (e.altKey) {
        if (e.shiftKey && e.code === 'KeyC') run(() => void copyImage('png'))
        return
      }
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
          // Enter on a focused button presses it.
          if (e.target instanceof HTMLElement && e.target.closest('button')) return
          if (s.selection.length === 1) run(() => s.startEditing(s.selection[0]))
          return
        }
      }
      const index = /^\d$/.test(key) ? (Number(key) + 9) % 10 : TOOLS.findIndex((t) => t.letter === key)
      if (TOOLS[index]) run(() => s.setTool(TOOLS[index].tool))
    }

    const onCopy = (e: ClipboardEvent) => {
      if (isElsewhere(e.target)) return
      const text = copyText()
      if (!text) return
      e.preventDefault()
      e.clipboardData?.setData('text/plain', text)
      if (e.type === 'cut') useEditor.getState().remove()
    }

    const onPaste = (e: ClipboardEvent) => {
      if (isElsewhere(e.target)) return
      const text = e.clipboardData?.getData('text/plain')
      if (!text?.trim()) return
      e.preventDefault()
      pasteText(text)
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
