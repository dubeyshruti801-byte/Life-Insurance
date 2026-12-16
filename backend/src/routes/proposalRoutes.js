import { Router } from 'express';
import {
  proposalController,
  createProposalSchema,
  decideProposalSchema,
  firstReceiptSchema,
} from '../controllers/proposalController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireAuth);
router.post('/', requireRole('AGENT', 'UNDERWRITER'), validate(createProposalSchema), proposalController.create);
router.get('/', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT'), proposalController.list);
router.get('/:id', requireRole('ADMIN', 'UNDERWRITER', 'CASHIER', 'AGENT'), proposalController.getById);
router.patch('/:id/decision', requireRole('UNDERWRITER'), validate(decideProposalSchema), proposalController.decide);
router.post('/:id/firstReceipt', requireRole('CASHIER'), validate(firstReceiptSchema), proposalController.firstReceipt);
router.post('/:id/issue', requireRole('UNDERWRITER'), proposalController.issue);

export default router;
