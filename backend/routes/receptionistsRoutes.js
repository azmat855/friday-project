import { Router } from 'express'
import {
  createReceptionist,
  deleteReceptionist,
  listReceptionists,
  updateReceptionist,
} from '../controllers/receptionistsController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.use(allowRoles('admin'))
router.get('/', listReceptionists)
router.post('/', createReceptionist)
router.put('/:id', updateReceptionist)
router.delete('/:id', deleteReceptionist)

export default router
