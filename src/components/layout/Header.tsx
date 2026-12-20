import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  Download, FolderOpen, Keyboard, type LucideIcon, Maximize, Menu, Minimize, Save, SaveAll, Trash2,
} from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import Logo from '@/components/ui/Logo'
import { panel } from '@/components/ui/panel'
import { clearCanvas, pickFile, saveFile, toggleFullscreen } from '@/features/files/actions'
import { useEditor } from '@/store/editor.store'

export type DialogName = 'export' | 'help'

function onFullscreenChange(callback: () => void) {
  document.addEventListener('fullscreenchange', callback)
  return () => document.removeEventListener('fullscreenchange', callback)
}

export default function Header({ openDialog }: { openDialog: (d: DialogName) => void }) {
  const name = useEditor((s) => s.name)
  const theme = useEditor((s) => s.theme)
  const empty = useEditor((s) => s.elements.length === 0)
  const set = useEditor((s) => s.set)
  const fullscreen = useSyncExternalStore(onFullscreenChange, () => document.fullscreenElement !== null)
  const [menu, setMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menuRef.current?.contains(e.target as Node)) setMenu(false)
    }
    window.addEventListener('pointerdown', close, true)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('pointerdown', close, true)
      window.removeEventListener('keydown', close)
    }
  }, [menu])

  const items: { label: string; icon: LucideIcon; run: () => void; keys?: string; disabled?: boolean }[] = [
    { label: 'Open file', icon: FolderOpen, run: () => void pickFile(), keys: 'Ctrl O' },
    { label: 'Save file', icon: Save, run: () => void saveFile(), keys: 'Ctrl S', disabled: empty },
    { label: 'Save as', icon: SaveAll, run: () => void saveFile(true), keys: 'Ctrl Shift S', disabled: empty },
    { label: 'Keyboard shortcuts', icon: Keyboard, run: () => openDialog('help'), keys: '?' },
    { label: 'Clear canvas', icon: Trash2, run: clearCanvas, disabled: empty },
  ]

  return (
    <>
      <header className={`${panel} absolute top-4 left-4 flex h-14 max-w-[calc(100vw-152px)] items-center gap-2 rounded-2xl pr-1.5 pl-3`}>
        <Logo size={34} />
        <input
          aria-label="Drawing name"
          value={name}
          maxLength={120}
          onChange={(e) => set({ name: e.target.value })}
          onBlur={() => !name.trim() && set({ name: 'Untitled' })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="field-sizing-content h-9 max-w-72 min-w-16 truncate rounded-lg bg-transparent px-2 text-[17px] font-semibold outline-none hover:bg-hover focus:bg-hover"
        />
        <div ref={menuRef}>
          <IconButton label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Menu size={20} /></IconButton>
          {menu && (
            <div className={`${panel} absolute top-full left-0 z-10 mt-2 flex w-72 flex-col rounded-2xl p-1.5`}>
              {items.map(({ label, icon: Icon, run, keys, disabled }) => (
                <button key={label} type="button" disabled={disabled}
                  onClick={() => {
                    setMenu(false)
                    run()
                  }}
                  className="flex h-11 items-center gap-3 rounded-[10px] px-3 text-left transition-colors enabled:hover:bg-hover disabled:opacity-35">
                  <Icon size={18} aria-hidden />
                  <span className="flex-1">{label}</span>
                  {keys && <span className="text-sm text-muted max-md:hidden">{keys}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      <div className={`${panel} absolute top-4 right-4 flex h-14 items-center gap-1 rounded-2xl px-1.5`}>
        {document.fullscreenEnabled && (
          <IconButton label={fullscreen ? 'Exit full screen' : 'Full screen'} className="max-md:hidden"
            onClick={() => void toggleFullscreen()}>
            {fullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </IconButton>
        )}
        <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })}>
          {/* The moon slides away and uncovers the sun. */}
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden className="overflow-hidden rounded-full">
            <circle cx="13" cy="13" r="10" className="fill-sun" />
            <circle cx="13" cy="13" r="9.5" className="fill-panel transition-transform duration-500"
              style={{ transform: theme === 'dark' ? 'translate(4px, -2px)' : 'translate(24px, -14px)' }} />
          </svg>
        </IconButton>
        <button type="button" disabled={empty} onClick={() => openDialog('export')} aria-label="Export"
          className="flex h-11 items-center gap-2 rounded-[10px] bg-sun px-4 font-semibold text-coal transition-opacity enabled:hover:opacity-85 disabled:opacity-35 max-md:px-3">
          <Download size={18} aria-hidden />
          <span className="max-md:hidden">Export</span>
        </button>
      </div>
    </>
  )
}
