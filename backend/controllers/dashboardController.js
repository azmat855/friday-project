import { pool } from '../config/db.js'

export async function getDashboard(req, res) {
  try {
    const [patients, doctors, appointments, billing] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS total FROM patients'),
      pool.query('SELECT COUNT(*)::int AS total FROM doctors'),
      pool.query('SELECT COUNT(*)::int AS total FROM appointments WHERE appointment_date = CURRENT_DATE'),
      pool.query("SELECT COALESCE(SUM(amount), 0)::numeric(12, 2) AS total FROM billing WHERE status IN ('pending', 'partial')"),
    ])
    return res.json({
      total_patients: patients.rows[0].total,
      total_doctors: doctors.rows[0].total,
      today_appointments: appointments.rows[0].total,
      pending_billing_amount: Number(billing.rows[0].total),
    })
  } catch (error) {
    console.error('Dashboard load failed:', error)
    return res.status(500).json({ message: 'Unable to load dashboard' })
  }
}

export async function getNotifications(req, res) {
  try {
    const queries = [
      pool.query(`SELECT a.id, p.name AS patient_name, du.name AS doctor_name,
        a.appointment_time, a.notes
        FROM appointments a
        JOIN patients p ON p.id = a.patient_id
        JOIN doctors d ON d.id = a.doctor_id
        JOIN users du ON du.id = d.user_id
        WHERE a.appointment_date = CURRENT_DATE AND a.status = 'scheduled'
        ORDER BY a.appointment_time ASC LIMIT 5`),
    ]

    if (['admin', 'receptionist'].includes(req.user.role)) {
      queries.push(pool.query(`SELECT COUNT(*)::int AS count,
        COALESCE(SUM(amount), 0)::numeric(12, 2) AS amount
        FROM billing WHERE status IN ('pending', 'partial')`))
    }

    const results = await Promise.all(queries)
    const appointments = results[0].rows
    const billing = results[1]?.rows[0]

    const notifications = appointments.map((appointment) => ({
      id: `appointment-${appointment.id}`,
      type: 'appointment',
      title: 'Scheduled appointment today',
      message: `${appointment.patient_name} is booked with ${appointment.doctor_name} at ${String(appointment.appointment_time).slice(0, 5)}.`,
      target: 'appointments',
      createdAt: `${new Date().toISOString().slice(0, 10)}T${String(appointment.appointment_time).slice(0, 8)}`,
    }))

    if (billing && billing.count > 0) {
      notifications.unshift({
        id: 'pending-billing',
        type: 'billing',
        title: 'Pending billing',
        message: `${billing.count} unpaid bill(s) total Rs ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Number(billing.amount))}.`,
        target: 'billing',
        createdAt: new Date().toISOString(),
      })
    }

    return res.json({ notifications, unreadCount: notifications.length })
  } catch (error) {
    console.error('Notifications load failed:', error)
    return res.status(500).json({ message: 'Unable to load notifications' })
  }
}