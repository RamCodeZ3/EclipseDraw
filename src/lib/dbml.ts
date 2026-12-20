import type { Color } from '../types'

/**
 * Lector y escritor de DBML, el lenguaje de dbdiagram.io. Entiende tablas,
 * columnas y relaciones; lo demás (índices, enums, notas…) lo conserva tal
 * cual en `extras` para no perderlo al volver a escribir el código.
 */
export type ColumnSpec = {
  name: string
  type: string
  pk?: boolean
  notNull?: boolean
  unique?: boolean
  /** Otros ajustes de la columna, separados por comas. */
  extras?: string
}
export type TableSpec = { name: string; color?: Color; columns: ColumnSpec[]; extras: string }
/** `rel` es el operador: > muchos a uno, < uno a muchos, - uno a uno, <> muchos a muchos. Un ? marca el lado opcional. */
export type RefSpec = { from: [string, string]; to: [string, string]; rel: string; name: string; extras: string }
export type Model = { tables: TableSpec[]; refs: RefSpec[]; extras: string }

export type ParseResult = { model: Model; error?: undefined } | { model?: undefined; error: { line: number; message: string } }

const WORD = /[\p{L}\p{N}_]/u
const OPERATOR = /^\??(<>|<|>|-)\??/
export const isOperator = (v: unknown): v is string =>
  typeof v === 'string' && OPERATOR.exec(v)?.[0] === v && v !== ''

class SyntaxProblem extends Error {
  at: number
  constructor(at: number, message: string) {
    super(message)
    this.at = at
  }
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
const bare = (name: string) => name.toLowerCase().replace(/^public\./, '')

type Endpoint = { path: string[]; at: number }
type RawRef = { from: Endpoint; to: Endpoint; rel: string; name: string; extras: string }

class Reader {
  code: string
  i = 0
  constructor(code: string) {
    this.code = code
  }

  fail(message: string, at = this.i): never {
    throw new SyntaxProblem(at, message)
  }
  get done() { return this.i >= this.code.length }
  peek() { return this.code[this.i] }
  starts(text: string) { return this.code.startsWith(text, this.i) }
  match(re: RegExp) { return re.exec(this.code.slice(this.i, this.i + 200)) }

  /** Salta espacios y comentarios; con `inline`, sin pasar de línea. */
  space(inline = false) {
    while (!this.done) {
      if (this.starts('//')) {
        while (!this.done && this.peek() !== '\n') this.i++
      } else if (this.starts('/*')) {
        const end = this.code.indexOf('*/', this.i + 2)
        if (end < 0) this.fail('Falta cerrar el comentario con */')
        this.i = end + 2
      } else if (/\s/.test(this.peek()) && !(inline && this.peek() === '\n')) {
        this.i++
      } else break
    }
  }

  /** Salta un texto entre comillas. */
  string() {
    const start = this.i
    const quote = this.starts("'''") ? "'''" : this.peek()
    this.i += quote.length
    while (!this.done && !this.starts(quote)) {
      if (quote.length === 1 && quote !== '`' && this.peek() === '\n') break
      this.i += this.peek() === '\\' ? 2 : 1
    }
    if (!this.starts(quote)) this.fail('Falta cerrar las comillas', start)
    this.i += quote.length
    return this.code.slice(start, this.i)
  }

