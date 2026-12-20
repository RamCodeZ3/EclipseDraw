import { Dialog } from '@/components/ui/Dialog'
import { TOOLS } from './tools'

const SHORTCUTS: [string, string][] = [
  ['Write in a shape', 'Double-click or Enter'],
  ['Move the canvas', 'Space and drag'],
  ['Zoom in or out', 'Ctrl and wheel'],
  ['Center drawing', 'Shift 1'],
  ['Save / save as', 'Ctrl S / Ctrl Shift S'],
  ['Undo / redo', 'Ctrl Z / Ctrl Shift Z'],
  ['Copy, cut, paste', 'Ctrl C, X, V'],
  ['Duplicate', 'Ctrl D, or Alt and drag'],
  ['Group / ungroup', 'Ctrl G / Ctrl Shift G'],
  ['Select all', 'Ctrl A'],
  ['Add to the selection', 'Shift and click'],
  ['Move without snapping', 'Ctrl while dragging'],
  ['Nudge', 'Arrow keys (Shift: further)'],
  ['Lock / unlock', 'Ctrl Shift L'],
  ['Copy as PNG', 'Shift Alt C'],
  ['Change a name or type in a table', 'Double-click'],
  ['Go to the next table cell', 'Tab'],
  ['More actions', 'Right-click'],
  ['Delete', 'Del'],
  ['Export', 'Ctrl Shift E'],
]

function Row({ name, keys }: { name: string; keys: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2">
      <dt>{name}</dt>
      <dd className="text-right text-muted">{keys}</dd>
    </div>
  )
}

export default function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Keyboard shortcuts" onClose={onClose} wide>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-[2fr_3fr]">
        <dl>
          {TOOLS.map((t, i) => (
            <Row key={t.tool} name={t.label} keys={`${(i + 1) % 10} or ${t.letter.toUpperCase()}`} />
          ))}
        </dl>
        <dl>{SHORTCUTS.map(([name, keys]) => <Row key={name} name={name} keys={keys} />)}</dl>
      </div>
    </Dialog>
  )
}
