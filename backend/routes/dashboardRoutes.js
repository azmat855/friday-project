import { Router } from 'express'
import { getDashboard, getNotifications } from '../controllers/dashboardController.js'
import auth from '../middleware/auth.js'

const router = Router()
router.get('/', auth, getDashboard)
router.get('/notifications', auth, getNotifications)

export default router