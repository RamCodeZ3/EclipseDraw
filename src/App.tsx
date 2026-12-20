import { useState } from 'react'
import BottomControls from '@/components/layout/BottomControls'
import EmptyState from '@/components/layout/EmptyState'
import Header, { type DialogName } from '@/components/layout/Header'
import HelpDialog from '@/components/layout/HelpDialog'
import Notice from '@/components/layout/Notice'
import Toolbar from '@/components/layout/Toolbar'
import Canvas from '@/features/canvas/Canvas'
import ContextMenu from '@/features/canvas/ContextMenu'
import SchemaPanel from '@/features/database/SchemaPanel'
import ExportDialog from '@/features/files/ExportDialog'
import Library from '@/features/shapes/Library'
import Properties from '@/features/style/Properties'
import { useShortcuts } from '@/hooks/useShortcuts'
import { useEditor } from '@/store/editor.store'

export default function App() {
  const [dialog, setDialog] = useState<DialogName | null>(null)
  const busy = useEditor((s) => s.busy)
  useShortcuts(setDialog)
  const close = () => setDialog(null)

  return (
    <main className="relative h-full overflow-hidden">
      <Canvas />
      {/* Panels dim while drawing, like an eclipse. */}
      <div className={`pointer-events-none absolute inset-0 select-none transition-opacity duration-300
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
  const designing = useEditor((s) => s.schemaEditor !== null && s.elements.some((e) => e.id === s.schemaEditor))
  return (
    <>
      <EmptyState />
      <BottomControls />
      <Toolbar />
      <Properties />
      {designing ? <SchemaPanel /> : <Library />}
      <Header openDialog={openDialog} />
    </>
  )
}
