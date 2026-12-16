import { Router } from 'express';
import {
  accessRequestController,
  createAccessRequestSchema,
  decideAccessRequestSchema,
} from '../controllers/accessRequestController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.post('/', validate(createAccessRequestSchema), accessRequestController.create);
router.get('/', requireAuth, requireRole('ADMIN'), accessRequestController.list);
router.patch('/:id', requireAuth, requireRole('ADMIN'), validate(decideAccessRequestSchema), accessRequestController.decide);

export default router;
