import { Router } from 'express'
import { createMedicalRecord, listMedicalRecords } from '../controllers/medicalRecordsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', allowRoles('admin', 'doctor'), listMedicalRecords)
router.post('/', allowRoles('admin', 'doctor'), createMedicalRecord)

export default router