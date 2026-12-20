import { FONT, LINE_HEIGHT } from '@/lib/text'

type LinesProps = {
  lines: string[]
  x: number
  top: number
  fontSize: number
  color: string
  anchor: 'start' | 'middle'
}

export function Lines({ lines, x, top, fontSize, color, anchor }: LinesProps) {
  const lh = fontSize * LINE_HEIGHT
  return (
    <text fontFamily={FONT} fontSize={fontSize} fill={color} textAnchor={anchor} xmlSpace="preserve">
      {lines.map((line, i) => (
        <tspan key={i} x={x} y={top + lh * (i + 0.5) + fontSize * 0.34}>{line}</tspan>
      ))}
    </text>
  )
}
