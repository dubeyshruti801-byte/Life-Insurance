import { Router } from 'express';
import { planController } from '../controllers/planController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/public', planController.listPublic);
router.get('/', requireAuth, planController.list);
router.get('/:id', requireAuth, planController.getById);
router.post('/', requireAuth, requireRole('ADMIN'), planController.create);
router.put('/:id', requireAuth, requireRole('ADMIN'), planController.update);
router.put('/:id/rates', requireAuth, requireRole('ADMIN'), planController.updateRates);
router.patch('/:id/status', requireAuth, requireRole('ADMIN'), planController.updateStatus);

export default router;
