import type { Color, ThemeName } from '../types'

type Palette = Record<'ink' | 'paper' | 'soft' | 'bright' | 'sun' | 'amber' | 'muted', string>

const PALETTES: Record<ThemeName, Palette> = {
  eclipse: {
    ink: '#ffffff', paper: '#29292d', soft: '#45454b', bright: '#ffffff',
    sun: '#ffd21f', amber: '#e59a00', muted: '#a3a3aa',
  },
  dia: {
    ink: '#111113', paper: '#ffffff', soft: '#e9e9e5', bright: '#fff0a8',
    sun: '#ffd21f', amber: '#e59a00', muted: '#77777e',
  },
}

export const CANVAS_COLOR: Record<ThemeName, string> = { eclipse: '#1e1e21', dia: '#ffffff' }

export const FILLS: { color: Color; label: string }[] = [
  { color: 'none', label: 'Sin relleno' },
  { color: 'paper', label: 'Papel' },
  { color: 'soft', label: 'Gris' },
  { color: 'bright', label: 'Claro' },
  { color: 'sun', label: 'Amarillo' },
]

export const STROKES: { color: Color; label: string }[] = [
  { color: 'ink', label: 'Principal' },
  { color: 'muted', label: 'Gris' },
  { color: 'sun', label: 'Amarillo' },
  { color: 'amber', label: 'Ámbar' },
]

const HEX = /^#[0-9a-f]{6}$/i

export function isColor(value: unknown): value is Color {
  return typeof value === 'string' && (value === 'none' || value in PALETTES.dia || HEX.test(value))
}

export function resolveColor(color: Color, theme: ThemeName): string {
  return PALETTES[theme][color as keyof Palette] ?? color
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Negro o blanco, el que mejor se lea sobre el relleno. */
export function textOn(fill: Color, theme: ThemeName): string {
  const hex = resolveColor(fill, theme)
  if (!HEX.test(hex)) return PALETTES[theme].ink
  return luminance(hex) > 0.18 ? '#111113' : '#ffffff'
}

/** Color de las líneas interiores: el del borde, salvo que se pierda en el relleno. */
export function detailOn(fill: Color, stroke: Color, theme: ThemeName): string {
  const [a, b] = [resolveColor(fill, theme), resolveColor(stroke, theme)]
  if (!HEX.test(a) || !HEX.test(b)) return b
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05) < 1.8 ? textOn(fill, theme) : b
}

export type Hsv = { h: number; s: number; v: number }

export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const v = Math.max(r, g, b)
  const d = v - Math.min(r, g, b)
  let h = 0
  if (d) {
    if (v === r) h = ((g - b) / d + 6) % 6
    else if (v === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
  }
  return { h: h * 60, s: v ? d / v : 0, v }
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6
    const c = v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
    return Math.round(c * 255).toString(16).padStart(2, '0')
  }
  return `#${channel(5)}${channel(3)}${channel(1)}`
}
