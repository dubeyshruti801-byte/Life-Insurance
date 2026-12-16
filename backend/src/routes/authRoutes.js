import { Router } from 'express';
import { authController, loginSchema, changePasswordSchema } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);
router.post('/changePassword', requireAuth, validate(changePasswordSchema), authController.changePassword);

export default router;
