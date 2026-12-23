import { Router } from 'express'
import { createBill, listBills, markBillPaid, updateBillStatus } from '../controllers/billingController.js'
import auth from '../middleware/auth.js'
import { allowRoles } from '../middleware/role.js'

const router = Router()
router.use(auth)
router.get('/', allowRoles('admin', 'receptionist'), listBills)
router.post('/', allowRoles('admin', 'receptionist'), createBill)
router.patch('/:id/pay', allowRoles('admin', 'receptionist'), markBillPaid)
router.patch('/:id/status', allowRoles('admin', 'receptionist'), updateBillStatus)

export default router