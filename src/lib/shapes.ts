import type { Box, ShapeElement, ShapeKind } from '../types'
import { ICONS, type IconKind } from './icons'
import { headHeight, tableSize } from './table'
import { LINE_HEIGHT, wrapText } from './text'

type ShapeInfo = {
  label: string
  w: number
  h: number
  /** Other words it can be found by, brands included. */
  keywords: string
  /** Text it starts with. */
  text?: string
}

const icon = (label: string, keywords: string): ShapeInfo => ({ label, keywords, w: 130, h: 100, text: label })

export const SHAPES: Record<ShapeKind, ShapeInfo> = {
  rect: { label: 'Rectangle', w: 160, h: 80, keywords: 'box process square' },
  ellipse: { label: 'Ellipse', w: 150, h: 84, keywords: 'circle oval' },
  diamond: { label: 'Diamond', w: 160, h: 110, keywords: 'decision condition if' },
  note: { label: 'Note', w: 180, h: 110, keywords: 'comment sticky postit' },
  triangle: { label: 'Triangle', w: 130, h: 110, keywords: '' },
  hexagon: { label: 'Hexagon', w: 160, h: 100, keywords: 'preparation port adapter' },
  zone: { label: 'Zone', w: 460, h: 300, keywords: 'group boundary region vpc subnet network container frame c4 system', text: 'Zone' },

  terminator: { label: 'Start / end', w: 150, h: 60, keywords: 'terminator begin finish' },
  inout: { label: 'Input / output', w: 170, h: 76, keywords: 'data parallelogram io' },
  document: { label: 'Document', w: 150, h: 100, keywords: 'report paper invoice' },
  subprocess: { label: 'Subprocess', w: 170, h: 80, keywords: 'predefined function' },
  manual: { label: 'Manual input', w: 160, h: 84, keywords: 'keyboard form' },
  delay: { label: 'Delay', w: 140, h: 76, keywords: 'wait pause' },
  connector: { label: 'Connector', w: 60, h: 60, keywords: 'circle link page' },

  server: { label: 'Server', w: 160, h: 100, keywords: 'backend service node nginx express django spring' },
  database: { label: 'Database', w: 140, h: 110, keywords: 'db sql postgres mysql mongo rds dynamodb firestore' },
  queue: { label: 'Queue', w: 180, h: 76, keywords: 'messages kafka rabbitmq sqs' },
  api: icon('API', 'rest endpoint json http'),
  graphql: icon('GraphQL', 'api graph apollo'),
  gateway: icon('API Gateway', 'door entry proxy kong'),
  microservice: icon('Microservice', 'service module'),
  worker: icon('Worker', 'background process job celery'),
  cron: icon('Scheduled job', 'cron schedule scheduler eventbridge'),
  cache: icon('Cache', 'redis memcached elasticache memory'),
  auth: icon('Authentication', 'login jwt oauth session cognito auth0 key'),
  webhook: icon('Webhook', 'event callback'),
  realtime: icon('Realtime', 'websocket socket pusher live'),
  search: icon('Search', 'elasticsearch algolia index opensearch'),
  replica: icon('Replica', 'copy backup read database'),
  files: icon('Files', 'folder upload documents'),
  logs: icon('Logs', 'logs journal audit'),
  email: icon('Email', 'mail smtp ses sendgrid'),
  notification: icon('Notification', 'push alert sns fcm bell'),
  payment: icon('Payments', 'stripe paypal card charge'),
  ai: icon('IA', 'model llm artificial intelligence machine learning bedrock'),
  entity: { label: 'Table', w: 180, h: 130, keywords: 'entity relation er schema model columns', text: 'Table\nid\nname' },
  class: { label: 'Class', w: 190, h: 150, keywords: 'uml object method attribute', text: 'Class\nattribute\n--\nmethod()' },

  cloud: { label: 'Cloud', w: 180, h: 116, keywords: 'internet external aws azure google gcp' },
  cdn: icon('CDN', 'cloudfront cloudflare global network distribution'),
  dns: icon('DNS', 'domain route53'),
  balancer: icon('Load balancer', 'balancer elb alb traffic'),
  firewall: icon('Firewall', 'waf wall security'),
  vpn: icon('Security', 'vpn shield protection certificate ssl'),
  router: icon('Router', 'network nat'),
  vm: icon('Virtual machine', 'ec2 compute engine instance cpu'),
  function: icon('Function', 'lambda serverless cloud functions edge'),
  container: icon('Container', 'docker fargate cloud run image'),
  cluster: icon('Cluster', 'kubernetes k8s eks gke ecs aks pods'),
  bucket: icon('Bucket', 'storage s3 blob objects files'),
  warehouse: icon('Data warehouse', 'bigquery redshift snowflake analytics'),
  stream: icon('Event stream', 'kinesis stream kafka'),
  pubsub: icon('Pub/Sub', 'events sns publish subscribe topic'),
  secrets: icon('Secrets', 'vault keys kms lock'),
  permissions: icon('Permissions', 'iam roles users'),
  monitoring: icon('Monitoring', 'cloudwatch grafana datadog metrics alerts'),
  pipeline: icon('Deployment', 'ci cd pipeline jenkins github actions'),
  repository: icon('Repository', 'git github gitlab code'),
  registry: icon('Packages', 'registry ecr npm artifacts'),

  browser: { label: 'Web', w: 180, h: 120, keywords: 'browser frontend screen page window' },
  button: { label: 'Button', w: 120, h: 46, keywords: 'action cta', text: 'Button' },
  input: { label: 'Input', w: 210, h: 46, keywords: 'field text form', text: 'Type here' },
  select: { label: 'Dropdown', w: 210, h: 46, keywords: 'select dropdown combo', text: 'Choose' },
  checkbox: { label: 'Checkbox', w: 160, h: 30, keywords: 'radio tick', text: 'Option' },
  toggle: { label: 'Toggle', w: 170, h: 30, keywords: 'switch', text: 'Enable' },
  navbar: { label: 'Top bar', w: 380, h: 56, keywords: 'navbar menu header', text: 'Brand' },
  sidebar: { label: 'Sidebar', w: 150, h: 260, keywords: 'navigation menu', text: 'Menu' },
  card: { label: 'Card', w: 200, h: 210, keywords: 'product', text: 'Title' },
  modal: { label: 'Modal', w: 300, h: 190, keywords: 'dialog popup', text: 'Message' },
  tabs: { label: 'Tabs', w: 300, h: 48, keywords: 'tabs', text: 'Home' },
  grid: { label: 'Data grid', w: 300, h: 180, keywords: 'table rows columns', text: 'Data' },
  list: { label: 'List', w: 220, h: 200, keywords: 'items', text: 'List' },
  image: { label: 'Image', w: 190, h: 130, keywords: 'photo picture banner' },
  chart: { label: 'Chart', w: 220, h: 150, keywords: 'bars graph dashboard', text: 'Sales' },
  component: icon('Component', 'react vue angular piece'),
  state: icon('State', 'redux zustand store context'),
  routes: icon('Routes', 'router navigation pages'),
  styles: icon('Styles', 'css tailwind theme design'),

  schema: {
    label: 'Database with tables', w: 600, h: 260, text: 'Database',
    keywords: 'sql relational er entity relation dbml dbdiagram code',
  },
  dbtable: { label: 'Single table', w: 200, h: 130, keywords: 'sql columns fields entity', text: 'table' },

  user: { label: 'User', w: 110, h: 130, keywords: 'person customer actor' },
  phone: { label: 'Phone', w: 170, h: 340, keywords: 'mobile android ios iphone app' },
  tablet: { label: 'Tablet', w: 270, h: 360, keywords: 'ipad' },
  desktop: { label: 'Desktop', w: 280, h: 220, keywords: 'monitor computer pc screen' },
  tabbar: { label: 'Bottom bar', w: 170, h: 48, keywords: 'tab bar navigation mobile' },
  store: icon('App store', 'app store google play'),
  localdb: icon('Local data', 'sqlite storage device offline'),
  offline: icon('Offline', 'no connection network'),
  camera: icon('Camera', 'photo scanner qr'),
  microphone: icon('Microphone', 'voice audio'),
  location: icon('Location', 'gps mapa maps'),
  biometrics: icon('Biometrics', 'huella face id'),
  bluetooth: icon('Bluetooth', 'nfc iot sensor'),
}

