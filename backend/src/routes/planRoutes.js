import { Router } from 'express';
import { planController, planSchema, ratesSchema, statusSchema } from '../controllers/planController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/public', planController.listPublic);
router.get('/', requireAuth, planController.list);
router.get('/:id', requireAuth, planController.getById);
router.post('/', requireAuth, requireRole('ADMIN'), validate(planSchema), planController.create);
router.put('/:id', requireAuth, requireRole('ADMIN'), validate(planSchema), planController.update);
router.put('/:id/rates', requireAuth, requireRole('ADMIN'), validate(ratesSchema), planController.updateRates);
router.patch('/:id/status', requireAuth, requireRole('ADMIN'), validate(statusSchema), planController.updateStatus);

export default router;
