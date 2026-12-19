export type Point = { x: number; y: number }
export type Box = { x: number; y: number; w: number; h: number }

export type ShapeKind =
  | 'rect' | 'ellipse' | 'diamond' | 'note'
  | 'server' | 'database' | 'queue' | 'cloud' | 'user' | 'browser'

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
}

type Base = {
  id: string
  stroke: Color
  strokeWidth: number
  rough: boolean
  seed: number
  groupId?: string
}

export type ShapeElement = Base & Box & {
  type: 'shape'
  kind: ShapeKind
  fill: Color
  text: string
  fontSize: number
}

export type LinkElement = Base & {
  type: 'link'
  start: Point
  end: Point
  /** Forma a la que está unido cada extremo. */
  startId?: string
  endId?: string
  arrow: boolean
  route: 'straight' | 'elbow'
  text: string
  fontSize: number
}

export type DrawElement = Base & { type: 'draw'; points: Point[] }

export type TextElement = Base & Box & { type: 'text'; text: string; fontSize: number }

export type Element = ShapeElement | LinkElement | DrawElement | TextElement

export type View = { x: number; y: number; zoom: number }
