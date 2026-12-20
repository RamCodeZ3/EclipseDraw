import type { ButtonHTMLAttributes } from 'react'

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
