import {
  Circle, Diamond, Eraser, Hand, Minus, MousePointer2, MoveRight, Pencil, Square, Type,
  type LucideIcon,
} from 'lucide-react'
import type { Tool } from '../types'

/** `main` marks the ones that fit on a phone; the rest go under "More". */
export const TOOLS: { tool: Tool; label: string; icon: LucideIcon; letter: string; main?: boolean }[] = [
  { tool: 'select', label: 'Select', icon: MousePointer2, letter: 'v', main: true },
  { tool: 'hand', label: 'Hand', icon: Hand, letter: 'h' },
  { tool: 'rect', label: 'Rectangle', icon: Square, letter: 'r', main: true },
  { tool: 'ellipse', label: 'Ellipse', icon: Circle, letter: 'o' },
  { tool: 'diamond', label: 'Diamond', icon: Diamond, letter: 'd' },
  { tool: 'arrow', label: 'Arrow', icon: MoveRight, letter: 'a', main: true },
  { tool: 'line', label: 'Line', icon: Minus, letter: 'l' },
  { tool: 'pen', label: 'Pen', icon: Pencil, letter: 'p', main: true },
  { tool: 'text', label: 'Text', icon: Type, letter: 't', main: true },
  { tool: 'eraser', label: 'Eraser', icon: Eraser, letter: 'e' },
]