export const CATEGORIES: { title: string; kinds: ShapeKind[] }[] = [
  { title: 'Basic', kinds: ['rect', 'ellipse', 'diamond', 'triangle', 'hexagon', 'note', 'zone'] },
  { title: 'Flow', kinds: ['terminator', 'inout', 'document', 'subprocess', 'manual', 'delay', 'connector'] },
  { title: 'Database', kinds: ['schema', 'dbtable'] },
  {
    title: 'Backend',
    kinds: ['server', 'database', 'queue', 'api', 'graphql', 'gateway', 'microservice', 'worker', 'cron', 'cache',
      'auth', 'webhook', 'realtime', 'search', 'replica', 'files', 'logs', 'email', 'notification', 'payment', 'ai',
      'entity', 'class'],
  },
  {
    title: 'Cloud',
    kinds: ['cloud', 'cdn', 'dns', 'balancer', 'firewall', 'vpn', 'router', 'vm', 'function', 'container', 'cluster',
      'bucket', 'warehouse', 'stream', 'pubsub', 'secrets', 'permissions', 'monitoring', 'pipeline', 'repository',
      'registry'],
  },
  {
    title: 'Frontend',
    kinds: ['browser', 'button', 'input', 'select', 'checkbox', 'toggle', 'navbar', 'sidebar', 'card', 'modal', 'tabs',
      'grid', 'list', 'image', 'chart', 'component', 'state', 'routes', 'styles'],
  },
  {
    title: 'App',
    kinds: ['user', 'phone', 'tablet', 'desktop', 'tabbar', 'store', 'localdb', 'offline', 'camera', 'microphone',
      'location', 'biometrics', 'bluetooth'],
  },
]

