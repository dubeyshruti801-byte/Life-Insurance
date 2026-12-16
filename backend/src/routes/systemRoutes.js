import { Router } from 'express';
import { systemController, setBusinessDateSchema } from '../controllers/systemController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(requireAuth);
router.get('/businessDate', requireRole('ADMIN'), systemController.getBusinessDate);
router.put('/businessDate', requireRole('ADMIN'), validate(setBusinessDateSchema), systemController.setBusinessDate);
router.post('/runDailyJob', requireRole('ADMIN'), systemController.runDailyJob);

export default router;
