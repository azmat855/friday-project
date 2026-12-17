import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'

const receptionistSelect = `SELECT id, name, email, role, created_at FROM users WHERE role = 'receptionist'`

export async function listReceptionists(req, res) {
  try {
    const result = await pool.query(`${receptionistSelect} ORDER BY created_at DESC`)
    return res.json(result.rows)
  } catch (error) {
    console.error('List receptionists failed:', error)
    return res.status(500).json({ message: 'Unable to load receptionists' })
  }
}

export async function createReceptionist(req, res) {
  try {
    const { name, email, password } = req.body
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' })
    }
    const passwordHash = await bcrypt.hash(password, 12)
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, 'receptionist')
       RETURNING id, name, email, role, created_at`,
      [name.trim(), email.trim().toLowerCase(), passwordHash],
    )
    return res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Create receptionist failed:', error)
    return res.status(error.code === '23505' ? 409 : 500).json({
      message: error.code === '23505' ? 'A user with this email already exists' : 'Unable to create receptionist',
    })
  }
}

export async function updateReceptionist(req, res) {
  try {
    const { name, email, password } = req.body
    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({ message: 'Name and email are required' })
    }
    const values = [name.trim(), email.trim().toLowerCase()]
    let query = `UPDATE users SET name = $1, email = $2`
    if (password) {
      values.push(await bcrypt.hash(password, 12))
      query += `, password = $${values.length}`
    }
    values.push(req.params.id)
    query += ` WHERE id = $${values.length} AND role = 'receptionist' RETURNING id, name, email, role, created_at`

    const result = await pool.query(query, values)
    if (!result.rows[0]) return res.status(404).json({ message: 'Receptionist not found' })
    return res.json(result.rows[0])
  } catch (error) {
    console.error('Update receptionist failed:', error)
    return res.status(error.code === '23505' ? 409 : 500).json({
      message: error.code === '23505' ? 'A user with this email already exists' : 'Unable to update receptionist',
    })
  }
}

export async function deleteReceptionist(req, res) {
  try {
    const result = await pool.query(
      "DELETE FROM users WHERE id = $1 AND role = 'receptionist' RETURNING id",
      [req.params.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Receptionist not found' })
    return res.json({ message: 'Receptionist deleted' })
  } catch (error) {
    console.error('Delete receptionist failed:', error)
    return res.status(error.code === '23503' ? 409 : 500).json({ message: 'Unable to delete receptionist' })
  }
}
