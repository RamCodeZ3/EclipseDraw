import { DEFAULT_STYLE, makeLink, makeShape } from '@/lib/create'
import type { Element, ShapeElement, ShapeKind } from '@/types'

/** Sample diagram for the empty screen. */
export function exampleDrawing(): Element[] {
  const shape = (kind: ShapeKind, x: number, y: number, text: string, fill = 'paper'): ShapeElement =>
    ({ ...makeShape(kind, { x, y }, { ...DEFAULT_STYLE, fill }), text })
  const link = (a: ShapeElement, b: ShapeElement, text = ''): Element => ({
    ...makeLink({ x: a.x, y: a.y }, { x: b.x, y: b.y }, true, DEFAULT_STYLE),
    startId: a.id, endId: b.id, text, fontSize: 16,
  })
  const user = shape('user', 0, 0, 'Customer')
  const web = shape('browser', 230, 0, 'Web app', 'soft')
  const api = shape('server', 520, 0, 'Orders API', 'sun')
  const db = shape('database', 800, -130, 'Orders')
  const queue = shape('queue', 810, 130, 'Ready orders')
  const mail = shape('rect', 810, 300, 'Email service', 'soft')
  const note = shape('note', 230, -190, 'Keep the cart for 24 h', 'bright')
  return [
    link(user, web), link(web, api, 'HTTPS'), link(api, db), link(api, queue), link(queue, mail),
    user, web, api, db, queue, mail, note,
  ]
}
