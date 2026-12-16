import { Router } from 'express';
import { proposalController } from '../controllers/proposalController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.post('/', requireRole('AGENT', 'UNDERWRITER'), proposalController.create);
router.get('/', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT'), proposalController.list);
router.get('/:id', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT'), proposalController.getById);
router.patch('/:id/decision', requireRole('UNDERWRITER'), proposalController.decide);
router.post('/:id/firstReceipt', requireRole('CASHIER'), proposalController.firstReceipt);
router.post('/:id/issue', requireRole('UNDERWRITER'), proposalController.issue);

export default router;
