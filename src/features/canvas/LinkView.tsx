import { memo, useId } from 'react'
import { resolveColor } from '@/features/style/palette'
import { LINE_HEIGHT, measure } from '@/lib/text'
import type { LinkElement } from '@/types'
import { Lines } from './Lines'
import { Stroke } from './Stroke'
import type { ViewProps } from './viewProps'

type LinkViewProps = ViewProps<LinkElement> & { path: string; head: string; midX: number; midY: number }

export const LinkView = memo(function LinkView({ el, theme, hideText, path, head, midX, midY }: LinkViewProps) {
  const maskId = `cut${useId().replace(/\W/g, '')}`
  const stroke = resolveColor(el.stroke, theme)
  const lines = el.text && !hideText ? el.text.split('\n') : []
  const w = Math.max(0, ...lines.map((l) => measure(l, el.fontSize))) + 12
  const h = lines.length * el.fontSize * LINE_HEIGHT + 4
  return (
    <g>
      {lines.length > 0 && (
        // The line is cut under its label, also when exporting without background.
        <mask id={maskId} maskUnits="userSpaceOnUse" x={-1e6} y={-1e6} width={2e6} height={2e6}>
          <rect x={-1e6} y={-1e6} width={2e6} height={2e6} fill="#fff" />
          <rect x={midX - w / 2} y={midY - h / 2} width={w} height={h} fill="#000" />
        </mask>
      )}
      <g mask={lines.length ? `url(#${maskId})` : undefined}>
        <Stroke d={path} stroke={stroke} strokeWidth={el.strokeWidth} rough={el.rough} seed={el.seed} />
        {head && (
          <Stroke d={head} stroke={stroke} strokeWidth={el.strokeWidth} rough={el.rough} seed={el.seed + 1} />
        )}
      </g>
      {lines.length > 0 && (
        <Lines lines={lines} x={midX} top={midY - h / 2 + 2} fontSize={el.fontSize}
          color={resolveColor('ink', theme)} anchor="middle" />
      )}
    </g>
  )
})
