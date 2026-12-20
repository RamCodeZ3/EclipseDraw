import { X } from 'lucide-react'
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

export const panel = 'pointer-events-auto border border-line bg-panel text-text'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }

export function IconButton({ label, active, className = '', children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`relative flex size-11 shrink-0 items-center justify-center rounded-[10px] transition-colors
        disabled:opacity-35 ${active ? 'bg-sun text-coal' : 'enabled:hover:bg-hover'} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

type Option<T> = { value: T; label: string; content?: ReactNode }

export function Segmented<T extends string | number | boolean>({ label, value, options, onChange, disabled }: {
  disabled?: boolean
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset disabled={disabled} className="transition-opacity disabled:opacity-35">
      <legend className="mb-2 text-sm text-muted">{label}</legend>
      <div className="flex gap-1.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            aria-label={o.label}
            title={o.content ? o.label : undefined}
            onClick={() => onChange(o.value)}
            className={`flex h-10 flex-1 items-center justify-center rounded-[10px] px-2 text-sm font-medium transition-colors
              ${o.value === value ? 'bg-text text-canvas' : 'bg-hover enabled:hover:bg-line'}`}
          >
            {o.content ?? o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function Dialog({ title, onClose, children, wide }: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onPointerDown={(e) => {
        // Por posición: la barra de scroll también es parte del diálogo.
        const box = e.currentTarget.getBoundingClientRect()
        const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
        if (!inside) onClose()
      }}
      className={`${panel} m-auto max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] scroll rounded-2xl p-0
        ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
    >
      <div className="flex flex-col gap-5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">{title}</h2>
          <IconButton label="Cerrar" onClick={onClose}><X size={20} /></IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
