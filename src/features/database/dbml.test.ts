import { expect, it } from 'vitest'
import { parseDbml, signature, writeDbml } from './dbml'

/** Adapted from the dbdiagram.io example. */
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
  const r = parseDbml(code)
  if (r.error) throw new Error(`${r.error.line}: ${r.error.message}`)
  return r.model
}

it('reads the dbdiagram example', () => {
  const m = model(SAMPLE)
  expect(m.tables.map((t) => [t.name, t.columns.length])).toEqual([['follows', 3], ['users', 4], ['posts', 5]])
  expect(m.tables[2].color).toBe('#3498db')
  expect(m.tables[2].columns[0]).toEqual({ name: 'id', type: 'integer', pk: true, extras: 'increment' })
  expect(m.tables[2].columns[2]).toMatchObject({ type: 'decimal(10, 2)', extras: "default: 0, note: 'a, b ] c'" })
  expect(m.refs[0]).toMatchObject({ from: ['posts', 'user_id'], to: ['users', 'id'], rel: '?>', name: 'user_posts' })
  expect(m.refs[2]).toMatchObject({ rel: '<?', extras: 'delete: cascade' })
  expect(m.extras).toContain("'Alice'")
})

it('loses nothing when written and read back', () => {
  const m = model(SAMPLE)
  const code = writeDbml(m)
  expect(signature(model(code))).toBe(signature(m))
  expect(writeDbml(model(code))).toBe(code)
})

it('accepts inline relations, quotes and unusual types', () => {
  const m = model(`Table "my orders" { id int [pk]\n tags text[]\n n "double precision"\n customer int [ref: > sales.customers.id, not null] }
Table sales.customers { id int [pk] }`)
  expect(m.refs).toMatchObject([{ from: ['my orders', 'customer'], to: ['sales.customers', 'id'], rel: '>' }])
  expect(m.tables[0].columns.map((c) => c.type)).toEqual(['int', 'text[]', 'double precision', 'int'])
  expect(signature(model(writeDbml(m)))).toBe(signature(m))
})

it('keeps multi-column relations even though they are not drawn', () => {
  const m = model('Table a { x int\n y int }\nTable b { x int\n y int }\nRef: a.(x, y) > b.(x, y)')
  expect(m.refs).toEqual([])
  expect(m.extras).toBe('Ref: a.(x, y) > b.(x, y)')
})

it.each([
  ['Table a {\n  id\n}', 2, 'Missing type'],
  ['Table a {\n  id int', 1, 'Missing }'],
  ['Table a { id int }\n\nRef: a.id > b.id', 3, 'There is no table "b"'],
  ['Table a { id int }\nRef: a.id > a.missing', 2, 'has no column'],
  ['Table a { id int }\nTable A { id int }', 2, 'two tables'],
  ['Table a {\n id int\n id int\n}', 3, 'twice'],
  ['Tables a { id int }', 1, 'Unexpected "Tables"'],
  ["Table a {\n id int [note: 'x]\n}", 2, 'quote'],
  ['Table a { id int }\nRef: a.id > a.id', 2, 'itself'],
])('explains the error in %j', (code, line, message) => {
  const { error } = parseDbml(code)
  expect(error?.line).toBe(line)
  expect(error?.message).toContain(message)
})

it('never hangs or crashes on half-written code', () => {
  for (let i = 0; i <= SAMPLE.length; i++) expect(() => parseDbml(SAMPLE.slice(0, i))).not.toThrow()
})
