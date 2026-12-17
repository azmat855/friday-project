import { pool } from '../config/db.js'

export async function listPatients(req, res) {
  try {
    const result = await pool.query(
      'SELECT id, name, age, gender, phone, address, blood_group, created_at FROM patients ORDER BY created_at DESC',
    )
    return res.json(result.rows)
  } catch (error) {
    console.error('List patients failed:', error)
    return res.status(500).json({ message: 'Unable to load patients' })
  }
}

export async function createPatient(req, res) {
  try {
    const { name, age, gender, phone, blood_group, address } = req.body
    if (!name?.trim()) return res.status(400).json({ message: 'Patient name is required' })
    const parsedAge = age === '' || age === undefined || age === null ? null : Number(age)
    if (parsedAge !== null && (!Number.isInteger(parsedAge) || parsedAge < 0)) {
      return res.status(400).json({ message: 'Age must be a non-negative whole number' })
    }
    const result = await pool.query(
      `INSERT INTO patients (name, age, gender, phone, address, blood_group)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, age, gender, phone, address, blood_group, created_at`,
      [name.trim(), parsedAge, gender || null, phone || null, address || null, blood_group || null],
    )
    return res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Create patient failed:', error)
    return res.status(error.code === '23505' ? 409 : 500).json({
      message: 'Unable to create patient',
    })
  }
}

export async function updatePatient(req, res) {
  try {
    const { name, age, gender, phone, blood_group, address } = req.body
    if (!name?.trim()) return res.status(400).json({ message: 'Patient name is required' })
    const parsedAge = age === '' || age === undefined || age === null ? null : Number(age)
    if (parsedAge !== null && (!Number.isInteger(parsedAge) || parsedAge < 0)) {
      return res.status(400).json({ message: 'Age must be a non-negative whole number' })
    }
    const values = [
      name.trim(),
      parsedAge,
      gender || null,
      phone || null,
      blood_group || null,
      address || null,
    ]
    const result = await pool.query(
      `UPDATE patients SET name = $1, age = $2, gender = $3,
       phone = $4, blood_group = $5, address = $6 WHERE id = $7
       RETURNING id, name, age, gender, phone, address, blood_group, created_at`,
      [...values, req.params.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Patient not found' })
    return res.json(result.rows[0])
  } catch (error) {
    console.error('Update patient failed:', error)
    return res.status(error.code === '23505' ? 409 : 500).json({
      message: 'Unable to update patient',
    })
  }
}

export async function deletePatient(req, res) {
  try {
    const result = await pool.query('DELETE FROM patients WHERE id = $1 RETURNING id', [req.params.id])
    if (!result.rows[0]) return res.status(404).json({ message: 'Patient not found' })
    return res.json({ message: 'Patient deleted' })
  } catch (error) {
    console.error('Delete patient failed:', error)
    return res.status(error.code === '23503' ? 409 : 500).json({ message: 'Unable to delete patient' })
  }
}