import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../config/db.js'

export async function login(req, res) {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const result = await pool.query(
      'SELECT id, name, email, password, role FROM users WHERE email = $1',
      [email.trim().toLowerCase()],
    )
    const user = result.rows[0]
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET must be set in the environment')
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' },
    )
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    })
  } catch (error) {
    console.error('Login failed:', error)
    return res.status(500).json({ message: 'Unable to log in' })
  }
}

export async function currentUser(req, res) {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [req.user.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'User not found' })
    return res.json({ user: result.rows[0] })
  } catch (error) {
    console.error('Current user lookup failed:', error)
    return res.status(500).json({ message: 'Unable to load current user' })
  }
}