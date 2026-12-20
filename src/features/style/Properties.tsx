import { useState } from 'react'
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignStartHorizontal,
  AlignStartVertical, BringToFront, Copy, CornerDownRight, Group, Lock, type LucideIcon, MoveUpRight, Palette, Plus,
  SendToBack, Trash2, Ungroup, X,
} from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { panel } from '@/components/ui/panel'
import { Segmented } from '@/components/ui/Segmented'
import { guessRelation } from '@/features/database/edit'
import { isRelation, isTable, schemaOf } from '@/features/database/schema'
import { isIcon } from '@/features/shapes/catalog'
import { type AlignTo, useEditor } from '@/store/editor.store'
import type { Color, Element, Tool } from '@/types'
import ColorPicker from './ColorPicker'
import { FILLS, resolveColor, STROKES } from './palette'

const ALIGN: { to: AlignTo; label: string; icon: LucideIcon }[] = [
  { to: 'left', label: 'Align left', icon: AlignStartVertical },
  { to: 'centerX', label: 'Center horizontally', icon: AlignCenterVertical },
  { to: 'right', label: 'Align right', icon: AlignEndVertical },
  { to: 'top', label: 'Align top', icon: AlignStartHorizontal },
  { to: 'centerY', label: 'Center vertically', icon: AlignCenterHorizontal },
  { to: 'bottom', label: 'Align bottom', icon: AlignEndHorizontal },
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
  const myColors = useEditor((s) => s.myColors)
  const saveColor = useEditor((s) => s.saveColor)
  const [picking, setPicking] = useState(false)
  const all = [...colors, ...myColors.map((color) => ({ color, label: color }))]
  const unsaved = value.startsWith('#') && !myColors.includes(value)
  const ring = 'outline-2 outline-offset-2 outline-text'
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm text-muted">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {all.map((c) => (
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
        <button
          type="button"
          aria-label={`${label}: ${picking ? 'close picker' : 'other color'}`}
          aria-expanded={picking}
          title={picking ? 'Close picker' : 'Other color'}
          onClick={() => setPicking(!picking)}
          className={`flex size-7 items-center justify-center rounded-full border border-dashed border-muted ${unsaved ? ring : ''}`}
        >
          {picking ? <X size={14} /> : <Plus size={14} />}
        </button>
      </div>
      {picking && (
        <ColorPicker label={label} value={value === 'none' ? '#ffd21f' : resolveColor(value, theme)}
          onPick={onChange}
          onSave={(hex) => {
            saveColor(hex)
            onChange(hex)
            setPicking(false)
          }} />
      )}
    </fieldset>
  )
}

const bar = (height: number) => <span className="w-6 rounded bg-current" style={{ height }} />

