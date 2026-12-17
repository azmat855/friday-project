import { pool } from '../config/db.js'

export async function createBill(req, res) {
  try {
    const { patient_id, appointment_id, amount } = req.body
    if (
      !patient_id ||
      amount === '' ||
      amount === undefined ||
      amount === null ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) < 0
    ) {
      return res.status(400).json({ message: 'Patient and a non-negative amount are required' })
    }
    const result = await pool.query(
      `INSERT INTO billing (patient_id, appointment_id, amount)
       VALUES ($1, $2, $3)
       RETURNING id, patient_id, appointment_id, amount, status, created_at`,
      [patient_id, appointment_id || null, Number(amount)],
    )
    return res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Create bill failed:', error)
    return res.status(error.code === '23503' ? 400 : 500).json({ message: 'Unable to create bill' })
  }
}

export async function markBillPaid(req, res) {
  try {
    const result = await pool.query(
      `UPDATE billing SET status = 'paid' WHERE id = $1
       RETURNING id, patient_id, appointment_id, amount, status, created_at`,
      [req.params.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Bill not found' })
    return res.json(result.rows[0])
  } catch (error) {
    console.error('Mark bill paid failed:', error)
    return res.status(500).json({ message: 'Unable to mark bill as paid' })
  }
}

export async function listBills(req, res) {
  try {
    const { patient_id } = req.query
    const values = patient_id ? [patient_id] : []
    const where = patient_id ? 'WHERE b.patient_id = $1' : ''
    const result = await pool.query(
      `SELECT b.id, b.patient_id, p.name AS patient_name, b.appointment_id,
       b.amount, b.status, b.created_at
       FROM billing b JOIN patients p ON p.id = b.patient_id ${where}
       ORDER BY b.created_at DESC`,
      values,
    )
    return res.json(result.rows)
  } catch (error) {
    console.error('List billing failed:', error)
    return res.status(500).json({ message: 'Unable to load billing' })
  }
}