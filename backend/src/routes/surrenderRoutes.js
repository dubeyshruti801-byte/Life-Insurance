import { Router } from 'express';
import { z } from 'zod';
import { surrenderController } from '../controllers/surrenderController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const createSchema = z.object({
  policyId: z.coerce.number().int().positive('Policy ID is required.'),
  reason: z.string().trim().max(300).nullable().optional(),
});

const decideSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reason: z.string().trim().max(300).nullable().optional(),
});

const router = Router();

router.use(requireAuth);
router.get('/value/:policyId', surrenderController.value);
router.post('/', requireRole('AGENT', 'CUSTOMER'), validate(createSchema), surrenderController.create);
router.get('/', surrenderController.list);
router.patch('/:id/decision', requireRole('CLAIMS_OFFICER'), validate(decideSchema), surrenderController.decide);

export default router;
