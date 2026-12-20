import { useState } from 'react'
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignStartHorizontal,
  AlignStartVertical, BringToFront, Copy, CornerDownRight, Group, MoveUpRight, Palette, Plus, SendToBack,
  Trash2, Ungroup, X, type LucideIcon,
} from 'lucide-react'
import type { Color, Element, Tool } from '../types'
import { FILLS, resolveColor, STROKES } from '../lib/palette'
import { useEditor, type AlignTo } from '../store/editor.store'
import { IconButton, panel, Segmented } from './ui'

const ALIGN: { to: AlignTo; label: string; icon: LucideIcon }[] = [
  { to: 'left', label: 'Alinear a la izquierda', icon: AlignStartVertical },
  { to: 'centerX', label: 'Centrar en horizontal', icon: AlignCenterVertical },
  { to: 'right', label: 'Alinear a la derecha', icon: AlignEndVertical },
  { to: 'top', label: 'Alinear arriba', icon: AlignStartHorizontal },
  { to: 'centerY', label: 'Centrar en vertical', icon: AlignCenterHorizontal },
  { to: 'bottom', label: 'Alinear abajo', icon: AlignEndHorizontal },
]

const TOOL_TYPE: Partial<Record<Tool, Element['type']>> = {
  rect: 'shape', ellipse: 'shape', diamond: 'shape', arrow: 'link', line: 'link', pen: 'draw', text: 'text',
}

function Swatches({ label, colors, value, onChange }: {
  label: string
  colors: { color: Color; label: string }[]
  value: Color
  onChange: (c: Color) => void
}) {
  const theme = useEditor((s) => s.theme)
  const custom = value.startsWith('#')
  const ring = 'outline-2 outline-offset-2 outline-text'
  return (
    <fieldset>
      <legend className="mb-2 text-sm text-muted">{label}</legend>
      <div className="flex gap-2">
        {colors.map((c) => (
          <button
            key={c.color}
            type="button"
            aria-label={c.label}
            aria-pressed={value === c.color}
            title={c.label}
            onClick={() => onChange(c.color)}
            className={`relative size-7 overflow-hidden rounded-full border border-muted/50 ${value === c.color ? ring : ''}`}
            style={{ background: c.color === 'none' ? 'transparent' : resolveColor(c.color, theme) }}
          >
            {c.color === 'none' && <span className="absolute top-1/2 -left-1 h-px w-9 -rotate-45 bg-muted" />}
          </button>
        ))}
        <label title="Otro color"
          className={`relative flex size-7 cursor-pointer items-center justify-center rounded-full border border-dashed border-muted
            focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-text ${custom ? ring : ''}`}
          style={custom ? { background: value } : undefined}>
          {!custom && <Plus size={14} aria-hidden />}
          <ColorInput label={`${label}: otro color`} value={custom ? value : '#ffd21f'} onCommit={onChange} />
        </label>
      </div>
    </fieldset>
  )
}

/** El selector del navegador avisa en cada movimiento; solo el último cuenta como cambio. */
function ColorInput({ label, value, onCommit }: { label: string; value: string; onCommit: (c: string) => void }) {
  return (
    <input
      key={value}
      type="color"
      aria-label={label}
      defaultValue={value}
      ref={(node) => {
        if (!node) return
        const commit = () => onCommit(node.value)
        node.addEventListener('change', commit)
        return () => node.removeEventListener('change', commit)
      }}
      className="absolute inset-0 size-full cursor-pointer opacity-0"
    />
  )
}

const bar = (height: number) => <span className="w-6 rounded bg-current" style={{ height }} />

