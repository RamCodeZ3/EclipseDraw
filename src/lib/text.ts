export const FONT = "'Shantell Sans', cursive"
export const LINE_HEIGHT = 1.3

let ctx: CanvasRenderingContext2D | null | undefined
const cache = new Map<string, number>()

export function measure(text: string, fontSize: number): number {
  if (ctx === undefined) {
    ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  }
  if (!ctx) return text.length * fontSize * 0.55
  const key = `${fontSize}|${text}`
  const known = cache.get(key)
  if (known !== undefined) return known
  ctx.font = `400 ${fontSize}px ${FONT}`
  const width = ctx.measureText(text).width
  if (cache.size > 5000) cache.clear()
  cache.set(key, width)
  return width
}

/** Las medidas tomadas antes de cargar la fuente no sirven. */
export const clearMeasurements = () => cache.clear()

export function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (let word of paragraph.split(' ')) {
      const candidate = line ? `${line} ${word}` : word
      if (measure(candidate, fontSize) <= maxWidth) {
        line = candidate
        continue
      }
      if (line) lines.push(line)
      // Una palabra más ancha que la caja se parte.
      while (word.length > 1 && measure(word, fontSize) > maxWidth) {
        let n = word.length - 1
        while (n > 1 && measure(word.slice(0, n), fontSize) > maxWidth) n--
        lines.push(word.slice(0, n))
        word = word.slice(n)
      }
      line = word
    }
    lines.push(line)
  }
  return lines
}

export function textSize(text: string, fontSize: number) {
  const lines = text.split('\n')
  return {
    w: Math.max(fontSize, ...lines.map((l) => Math.ceil(measure(l, fontSize)) + 2)),
    h: Math.ceil(lines.length * fontSize * LINE_HEIGHT),
  }
}
