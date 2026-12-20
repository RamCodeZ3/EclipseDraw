import { headHeight } from '@/features/database/tableMetrics'
import { LINE_HEIGHT } from '@/lib/text'
import type { ShapeKind } from '@/types'
import { isIcon } from './catalog'
import { ICONS } from './icons'
import { capHeight, headerHeight, iconSize, queueSlot } from './metrics'

/** `tiny`: a detail so small that it would be a smudge if hand-drawn. */
export type ShapePath = {
  d: string
  filled: boolean
  tiny?: boolean
  dashed?: boolean
  /** Places a path drawn at another scale. */
  at?: { x: number; y: number; k: number }
}

function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const q = Math.min(r, w / 2, h / 2)
  return `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`
}

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`
}

const recordHeader = (fontSize: number) => fontSize * LINE_HEIGHT + 12

/** Sun and mountain: the sign for "an image goes here". */
function picture(w: number, h: number): string[] {
  const r = Math.min(w, h) * 0.09
  return [
    ellipse(w * 0.28, h * 0.3, r, r),
    `M${w * 0.12} ${h * 0.82}L${w * 0.4} ${h * 0.5}L${w * 0.56} ${h * 0.68}L${w * 0.7} ${h * 0.54}L${w * 0.88} ${h * 0.82}`,
  ]
}

/** Paths of the shape with origin at (0, 0). Hand-drawn mode uses the same ones. */
export function shapePaths(kind: ShapeKind, w: number, h: number, fontSize = 18, bare = false): ShapePath[] {
  const body = (d: string): ShapePath => ({ d, filled: true })
  const line = (d: string): ShapePath => ({ d, filled: false })
  const small = (d: string): ShapePath => ({ d, filled: false, tiny: true })

  if (isIcon(kind)) {
    const size = bare ? Math.min(w, h) : iconSize(w, h)
    const y = bare ? (h - size) / 2 : 0
    return [{ ...small(ICONS[kind]), at: { x: (w - size) / 2, y, k: size / 24 } }]
  }

  switch (kind) {
    case 'triangle':
      return [body(`M${w / 2} 0L${w} ${h}H0Z`)]
    case 'hexagon': {
      const c = Math.min(w * 0.18, h / 2)
      return [body(`M${c} 0H${w - c}L${w} ${h / 2}L${w - c} ${h}H${c}L0 ${h / 2}Z`)]
    }
    case 'schema':
      return [body(roundRect(0, 0, w, h, 16))]
    case 'dbtable': {
      const t = Math.min(headHeight(fontSize), h * 0.4)
      return [body(roundRect(0, 0, w, h, 10)), line(`M0 ${t}H${w}`)]
    }
    case 'zone':
      return [{ ...body(roundRect(0, 0, w, h, 16)), dashed: true }]
    case 'terminator':
      return [body(roundRect(0, 0, w, h, h / 2))]
    case 'inout': {
      const c = Math.min(w * 0.16, 28)
      return [body(`M${c} 0H${w}L${w - c} ${h}H0Z`)]
    }
    case 'document': {
      const c = h * 0.14
      return [body(`M0 0H${w}V${h - c}C${w * 0.75} ${h - c * 3} ${w * 0.5} ${h - c} ${w * 0.5} ${h - c}C${w * 0.3} ${h + c * 0.6} ${w * 0.1} ${h} 0 ${h - c}Z`)]
    }
    case 'subprocess': {
      const c = Math.min(14, w * 0.1)
      return [body(`M0 0H${w}V${h}H0Z`), line(`M${c} 0V${h}M${w - c} 0V${h}`)]
    }
    case 'manual':
      return [body(`M0 ${h * 0.28}L${w} 0V${h}H0Z`)]
    case 'delay': {
      const r = Math.min(h / 2, w / 2)
      return [body(`M0 0H${w - r}A${r} ${h / 2} 0 0 1 ${w - r} ${h}H0Z`)]
    }
    case 'connector':
      return [body(ellipse(w / 2, h / 2, w / 2, h / 2))]
    case 'entity':
    case 'class': {
      const y = Math.min(recordHeader(fontSize), h)
      return [body(roundRect(0, 0, w, h, 8)), line(`M0 ${y}H${w}`)]
    }
    case 'button':
      return [body(roundRect(0, 0, w, h, 12))]
    case 'input':
      return [body(roundRect(0, 0, w, h, 8))]
    case 'select':
      return [body(roundRect(0, 0, w, h, 8)), small(`M${w - 27} ${h / 2 - 3}l6 6l6 -6`)]
    case 'checkbox': {
      const s = Math.min(24, h, w)
      const y = (h - s) / 2
      return [body(roundRect(0, y, s, s, 5)), small(`M${s * 0.25} ${y + s * 0.52}L${s * 0.43} ${y + s * 0.7}L${s * 0.76} ${y + s * 0.32}`)]
    }
    case 'toggle': {
      const t = Math.min(26, h)
      const y = (h - t) / 2
      return [body(roundRect(0, y, t * 1.8, t, t / 2)), small(ellipse(t * 1.3, h / 2, t * 0.28, t * 0.28))]
    }
    case 'navbar': {
      const r = Math.min(10, h / 4)
      return [
        body(roundRect(0, 0, w, h, 8)),
        small(ellipse(14 + r, h / 2, r, r)),
        ...[0.62, 0.75, 0.88].map((x) => small(`M${w * x} ${h / 2}h${w * 0.08}`)),
      ]
    }
    case 'sidebar': {
      const rows = Math.max(0, Math.min(8, Math.floor((h - 60) / 34)))
      return [
        body(roundRect(0, 0, w, h, 8)),
        ...Array.from({ length: rows }, (_, i) => small(`M16 ${62 + i * 34}h8M34 ${62 + i * 34}H${w - 18}`)),
      ]
    }
    case 'card': {
      const t = h * 0.55
      return [body(roundRect(0, 0, w, h, 12)), line(`M0 ${t}H${w}`), ...picture(w, t).map(small)]
    }
    case 'modal': {
      const y = h - 22
      return [
        body(roundRect(0, 0, w, h, 12)),
        small(`M${w - 26} 14l10 10M${w - 16} 14l-10 10`),
        small(roundRect(w - 92, y - 14, 76, 24, 7)),
        small(`M${w - 136} ${y - 2}h28`),
      ]
    }
    case 'tabs': {
      const t = w / 3
      return [
        body(roundRect(0, 0, w, h, 8)),
        small(`M${t * 1.25} ${h / 2}h${t * 0.5}M${t * 2.25} ${h / 2}h${t * 0.5}`),
        line(`M${t * 0.15} ${h - 5}h${t * 0.7}`),
      ]
    }
    case 'grid': {
      const top = Math.min(40, h * 0.3)
      const rows = Math.max(1, Math.min(8, Math.round((h - top) / 34)))
      let d = `M0 ${top}H${w}M${w / 3} ${top}V${h}M${(w * 2) / 3} ${top}V${h}`
      for (let i = 1; i < rows; i++) d += `M0 ${top + ((h - top) * i) / rows}H${w}`
      return [body(roundRect(0, 0, w, h, 8)), line(d)]
    }
    case 'list': {
      const rows = Math.max(1, Math.min(8, Math.floor((h - 44) / 38)))
      return [
        body(roundRect(0, 0, w, h, 8)),
        ...Array.from({ length: rows }, (_, i) => {
          const y = 62 + i * 38
          return small(`${ellipse(26, y, 9, 9)}M46 ${y - 4}H${w - 20}M46 ${y + 5}H${w * 0.65}`)
        }),
      ]
    }
    case 'image':
      return [body(roundRect(0, 0, w, h, 8)), ...picture(w, h).map(small)]
    case 'chart': {
      const base = h - 16
      const bars = [0.4, 0.7, 0.5, 0.95].map((v, i) => {
        const bh = Math.max(4, (h - 64) * v)
        const bw = (w - 40) / 4
        return `M${20 + bw * i + bw * 0.15} ${base}v${-bh}h${bw * 0.7}v${bh}`
      })
      return [body(roundRect(0, 0, w, h, 8)), small(`M14 ${base}H${w - 14}${bars.join('')}`)]
    }
    case 'phone':
      return [body(roundRect(0, 0, w, h, 24)), small(`M${w * 0.4} 14H${w * 0.6}`), small(`M${w * 0.34} ${h - 10}H${w * 0.66}`)]
    case 'tablet':
      return [body(roundRect(0, 0, w, h, 18)), small(`M${w * 0.42} ${h - 10}H${w * 0.58}`)]
    case 'desktop': {
      const t = h * 0.82
      return [body(roundRect(0, 0, w, t, 12)), line(`M${w / 2} ${t}V${h}M${w * 0.3} ${h}H${w * 0.7}`)]
    }
    case 'tabbar':
      return [
        body(roundRect(0, 0, w, h, 10)),
        ...[0.125, 0.375, 0.625, 0.875].map((x) => small(roundRect(w * x - 7, h / 2 - 7, 14, 14, 4))),
      ]
    case 'rect':
      return [{ d: roundRect(0, 0, w, h, 14), filled: true }]
    case 'ellipse':
      return [{ d: ellipse(w / 2, h / 2, w / 2, h / 2), filled: true }]
    case 'diamond':
      return [{ d: `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`, filled: true }]
    case 'note': {
      const f = Math.min(22, w / 4, h / 4)
      return [
        { d: `M0 0H${w}V${h - f}L${w - f} ${h}H0Z`, filled: true },
        { d: `M${w} ${h - f}H${w - f}V${h}`, filled: false },
      ]
    }
    case 'server': {
      const t = headerHeight(h)
      const dot = Math.min(2.5, t / 6)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M0 ${t}H${w}`, filled: false },
        { d: ellipse(14, t / 2, dot, dot), filled: false, tiny: true },
        { d: ellipse(25, t / 2, dot, dot), filled: false, tiny: true },
        { d: `M${w * 0.6} ${t / 2}H${w - 14}`, filled: false },
      ]
    }
    case 'browser': {
      const t = headerHeight(h)
      const dot = Math.min(2.5, t / 6)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M0 ${t}H${w}`, filled: false },
        ...[14, 25, 36].map((x) => ({ d: ellipse(x, t / 2, dot, dot), filled: false, tiny: true })),
      ]
    }
    case 'database': {
      const c = capHeight(h)
      return [
        { d: `M0 ${c}A${w / 2} ${c} 0 0 1 ${w} ${c}V${h - c}A${w / 2} ${c} 0 0 1 0 ${h - c}Z`, filled: true },
        { d: `M0 ${c}A${w / 2} ${c} 0 0 0 ${w} ${c}`, filled: false },
      ]
    }
    case 'queue': {
      const s = queueSlot(w)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M${w - s} 0V${h}M${w - s * 2} 0V${h}M${w - s * 3} 0V${h}`, filled: false },
      ]
    }
    case 'cloud': {
      const p = (x: number, y: number) => `${x * w} ${y * h}`
      return [{
        d: `M${p(0.24, 0.94)}C${p(-0.04, 0.96)} ${p(-0.06, 0.52)} ${p(0.16, 0.48)}C${p(0.14, 0.14)} ${p(0.44, 0)} ${p(0.56, 0.2)}C${p(0.74, 0.06)} ${p(0.92, 0.24)} ${p(0.87, 0.46)}C${p(1.06, 0.54)} ${p(1.02, 0.94)} ${p(0.78, 0.94)}Z`,
        filled: true,
      }]
    }
    case 'user': {
      const body = h * 0.7
      const r = Math.min(w * 0.24, body * 0.27)
      const top = r * 2 + body * 0.08
      const half = Math.min(w / 2, r * 2)
      return [
        { d: ellipse(w / 2, r, r, r), filled: true },
        { d: `M${w / 2 - half} ${body}C${w / 2 - half} ${top - 4} ${w / 2 + half} ${top - 4} ${w / 2 + half} ${body}Z`, filled: true },
      ]
    }
  }
}
