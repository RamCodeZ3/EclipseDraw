import { expect, it } from 'vitest'
import { parse, signature, write } from './dbml'

/** Adaptado del ejemplo de dbdiagram.io. */
const SAMPLE = `// Use DBML to define your database structure
// Docs: https://dbml.dbdiagram.io/docs

Table follows {
  following_user_id integer [not null]
  followed_user_id integer [not null]
  created_at timestamp
}

Table users {
  id integer [primary key]
  username varchar
  role varchar
  created_at timestamp
}

Table posts as P [headercolor: #3498db] {
  id integer [primary key, increment]
  title varchar(255)
  price decimal(10, 2) [default: 0, note: 'a, b ] c']
  body text [note: 'Content of the post']
  user_id integer [not null]
  indexes {
    (user_id, title) [unique]
  }
}

Ref user_posts: P.user_id ?> users.id // many-to-one

Ref: users.id <? follows.following_user_id

Ref: users.id <? follows.followed_user_id [delete: cascade]

Records users(id, username, role) {
  0, 'Alice', 'admin'
  1, 'Bob', 'moderator'
}
`

const model = (code: string) => {
  const r = parse(code)
  if (r.error) throw new Error(`${r.error.line}: ${r.error.message}`)
  return r.model
}

it('lee el ejemplo de dbdiagram', () => {
  const m = model(SAMPLE)
  expect(m.tables.map((t) => [t.name, t.columns.length])).toEqual([['follows', 3], ['users', 4], ['posts', 5]])
  expect(m.tables[2].color).toBe('#3498db')
  expect(m.tables[2].columns[0]).toEqual({ name: 'id', type: 'integer', pk: true, extras: 'increment' })
  expect(m.tables[2].columns[2]).toMatchObject({ type: 'decimal(10, 2)', extras: "default: 0, note: 'a, b ] c'" })
  expect(m.refs[0]).toMatchObject({ from: ['posts', 'user_id'], to: ['users', 'id'], rel: '?>', name: 'user_posts' })
  expect(m.refs[2]).toMatchObject({ rel: '<?', extras: 'delete: cascade' })
  expect(m.extras).toContain("'Alice'")
})

it('escribir y volver a leer no pierde nada', () => {
  const m = model(SAMPLE)
  const code = write(m)
  expect(signature(model(code))).toBe(signature(m))
  expect(write(model(code))).toBe(code)
})

it('acepta relaciones dentro de la columna, comillas y tipos raros', () => {
  const m = model(`Table "mis pedidos" { id int [pk]\n tags text[]\n n "double precision"\n cliente int [ref: > ventas.clientes.id, not null] }
Table ventas.clientes { id int [pk] }`)
  expect(m.refs).toMatchObject([{ from: ['mis pedidos', 'cliente'], to: ['ventas.clientes', 'id'], rel: '>' }])
  expect(m.tables[0].columns.map((c) => c.type)).toEqual(['int', 'text[]', 'double precision', 'int'])
  expect(signature(model(write(m)))).toBe(signature(m))
})

it('conserva las relaciones de varias columnas aunque no las dibuje', () => {
  const m = model('Table a { x int\n y int }\nTable b { x int\n y int }\nRef: a.(x, y) > b.(x, y)')
  expect(m.refs).toEqual([])
  expect(m.extras).toBe('Ref: a.(x, y) > b.(x, y)')
})

it.each([
  ['Table a {\n  id\n}', 2, 'Falta el tipo'],
  ['Table a {\n  id int', 1, 'Falta }'],
  ['Table a { id int }\n\nRef: a.id > b.id', 3, 'No hay ninguna tabla «b»'],
  ['Table a { id int }\nRef: a.id > a.nada', 2, 'no tiene la columna'],
  ['Table a { id int }\nTable A { id int }', 2, 'dos tablas'],
  ['Table a {\n id int\n id int\n}', 3, 'dos veces'],
  ['Tabla a { id int }', 1, 'No entiendo «Tabla»'],
  ["Table a {\n id int [note: 'x]\n}", 2, 'comillas'],
  ['Table a { id int }\nRef: a.id > a.id', 2, 'sí misma'],
])('explica el error de %j', (code, line, message) => {
  const { error } = parse(code)
  expect(error?.line).toBe(line)
  expect(error?.message).toContain(message)
})

it('nunca se queda colgado ni revienta a medio escribir', () => {
  for (let i = 0; i <= SAMPLE.length; i++) expect(() => parse(SAMPLE.slice(0, i))).not.toThrow()
})
