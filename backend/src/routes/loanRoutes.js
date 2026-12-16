import { Router } from 'express';
import { loanController } from '../controllers/loanController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/eligibility/:policyId', loanController.eligibility);
router.post('/', requireRole('CUSTOMER'), loanController.create);
router.get('/', loanController.list);
router.get('/:id', loanController.getById);
router.patch('/:id/decision', requireRole('CLAIMS_OFFICER'), loanController.decide);
router.post('/:id/repayments', requireRole('CUSTOMER', 'CASHIER'), loanController.repay);

export default router;
