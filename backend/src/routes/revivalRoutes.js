import { Router } from 'express';
import { revivalController } from '../controllers/revivalController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/quote/:policyId', revivalController.quote);
router.post('/', requireRole('AGENT', 'CUSTOMER'), revivalController.create);
router.get('/', revivalController.list);
router.patch('/:id/decision', requireRole('UNDERWRITER'), revivalController.decide);
router.post('/:id/payment', requireRole('CASHIER'), revivalController.payment);

export default router;
