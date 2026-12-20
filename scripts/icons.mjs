// Genera src/lib/icons.ts con los trazos de Lucide que usan las piezas con icono.
// Uso: node scripts/icons.mjs
import { writeFileSync } from 'node:fs'

const ICONS = {
  api: 'braces', gateway: 'door-open', microservice: 'box', worker: 'cog', cron: 'calendar-clock',
  cache: 'zap', auth: 'key-round', webhook: 'webhook', realtime: 'radio', search: 'search',
  replica: 'database-backup', logs: 'scroll-text', email: 'mail', notification: 'bell',
  payment: 'credit-card', ai: 'brain', files: 'folder-open', graphql: 'waypoints',
  balancer: 'network', cdn: 'globe', dns: 'signpost', function: 'square-function',
  container: 'container', cluster: 'boxes', vm: 'cpu', bucket: 'archive', stream: 'activity',
  pubsub: 'megaphone', firewall: 'brick-wall', secrets: 'lock-keyhole', permissions: 'user-cog',
  monitoring: 'chart-line', pipeline: 'rocket', repository: 'git-branch', registry: 'package',
  warehouse: 'warehouse', router: 'router', vpn: 'shield-check',
  component: 'puzzle', state: 'layers', routes: 'route', styles: 'palette',
  store: 'store', camera: 'camera', location: 'map-pin', biometrics: 'fingerprint',
  offline: 'wifi-off', bluetooth: 'bluetooth', localdb: 'hard-drive', microphone: 'mic',
}

const n = Number
const shape = {
  path: ({ d }) =>
    // La primera orden "m" es absoluta, pero al unir trazos dejaría de serlo.
    d.replace(/^m\s*(-?[\d.]+)[\s,]*(-?(?:\d+\.?\d*|\.\d+))\s*(.*)$/s, (_, x, y, rest) =>
      `M${x} ${y}${/^[-\d.,]/.test(rest) ? 'l' : ''}${rest}`),
  line: (a) => `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`,
  polyline: (a) => `M${a.points}`,
  polygon: (a) => `M${a.points}Z`,
  circle: (a) => ellipse(n(a.cx), n(a.cy), n(a.r), n(a.r)),
  ellipse: (a) => ellipse(n(a.cx), n(a.cy), n(a.rx), n(a.ry)),
  rect: (a) => {
    const [x, y, w, h, r] = [a.x ?? 0, a.y ?? 0, a.width, a.height, a.rx ?? 0].map(n)
    if (!r) return `M${x} ${y}h${w}v${h}h${-w}z`
    const c = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`
    return `M${x + r} ${y}h${w - 2 * r}${c(r, r)}v${h - 2 * r}${c(-r, r)}h${2 * r - w}${c(-r, -r)}v${2 * r - h}${c(r, -r)}z`
  },
}
function ellipse(cx, cy, rx, ry) {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`
}

let out = `// Generado por scripts/icons.mjs. No editar a mano.
// Trazos de Lucide (https://lucide.dev), licencia ISC, en una caja de 24 x 24.
export const ICONS = {\n`
for (const [kind, name] of Object.entries(ICONS)) {
  const { __iconNode } = await import(`../node_modules/lucide-react/dist/esm/icons/${name}.js`)
  const d = __iconNode.map(([tag, attrs]) => shape[tag](attrs)).join('')
  out += `  ${kind}: '${d}',\n`
}
writeFileSync(new URL('../src/lib/icons.ts', import.meta.url), `${out}}\n\nexport type IconKind = keyof typeof ICONS\n`)
