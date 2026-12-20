import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { hexToHsv, hsvToHex, type Hsv } from '../lib/palette'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

/**
 * Selector propio, dentro del panel: el del navegador se abre en una ventana
 * aparte que puede quedar fuera de la pantalla.
 */
export default function ColorPicker({ label, value, onPick, onSave }: {
  label: string
  value: string
  onPick: (hex: string) => void
  onSave: (hex: string) => void
}) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value))
  const [typed, setTyped] = useState<string | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const hex = hsvToHex(hsv)

  const fromPointer = (e: PointerEvent): Hsv => {
    const box = area.current!.getBoundingClientRect()
    return { ...hsv, s: clamp((e.clientX - box.left) / box.width), v: 1 - clamp((e.clientY - box.top) / box.height) }
  }
  const change = (next: Hsv) => {
    setHsv(next)
    setTyped(null)
  }
  const pick = (next: Hsv) => {
    change(next)
    onPick(hsvToHex(next))
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
    if (!move) return
    e.preventDefault()
    e.stopPropagation()
    pick({ ...hsv, s: clamp(hsv.s + move[0] * 0.05), v: clamp(hsv.v + move[1] * 0.05) })
  }
  const onType = (text: string) => {
    setTyped(text)
    const clean = `#${text.replace(/[^0-9a-f]/gi, '')}`.toLowerCase()
    if (clean.length !== 7) return
    setHsv(hexToHsv(clean))
    onPick(clean)
  }

  return (
    <div className="mt-3 flex flex-col gap-3">
      <div
        ref={area}
        role="slider"
        tabIndex={0}
        aria-label={`${label}: intensidad y brillo`}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Intensidad ${Math.round(hsv.s * 100)}%, brillo ${Math.round(hsv.v * 100)}%`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          change(fromPointer(e))
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && change(fromPointer(e))}
        onPointerUp={(e) => pick(fromPointer(e))}
        onKeyDown={onKeyDown}
        className="relative h-28 cursor-crosshair touch-none rounded-lg"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
        }}
      >
        <span aria-hidden
          className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }} />
      </div>
      <input
        type="range"
        min={0}
        max={359}
        aria-label={`${label}: tono`}
        value={Math.round(hsv.h)}
        onChange={(e) => change({ ...hsv, h: Number(e.target.value) })}
        onPointerUp={() => onPick(hex)}
        onKeyUp={() => onPick(hex)}
        className="hue h-4 w-full cursor-pointer appearance-none rounded-full"
      />
      <div className="flex gap-2">
        <input
          aria-label={`${label}: código`}
          value={typed ?? hex}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => onType(e.target.value)}
          onBlur={() => setTyped(null)}
          className="h-10 w-24 rounded-[10px] border border-line bg-transparent px-2.5 text-[15px] outline-none focus:border-text"
        />
        <button type="button" onClick={() => onSave(hex)}
          className="h-10 flex-1 rounded-[10px] bg-sun font-semibold text-coal hover:opacity-85">
          Guardar
        </button>
      </div>
    </div>
  )
}
