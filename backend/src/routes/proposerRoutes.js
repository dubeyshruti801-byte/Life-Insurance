import { Router } from 'express';
import { proposerController } from '../controllers/proposerController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT'), proposerController.list);

export default router;
