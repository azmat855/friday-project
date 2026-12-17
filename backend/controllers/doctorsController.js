import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'

const doctorSelect = `SELECT d.id, d.user_id, u.name AS doctor_name, u.email,
  d.specialization, d.department_id, dep.name AS department_name, d.phone, d.consultation_fee
  FROM doctors d JOIN users u ON u.id = d.user_id
  JOIN departments dep ON dep.id = d.department_id`

export async function listDoctors(req, res) {
  try {
    const result = await pool.query(`${doctorSelect} ORDER BY u.name`)
    return res.json(result.rows)
  } catch (error) {
    console.error('List doctors failed:', error)
    return res.status(500).json({ message: 'Unable to load doctors' })
  }
}

export async function createDoctor(req, res) {
  const client = await pool.connect()
  try {
    const { name, email, password, department_id, specialization, phone, consultation_fee } = req.body
    if (!name || !email || !password || !department_id || !specialization) {
      return res.status(400).json({ message: 'Name, email, password, department, and specialization are required' })
    }
    const fee = Number(consultation_fee ?? 0)
    if (!Number.isFinite(fee) || fee < 0) {
      return res.status(400).json({ message: 'Consultation fee must be a non-negative number' })
    }
    await client.query('BEGIN')
    const passwordHash = await bcrypt.hash(password, 12)
    const userResult = await client.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, 'doctor') RETURNING id`,
      [name, email.trim().toLowerCase(), passwordHash],
    )
    const doctorResult = await client.query(
      `INSERT INTO doctors (user_id, department_id, specialization, phone, consultation_fee)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [userResult.rows[0].id, department_id, specialization, phone || null, fee],
    )
    await client.query('COMMIT')
    const result = await pool.query(`${doctorSelect} WHERE d.id = $1`, [doctorResult.rows[0].id])
    return res.status(201).json(result.rows[0])
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Create doctor failed:', error)
    const status = error.code === '23505' ? 409 : error.code === '23503' ? 400 : 500
    const message = error.code === '23505'
      ? 'A user with this email already exists'
      : error.code === '23503'
        ? 'Selected department does not exist'
        : 'Unable to create doctor'
    return res.status(status).json({ message })
  } finally {
    client.release()
  }
}

export async function updateDoctor(req, res) {
  const client = await pool.connect()
  try {
    const { name, email, department_id, specialization, phone, consultation_fee } = req.body
    const fee = consultation_fee === undefined || consultation_fee === '' ? null : Number(consultation_fee)
    if (fee !== null && (!Number.isFinite(fee) || fee < 0)) {
      return res.status(400).json({ message: 'Consultation fee must be a non-negative number' })
    }
    await client.query('BEGIN')
    const doctor = await client.query('SELECT user_id FROM doctors WHERE id = $1', [req.params.id])
    if (!doctor.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Doctor not found' })
    }
    await client.query(
      'UPDATE users SET name = COALESCE($1, name), email = COALESCE($2, email) WHERE id = $3',
      [name || null, email?.trim().toLowerCase() || null, doctor.rows[0].user_id],
    )
    await client.query(
      `UPDATE doctors SET department_id = COALESCE($1, department_id),
       specialization = COALESCE($2, specialization), phone = COALESCE($3, phone),
       consultation_fee = COALESCE($4, consultation_fee) WHERE id = $5`,
      [department_id || null, specialization || null, phone || null, fee, req.params.id],
    )
    await client.query('COMMIT')
    const result = await pool.query(`${doctorSelect} WHERE d.id = $1`, [req.params.id])
    return res.json(result.rows[0])
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Update doctor failed:', error)
    const status = error.code === '23505' ? 409 : error.code === '23503' ? 400 : 500
    const message = error.code === '23505'
      ? 'A user with this email already exists'
      : error.code === '23503'
        ? 'Selected department does not exist'
        : 'Unable to update doctor'
    return res.status(status).json({ message })
  } finally {
    client.release()
  }
}

export async function deleteDoctor(req, res) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const doctor = await client.query('DELETE FROM doctors WHERE id = $1 RETURNING user_id', [req.params.id])
    if (!doctor.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Doctor not found' })
    }
    await client.query('DELETE FROM users WHERE id = $1 RETURNING id', [doctor.rows[0].user_id])
    await client.query('COMMIT')
    return res.json({ message: 'Doctor deleted' })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Delete doctor failed:', error)
    return res.status(error.code === '23503' ? 409 : 500).json({ message: 'Unable to delete doctor' })
  } finally {
    client.release()
  }
}