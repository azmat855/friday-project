import { pool } from '../config/db.js'

const appointmentSelect = `SELECT a.id, a.doctor_id, du.name AS doctor_name, a.patient_id,
  p.name AS patient_name, a.appointment_date, a.appointment_time, a.notes AS reason, a.status, a.created_at
  FROM appointments a JOIN doctors d ON d.id = a.doctor_id JOIN users du ON du.id = d.user_id
  JOIN patients p ON p.id = a.patient_id`

export async function createAppointment(req, res) {
  try {
    const { doctor_id, patient_id, appointment_date, appointment_time, reason, notes } = req.body
    if (!doctor_id || !patient_id || !appointment_date || !appointment_time) {
      return res.status(400).json({ message: 'Doctor, patient, date, and time are required' })
    }
    const result = await pool.query(
      `INSERT INTO appointments (doctor_id, patient_id, appointment_date, appointment_time, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [doctor_id, patient_id, appointment_date, appointment_time, notes || reason || null],
    )
    const appointment = await pool.query(`${appointmentSelect} WHERE a.id = $1`, [result.rows[0].id])
    return res.status(201).json(appointment.rows[0])
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Doctor already booked at this time' })
    }
    console.error('Create appointment failed:', error)
    return res.status(error.code === '23503' ? 400 : 500).json({ message: 'Unable to create appointment' })
  }
}

export async function listAppointments(req, res) {
  try {
    const filters = []
    const values = []
    for (const [field, column] of [
      ['date', 'a.appointment_date'],
      ['doctor_id', 'a.doctor_id'],
      ['patient_id', 'a.patient_id'],
    ]) {
      if (req.query[field]) {
        values.push(req.query[field])
        filters.push(`${column} = $${values.length}`)
      }
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
    const result = await pool.query(
      `${appointmentSelect} ${where} ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      values,
    )
    return res.json(result.rows)
  } catch (error) {
    console.error('List appointments failed:', error)
    return res.status(500).json({ message: 'Unable to load appointments' })
  }
}

export async function updateAppointmentStatus(req, res) {
  try {
    const { status } = req.body
    if (!['scheduled', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Status must be scheduled, completed, or cancelled' })
    }
    const result = await pool.query(
      `UPDATE appointments SET status = $1 WHERE id = $2
       RETURNING id, doctor_id, patient_id, appointment_date, appointment_time, notes AS reason, status`,
      [status, req.params.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Appointment not found' })
    return res.json(result.rows[0])
  } catch (error) {
    console.error('Update appointment status failed:', error)
    return res.status(500).json({ message: 'Unable to update appointment status' })
  }
}