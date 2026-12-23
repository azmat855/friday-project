import { pool } from '../config/db.js'

const BILL_STATUSES = ['pending', 'paid', 'partial']
const BILL_FIELDS = 'id, patient_id, appointment_id, amount, paid_amount, status, created_at'

function parseStatus(value) {
  if (value === undefined || value === null || value === '') return 'pending'
  return BILL_STATUSES.includes(value) ? value : null
}

// paid_amount/status ko bill amount ke mutabiq normalize karte hain
function normalizePayment(amount, paidAmountInput, statusInput) {
  const amountValue = Number(amount)
  let paid = Number(paidAmountInput)
  if (!Number.isFinite(paid) || paid < 0) paid = 0
  paid = Math.min(Math.max(paid, 0), amountValue)

  const parsedStatus = parseStatus(statusInput)
  let finalStatus = parsedStatus
  if (!finalStatus) {
    finalStatus = paid >= amountValue && amountValue > 0 ? 'paid' : paid > 0 ? 'partial' : 'pending'
  }
  if (finalStatus === 'paid' && paid < amountValue) paid = amountValue
  if (finalStatus === 'pending' && paid > 0) finalStatus = paid >= amountValue ? 'paid' : 'partial'
  if (finalStatus === 'partial' && (paid <= 0 || paid >= amountValue)) {
    finalStatus = paid >= amountValue && amountValue > 0 ? 'paid' : 'pending'
  }
  return { paid, status: finalStatus }
}

export async function createBill(req, res) {
  try {
    const { patient_id, appointment_id, amount, status, paid_amount } = req.body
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
    if (status !== undefined && status !== null && status !== '' && !BILL_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Status must be pending, paid, or partial' })
    }
    const payment = normalizePayment(amount, paid_amount, status)
    const result = await pool.query(
      `INSERT INTO billing (patient_id, appointment_id, amount, paid_amount, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${BILL_FIELDS}`,
      [patient_id, appointment_id || null, Number(amount), payment.paid, payment.status],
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
      `UPDATE billing SET status = 'paid', paid_amount = amount WHERE id = $1
       RETURNING ${BILL_FIELDS}`,
      [req.params.id],
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Bill not found' })
    return res.json(result.rows[0])
  } catch (error) {
    console.error('Mark bill paid failed:', error)
    return res.status(500).json({ message: 'Unable to mark bill as paid' })
  }
}

export async function updateBillStatus(req, res) {
  try {
    const { status, paid_amount } = req.body
    if (!BILL_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Status must be pending, paid, or partial' })
    }
    const current = await pool.query('SELECT amount, paid_amount FROM billing WHERE id = $1', [req.params.id])
    if (!current.rows[0]) return res.status(404).json({ message: 'Bill not found' })

    // Sirf status bheja jaye to maujooda paid_amount preserve karte hain
    const existing = current.rows[0]
    const payment = normalizePayment(
      existing.amount,
      paid_amount !== undefined && paid_amount !== null && paid_amount !== '' ? paid_amount : existing.paid_amount,
      status,
    )
    return res.json(
      (
        await pool.query(
          `UPDATE billing SET status = $1, paid_amount = $2 WHERE id = $3
           RETURNING ${BILL_FIELDS}`,
          [payment.status, payment.paid, req.params.id],
        )
      ).rows[0],
    )
  } catch (error) {
    console.error('Update bill status failed:', error)
    return res.status(500).json({ message: 'Unable to update bill status' })
  }
}

export async function listBills(req, res) {
  try {
    const { patient_id } = req.query
    const values = patient_id ? [patient_id] : []
    const where = patient_id ? 'WHERE b.patient_id = $1' : ''
    const result = await pool.query(
      `SELECT b.id, b.patient_id, p.name AS patient_name, b.appointment_id,
       b.amount, b.paid_amount, b.status, b.created_at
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
