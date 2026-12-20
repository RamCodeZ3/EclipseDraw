import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, ChevronRight, ClipboardPaste, Code, Copy, CopyPlus, FileCode,
  FileImage, Layers, Lock, LockOpen, Rows3, Scissors, Table2, Trash2, type LucideIcon,
} from 'lucide-react'
import { copyImage, copySelection, cutSelection, pasteFromMenu } from '../lib/clipboard'
import { isTable, schemaOf } from '../lib/schema'
import { newColumnIn, newTableIn } from '../lib/tableActions'
import { useEditor } from '../store/editor.store'
import { panel } from './ui'

const EDGE = 8

export default function ContextMenu() {
  const menu = useEditor((s) => s.menu)
  // La clave reinicia el menú si se abre de nuevo en otro sitio.
  return menu && <Menu key={`${menu.x},${menu.y}`} x={menu.x} y={menu.y} />
}

function Menu({ x, y }: { x: number; y: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [layers, setLayers] = useState(false)
  const [place, setPlace] = useState({ left: x, top: y })
  const { view, elements, selection, set, duplicate, remove, reorder, setLocked, editSchema } = useEditor.getState()
  const picked = elements.filter((e) => selection.includes(e.id))
  const schema = schemaOf(elements, selection)
  const some = picked.length > 0
  const locked = some && picked.every((e) => e.locked)

  // Siempre entero dentro de la pantalla.
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    setPlace({
      left: Math.max(EDGE, Math.min(x, window.innerWidth - node.offsetWidth - EDGE)),
      top: Math.max(EDGE, Math.min(y, window.innerHeight - node.offsetHeight - EDGE)),
    })
  }, [x, y, layers])

  useEffect(() => {
    ref.current?.focus()
    const close = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) set({ menu: null })
    }
    const leave = () => set({ menu: null })
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('wheel', close, true)
    window.addEventListener('resize', leave)
    window.addEventListener('blur', leave)
    return () => {
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('wheel', close, true)
      window.removeEventListener('resize', leave)
      window.removeEventListener('blur', leave)
    }
  }, [set])

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault()
      set({ menu: null })
      return
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const items = [...ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
    const now = items.indexOf(document.activeElement as HTMLButtonElement)
    items[now < 0 ? (step > 0 ? 0 : items.length - 1) : (now + step + items.length) % items.length]?.focus()
  }

  const run = (action: () => void) => () => {
    set({ menu: null })
    action()
  }
  const world = { x: (x - view.x) / view.zoom, y: (y - view.y) / view.zoom }

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Acciones"
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`${panel} fixed max-h-[calc(100dvh-16px)] w-72 overflow-auto rounded-2xl p-1.5 shadow-xl shadow-black/25 outline-none`}
      style={place}
    >
      {schema && (
        <>
          <Item icon={Code} label="Editar con código" disabled={locked} onClick={run(() => editSchema(schema))} />
          {isTable(picked[0]) && picked.length === 1 && (
            <Item icon={Rows3} label="Añadir columna" disabled={locked} onClick={run(() => newColumnIn(picked[0].id))} />
          )}
          <Item icon={Table2} label="Añadir tabla" disabled={locked} onClick={run(() => newTableIn(schema))} />
          <Line />
        </>
      )}
      {some && (
        <>
          <Item icon={Scissors} label="Cortar" keys="Ctrl X" disabled={locked} onClick={run(cutSelection)} />
          <Item icon={Copy} label="Copiar" keys="Ctrl C" onClick={run(copySelection)} />
        </>
      )}
      <Item icon={ClipboardPaste} label="Pegar" keys="Ctrl V" onClick={run(() => void pasteFromMenu(world))} />
      <Line />
      <Item icon={FileImage} label={some ? 'Copiar como PNG' : 'Copiar todo como PNG'} keys="Mayús Alt C"
        disabled={!elements.length} onClick={run(() => void copyImage('png'))} />
      <Item icon={FileCode} label={some ? 'Copiar como SVG' : 'Copiar todo como SVG'}
        disabled={!elements.length} onClick={run(() => void copyImage('svg'))} />
      {some && (
        <>
          <Line />
          <Item icon={Layers} label="Capas" disabled={locked} expanded={layers} onClick={() => setLayers(!layers)}>
            <ChevronRight size={16} aria-hidden className={`transition-transform ${layers ? 'rotate-90' : ''}`} />
          </Item>
          {layers && (
            <div role="group" aria-label="Capas" className="ml-4">
              <Item icon={ArrowUpToLine} label="Traer al frente" onClick={run(() => reorder('front'))} />
              <Item icon={ArrowUp} label="Subir una capa" onClick={run(() => reorder('forward'))} />
              <Item icon={ArrowDown} label="Bajar una capa" onClick={run(() => reorder('backward'))} />
              <Item icon={ArrowDownToLine} label="Enviar al fondo" onClick={run(() => reorder('back'))} />
            </div>
          )}
          <Line />
          <Item icon={CopyPlus} label="Duplicar" keys="Ctrl D" onClick={run(duplicate)} />
          <Item icon={locked ? LockOpen : Lock} label={locked ? 'Desbloquear' : 'Bloquear'} keys="Ctrl Mayús L"
            onClick={run(() => setLocked(!locked))} />
          <Line />
          <Item icon={Trash2} label="Borrar" keys="Supr" danger disabled={locked} onClick={run(() => remove())} />
        </>
      )}
    </div>
  )
}

const Line = () => <div role="separator" className="mx-2 my-1 h-px bg-line" />

function Item({ icon: Icon, label, keys, danger, disabled, expanded, onClick, children }: {
  icon: LucideIcon
  label: string
  keys?: string
  danger?: boolean
  disabled?: boolean
  expanded?: boolean
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <button type="button" role="menuitem" disabled={disabled} aria-expanded={expanded} onClick={onClick}
      className={`flex h-10 w-full items-center gap-3 rounded-[10px] px-3 text-left transition-colors
        enabled:hover:bg-hover disabled:opacity-35 ${danger ? 'text-danger' : ''}`}>
      <Icon size={17} aria-hidden className="shrink-0" />
      <span className="flex-1 whitespace-nowrap">{label}</span>
      {keys && <span className="text-[13px] whitespace-nowrap text-muted max-md:hidden">{keys}</span>}
      {children}
    </button>
  )
}
