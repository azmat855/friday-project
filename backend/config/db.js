import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const { Pool } = pg
const caPath = resolve(dirname(fileURLToPath(import.meta.url)), '../certs/supabase-ca.crt')

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set in the environment')
}

const connectionUrl = new URL(process.env.DATABASE_URL)
for (const parameter of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'sslpassword', 'uselibpqcompat']) {
  connectionUrl.searchParams.delete(parameter)
}

let ssl
if (existsSync(caPath)) {
  ssl = { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true }
} else if (process.env.NODE_ENV === 'production') {
  throw new Error('Supabase CA certificate is required in production')
} else {
  ssl = { rejectUnauthorized: false }
  console.warn('Supabase CA certificate not found; TLS verification is disabled for development only.')
}

export const pool = new Pool({
  connectionString: connectionUrl.toString(),
  ssl,
})

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message)
})