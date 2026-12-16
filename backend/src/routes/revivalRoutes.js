import { Router } from 'express';
import {
  revivalController,
  createRevivalSchema,
  decideRevivalSchema,
  payRevivalSchema,
} from '../controllers/revivalController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/quote/:policyId', revivalController.quote);
router.post('/', requireRole('AGENT', 'CUSTOMER'), validate(createRevivalSchema), revivalController.create);
router.get('/', revivalController.list);
router.patch('/:id/decision', requireRole('UNDERWRITER'), validate(decideRevivalSchema), revivalController.decide);
router.post('/:id/payment', requireRole('CASHIER'), validate(payRevivalSchema), revivalController.payment);

export default router;