export default function Properties() {
  const selection = useEditor((s) => s.selection)
  const elements = useEditor((s) => s.elements)
  const tool = useEditor((s) => s.tool)
  const style = useEditor((s) => s.style)
  const { applyStyle, remove, duplicate, reorder, group, ungroup, align } = useEditor.getState()
  const [openOnPhone, setOpenOnPhone] = useState(false)

  const picked = elements.filter((e) => selection.includes(e.id))
  const toolType = TOOL_TYPE[tool]
  if (!picked.length && !toolType) return null

  const types = new Set(picked.length ? picked.map((e) => e.type) : [toolType])
  const first = picked[0]
  const shape = picked.find((e) => e.type === 'shape')
  const link = picked.find((e) => e.type === 'link')
  const written = picked.find((e) => e.type !== 'draw')
  const sketchable = types.has('shape') || types.has('link')

  return (
    <div className="pointer-events-none absolute top-[84px] right-4 flex flex-col items-end gap-2">
      <div className={`${panel} pointer-events-auto rounded-2xl p-1 md:hidden`}>
        <IconButton label={openOnPhone ? 'Cerrar estilo' : 'Abrir estilo'} aria-expanded={openOnPhone}
          active={openOnPhone} onClick={() => setOpenOnPhone(!openOnPhone)}>
          {openOnPhone ? <X size={20} /> : <Palette size={20} />}
        </IconButton>
      </div>
      <aside aria-label="Propiedades"
        className={`${panel} pointer-events-auto flex max-h-[calc(100dvh-180px)] w-60 flex-col gap-4 overflow-auto rounded-2xl p-4
          ${openOnPhone ? '' : 'max-md:hidden'}`}>
        {types.has('shape') && (
          <Swatches label="Relleno" colors={FILLS} value={shape?.fill ?? style.fill}
            onChange={(fill) => applyStyle({ fill })} />
        )}
        <Swatches label={types.size === 1 && types.has('text') ? 'Color' : 'Borde'} colors={STROKES}
          value={first?.stroke ?? style.stroke} onChange={(stroke) => applyStyle({ stroke })} />
        {(sketchable || types.has('draw')) && (
          <Segmented label="Grosor" value={first?.strokeWidth ?? style.strokeWidth}
            options={[
              { value: 1, label: 'Fino', content: bar(1) },
              { value: 2, label: 'Medio', content: bar(3) },
              { value: 4, label: 'Grueso', content: bar(6) },
            ]}
            onChange={(strokeWidth) => applyStyle({ strokeWidth })} />
        )}
        {sketchable && (
          <Segmented label="Trazo" value={(shape ?? link)?.rough ?? style.rough}
            options={[{ value: false, label: 'Limpio' }, { value: true, label: 'A mano' }]}
            onChange={(rough) => applyStyle({ rough })} />
        )}
        {types.has('link') && (
          <Segmented label="Recorrido" value={link?.route ?? style.route}
            options={[
              { value: 'elbow', label: 'Con codos', content: <CornerDownRight size={18} /> },
              { value: 'straight', label: 'Recto', content: <MoveUpRight size={18} /> },
            ]}
            onChange={(route) => applyStyle({ route })} />
        )}
        {(written || !picked.length) && !types.has('draw') && (
          <Segmented label="Texto" value={written && 'fontSize' in written ? written.fontSize : style.fontSize}
            options={[
              { value: 14, label: 'S' }, { value: 18, label: 'M' }, { value: 26, label: 'L' }, { value: 38, label: 'XL' },
            ]}
            onChange={(fontSize) => applyStyle({ fontSize })} />
        )}
        {picked.filter((e) => e.type !== 'link').length > 1 && (
          <fieldset>
            <legend className="mb-2 text-sm text-muted">Alinear</legend>
            <div className="-mx-1 flex justify-between">
              {ALIGN.map(({ to, label, icon: Icon }) => (
                <IconButton key={to} label={label} className="!size-9" onClick={() => align(to)}><Icon size={18} /></IconButton>
              ))}
            </div>
          </fieldset>
        )}
        {picked.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm text-muted">Acciones</legend>
            <div className="-mx-1 flex flex-wrap">
              <IconButton label="Enviar atrás" className="!size-10" onClick={() => reorder('back')}><SendToBack size={18} /></IconButton>
              <IconButton label="Traer al frente" className="!size-10" onClick={() => reorder('front')}><BringToFront size={18} /></IconButton>
              <IconButton label="Duplicar" className="!size-10" onClick={duplicate}><Copy size={18} /></IconButton>
              {picked.some((e) => e.groupId)
                ? <IconButton label="Desagrupar" className="!size-10" onClick={ungroup}><Ungroup size={18} /></IconButton>
                : picked.length > 1 && <IconButton label="Agrupar" className="!size-10" onClick={group}><Group size={18} /></IconButton>}
              <IconButton label="Borrar" className="!size-10" onClick={() => remove()}><Trash2 size={18} /></IconButton>
            </div>
          </fieldset>
        )}
      </aside>
    </div>
  )
}
