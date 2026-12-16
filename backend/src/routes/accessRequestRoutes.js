import { Router } from 'express';
import { accessRequestController } from '../controllers/accessRequestController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.post('/', accessRequestController.create);
router.get('/', requireAuth, requireRole('ADMIN'), accessRequestController.list);
router.patch('/:id', requireAuth, requireRole('ADMIN'), accessRequestController.decide);

export default router;
