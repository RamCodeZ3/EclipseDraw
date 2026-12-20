import { useId } from 'react'

const PENCIL = 'M-7-62a3 3 0 0 1 3-3H4a3 3 0 0 1 3 3V-12L0 5L-7-12Z'

export default function Logo({ size = 32 }: { size?: number }) {
  const mask = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="EclipseDraw" className="shrink-0">
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96">
        <path fill="#fff" d="M0 0h96v96H0z" />
        <path transform="translate(32 64) rotate(45)" d={PENCIL} stroke="#000" strokeWidth="9" strokeLinejoin="round" />
      </mask>
      <circle cx="46" cy="50" r="38" className="fill-sun" mask={`url(#${mask})`} />
      <path transform="translate(32 64) rotate(45)" d={PENCIL} className="fill-text" />
    </svg>
  )
}
