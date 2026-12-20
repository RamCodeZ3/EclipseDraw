import { editor, type Gesture, type GestureUi, type Input, NOTHING } from './shared'

/** Gesture that changes elements: a single history step, or none if cancelled. */
export function editing(ui: GestureUi, move: (i: Input) => void, end?: (i: Input) => void): Gesture {
  const before = editor().elements
  const { selection } = editor()
  const finish = () => {
    ui.setOverlay(NOTHING)
    editor().set({ busy: false })
  }
  return {
    move: (i) => {
      if (!editor().busy) editor().set({ busy: true })
      move(i)
    },
    end: (i) => {
      end?.(i)
      finish()
      editor().commit(before)
    },
    cancel: () => {
      editor().set({ elements: before, selection })
      finish()
    },
  }
}
