import {
  Circle, Diamond, Eraser, Hand, Minus, MousePointer2, MoveRight, Pencil, Square, Type,
  type LucideIcon,
} from 'lucide-react'
import type { Tool } from '../types'

/** `main` marca las que caben en el teléfono; el resto va en "Más". */
export const TOOLS: { tool: Tool; label: string; icon: LucideIcon; letter: string; main?: boolean }[] = [
  { tool: 'select', label: 'Seleccionar', icon: MousePointer2, letter: 'v', main: true },
  { tool: 'hand', label: 'Mover lienzo', icon: Hand, letter: 'h' },
  { tool: 'rect', label: 'Cuadro', icon: Square, letter: 'r', main: true },
  { tool: 'ellipse', label: 'Elipse', icon: Circle, letter: 'o' },
  { tool: 'diamond', label: 'Rombo', icon: Diamond, letter: 'd' },
  { tool: 'arrow', label: 'Flecha', icon: MoveRight, letter: 'a', main: true },
  { tool: 'line', label: 'Línea', icon: Minus, letter: 'l' },
  { tool: 'pen', label: 'Lápiz', icon: Pencil, letter: 'p', main: true },
  { tool: 'text', label: 'Texto', icon: Type, letter: 't', main: true },
  { tool: 'eraser', label: 'Borrador', icon: Eraser, letter: 'e' },
]
