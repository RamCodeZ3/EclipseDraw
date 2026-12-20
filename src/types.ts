import type { ColumnSpec } from '@/features/database/dbml'
import type { IconKind } from '@/features/shapes/icons'

export type Point = { x: number; y: number }
export type Box = { x: number; y: number; w: number; h: number }

export type ShapeKind =
  | 'rect' | 'ellipse' | 'diamond' | 'note' | 'triangle' | 'hexagon' | 'zone'
  | 'terminator' | 'inout' | 'document' | 'subprocess' | 'manual' | 'delay' | 'connector'
  | 'server' | 'database' | 'queue' | 'cloud' | 'user' | 'browser' | 'entity' | 'class'
  | 'button' | 'input' | 'select' | 'checkbox' | 'toggle' | 'navbar' | 'sidebar' | 'card'
  | 'modal' | 'tabs' | 'grid' | 'list' | 'image' | 'chart'
  | 'phone' | 'tablet' | 'desktop' | 'tabbar'
  | 'schema' | 'dbtable'
  | IconKind

export type Tool =
  | 'select' | 'hand' | 'rect' | 'ellipse' | 'diamond'
  | 'arrow' | 'line' | 'pen' | 'text' | 'eraser'

export type ThemeName = 'dark' | 'light'

/**
 * A color is a hex value or a palette name. Names change with the theme, so a
 * drawing made in dark mode reads just as well in light mode.
 */
export type Color = string

export type Style = {
  stroke: Color
  fill: Color
  strokeWidth: number
  rough: boolean
  fontSize: number
  route: 'straight' | 'elbow'
  /** Whether icons carry their name below. */
  iconText: boolean
}

type Base = {
  id: string
  stroke: Color
  strokeWidth: number
  rough: boolean
  seed: number
  groupId?: string
  /** Locked: can be selected and copied, but not changed. */
  locked?: boolean
}

/** Column of a database table. */
export type Column = ColumnSpec & { id: string }

export type ShapeElement = Base & Box & {
  type: 'shape'
  kind: ShapeKind
  fill: Color
  text: string
  fontSize: number
  /** Icon without its text, which is kept in case it is shown again. */
  bare?: boolean
  /** Table (`dbtable`): its columns and the frame it belongs to. */
  columns?: Column[]
  schemaId?: string
  /** Frame (`schema`): the code as it was written, comments included. */
  code?: string
  /** Parts of the code that are kept but not drawn. */
  extras?: string
}

export type LinkElement = Base & {
  type: 'link'
  start: Point
  end: Point
  /** Shape each end is attached to. */
  startId?: string
  endId?: string
  arrow: boolean
  /** Relation between columns: DBML operator and the column at each end. */
  rel?: string
  startField?: string
  endField?: string
  extras?: string
  route: 'straight' | 'elbow'
  text: string
  fontSize: number
}

export type DrawElement = Base & { type: 'draw'; points: Point[] }

export type TextElement = Base & Box & { type: 'text'; text: string; fontSize: number }

export type Element = ShapeElement | LinkElement | DrawElement | TextElement

export type View = { x: number; y: number; zoom: number }
