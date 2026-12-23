import { Router } from 'express'
import { createMedicalRecord, deleteMedicalRecord, listMedicalRecords, listPrescriptions } from '../controllers/medicalRecordsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', allowRoles('admin', 'doctor'), listMedicalRecords)
router.get('/prescriptions', allowRoles('admin', 'doctor'), listPrescriptions)
router.post('/', allowRoles('admin', 'doctor'), createMedicalRecord)
router.delete('/:id', allowRoles('admin', 'doctor'), deleteMedicalRecord)

export default router