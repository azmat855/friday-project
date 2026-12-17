import { Router } from 'express'
import { createPatient, deletePatient, listPatients, updatePatient } from '../controllers/patientsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', listPatients)
router.post('/', allowRoles('admin', 'receptionist'), createPatient)
router.put('/:id', allowRoles('admin', 'receptionist'), updatePatient)
router.delete('/:id', allowRoles('admin', 'receptionist'), deletePatient)

export default router