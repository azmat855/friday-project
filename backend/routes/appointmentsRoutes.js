import { Router } from 'express'
import { createAppointment, listAppointments, updateAppointmentStatus } from '../controllers/appointmentsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', listAppointments)
router.post('/', allowRoles('admin', 'doctor', 'receptionist'), createAppointment)
router.patch('/:id/status', allowRoles('admin', 'doctor', 'receptionist'), updateAppointmentStatus)

export default router