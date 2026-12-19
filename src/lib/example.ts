import type { Element, ShapeElement, ShapeKind } from '../types'
import { DEFAULT_STYLE, makeLink, makeShape } from './create'

/** Diagrama de muestra para la pantalla vacía. */
export function exampleDrawing(): Element[] {
  const shape = (kind: ShapeKind, x: number, y: number, text: string, fill = 'paper'): ShapeElement =>
    ({ ...makeShape(kind, { x, y }, { ...DEFAULT_STYLE, fill }), text })
  const link = (a: ShapeElement, b: ShapeElement, text = ''): Element => ({
    ...makeLink({ x: a.x, y: a.y }, { x: b.x, y: b.y }, true, DEFAULT_STYLE),
    startId: a.id, endId: b.id, text, fontSize: 16,
  })
  const user = shape('user', 0, 0, 'Cliente')
  const web = shape('browser', 230, 0, 'App web', 'soft')
  const api = shape('server', 520, 0, 'API de pedidos', 'sun')
  const db = shape('database', 800, -130, 'Pedidos')
  const queue = shape('queue', 810, 130, 'Pedidos listos')
  const mail = shape('rect', 810, 300, 'Servicio de correo', 'soft')
  const note = shape('note', 230, -190, 'Guardar el carrito durante 24 h', 'bright')
  return [
    link(user, web), link(web, api, 'HTTPS'), link(api, db), link(api, queue), link(queue, mail),
    user, web, api, db, queue, mail, note,
  ]
}