export default function Properties() {
  const selection = useEditor((s) => s.selection)
  const elements = useEditor((s) => s.elements)
  const tool = useEditor((s) => s.tool)
  const style = useEditor((s) => s.style)
  const { change, editSchema, setLocked, applyStyle, remove, duplicate, reorder, group, ungroup, align } = useEditor.getState()
  const [openOnPhone, setOpenOnPhone] = useState(false)

  const picked = elements.filter((e) => selection.includes(e.id))
  const toolType = TOOL_TYPE[tool]
  if (!picked.length && !toolType) return null

  const locked = picked.length > 0 && picked.every((e) => e.locked)
  const noFill = picked.length > 0 && picked.every((e) => e.type !== 'shape' || isIcon(e.kind))
  const types = new Set(picked.length ? picked.map((e) => e.type) : [toolType])
  const first = picked[0]
  const shape = picked.find((e) => e.type === 'shape')
  const link = picked.find((e) => e.type === 'link')
  const written = picked.find((e) => e.type !== 'draw')
  const icon = picked.find((e) => e.type === 'shape' && isIcon(e.kind))
  const schema = schemaOf(elements, selection)
  const relation = picked.length === 1 && isRelation(picked[0]) ? picked[0] : undefined
  const setRelation = (kind: string) => {
    if (!relation) return
    const column = (table?: string, id?: string) => {
      const t = elements.find((e) => e.id === table)
      return isTable(t) ? t.columns?.find((c) => c.id === id) : undefined
    }
    const guess = guessRelation(column(relation.startId, relation.startField), column(relation.endId, relation.endField))
    const core = kind === 'N' ? '<>' : kind === '1' ? guess.replace('-', '<') : '-'
    const rel = relation.rel.replace(/<>|<|>|-/, core)
    change((els) => els.map((e) => (e.id === relation.id ? { ...relation, rel } : e)))
  }
  const sketchable = types.has('link') || (types.has('shape') && !noFill)

  if (locked) {
    return (
      <aside aria-label="Properties"
        className={`${panel} absolute top-[84px] right-4 flex w-60 flex-col gap-3 rounded-2xl p-4`}>
        <p className="flex items-center gap-2"><Lock size={18} aria-hidden /> Locked</p>
        <button type="button" onClick={() => setLocked(false)}
          className="h-10 rounded-[10px] bg-hover font-medium hover:bg-line">
          Unlock
        </button>
      </aside>
    )
  }

  return (
    <div className="pointer-events-none absolute top-[84px] right-4 flex flex-col items-end gap-2">
      <div className={`${panel} pointer-events-auto rounded-2xl p-1 md:hidden`}>
        <IconButton label={openOnPhone ? 'Close style' : 'Open style'} aria-expanded={openOnPhone}
          active={openOnPhone} onClick={() => setOpenOnPhone(!openOnPhone)}>
          {openOnPhone ? <X size={20} /> : <Palette size={20} />}
        </IconButton>
      </div>
      <aside aria-label="Properties"
        className={`${panel} pointer-events-auto flex max-h-[calc(100dvh-180px)] w-60 scroll flex-col gap-4 rounded-2xl py-4 pr-1.5 pl-4
          ${openOnPhone ? '' : 'max-md:hidden'}`}>
        {schema && (
          <button type="button" onClick={() => editSchema(schema)}
            className="h-10 shrink-0 rounded-[10px] bg-hover font-medium hover:bg-line">Edit as code</button>
        )}
        {types.has('shape') && !noFill && (
          <Swatches label="Fill" colors={FILLS} value={shape?.fill ?? style.fill}
            onChange={(fill) => applyStyle({ fill })} />
        )}
        <Swatches label={noFill && !types.has('draw') || types.size === 1 && types.has('text') ? 'Color' : 'Border'} colors={STROKES}
          value={first?.stroke ?? style.stroke} onChange={(stroke) => applyStyle({ stroke })} />
        {(types.has('shape') || types.has('link') || types.has('draw')) && (
          <Segmented label="Width" value={first?.strokeWidth ?? style.strokeWidth}
            options={[
              { value: 1, label: 'Thin', content: bar(1) },
              { value: 2, label: 'Medium', content: bar(3) },
              { value: 4, label: 'Thick', content: bar(6) },
            ]}
            onChange={(strokeWidth) => applyStyle({ strokeWidth })} />
        )}
        {sketchable && (
          <Segmented label="Stroke" value={(shape ?? link)?.rough ?? style.rough}
            options={[{ value: false, label: 'Clean' }, { value: true, label: 'Hand-drawn' }]}
            onChange={(rough) => applyStyle({ rough })} />
        )}
        {relation && (
          <Segmented label="Relation" value={relation.rel.replace(/\?/g, '').replace('<>', 'N').replace(/[<>]/, '1')}
            options={[{ value: '-', label: '1 a 1' }, { value: '1', label: '1 a N' }, { value: 'N', label: 'N a N' }]}
            onChange={setRelation} />
        )}
        {types.has('link') && !picked.every(isRelation) && (
          <Segmented label="Path" value={link?.route ?? style.route}
            options={[
              { value: 'elbow', label: 'Elbow', content: <CornerDownRight size={18} /> },
              { value: 'straight', label: 'Straight', content: <MoveUpRight size={18} /> },
            ]}
            onChange={(route) => applyStyle({ route })} />
        )}
        {icon?.type === 'shape' && (
          <Segmented label="Icon name" value={!icon.bare}
            options={[{ value: true, label: 'With text' }, { value: false, label: 'No text' }]}
            onChange={(iconText) => applyStyle({ iconText })} />
        )}
        {(written || !picked.length) && !types.has('draw') && (
          <Segmented label="Text" value={written && 'fontSize' in written ? written.fontSize : style.fontSize}
            options={[
              { value: 14, label: 'S' }, { value: 18, label: 'M' }, { value: 26, label: 'L' }, { value: 38, label: 'XL' },
            ]}
            onChange={(fontSize) => applyStyle({ fontSize })} />
        )}
        {picked.filter((e) => e.type !== 'link').length > 1 && (
          <fieldset>
            <legend className="mb-2 text-sm text-muted">Align</legend>
            <div className="-mx-1 flex justify-between">
              {ALIGN.map(({ to, label, icon: Icon }) => (
                <IconButton key={to} label={label} className="!size-9" onClick={() => align(to)}><Icon size={18} /></IconButton>
              ))}
            </div>
          </fieldset>
        )}
        {picked.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-sm text-muted">Actions</legend>
            <div className="-mx-1 flex flex-wrap">
              <IconButton label="Send to back" className="!size-10" onClick={() => reorder('back')}><SendToBack size={18} /></IconButton>
              <IconButton label="Bring to front" className="!size-10" onClick={() => reorder('front')}><BringToFront size={18} /></IconButton>
              <IconButton label="Duplicate" className="!size-10" onClick={duplicate}><Copy size={18} /></IconButton>
              {picked.some((e) => e.groupId)
                ? <IconButton label="Ungroup" className="!size-10" onClick={ungroup}><Ungroup size={18} /></IconButton>
                : picked.length > 1 && <IconButton label="Group" className="!size-10" onClick={group}><Group size={18} /></IconButton>}
              <IconButton label="Lock" className="!size-10" onClick={() => setLocked(true)}><Lock size={18} /></IconButton>
              <IconButton label="Delete" className="!size-10" onClick={() => remove()}><Trash2 size={18} /></IconButton>
            </div>
          </fieldset>
        )}
      </aside>
    </div>
  )
}
