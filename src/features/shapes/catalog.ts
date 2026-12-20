import type { ShapeKind } from '@/types'
import { type IconKind, ICONS } from './icons'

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
  ai: icon('AI', 'model llm artificial intelligence machine learning bedrock'),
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
  location: icon('Location', 'gps map maps'),
  biometrics: icon('Biometrics', 'fingerprint face id'),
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

/** Frames: only their border and title count; inside, it works like the canvas. */
export const isFrame = (kind: ShapeKind) => kind === 'zone' || kind === 'schema'

/** The first line is the title; the rest are rows. A "--" line is a separator. */
export const isRecord = (kind: ShapeKind) => kind === 'entity' || kind === 'class'
