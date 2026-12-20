import { useLayoutEffect, useMemo, useRef, type KeyboardEvent } from 'react'

const TOKENS = /(\/\/.*|\/\*[\s\S]*?(?:\*\/|$))|('''[\s\S]*?(?:'''|$)|'(?:\\.|[^'\n\\])*'?|`[^`]*`?)|\b(Table|Ref|Enum|Project|TableGroup|TablePartial|Records|Note|indexes|as)\b(?=[^\n]*[:{]|\s+\w+\s*[[{])|\[([^\]\n]*)\]|(#[0-9a-f]{3,6}\b)/gi

type Piece = { text: string; kind: string }

function colorize(code: string): Piece[] {
  const pieces: Piece[] = []
  let last = 0
  for (const m of code.matchAll(TOKENS)) {
    if (m.index > last) pieces.push({ text: code.slice(last, m.index), kind: '' })
    const kind = m[1] ? 'text-muted' : m[2] ? 'text-code-string' : m[3] ? 'text-code-word' : 'text-code-mark'
    pieces.push({ text: m[0], kind })
    last = m.index + m[0].length
  }
  pieces.push({ text: code.slice(last), kind: '' })
  return pieces
}

const LINE = 22

/** Editor de código ligero: un área de texto transparente sobre el mismo texto coloreado. */
export default function CodeEditor({ value, errorLine, reveal, onChange, onBlur }: {
  value: string
  errorLine?: number
  /** Línea que debe quedar a la vista. */
  reveal?: number
  onChange: (value: string) => void
  onBlur: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const pieces = useMemo(() => colorize(value), [value])
  const lines = value.split('\n').length

  useLayoutEffect(() => {
    if (reveal && box.current) box.current.scrollTop = Math.max(0, (reveal - 2) * LINE)
  }, [reveal])

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    e.stopPropagation()
    const node = e.currentTarget
    // Con insertText, deshacer dentro del editor sigue funcionando.
    const insert = (text: string) => {
      e.preventDefault()
      document.execCommand('insertText', false, text)
    }
    if (e.key === 'Escape') node.blur()
    else if (e.key === '}' && node.selectionStart === node.selectionEnd) {
      // La llave que cierra vuelve un nivel atrás.
      const start = node.value.lastIndexOf('\n', node.selectionStart - 1) + 1
      if (!/^ {2,}$/.test(node.value.slice(start, node.selectionStart))) return
      node.setSelectionRange(node.selectionStart - 2, node.selectionStart)
      insert('}')
    }
    else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey) insert('  ')
    else if (e.key === 'Enter' && !e.ctrlKey && !e.nativeEvent.isComposing) {
      const before = node.value.slice(node.value.lastIndexOf('\n', node.selectionStart - 1) + 1, node.selectionStart)
      insert(`\n${/^\s*/.exec(before)![0]}${/\{\s*$/.test(before) ? '  ' : ''}`)
    }
  }

  return (
    <div ref={box} className="scroll min-h-0 flex-1 rounded-[10px] bg-canvas font-mono text-[13px] focus-within:outline-2 focus-within:outline-line"
      style={{ overflowX: 'auto', lineHeight: `${LINE}px` }}>
      <div className="flex min-h-full w-max min-w-full">
        <div aria-hidden className="sticky left-0 z-10 shrink-0 bg-canvas py-3 pr-3 pl-2 text-right text-muted select-none">
          {Array.from({ length: lines }, (_, i) => (
            <div key={i} className={`min-w-5 ${i + 1 === errorLine ? 'font-bold text-danger' : ''}`}>{i + 1}</div>
          ))}
        </div>
        <div className="relative flex-1">
          {errorLine && (
            <div aria-hidden className="absolute inset-x-0 bg-danger/15" style={{ top: 12 + (errorLine - 1) * LINE, height: LINE }} />
          )}
          <pre aria-hidden className="relative py-3 pr-4 font-mono whitespace-pre">
            {pieces.map((p, i) => <span key={i} className={p.kind}>{p.text}</span>)}{'\n'}
          </pre>
          <textarea
            aria-label="Código de la base de datos"
            aria-invalid={errorLine !== undefined}
            value={value}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
            className="absolute inset-0 size-full resize-none overflow-hidden bg-transparent py-3 pr-4 font-mono whitespace-pre text-transparent caret-text outline-none selection:bg-sun/30"
          />
        </div>
      </div>
    </div>
  )
}
