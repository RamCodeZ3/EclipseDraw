import type { ReactNode } from 'react'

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
