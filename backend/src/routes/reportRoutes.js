import { Router } from 'express';
import { reportController } from '../controllers/reportController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT'));
router.get('/:type', reportController.get);
router.get('/:type/export', reportController.exportCsv);

export default router;
