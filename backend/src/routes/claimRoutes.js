import { Router } from 'express';
import {
  claimController,
  createClaimSchema,
  decideClaimSchema,
  markNomineeSchema,
} from '../controllers/claimController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/documents', claimController.documents);
router.post('/', requireRole('AGENT', 'CLAIMS_OFFICER'), validate(createClaimSchema), claimController.create);
router.get('/', requireRole('CLAIMS_OFFICER', 'ADMIN', 'AGENT'), claimController.list);
router.get('/:id', requireRole('CLAIMS_OFFICER', 'ADMIN', 'AGENT'), claimController.getById);
router.patch('/:id/decision', requireRole('CLAIMS_OFFICER'), validate(decideClaimSchema), claimController.decide);
router.patch(
  '/nominees/:nomineeId',
  requireRole('CLAIMS_OFFICER'),
  validate(markNomineeSchema),
  claimController.markNomineeDeceased
);

export default router;
