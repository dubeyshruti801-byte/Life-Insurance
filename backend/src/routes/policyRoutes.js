import { Router } from 'express';
import { policyController } from '../controllers/policyController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'CLAIMS_OFFICER', 'AGENT', 'CUSTOMER'));
router.get('/', policyController.list);
router.get('/:id', policyController.getById);
router.get('/:id/schedule', policyController.schedule);
router.get('/:id/receipts', policyController.receipts);

export default router;
