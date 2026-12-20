import { TOOLS } from '../lib/tools'
import { Dialog } from './ui'

const SHORTCUTS: [string, string][] = [
  ['Escribir en una forma', 'Doble clic o Enter'],
  ['Mover el lienzo', 'Espacio y arrastrar'],
  ['Acercar o alejar', 'Ctrl y rueda'],
  ['Centrar dibujo', 'Mayús 1'],
  ['Guardar / guardar como', 'Ctrl S / Ctrl Mayús S'],
  ['Deshacer / rehacer', 'Ctrl Z / Ctrl Mayús Z'],
  ['Copiar, cortar, pegar', 'Ctrl C, X, V'],
  ['Duplicar', 'Ctrl D o Alt y arrastrar'],
  ['Agrupar / desagrupar', 'Ctrl G / Ctrl Mayús G'],
  ['Seleccionar todo', 'Ctrl A'],
  ['Sumar a la selección', 'Mayús y clic'],
  ['Mover sin alinear', 'Ctrl mientras arrastras'],
  ['Mover poco a poco', 'Flechas (Mayús: más)'],
  ['Bloquear / desbloquear', 'Ctrl Mayús L'],
  ['Copiar como PNG', 'Mayús Alt C'],
  ['Cambiar un nombre o tipo de una tabla', 'Doble clic'],
  ['Pasar a la celda siguiente de la tabla', 'Tab'],
  ['Más acciones', 'Clic derecho'],
  ['Borrar', 'Supr'],
  ['Exportar', 'Ctrl Mayús E'],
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
    <Dialog title="Atajos de teclado" onClose={onClose} wide>
      <div className="grid gap-x-8 gap-y-5 md:grid-cols-[2fr_3fr]">
        <dl>
          {TOOLS.map((t, i) => (
            <Row key={t.tool} name={t.label} keys={`${(i + 1) % 10} o ${t.letter.toUpperCase()}`} />
          ))}
        </dl>
        <dl>{SHORTCUTS.map(([name, keys]) => <Row key={name} name={name} keys={keys} />)}</dl>
      </div>
    </Dialog>
  )
}
