import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import Drawing from '../components/Drawing'
import type { Element, ThemeName } from '../types'

/** Draws off the page. Call `dispose` when done. */
export function renderDrawing(elements: Element[], theme: ThemeName, background: boolean) {
  const host = document.createElement('div')
  const root = createRoot(host)
  flushSync(() => root.render(createElement(Drawing, { elements, theme, background })))
  return { svg: host.querySelector('svg')!, dispose: () => root.unmount() }
}
