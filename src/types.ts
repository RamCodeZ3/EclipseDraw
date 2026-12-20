import type { ColumnSpec } from './lib/dbml'
import type { IconKind } from './lib/icons'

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

export type ThemeName = 'eclipse' | 'dia'

/**
 * Un color es un hexadecimal o un nombre de la paleta. Los nombres cambian
 * con el tema, así un dibujo hecho en oscuro se lee igual de bien en claro.
 */
export type Color = string

export type Style = {
  stroke: Color
  fill: Color
  strokeWidth: number
  rough: boolean
  fontSize: number
  route: 'straight' | 'elbow'
  /** Si los iconos llevan su nombre debajo. */
  iconText: boolean
}

type Base = {
  id: string
  stroke: Color
  strokeWidth: number
  rough: boolean
  seed: number
  groupId?: string
  /** Bloqueado: se puede elegir y copiar, pero no cambiar. */
  locked?: boolean
}

/** Columna de una tabla de base de datos. */
export type Column = ColumnSpec & { id: string }

export type ShapeElement = Base & Box & {
  type: 'shape'
  kind: ShapeKind
  fill: Color
  text: string
  fontSize: number
  /** Icono sin su texto: el texto se guarda por si vuelve a mostrarse. */
  bare?: boolean
  /** Tabla (`dbtable`): sus columnas y el recuadro al que pertenece. */
  columns?: Column[]
  schemaId?: string
  /** Recuadro (`schema`): el código tal como se escribió, con sus comentarios. */
  code?: string
  /** Partes del código que se conservan pero no se dibujan. */
  extras?: string
}

export type LinkElement = Base & {
  type: 'link'
  start: Point
  end: Point
  /** Forma a la que está unido cada extremo. */
  startId?: string
  endId?: string
  arrow: boolean
  /** Relación entre columnas: operador de DBML y columna de cada extremo. */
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
