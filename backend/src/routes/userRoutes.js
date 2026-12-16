import { Router } from 'express';
import { userController } from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/agents', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'), userController.listAgents);
router.get('/', requireRole('ADMIN'), userController.list);
router.post('/', requireRole('ADMIN'), userController.create);
router.patch('/:id', requireRole('ADMIN'), userController.update);
router.patch('/:id/unlock', requireRole('ADMIN'), userController.unlock);

export default router;
