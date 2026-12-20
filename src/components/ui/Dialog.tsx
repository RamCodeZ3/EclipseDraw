import { type ReactNode, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { panel } from './panel'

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
        // Checked by position: the scrollbar is part of the dialog too.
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
          <IconButton label="Close" onClick={onClose}><X size={20} /></IconButton>
        </div>
        {children}
      </div>
    </dialog>
  )
}
