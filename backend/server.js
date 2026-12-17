import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { pool } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import patientsRoutes from './routes/patientsRoutes.js'
import departmentsRoutes from './routes/departmentsRoutes.js'
import doctorsRoutes from './routes/doctorsRoutes.js'
import receptionistsRoutes from './routes/receptionistsRoutes.js'
import appointmentsRoutes from './routes/appointmentsRoutes.js'
import medicalRecordsRoutes from './routes/medicalRecordsRoutes.js'
import billingRoutes from './routes/billingRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'

const allowedOrigins = new Set(
  (process.env.FRONTEND_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
)
allowedOrigins.add('http://localhost:5173')
allowedOrigins.add('http://127.0.0.1:5173')

const app = express()
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) return callback(null, true)
      return callback(new Error('Origin not allowed by CORS'))
    },
  }),
)
app.use(express.json())

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT NOW()')
    return res.json({ status: 'ok', db: 'connected' })
  } catch {
    return res.status(500).json({ status: 'error', db: 'disconnected' })
  }
})
app.use('/api/auth', authRoutes)
app.use('/api/patients', patientsRoutes)
app.use('/api/departments', departmentsRoutes)
app.use('/api/doctors', doctorsRoutes)
app.use('/api/receptionists', receptionistsRoutes)
app.use('/api/appointments', appointmentsRoutes)
app.use('/api/medical-records', medicalRecordsRoutes)
app.use('/api/billing', billingRoutes)
app.use('/api/dashboard', dashboardRoutes)

app.use((req, res) => res.status(404).json({ message: 'Route not found' }))
app.use((error, req, res, next) => {
  console.error('Unhandled request error:', error)
  return res.status(500).json({ message: 'Internal server error' })
})

const port = Number(process.env.PORT) || 5000

try {
  await pool.query('SELECT NOW()')
  console.log('Database connected')
  app.listen(port, () => console.log(`Hospital API listening on port ${port}`))
} catch (error) {
  console.error(error.message)
  process.exit(1)
}