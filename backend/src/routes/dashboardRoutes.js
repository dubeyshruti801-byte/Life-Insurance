import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER'), dashboardController.get);
router.get('/summary', requireRole('AGENT'), dashboardController.summary);

export default router;
