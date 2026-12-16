import { Router } from 'express';
import { systemController } from '../controllers/systemController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/businessDate', requireRole('ADMIN'), systemController.getBusinessDate);
router.put('/businessDate', requireRole('ADMIN'), systemController.setBusinessDate);
router.post('/runDailyJob', requireRole('ADMIN'), systemController.runDailyJob);

export default router;
