import { type DragEvent, useEffect, useRef } from 'react'
import TableTools from '@/features/database/TableTools'
import { openFile } from '@/features/files/actions'
import { SHAPE_MIME, SHAPES } from '@/features/shapes/catalog'
import { useEditor } from '@/store/editor.store'
import type { ShapeKind } from '@/types'
import QuickConnect from './QuickConnect'
import Scene from './Scene'
import SelectionLayer from './SelectionLayer'
import TextEditor from './TextEditor'
import { useGestures } from './useGestures'

const GRID = 32

export default function Canvas() {
  const ref = useRef<HTMLDivElement>(null)
  const elements = useEditor((s) => s.elements)
  const theme = useEditor((s) => s.theme)
  const view = useEditor((s) => s.view)
  const tool = useEditor((s) => s.tool)
  const editingId = useEditor((s) => s.editingId)
  const { overlay, panning, hover, handlers } = useGestures(ref)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const measure = () => useEditor.setState({ viewport: { w: node.clientWidth, h: node.clientHeight } })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const kind = e.dataTransfer.getData(SHAPE_MIME)
    if (Object.hasOwn(SHAPES, kind)) {
      const { view, insertShape } = useEditor.getState()
      insertShape(kind as ShapeKind, { x: (e.clientX - view.x) / view.zoom, y: (e.clientY - view.y) / view.zoom })
    } else if (e.dataTransfer.files[0]) {
      void openFile(e.dataTransfer.files[0])
    }
  }

  // When zoomed far out, the grid spreads so it doesn't turn into a blur.
  let step = GRID * view.zoom
  while (step < 20) step *= 4
  const cursor = panning || tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : tool === 'text' ? 'text' : 'crosshair'

  return (
    <div
      ref={ref}
      data-testid="canvas"
      className="absolute inset-0 touch-none overflow-hidden bg-canvas select-none"
      style={{
        cursor,
        backgroundImage:
          'linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px)',
        backgroundSize: `${step}px ${step}px`,
        backgroundPosition: `${view.x}px ${view.y}px`,
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      <svg className="absolute inset-0 size-full" role="img" aria-label="Canvas" {...handlers}>
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
          <Scene elements={elements} theme={theme} editingId={editingId} />
        </g>
        <SelectionLayer overlay={overlay} />
      </svg>
      <QuickConnect />
      <TableTools hover={hover} />
      <TextEditor />
    </div>
  )
}
