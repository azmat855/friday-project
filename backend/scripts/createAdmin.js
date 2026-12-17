import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'

try {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env first')
  }
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12)
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, 'admin')
    ON CONFLICT (email) DO UPDATE
    SET name = EXCLUDED.name, password = EXCLUDED.password, role = 'admin'
     RETURNING id, name, email, role`,
    [ADMIN_NAME, ADMIN_EMAIL.trim().toLowerCase(), passwordHash],
  )
  console.log(`Admin account ready for ${result.rows[0].email}.`)
} catch (error) {
  console.error('Admin setup failed:', error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}