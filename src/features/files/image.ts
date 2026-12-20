import fontUrl from '@fontsource/shantell-sans/files/shantell-sans-latin-400-normal.woff2?url'

/** Browser limit for a canvas: 8192 px per side. */
const MAX_SIDE = 8192

async function fontFace(): Promise<string> {
  const buffer = await (await fetch(fontUrl)).arrayBuffer()
  let binary = ''
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte)
  return `@font-face{font-family:'Shantell Sans';src:url(data:font/woff2;base64,${btoa(binary)}) format('woff2')}`
}

/** The SVG as a standalone file, font included. */
export async function svgBlob(svg: SVGSVGElement): Promise<Blob> {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const { width, height } = svg.viewBox.baseVal
  copy.removeAttribute('class')
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(height))
  if (copy.querySelector('text')) {
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
    style.textContent = await fontFace()
    copy.prepend(style)
  }
  return new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' })
}

export async function pngBlob(svg: SVGSVGElement, scale: number): Promise<Blob> {
  const url = URL.createObjectURL(await svgBlob(svg))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const { width, height } = svg.viewBox.baseVal
    const k = Math.min(scale, MAX_SIDE / width, MAX_SIDE / height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * k))
    canvas.height = Math.max(1, Math.round(height * k))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Empty PNG'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** The image ready for the clipboard. SVG goes as text, which is how editors read it. */
export function clipboardImage(svg: SVGSVGElement, format: 'png' | 'svg', scale: number): ClipboardItem {
  if (format === 'png') return new ClipboardItem({ 'image/png': pngBlob(svg, scale) })
  const text = svgBlob(svg).then(async (b) => new Blob([await b.text()], { type: 'text/plain' }))
  return new ClipboardItem({ 'text/plain': text })
}
