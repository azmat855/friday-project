import { Router } from 'express'
import { currentUser, login } from '../controllers/authController.js'
import auth from '../middleware/auth.js'

const router = Router()
router.post('/login', login)
router.get('/me', auth, currentUser)

export default router