/** Drag-and-drop type for shapes taken from the library. */
export const SHAPE_MIME = 'application/x-eclipsedraw-shape'

export const isIcon = (kind: ShapeKind): kind is IconKind => Object.hasOwn(ICONS, kind)

/** Moving them takes along what they contain. */
export const CONTAINERS: ReadonlySet<ShapeKind> = new Set(['zone', 'schema', 'browser', 'phone', 'tablet', 'desktop', 'modal', 'card'])

/** Their text sits outside the fill, on the canvas. */
const OUTSIDE: ReadonlySet<ShapeKind> = new Set(['user', 'zone', 'schema', 'checkbox', 'toggle'])
export const isLabelOutside = (kind: ShapeKind) => isIcon(kind) || OUTSIDE.has(kind)

/** Frames: only their border and title count; inside, it works like the canvas. */
export const isFrame = (kind: ShapeKind) => kind === 'zone' || kind === 'schema'

/** The first line is the title; the rest are rows. A "--" line is a separator. */
export const isRecord = (kind: ShapeKind) => kind === 'entity' || kind === 'class'

const TOP_LEFT: ReadonlySet<ShapeKind> = new Set(['zone', 'schema', 'entity', 'class', 'grid', 'list', 'chart', 'sidebar'])
const MIDDLE_LEFT: ReadonlySet<ShapeKind> = new Set(['input', 'select', 'checkbox', 'toggle', 'navbar'])

export function labelAlign(kind: ShapeKind): { left: boolean; top: boolean } {
  return { left: TOP_LEFT.has(kind) || MIDDLE_LEFT.has(kind), top: TOP_LEFT.has(kind) || isIcon(kind) }
}

/** `tiny`: a detail so small that it would be a smudge if hand-drawn. */
export type ShapePath = {
  d: string
  filled: boolean
  tiny?: boolean
  dashed?: boolean
  /** Places a path drawn at another scale. */
  at?: { x: number; y: number; k: number }
}

function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  const q = Math.min(r, w / 2, h / 2)
  return `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`
}

