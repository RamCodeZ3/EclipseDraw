import { useState } from 'react'
import BottomControls from './components/BottomControls'
import Canvas from './components/Canvas'
import ContextMenu from './components/ContextMenu'
import EmptyState from './components/EmptyState'
import ExportDialog from './components/ExportDialog'
import Header, { type DialogName } from './components/Header'
import HelpDialog from './components/HelpDialog'
import Library from './components/Library'
import Notice from './components/Notice'
import Properties from './components/Properties'
import Toolbar from './components/Toolbar'
import { useShortcuts } from './hooks/useShortcuts'
import { useEditor } from './store/editor.store'

export default function App() {
  const [dialog, setDialog] = useState<DialogName | null>(null)
  const busy = useEditor((s) => s.busy)
  useShortcuts(setDialog)
  const close = () => setDialog(null)

  return (
    <main className="relative h-full overflow-hidden">
      <Canvas />
      {/* Mientras se dibuja, los paneles se apagan como en un eclipse. */}
      <div className={`pointer-events-none absolute inset-0 transition-opacity duration-300
        ${busy ? 'opacity-20' : ''}`}>
        <Panels openDialog={setDialog} />
      </div>
      <Notice />
      <ContextMenu />
      {dialog === 'export' && <ExportDialog onClose={close} />}
      {dialog === 'help' && <HelpDialog onClose={close} />}
    </main>
  )
}

function Panels({ openDialog }: { openDialog: (d: DialogName) => void }) {
  return (
    <>
      <EmptyState />
      <BottomControls />
      <Toolbar />
      <Properties />
      <Library />
      <Header openDialog={openDialog} />
    </>
  )
}
