import 'dotenv/config'
import { pool } from '../config/db.js'

const cols = await pool.query(
  `select table_name, column_name, data_type, is_nullable, column_default
   from information_schema.columns where table_schema='public' order by table_name, ordinal_position`,
)
const tables = {}
for (const row of cols.rows) {
  (tables[row.table_name] ??= []).push(
    `${row.column_name} ${row.data_type}${row.is_nullable === 'NO' ? ' NOT NULL' : ''}${row.column_default ? ` DEFAULT ${row.column_default}` : ''}`,
  )
}
for (const [name, list] of Object.entries(tables)) {
  console.log(`${name}:\n  ${list.join('\n  ')}`)
}
const constraints = await pool.query(
  `select conrelid::regclass as tbl, conname, pg_get_constraintdef(oid) as def
   from pg_constraint where contype in ('f','p','u') and connamespace='public'::regnamespace order by 1`,
)
console.log('\nCONSTRAINTS')
for (const row of constraints.rows) console.log(`${row.tbl} | ${row.conname} | ${row.def}`)

for (const t of ['medical_records', 'prescriptions']) {
  if (!tables[t]) continue
  const r = await pool.query(`select count(*)::int as c from ${t}`)
  console.log(`${t} rows: ${r.rows[0].c}`)
  const sample = await pool.query(`select * from ${t} limit 2`)
  console.log(JSON.stringify(sample.rows, null, 2))
}
await pool.end()
