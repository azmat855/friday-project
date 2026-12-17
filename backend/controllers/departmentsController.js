import { pool } from '../config/db.js'

export async function listDepartments(req, res) {
  try {
    const result = await pool.query('SELECT id, name, description FROM departments ORDER BY name')
    return res.json(result.rows)
  } catch (error) {
    console.error('List departments failed:', error)
    return res.status(500).json({ message: 'Unable to load departments' })
  }
}

export async function createDepartment(req, res) {
  try {
    const { name, description } = req.body
    if (!name?.trim()) return res.status(400).json({ message: 'Department name is required' })
    const result = await pool.query(
      'INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING id, name, description',
      [name.trim(), description || null],
    )
    return res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Create department failed:', error)
    return res.status(error.code === '23505' ? 409 : 500).json({ message: 'Unable to create department' })
  }
}

export async function updateDepartment(req, res) {
  try {
    const { name, description } = req.body
    if (!name?.trim()) return res.status(400).json({ message: 'Department name is required' })
    const result = await pool.query(
      'UPDATE departments SET name = $1, description = $2 WHERE id = $3 RETURNING id, name, description',
      [name.trim(), description || null, req.params.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Department not found' })
    return res.json(result.rows[0])
  } catch (error) {
    console.error('Update department failed:', error)
    return res.status(error.code === '23505' ? 409 : 500).json({ message: 'Unable to update department' })
  }
}

export async function deleteDepartment(req, res) {
  try {
    const result = await pool.query('DELETE FROM departments WHERE id = $1 RETURNING id', [req.params.id])
    if (!result.rows[0]) return res.status(404).json({ message: 'Department not found' })
    return res.json({ message: 'Department deleted' })
  } catch (error) {
    console.error('Delete department failed:', error)
    return res.status(error.code === '23503' ? 409 : 500).json({ message: 'Unable to delete department' })
  }
}