import { Lock } from 'lucide-react'
import type { Overlay } from '@/features/canvas/gestures/shared'
import { isRelation, isTable } from '@/features/database/schema'
import { rowHeight, rowY } from '@/features/database/tableMetrics'
import { toMap } from '@/lib/geometry/elementMap'
import { linkPoints } from '@/lib/geometry/links'
import { boundsOf, boundsOfAll } from '@/lib/geometry/queries'
import { useEditor } from '@/store/editor.store'
import type { Box, View } from '@/types'

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const
const CURSOR: Record<string, string> = {
  nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize',
  n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize',
}

function toScreen(b: Box, view: View, pad = 0): Box {
  return {
    x: b.x * view.zoom + view.x - pad, y: b.y * view.zoom + view.y - pad,
    w: b.w * view.zoom + pad * 2, h: b.h * view.zoom + pad * 2,
  }
}

/** Frames, handles and guides, in screen pixels so they don't grow with zoom. */
export default function SelectionLayer({ overlay }: { overlay: Overlay }) {
  const elements = useEditor((s) => s.elements)
  const selection = useEditor((s) => s.selection)
  const view = useEditor((s) => s.view)
  const editing = useEditor((s) => s.editingId !== null)
  const busy = useEditor((s) => s.busy)

  const map = toMap(elements)
  const picked = elements.filter((e) => selection.includes(e.id))
  const single = picked.length === 1 ? picked[0] : undefined
  const bounds = single?.type === 'link' ? null : boundsOfAll(picked, map)
  const frame = bounds && toScreen(bounds, view, 7)
  const target = overlay.target ? map.get(overlay.target) : undefined
  const locked = picked.some((e) => e.locked)
  const tablesOnly = picked.every((e) => isTable(e) || isRelation(e))
  const onlyCorners = picked.some((e) => e.type === 'text') || (frame && (frame.w < 50 || frame.h < 50))

  return (
    <g className="fill-none stroke-text">
      {picked.length > 1 && picked.map((e) => {
        const b = toScreen(boundsOf(e, map), view, 3)
        return <rect key={e.id} x={b.x} y={b.y} width={b.w} height={b.h} rx={3} opacity={0.35} />
      })}
      {frame && (
        <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} rx={4} strokeWidth={1.5}
          strokeDasharray={editing || locked ? '4 4' : undefined} />
      )}
      {locked && !busy && (() => {
        const b = toScreen(boundsOfAll(picked, map)!, view, 7)
        return (
          <g transform={`translate(${b.x + b.w} ${b.y})`} stroke="none">
            <circle r={11} className="fill-text" />
            <Lock x={-6} y={-6} width={12} height={12} strokeWidth={2.5} className="stroke-canvas" aria-hidden />
          </g>
        )
      })()}
      {frame && !editing && !busy && !locked && !tablesOnly && HANDLES.filter((h) => !onlyCorners || h.length === 2).map((h) => {
        const x = frame.x + (h.includes('w') ? 0 : h.includes('e') ? frame.w : frame.w / 2)
        const y = frame.y + (h.includes('n') ? 0 : h.includes('s') ? frame.h : frame.h / 2)
        return (
          <g key={h} style={{ cursor: CURSOR[h] }}>
            <rect x={x - 5} y={y - 5} width={10} height={10} rx={3} strokeWidth={1.5} className="fill-canvas" />
            <rect data-handle={h} x={x - 12} y={y - 12} width={24} height={24} stroke="none" fill="transparent" />
          </g>
        )
      })}
      {single?.type === 'link' && !editing && !locked && (() => {
        const points = linkPoints(single, map)
        return ([['start', points[0]], ['end', points[points.length - 1]]] as const).map(([end, p]) => {
          const x = p.x * view.zoom + view.x
          const y = p.y * view.zoom + view.y
          return (
            <g key={end} style={{ cursor: 'grab' }}>
              <circle cx={x} cy={y} r={6} strokeWidth={1.5} className="fill-canvas" />
              <circle data-end={end} cx={x} cy={y} r={14} stroke="none" fill="transparent" />
            </g>
          )
        })
      })()}
      {isTable(single) && !busy && !locked && frame && single.columns?.map((c) => [frame.x, frame.x + frame.w].map((x) => {
        const y = rowY(single, c.id) * view.zoom + view.y
        return (
          <g key={c.id + x} style={{ cursor: 'crosshair' }}>
            <circle cx={x} cy={y} r={5} strokeWidth={1.5} className="fill-canvas" />
            <circle data-column={c.id} cx={x} cy={y} r={Math.max(8, rowHeight(single.fontSize) * view.zoom / 2)}
              stroke="none" fill="transparent">
              <title>Drag onto another column to relate them</title>
            </circle>
          </g>
        )
      }))}
      {overlay.row && (() => {
        const b = toScreen(overlay.row, view)
        return <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={4} strokeWidth={2.5} className="stroke-sun" />
      })()}
      {target && (() => {
        const b = toScreen(boundsOf(target, map), view, 5)
        return <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} strokeWidth={3} className="stroke-sun" />
      })()}
      {overlay.guides.map((g, i) => {
        const p = (along: number) => along * view.zoom + (g.axis === 'x' ? view.y : view.x)
        const at = g.at * view.zoom + (g.axis === 'x' ? view.x : view.y)
        return g.axis === 'x'
          ? <line key={i} x1={at} x2={at} y1={p(g.from)} y2={p(g.to)} className="stroke-sun" />
          : <line key={i} y1={at} y2={at} x1={p(g.from)} x2={p(g.to)} className="stroke-sun" />
      })}
      {overlay.marquee && (() => {
        const b = toScreen(overlay.marquee, view)
        return <rect x={b.x} y={b.y} width={b.w} height={b.h} className="fill-text/8" />
      })()}
    </g>
  )
}
