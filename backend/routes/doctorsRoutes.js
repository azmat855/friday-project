import { Router } from 'express'
import { createDoctor, deleteDoctor, listDoctors, updateDoctor } from '../controllers/doctorsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', listDoctors)
router.post('/', allowRoles('admin'), createDoctor)
router.put('/:id', allowRoles('admin'), updateDoctor)
router.delete('/:id', allowRoles('admin'), deleteDoctor)

export default router