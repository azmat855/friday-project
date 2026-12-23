import { pool } from '../config/db.js'

export async function createMedicalRecord(req, res) {
  const client = await pool.connect()
  try {
    const { patient_id, doctor_id, diagnosis, treatment, notes, prescriptions = [] } = req.body
    if (!patient_id || !doctor_id || !diagnosis) {
      return res.status(400).json({ message: 'Patient, doctor, and diagnosis are required' })
    }
    if (!Array.isArray(prescriptions)) {
      return res.status(400).json({ message: 'Prescriptions must be an array' })
    }

    await client.query('BEGIN')
    const recordResult = await client.query(
      `INSERT INTO medical_records (patient_id, doctor_id, diagnosis, treatment)
       VALUES ($1, $2, $3, $4)
       RETURNING id, patient_id, doctor_id, diagnosis, treatment, created_at`,
      [patient_id, doctor_id, diagnosis, treatment || notes || null],
    )
    const record = recordResult.rows[0]
    const insertedPrescriptions = []
    for (const item of prescriptions) {
      const medicine = item.medicine || item.medication_name
      if (!medicine) throw new Error('Each prescription requires a medicine')
      const prescription = await client.query(
        `INSERT INTO prescriptions (record_id, medicine, dosage, duration)
         VALUES ($1, $2, $3, $4)
         RETURNING id, record_id, medicine, dosage, duration`,
        [record.id, medicine, item.dosage || null, item.duration || null],
      )
      insertedPrescriptions.push(prescription.rows[0])
    }
    await client.query('COMMIT')
    return res.status(201).json({ ...record, prescriptions: insertedPrescriptions })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Create medical record failed:', error)
    return res.status(error.code === '23503' ? 400 : 500).json({ message: error.message === 'Each prescription requires a medicine' ? error.message : 'Unable to create medical record' })
  } finally {
    client.release()
  }
}

export async function deleteMedicalRecord(req, res) {
  try {
    const result = await pool.query('DELETE FROM medical_records WHERE id = $1 RETURNING id', [req.params.id])
    if (!result.rows[0]) return res.status(404).json({ message: 'Medical record not found' })
    return res.json({ message: 'Record deleted' })
  } catch (error) {
    console.error('Delete medical record failed:', error)
    return res.status(500).json({ message: 'Unable to delete medical record' })
  }
}

// Prescriptions table ka flat list (frontend mein alag "Prescriptions" tab ke liye)
export async function listPrescriptions(req, res) {
  try {
    const { patient_id, record_id } = req.query
    const filters = []
    const values = []
    if (patient_id) {
      values.push(patient_id)
      filters.push(`mr.patient_id = $${values.length}`)
    }
    if (record_id) {
      values.push(record_id)
      filters.push(`rx.record_id = $${values.length}`)
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
    const result = await pool.query(
      `SELECT rx.id, rx.record_id, rx.medicine, rx.dosage, rx.duration,
       mr.patient_id, p.name AS patient_name, mr.doctor_id, u.name AS doctor_name,
       mr.diagnosis, mr.created_at
       FROM prescriptions rx JOIN medical_records mr ON mr.id = rx.record_id
       JOIN patients p ON p.id = mr.patient_id
       JOIN doctors d ON d.id = mr.doctor_id JOIN users u ON u.id = d.user_id
       ${where} ORDER BY mr.created_at DESC, rx.id DESC`,
      values,
    )
    return res.json(result.rows)
  } catch (error) {
    console.error('List prescriptions failed:', error)
    return res.status(500).json({ message: 'Unable to load prescriptions' })
  }
}

export async function listMedicalRecords(req, res) {
  try {
    const { patient_id } = req.query
    const values = patient_id ? [patient_id] : []
    const where = patient_id ? 'WHERE mr.patient_id = $1' : ''
    const result = await pool.query(
      `SELECT mr.id, mr.patient_id, p.name AS patient_name, mr.doctor_id,
       u.name AS doctor_name, mr.diagnosis, mr.treatment, mr.created_at,
       COALESCE(json_agg(json_build_object('id', rx.id, 'medicine', rx.medicine,
         'dosage', rx.dosage, 'duration', rx.duration))
         FILTER (WHERE rx.id IS NOT NULL), '[]') AS prescriptions
       FROM medical_records mr JOIN patients p ON p.id = mr.patient_id
       JOIN doctors d ON d.id = mr.doctor_id JOIN users u ON u.id = d.user_id
       LEFT JOIN prescriptions rx ON rx.record_id = mr.id ${where}
       GROUP BY mr.id, p.name, u.name ORDER BY mr.created_at DESC`,
      values,
    )
    return res.json(result.rows)
  } catch (error) {
    console.error('List medical records failed:', error)
    return res.status(500).json({ message: 'Unable to load medical records' })
  }
}