function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`
}

const capHeight = (h: number) => Math.min(14, h * 0.16)
const headerHeight = (h: number) => Math.min(24, h * 0.25)
const queueSlot = (w: number) => Math.min(16, w * 0.1)

/** Share of the height and width taken by the drawing of an icon with text. */
const ICON_H = 0.62
const ICON_W = 0.46
const iconSize = (w: number, h: number) => Math.min(h * ICON_H, w * ICON_W)
/** Removes or restores an icon's text without changing the drawing's size or place. */
export function withIconText(el: ShapeElement, show: boolean): ShapeElement {
  if (!isIcon(el.kind) || show === !el.bare) return el
  if (!show) {
    const size = iconSize(el.w, el.h)
    return { ...el, bare: true, x: el.x + (el.w - size) / 2, w: size, h: size }
  }
  const size = Math.min(el.w, el.h)
  const w = size / ICON_W
  const next: ShapeElement = {
    ...el, bare: undefined, text: el.text || SHAPES[el.kind].label,
    x: el.x + (el.w - w) / 2, y: el.y + (el.h - size) / 2, w, h: size / ICON_H,
  }
  return { ...next, h: heightForText(next) }
}

const recordHeader = (fontSize: number) => fontSize * LINE_HEIGHT + 12

/** Sun and mountain: the sign for "an image goes here". */
function picture(w: number, h: number): string[] {
  const r = Math.min(w, h) * 0.09
  return [
    ellipse(w * 0.28, h * 0.3, r, r),
    `M${w * 0.12} ${h * 0.82}L${w * 0.4} ${h * 0.5}L${w * 0.56} ${h * 0.68}L${w * 0.7} ${h * 0.54}L${w * 0.88} ${h * 0.82}`,
  ]
}

/** Paths of the shape with origin at (0, 0). Hand-drawn mode uses the same ones. */
export function shapePaths(kind: ShapeKind, w: number, h: number, fontSize = 18, bare = false): ShapePath[] {
  const body = (d: string): ShapePath => ({ d, filled: true })
  const line = (d: string): ShapePath => ({ d, filled: false })
  const small = (d: string): ShapePath => ({ d, filled: false, tiny: true })

  if (isIcon(kind)) {
    const size = bare ? Math.min(w, h) : iconSize(w, h)
    const y = bare ? (h - size) / 2 : 0
    return [{ ...small(ICONS[kind]), at: { x: (w - size) / 2, y, k: size / 24 } }]
  }

  switch (kind) {
    case 'triangle':
      return [body(`M${w / 2} 0L${w} ${h}H0Z`)]
    case 'hexagon': {
      const c = Math.min(w * 0.18, h / 2)
      return [body(`M${c} 0H${w - c}L${w} ${h / 2}L${w - c} ${h}H${c}L0 ${h / 2}Z`)]
    }
    case 'schema':
      return [body(roundRect(0, 0, w, h, 16))]
    case 'dbtable': {
      const t = Math.min(headHeight(fontSize), h * 0.4)
      return [body(roundRect(0, 0, w, h, 10)), line(`M0 ${t}H${w}`)]
    }
    case 'zone':
      return [{ ...body(roundRect(0, 0, w, h, 16)), dashed: true }]
    case 'terminator':
      return [body(roundRect(0, 0, w, h, h / 2))]
    case 'inout': {
      const c = Math.min(w * 0.16, 28)
      return [body(`M${c} 0H${w}L${w - c} ${h}H0Z`)]
    }
    case 'document': {
      const c = h * 0.14
      return [body(`M0 0H${w}V${h - c}C${w * 0.75} ${h - c * 3} ${w * 0.5} ${h - c} ${w * 0.5} ${h - c}C${w * 0.3} ${h + c * 0.6} ${w * 0.1} ${h} 0 ${h - c}Z`)]
    }
    case 'subprocess': {
      const c = Math.min(14, w * 0.1)
      return [body(`M0 0H${w}V${h}H0Z`), line(`M${c} 0V${h}M${w - c} 0V${h}`)]
    }
    case 'manual':
      return [body(`M0 ${h * 0.28}L${w} 0V${h}H0Z`)]
    case 'delay': {
      const r = Math.min(h / 2, w / 2)
      return [body(`M0 0H${w - r}A${r} ${h / 2} 0 0 1 ${w - r} ${h}H0Z`)]
    }
    case 'connector':
      return [body(ellipse(w / 2, h / 2, w / 2, h / 2))]
    case 'entity':
    case 'class': {
      const y = Math.min(recordHeader(fontSize), h)
      return [body(roundRect(0, 0, w, h, 8)), line(`M0 ${y}H${w}`)]
    }
    case 'button':
      return [body(roundRect(0, 0, w, h, 12))]
    case 'input':
      return [body(roundRect(0, 0, w, h, 8))]
    case 'select':
      return [body(roundRect(0, 0, w, h, 8)), small(`M${w - 27} ${h / 2 - 3}l6 6l6 -6`)]
    case 'checkbox': {
      const s = Math.min(24, h, w)
      const y = (h - s) / 2
      return [body(roundRect(0, y, s, s, 5)), small(`M${s * 0.25} ${y + s * 0.52}L${s * 0.43} ${y + s * 0.7}L${s * 0.76} ${y + s * 0.32}`)]
    }
    case 'toggle': {
      const t = Math.min(26, h)
      const y = (h - t) / 2
      return [body(roundRect(0, y, t * 1.8, t, t / 2)), small(ellipse(t * 1.3, h / 2, t * 0.28, t * 0.28))]
    }
    case 'navbar': {
      const r = Math.min(10, h / 4)
      return [
        body(roundRect(0, 0, w, h, 8)),
        small(ellipse(14 + r, h / 2, r, r)),
        ...[0.62, 0.75, 0.88].map((x) => small(`M${w * x} ${h / 2}h${w * 0.08}`)),
      ]
    }
    case 'sidebar': {
      const rows = Math.max(0, Math.min(8, Math.floor((h - 60) / 34)))
      return [
        body(roundRect(0, 0, w, h, 8)),
        ...Array.from({ length: rows }, (_, i) => small(`M16 ${62 + i * 34}h8M34 ${62 + i * 34}H${w - 18}`)),
      ]
    }
    case 'card': {
      const t = h * 0.55
      return [body(roundRect(0, 0, w, h, 12)), line(`M0 ${t}H${w}`), ...picture(w, t).map(small)]
    }
    case 'modal': {
      const y = h - 22
      return [
        body(roundRect(0, 0, w, h, 12)),
        small(`M${w - 26} 14l10 10M${w - 16} 14l-10 10`),
        small(roundRect(w - 92, y - 14, 76, 24, 7)),
        small(`M${w - 136} ${y - 2}h28`),
      ]
    }
    case 'tabs': {
      const t = w / 3
      return [
        body(roundRect(0, 0, w, h, 8)),
        small(`M${t * 1.25} ${h / 2}h${t * 0.5}M${t * 2.25} ${h / 2}h${t * 0.5}`),
        line(`M${t * 0.15} ${h - 5}h${t * 0.7}`),
      ]
    }
    case 'grid': {
      const top = Math.min(40, h * 0.3)
      const rows = Math.max(1, Math.min(8, Math.round((h - top) / 34)))
      let d = `M0 ${top}H${w}M${w / 3} ${top}V${h}M${(w * 2) / 3} ${top}V${h}`
      for (let i = 1; i < rows; i++) d += `M0 ${top + ((h - top) * i) / rows}H${w}`
      return [body(roundRect(0, 0, w, h, 8)), line(d)]
    }
    case 'list': {
      const rows = Math.max(1, Math.min(8, Math.floor((h - 44) / 38)))
      return [
        body(roundRect(0, 0, w, h, 8)),
        ...Array.from({ length: rows }, (_, i) => {
          const y = 62 + i * 38
          return small(`${ellipse(26, y, 9, 9)}M46 ${y - 4}H${w - 20}M46 ${y + 5}H${w * 0.65}`)
        }),
      ]
    }
    case 'image':
      return [body(roundRect(0, 0, w, h, 8)), ...picture(w, h).map(small)]
    case 'chart': {
      const base = h - 16
      const bars = [0.4, 0.7, 0.5, 0.95].map((v, i) => {
        const bh = Math.max(4, (h - 64) * v)
        const bw = (w - 40) / 4
        return `M${20 + bw * i + bw * 0.15} ${base}v${-bh}h${bw * 0.7}v${bh}`
      })
      return [body(roundRect(0, 0, w, h, 8)), small(`M14 ${base}H${w - 14}${bars.join('')}`)]
    }
    case 'phone':
      return [body(roundRect(0, 0, w, h, 24)), small(`M${w * 0.4} 14H${w * 0.6}`), small(`M${w * 0.34} ${h - 10}H${w * 0.66}`)]
    case 'tablet':
      return [body(roundRect(0, 0, w, h, 18)), small(`M${w * 0.42} ${h - 10}H${w * 0.58}`)]
    case 'desktop': {
      const t = h * 0.82
      return [body(roundRect(0, 0, w, t, 12)), line(`M${w / 2} ${t}V${h}M${w * 0.3} ${h}H${w * 0.7}`)]
    }
    case 'tabbar':
      return [
        body(roundRect(0, 0, w, h, 10)),
        ...[0.125, 0.375, 0.625, 0.875].map((x) => small(roundRect(w * x - 7, h / 2 - 7, 14, 14, 4))),
      ]
    case 'rect':
      return [{ d: roundRect(0, 0, w, h, 14), filled: true }]
    case 'ellipse':
      return [{ d: ellipse(w / 2, h / 2, w / 2, h / 2), filled: true }]
    case 'diamond':
      return [{ d: `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`, filled: true }]
    case 'note': {
      const f = Math.min(22, w / 4, h / 4)
      return [
        { d: `M0 0H${w}V${h - f}L${w - f} ${h}H0Z`, filled: true },
        { d: `M${w} ${h - f}H${w - f}V${h}`, filled: false },
      ]
    }
    case 'server': {
      const t = headerHeight(h)
      const dot = Math.min(2.5, t / 6)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M0 ${t}H${w}`, filled: false },
        { d: ellipse(14, t / 2, dot, dot), filled: false, tiny: true },
        { d: ellipse(25, t / 2, dot, dot), filled: false, tiny: true },
        { d: `M${w * 0.6} ${t / 2}H${w - 14}`, filled: false },
      ]
    }
    case 'browser': {
      const t = headerHeight(h)
      const dot = Math.min(2.5, t / 6)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M0 ${t}H${w}`, filled: false },
        ...[14, 25, 36].map((x) => ({ d: ellipse(x, t / 2, dot, dot), filled: false, tiny: true })),
      ]
    }
    case 'database': {
      const c = capHeight(h)
      return [
        { d: `M0 ${c}A${w / 2} ${c} 0 0 1 ${w} ${c}V${h - c}A${w / 2} ${c} 0 0 1 0 ${h - c}Z`, filled: true },
        { d: `M0 ${c}A${w / 2} ${c} 0 0 0 ${w} ${c}`, filled: false },
      ]
    }
    case 'queue': {
      const s = queueSlot(w)
      return [
        { d: roundRect(0, 0, w, h, 10), filled: true },
        { d: `M${w - s} 0V${h}M${w - s * 2} 0V${h}M${w - s * 3} 0V${h}`, filled: false },
      ]
    }
    case 'cloud': {
      const p = (x: number, y: number) => `${x * w} ${y * h}`
      return [{
        d: `M${p(0.24, 0.94)}C${p(-0.04, 0.96)} ${p(-0.06, 0.52)} ${p(0.16, 0.48)}C${p(0.14, 0.14)} ${p(0.44, 0)} ${p(0.56, 0.2)}C${p(0.74, 0.06)} ${p(0.92, 0.24)} ${p(0.87, 0.46)}C${p(1.06, 0.54)} ${p(1.02, 0.94)} ${p(0.78, 0.94)}Z`,
        filled: true,
      }]
    }
    case 'user': {
      const body = h * 0.7
      const r = Math.min(w * 0.24, body * 0.27)
      const top = r * 2 + body * 0.08
      const half = Math.min(w / 2, r * 2)
      return [
        { d: ellipse(w / 2, r, r, r), filled: true },
        { d: `M${w / 2 - half} ${body}C${w / 2 - half} ${top - 4} ${w / 2 + half} ${top - 4} ${w / 2 + half} ${body}Z`, filled: true },
      ]
    }
  }
}

/** Area of the shape, relative to it, where the text goes. */
export function labelBox(kind: ShapeKind, w: number, h: number): Box {
  const pad = 10
  if (isIcon(kind)) {
    const y = iconSize(w, h) + 6
    return { x: -10, y, w: w + 20, h: h - y }
  }
  switch (kind) {
    case 'triangle': return { x: w * 0.22, y: h * 0.42, w: w * 0.56, h: h * 0.52 }
    case 'hexagon': return { x: w * 0.13, y: 8, w: w * 0.74, h: h - 16 }
    case 'inout': return { x: w * 0.15, y: 8, w: w * 0.7, h: h - 16 }
    case 'document': return { x: pad, y: 6, w: w - pad * 2, h: h * 0.76 }
    case 'subprocess': return { x: 20, y: 8, w: w - 40, h: h - 16 }
    case 'manual': return { x: pad, y: h * 0.26, w: w - pad * 2, h: h * 0.7 }
    case 'delay': return { x: pad, y: 8, w: w * 0.8, h: h - 16 }
    case 'schema':
    case 'zone': return { x: 16, y: 10, w: w - 32, h: h - 20 }
    case 'entity':
    case 'class': return { x: 12, y: 6, w: w - 24, h: h - 22 }
    case 'input': return { x: 14, y: 4, w: w - 28, h: h - 8 }
    case 'select': return { x: 14, y: 4, w: w - 50, h: h - 8 }
    case 'checkbox': return { x: 34, y: 0, w: Math.max(w - 34, 10), h }
    case 'toggle': return { x: 58, y: 0, w: Math.max(w - 58, 10), h }
    case 'navbar': return { x: 44, y: 4, w: w * 0.5 - 30, h: h - 8 }
    case 'sidebar': return { x: 16, y: 12, w: w - 32, h: h - 20 }
    case 'card': return { x: pad, y: h * 0.55 + 6, w: w - pad * 2, h: h * 0.45 - 12 }
    case 'modal': return { x: 20, y: 28, w: w - 40, h: h - 72 }
    case 'tabs': return { x: 4, y: 2, w: w / 3 - 8, h: h - 10 }
    case 'grid':
    case 'list':
    case 'chart': return { x: 14, y: 8, w: w - 28, h: h - 16 }
    case 'phone': return { x: 14, y: 26, w: w - 28, h: h - 48 }
    case 'desktop': return { x: pad, y: 8, w: w - pad * 2, h: h * 0.82 - 16 }
    case 'ellipse': return { x: w * 0.12, y: h * 0.14, w: w * 0.76, h: h * 0.72 }
    case 'diamond': return { x: w * 0.2, y: h * 0.2, w: w * 0.6, h: h * 0.6 }
    case 'cloud': return { x: w * 0.14, y: h * 0.3, w: w * 0.72, h: h * 0.56 }
    case 'user': return { x: -20, y: h * 0.73, w: w + 40, h: h * 0.27 }
    case 'database': {
      const c = capHeight(h)
      return { x: pad, y: c * 2, w: w - pad * 2, h: h - c * 3 }
    }
    case 'server':
    case 'browser': {
      const t = headerHeight(h)
      return { x: pad, y: t + 4, w: w - pad * 2, h: h - t - 8 }
    }
    case 'queue': return { x: pad, y: 6, w: w - queueSlot(w) * 3 - pad * 2, h: h - 12 }
    default: return { x: pad, y: 8, w: w - pad * 2, h: h - 16 }
  }
}

/** Height needed so the text doesn't overflow the shape. */
export function heightForText(el: ShapeElement): number {
  if (el.kind === 'dbtable') return tableSize(el).h
  if (!el.text || el.bare) return el.h
  let h = el.h
  for (let i = 0; i < 40; i++) {
    const box = labelBox(el.kind, el.w, h)
    const needed = wrapText(el.text, Math.max(box.w, 10), el.fontSize).length * el.fontSize * LINE_HEIGHT
    if (needed <= box.h + 1) break
    h += Math.max(4, needed - box.h)
  }
  return Math.ceil(h)
}
