import { Router } from 'express';
import { installmentController } from '../controllers/installmentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('ADMIN', 'CASHIER', 'UNDERWRITER', 'AGENT', 'CUSTOMER'), installmentController.list);

export default router;
