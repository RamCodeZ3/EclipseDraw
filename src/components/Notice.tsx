import { useEffect } from 'react'
import { useEditor } from '../store/editor.store'

export default function Notice() {
  const notice = useEditor((s) => s.notice)
  const set = useEditor((s) => s.set)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => set({ notice: null }), 5000)
    return () => clearTimeout(timer)
  }, [notice, set])
  return (
    <div role="status" className="pointer-events-none absolute inset-x-4 top-20 flex justify-center">
      {notice && <p className="rounded-xl bg-text px-4 py-2.5 text-canvas">{notice}</p>}
    </div>
  )
}
