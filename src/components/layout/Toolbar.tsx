import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { panel } from '@/components/ui/panel'
import { useEditor } from '@/store/editor.store'
import { TOOLS } from './tools'

export default function Toolbar() {
  const current = useEditor((s) => s.tool)
  const setTool = useEditor((s) => s.setTool)
  const [more, setMore] = useState(false)

  return (
    <nav
      aria-label="Tools"
      className={`${panel} absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-[18px] p-1.5`}
    >
      {TOOLS.map(({ tool, label, icon: Icon, main }, i) => {
        const key = (i + 1) % 10
        return (
          <IconButton key={tool} label={`${label} (${key})`} active={current === tool} aria-pressed={current === tool}
            className={main ? '' : 'max-md:hidden'} onClick={() => setTool(tool)}>
            <Icon size={20} />
            <span aria-hidden className="absolute right-1 bottom-0.5 text-[11px] leading-none opacity-60 max-md:hidden">
              {key}
            </span>
          </IconButton>
        )
      })}
      <IconButton label="More tools" aria-expanded={more} className="md:hidden"
        active={TOOLS.some((t) => t.tool === current && !t.main)} onClick={() => setMore(!more)}>
        <Ellipsis size={20} />
      </IconButton>
      {more && (
        <div className={`${panel} absolute right-0 bottom-full mb-2 flex gap-1 rounded-[18px] p-1.5 md:hidden`}>
          {TOOLS.filter((t) => !t.main).map(({ tool, label, icon: Icon }) => (
            <IconButton key={tool} label={label} active={current === tool}
              onClick={() => {
                setTool(tool)
                setMore(false)
              }}>
              <Icon size={20} />
            </IconButton>
          ))}
        </div>
      )}
    </nav>
  )
}
