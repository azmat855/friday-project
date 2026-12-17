import { Router } from 'express'
import { createDepartment, deleteDepartment, listDepartments, updateDepartment } from '../controllers/departmentsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', listDepartments)
router.post('/', allowRoles('admin'), createDepartment)
router.put('/:id', allowRoles('admin'), updateDepartment)
router.delete('/:id', allowRoles('admin'), deleteDepartment)

export default router