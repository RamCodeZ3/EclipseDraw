import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react'
import { isLabelOutside, labelAlign, labelBox } from '@/features/shapes/labels'
import { resolveColor, textOn } from '@/features/style/palette'
import { toMap } from '@/lib/geometry/elementMap'
import { linkPoints, midPoint } from '@/lib/geometry/links'
import { FONT, LINE_HEIGHT, textSize } from '@/lib/text'
import { useEditor } from '@/store/editor.store'
import type { Element, LinkElement, ShapeElement, TextElement } from '@/types'

type Writable = ShapeElement | LinkElement | TextElement

/** Text box placed right over the text being edited. */
export default function TextEditor() {
  const el = useEditor((s) => s.elements.find((e) => e.id === s.editingId))
  if (!el || el.type === 'draw') return null
  return <Editor key={el.id} el={el} />
}

function Editor({ el }: { el: Writable }) {
  const { elements, view, theme, setText } = useEditor.getState()
  const current = useEditor((s) => s.view) ?? view
  const [value, setValue] = useState(el.text)
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    node.style.height = '0'
    node.style.height = `${node.scrollHeight}px`
  }, [value])

  const place = position(el, elements, value)
  const color = el.type === 'shape' && !isLabelOutside(el.kind)
    ? textOn(el.fill, theme)
    : resolveColor(el.type === 'text' ? el.stroke : 'ink', theme)

  const align = el.type === 'shape' ? labelAlign(el.kind) : { left: el.type === 'text', top: false }

  const save = () => {
    if (useEditor.getState().editingId === el.id) setText(el.id, value)
  }

  return (
    <div className="pointer-events-none absolute left-0 top-0 origin-top-left"
      style={{ transform: `translate(${current.x}px, ${current.y}px) scale(${current.zoom})` }}>
      <div className={`absolute flex justify-center ${align.top ? 'items-start' : 'items-center'}`} style={place}>
        <textarea
          ref={ref}
          aria-label="Text"
          value={value}
          rows={1}
          spellCheck={false}
          onChange={(e) => setValue(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
              e.preventDefault()
              save()
            }
          }}
          className={`pointer-events-auto block w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none
            ${el.type === 'text' ? 'whitespace-pre' : ''} ${align.left ? 'text-left' : 'text-center'}
            ${el.type === 'link' ? 'rounded bg-canvas' : ''}`}
          style={{ fontFamily: FONT, fontSize: el.fontSize, lineHeight: LINE_HEIGHT, color, caretColor: color }}
        />
      </div>
    </div>
  )
}

function position(el: Writable, elements: Element[], value: string): CSSProperties {
  if (el.type === 'text') {
    const size = textSize(value, el.fontSize)
    return { left: el.x, top: el.y, width: size.w + el.fontSize, height: size.h }
  }
  if (el.type === 'link') {
    const mid = midPoint(linkPoints(el, toMap(elements)))
    const w = Math.max(90, textSize(value, el.fontSize).w + 20)
    return { left: mid.x - w / 2, top: mid.y - 20, width: w, height: 40 }
  }
  const box = labelBox(el.kind, el.w, el.h)
  return { left: el.x + box.x, top: el.y + box.y, width: box.w, height: box.h }
}