  /** Contenido entre el paréntesis, corchete o llave actual y su pareja. */
  block(): string {
    const start = this.i
    const open = this.peek()
    const close = { '{': '}', '[': ']', '(': ')' }[open] ?? this.fail('Se esperaba un bloque')
    this.i++
    while (!this.done) {
      if (/['"`]/.test(this.peek())) this.string()
      else if (this.starts('//') || this.starts('/*')) this.space()
      else if (this.peek() === close) {
        this.i++
        return this.code.slice(start + 1, this.i - 1)
      } else if (/[{[(]/.test(this.peek())) this.block()
      else this.i++
    }
    return this.fail(`Falta cerrar con ${close}`, start)
  }

  name(what: string): string {
    if (this.peek() === '"') return this.string().slice(1, -1)
    const start = this.i
    while (!this.done && WORD.test(this.peek())) this.i++
    if (start === this.i) this.fail(`Falta ${what}`)
    return this.code.slice(start, this.i)
  }

  path(what: string): string[] {
    const parts = [this.name(what)]
    while (this.peek() === '.') {
      this.i++
      parts.push(this.name(what))
    }
    return parts
  }

  settings(): { text: string; at: number }[] {
    if (this.peek() !== '[') return []
    const base = this.i + 1
    const inner = new Reader(this.block())
    const list: { text: string; at: number }[] = []
    let start = 0
    const push = () => {
      const raw = inner.code.slice(start, inner.i)
      if (raw.trim()) list.push({ text: raw.trim(), at: base + start + raw.length - raw.trimStart().length })
    }
    while (!inner.done) {
      if (inner.peek() === ',') {
        push()
        start = ++inner.i
      } else if (/['"`]/.test(inner.peek())) inner.string()
      else if (/[{[(]/.test(inner.peek())) inner.block()
      else inner.i++
    }
    push()
    return list
  }

  endOfLine() {
    this.space(true)
    if (!this.done && this.peek() !== '\n' && this.peek() !== '}') this.fail('No entiendo lo que sigue en esta línea')
  }
}

function readColumn(r: Reader, table: string, refs: RawRef[]): ColumnSpec {
  const at = r.i
  const name = r.name('el nombre de la columna')
  r.space(true)
  let type = ''
  if (r.peek() === '"') type = r.string().slice(1, -1)
  else {
    while (!r.done && !/[\s{}]/.test(r.peek()) && !r.starts('//') && !(r.peek() === '[' && !r.starts('[]'))) {
      if (r.peek() === '(') type += `(${r.block()})`
      else if (r.starts('[]')) {
        type += '[]'
        r.i += 2
      } else type += r.code[r.i++]
    }
  }
  if (!type) r.fail(`Falta el tipo de «${name}», por ejemplo: ${name} varchar`, at)
  const column: ColumnSpec = { name, type }
  const extras: string[] = []
  r.space(true)
  for (const { text, at: start } of r.settings()) {
    const key = text.toLowerCase().replace(/\s+/g, ' ')
    if (key === 'pk' || key === 'primary key') column.pk = true
    else if (key === 'not null') column.notNull = true
    else if (key === 'unique') column.unique = true
    else if (/^ref\s*:/.test(key)) {
      const inner = new Reader(text.slice(text.indexOf(':') + 1))
      inner.space()
      const rel = inner.match(OPERATOR)?.[0] ?? r.fail('Falta el tipo de relación: >, <, - o <>', start)
      inner.i += rel.length
      inner.space()
      refs.push({ from: { path: [table, name], at: start }, to: { path: inner.path('la columna'), at: start }, rel, name: '', extras: '' })
    } else extras.push(text)
  }
  if (extras.length) column.extras = extras.join(', ')
  r.endOfLine()
  return column
}

function readTable(r: Reader, refs: RawRef[], aliases: Map<string, string>): TableSpec {
  r.space(true)
  const at = r.i
  const name = r.path('el nombre de la tabla').join('.')
  const table: TableSpec = { name, columns: [], extras: '' }
  const extras: string[] = []
  r.space()
  const as = r.match(/^as\s+/i)
  if (as) {
    r.i += as[0].length
    aliases.set(r.name('el alias').toLowerCase(), name)
    r.space()
  }
  for (const { text } of r.settings()) {
    const color = /^headercolor\s*:\s*(#[0-9a-f]{3}(?:[0-9a-f]{3})?)$/i.exec(text)?.[1]
    if (color) table.color = (color.length === 4 ? `#${[...color.slice(1)].map((c) => c + c).join('')}` : color).toLowerCase()
    else extras.push(text)
  }
  r.space()
  if (r.peek() !== '{') r.fail(`Falta { para abrir la tabla «${name}»`, at)
  const open = r.i
  r.i++
  for (;;) {
    r.space()
    if (r.done) r.fail(`Falta } para cerrar la tabla «${name}»`, open)
    if (r.peek() === '}') break
    const start = r.i
    const block = r.match(/^(indexes|checks|note|records)\s*\{/i)
    const note = r.match(/^note\s*:\s*/i)
    if (block) {
      r.i += block[0].length - 1
      r.block()
      extras.push(r.code.slice(start, r.i))
    } else if (note) {
      r.i += note[0].length
      if (!/['"]/.test(r.peek() ?? '')) r.fail('La nota va entre comillas')
      r.string()
      extras.push(r.code.slice(start, r.i))
    } else if (r.peek() === '~') {
      r.i++
      r.name('el nombre')
      extras.push(r.code.slice(start, r.i))
    } else {
      const column = readColumn(r, name, refs)
      if (table.columns.some((c) => same(c.name, column.name))) r.fail(`«${column.name}» está dos veces en «${name}»`, start)
      table.columns.push(column)
    }
  }
  r.i++
  table.extras = extras.join('\n')
  return table
}

/** Una relación, o su texto si une varias columnas a la vez (no se dibuja). */
function readRef(r: Reader, name: string): RawRef | string {
  const start = r.i
  const side = (): Endpoint | null => {
    const at = r.i
    const path = [r.name('la tabla')]
    while (r.peek() === '.') {
      r.i++
      if (r.peek() === '(') {
        r.block()
        return null
      }
      path.push(r.name('la columna'))
    }
    if (path.length < 2) r.fail('Escribe la relación como tabla.columna', at)
    return { path, at }
  }
  const from = side()
  r.space(true)
  const rel = r.match(OPERATOR)?.[0] ?? r.fail('Falta el tipo de relación: >, <, - o <>')
  r.i += rel.length
  r.space(true)
  const to = side()
  r.space(true)
  const extras = r.settings().map((s) => s.text).join(', ')
  const raw = r.code.slice(start, r.i).trim()
  r.endOfLine()
  return from && to ? { from, to, rel, name, extras } : `Ref${name && ` ${quote(name)}`}: ${raw}`
}

export function parse(code: string): ParseResult {
  const r = new Reader(code)
  const model: Model = { tables: [], refs: [], extras: '' }
  const raw: RawRef[] = []
  const extras: string[] = []
  const aliases = new Map<string, string>()
  const addRef = (ref: RawRef | string) => {
    if (typeof ref === 'string') extras.push(ref)
    else raw.push(ref)
  }
  try {
    for (r.space(); !r.done; r.space()) {
      const start = r.i
      const word = r.match(/^[A-Za-z]+/)?.[0] ?? r.fail('Se esperaba Table o Ref')
      r.i += word.length
      switch (word.toLowerCase()) {
        case 'table': {
          const table = readTable(r, raw, aliases)
          if (model.tables.some((t) => same(t.name, table.name))) r.fail(`Hay dos tablas llamadas «${table.name}»`, start)
          model.tables.push(table)
          break
        }
        case 'ref': {
          r.space(true)
          const name = r.peek() === ':' || r.peek() === '{' ? '' : r.name('el nombre o :')
          r.space()
          if (r.peek() === ':') {
            r.i++
            r.space(true)
            addRef(readRef(r, name))
          } else if (r.peek() === '{') {
            r.i++
            for (r.space(); r.peek() !== '}'; r.space()) {
              if (r.done) r.fail('Falta } para cerrar la relación', start)
              addRef(readRef(r, name))
            }
            r.i++
          } else r.fail('Falta : después de Ref')
          break
        }
        case 'enum': case 'project': case 'tablegroup': case 'tablepartial': case 'records': case 'note': case 'diagramview': {
          while (!r.done && r.peek() !== '{' && r.peek() !== '\n') {
            if (/['"`]/.test(r.peek())) r.string()
            else if (/[[(]/.test(r.peek())) r.block()
            else r.i++
          }
          r.space()
          if (r.peek() !== '{') r.fail(`Falta { después de ${word}`, start)
          r.block()
          extras.push(code.slice(start, r.i))
          break
        }
        default: r.fail(`No entiendo «${word}». Empieza con Table o Ref`, start)
      }
    }

    const seen = new Set<string>()
    const find = ({ path, at }: Endpoint): [string, string] => {
      const column = path[path.length - 1]
      const wanted = path.slice(0, -1).join('.')
      const target = aliases.get(wanted.toLowerCase()) ?? wanted
      const table = model.tables.find((t) => bare(t.name) === bare(target)) ?? r.fail(`No hay ninguna tabla «${wanted}»`, at)
      const found = table.columns.find((c) => same(c.name, column)) ?? r.fail(`«${table.name}» no tiene la columna «${column}»`, at)
      return [table.name, found.name]
    }
    for (const ref of raw) {
      const [from, to] = [find(ref.from), find(ref.to)]
      if (from.join('.') === to.join('.')) r.fail('Una columna no puede apuntar a sí misma', ref.from.at)
      const key = [from.join('.'), to.join('.')].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      model.refs.push({ ...ref, from, to })
    }
    model.extras = extras.join('\n\n')
    return { model }
  } catch (e) {
    if (!(e instanceof SyntaxProblem)) throw e
    return { error: { line: code.slice(0, e.at).split('\n').length, message: e.message } }
  }
}

// --- Escribir ---------------------------------------------------------------

const quote = (name: string) => (/^[\p{L}\p{N}_]+$/u.test(name) ? name : `"${name.replace(/["\n\\]/g, '')}"`)
const quotePath = (name: string) => name.split('.').map(quote).join('.')
const quoteType = (type: string) => (/^[^\s[\]{}"'`/]+?(\([^()]*\))?(\[\])*$/.test(type) ? type : `"${type.replace(/["\n\\]/g, '')}"`)
const indent = (text: string) => text.split('\n').map((l) => `  ${l.trim() && l.replace(/^ {2}/, '')}`.trimEnd()).join('\n')

export function write({ tables, refs, extras }: Model): string {
  const blocks = tables.map((t) => {
    const rows = t.columns.map((c) => {
      const marks = [c.pk && 'pk', c.notNull && 'not null', c.unique && 'unique', c.extras].filter(Boolean)
      return `  ${quote(c.name)} ${quoteType(c.type)}${marks.length ? ` [${marks.join(', ')}]` : ''}`
    })
    if (t.extras) rows.push(...(rows.length ? [''] : []), indent(t.extras))
    const head = `Table ${quotePath(t.name)}${t.color ? ` [headercolor: ${t.color}]` : ''} {`
    return [head, ...rows, '}'].join('\n')
  })
  const lines = refs.map((f) =>
    `Ref${f.name && ` ${quote(f.name)}`}: ${quotePath(f.from[0])}.${quote(f.from[1])} ${f.rel} ${quotePath(f.to[0])}.${quote(f.to[1])}${f.extras && ` [${f.extras}]`}`)
  return [...blocks, ...(lines.length ? [lines.join('\n')] : []), ...(extras ? [extras] : [])].join('\n\n') + '\n'
}

/** Resumen para saber si dos esquemas dicen lo mismo, sin importar el orden ni los comentarios. */
export function signature({ tables, refs, extras }: Model): string {
  const line = (v: unknown) => JSON.stringify(v)
  return line([
    tables.map((t) => line([t.name, t.color ?? '', t.extras,
      t.columns.map((c) => [c.name, c.type, !!c.pk, !!c.notNull, !!c.unique, c.extras ?? ''])])).sort(),
    refs.map((f) => line([f.from, f.to, f.rel, f.name, f.extras])).sort(),
    extras,
  ])
}
